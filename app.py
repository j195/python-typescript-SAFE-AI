"""Tiny standard-library API and static server for the Ops Usage dashboard."""
import csv
import json
import os
import random
from datetime import date, timedelta
from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from socketserver import ThreadingMixIn
from typing import Any, Dict, List, Tuple
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "usage.csv"
SERVICES = ["api-gateway", "checkout", "search", "notifications", "media", "analytics", "identity", "exports"]


class ThreadingHTTPServer(ThreadingMixIn, HTTPServer):
    daemon_threads = True


def ensure_data() -> None:
    """Create a deterministic 30-day sample once, including realistic dirty rows."""
    if DATA.exists():
        return
    DATA.parent.mkdir(exist_ok=True)
    rng = random.Random(42)
    today = date.today()
    rows = []
    for day_offset in range(29, -1, -1):
        day = today - timedelta(days=day_offset)
        for index, service in enumerate(SERVICES):
            drift = (day_offset < 10 and service == "exports")
            usage = 720 + index * 115 + rng.randint(-90, 120)
            if drift:
                usage = int(usage * (1 + (10 - day_offset) * .055))
            rows.append({"date": day.isoformat(), "service": service, "requests": usage,
                         "errors": max(0, int(usage * (0.006 + index * .001) + rng.randint(-3, 4))),
                         "cost_usd": round(usage * (0.00015 + index * .000012), 2),
                         "latency_ms": round(85 + index * 13 + rng.uniform(-9, 12), 1)})
    # Keep a duplicate, a blank metric and a negative reading to exercise ingestion cleanup.
    rows.append(rows[80].copy())
    rows[21]["requests"] = ""
    rows[126]["cost_usd"] = "-4.20"
    with DATA.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=["date", "service", "requests", "errors", "cost_usd", "latency_ms"])
        writer.writeheader()
        writer.writerows(rows)


def load_records() -> Tuple[List[Dict[str, Any]], Dict[str, int]]:
    ensure_data()
    cleaned, seen = [], set()
    stats = {"duplicates": 0, "invalid_values": 0, "rows": 0}
    with DATA.open(newline="", encoding="utf-8") as file:
        for raw in csv.DictReader(file):
            stats["rows"] += 1
            key = (raw.get("date", ""), raw.get("service", ""))
            if key in seen:
                stats["duplicates"] += 1
                continue
            seen.add(key)
            try:
                day = date.fromisoformat(raw["date"])
                service = raw["service"].strip()
                if service not in SERVICES:
                    continue
                def number(field: str, default: float = 0) -> float:
                    value = float(raw.get(field) or "nan")
                    if value != value or value < 0:
                        stats["invalid_values"] += 1
                        return default
                    return value
                cleaned.append({"date": day.isoformat(), "service": service,
                                "requests": int(number("requests")), "errors": int(number("errors")),
                                "cost_usd": round(number("cost_usd"), 2),
                                "latency_ms": round(number("latency_ms"), 1)})
            except (ValueError, TypeError, KeyError):
                stats["invalid_values"] += 1
    return cleaned, stats


class Handler(SimpleHTTPRequestHandler):
    def send_json(self, payload, status=200):
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            return self.send_json({"status": "ok"})
        if parsed.path == "/api/usage":
            records, quality = load_records()
            query = parse_qs(parsed.query)
            service = query.get("service", ["all"])[0]
            start, end = query.get("start", [""])[0], query.get("end", [""])[0]
            search = query.get("q", [""])[0].lower()
            if service != "all":
                records = [r for r in records if r["service"] == service]
            if start:
                records = [r for r in records if r["date"] >= start]
            if end:
                records = [r for r in records if r["date"] <= end]
            if search:
                records = [r for r in records if search in r["service"]]
            records.sort(key=lambda r: (r["date"], r["service"]))
            return self.send_json({"records": records, "services": SERVICES, "quality": quality})
        return super().do_GET()

    def log_message(self, fmt, *args):
        print("%s - %s" % (self.log_date_time_string(), fmt % args))


if __name__ == "__main__":
    ensure_data()
    # Use cwd for static files to remain compatible with Python 3.6.
    os.chdir(str(ROOT / "web"))
    server = ThreadingHTTPServer(("127.0.0.1", 8000), Handler)
    print("Ops Usage is running at http://127.0.0.1:8000")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping dashboard")
        server.server_close()
