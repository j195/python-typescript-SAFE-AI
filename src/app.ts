type RecordRow = { date: string; service: string; requests: number; errors: number; cost_usd: number; latency_ms: number };
type ResponseData = { records: RecordRow[]; services: string[]; quality: { rows: number; duplicates: number; invalid_values: number } };
const $ = (id: string) => document.getElementById(id) as HTMLElement & { value: string };
const number = (n: number) => new Intl.NumberFormat("en-US", { notation: n > 999999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);
const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
let activeInsight = "";

function dateLabel(value: string) { return new Date(`${value}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }); }
function dayDelta(rows: RecordRow[], service: string) {
  const relevant = rows.filter(r => service === "all" || r.service === service);
  const map = new Map<string, number>();
  relevant.forEach(r => map.set(r.date, (map.get(r.date) || 0) + r.requests));
  return [...map].sort(([a], [b]) => a.localeCompare(b)).map(([date, requests]) => ({ date, requests }));
}
function drawChart(rows: RecordRow[]) {
  const days = dayDelta(rows, $("service").value);
  const svg = $("chartSvg");
  if (!days.length) { svg.innerHTML = ""; $("xLabels").innerHTML = ""; return; }
  const peak = Math.max(...days.map(d => d.requests), 1);
  const points = days.map((d, i) => `${days.length === 1 ? 380 : 20 + i * 720 / (days.length - 1)},${190 - d.requests / peak * 165}`).join(" ");
  const first = points.split(" ")[0].split(","); const last = points.split(" ").at(-1)!.split(",");
  svg.innerHTML = `<defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#6d69e8" stop-opacity=".22"/><stop offset="100%" stop-color="#6d69e8" stop-opacity="0"/></linearGradient></defs><polygon points="${first[0]},190 ${points} ${last[0]},190" fill="url(#fill)"/><polyline points="${points}" fill="none" stroke="#6d69e8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  const indices = [...new Set([0, Math.round((days.length - 1) / 3), Math.round((days.length - 1) * 2 / 3), days.length - 1])];
  $("xLabels").innerHTML = indices.map(i => `<span style="left:${days.length === 1 ? 50 : i / (days.length - 1) * 100}%">${dateLabel(days[i].date)}</span>`).join("");
  $("rangeLabel").textContent = `${dateLabel(days[0].date)} – ${dateLabel(days.at(-1)!.date)}`;
}
function trendBars(rows: RecordRow[], service: string) {
  const days = dayDelta(rows, service); const max = Math.max(...days.map(d => d.requests), 1);
  return `<span class="mini-bars">${days.filter((_, i) => i % Math.max(1, Math.floor(days.length / 20)) === 0).map(d => `<i style="height:${Math.max(12, d.requests / max * 100)}%"></i>`).join("")}</span>`;
}
function aggregate(rows: RecordRow[]) {
  const services = [...new Set(rows.map(r => r.service))];
  const totals = services.map(service => {
    const items = rows.filter(r => r.service === service); const requests = items.reduce((s, r) => s + r.requests, 0); const errors = items.reduce((s, r) => s + r.errors, 0);
    return { service, items, requests, errors, errorRate: requests ? errors / requests * 100 : 0, latency: items.length ? items.reduce((s, r) => s + r.latency_ms, 0) / items.length : 0, cost: items.reduce((s, r) => s + r.cost_usd, 0) };
  });
  return totals.sort((a, b) => b.requests - a.requests);
}
function updateInsight(rows: RecordRow[]) {
  const totals = aggregate(rows); const worsening = totals.map(item => {
    const days = dayDelta(rows, item.service); const midpoint = Math.floor(days.length / 2);
    const before = days.slice(0, midpoint).reduce((s, d) => s + d.requests, 0) / Math.max(1, midpoint);
    const recent = days.slice(midpoint).reduce((s, d) => s + d.requests, 0) / Math.max(1, days.length - midpoint);
    return { service: item.service, change: before ? (recent / before - 1) * 100 : 0 };
  }).sort((a, b) => b.change - a.change)[0];
  if (!worsening || worsening.change < 8) {
    $("insightTitle").textContent = "A steady month across services"; $("insightText").textContent = "No sustained request spikes stand out in this period. Keep an eye on error rates as traffic shifts."; $("insightValue").textContent = "Within normal range"; activeInsight = ""; $("insightFilter").classList.add("hidden"); return;
  }
  activeInsight = worsening.service;
  $("insightTitle").textContent = `${worsening.service} is trending up`;
  $("insightText").textContent = `Average daily requests rose in the second half of this period. It may be worth checking capacity and downstream costs.`;
  $("insightValue").textContent = `+${Math.round(worsening.change)}% requests`;
  $("insightFilter").classList.remove("hidden");
}
async function load() {
  const query = new URLSearchParams(); query.set("service", $("service").value); query.set("q", $("search").value.trim());
  if (( $("start") as HTMLInputElement).value) query.set("start", ($( "start") as HTMLInputElement).value);
  if (( $("end") as HTMLInputElement).value) query.set("end", ($( "end") as HTMLInputElement).value);
  try {
    const response = await fetch(`/api/usage?${query}`); if (!response.ok) throw new Error("API unavailable");
    const data: ResponseData = await response.json(); render(data);
    $("updatedAt").textContent = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  } catch {
    $("serviceRows").innerHTML = `<tr><td colspan="6" class="empty">Couldn't reach the usage API. Start the app with <code>python app.py</code>.</td></tr>`;
  }
}
function render(data: ResponseData) {
  const rows = data.records; const requests = rows.reduce((s, r) => s + r.requests, 0); const errors = rows.reduce((s, r) => s + r.errors, 0); const cost = rows.reduce((s, r) => s + r.cost_usd, 0);
  $("totalRequests").textContent = number(requests); $("errorRate").textContent = `${requests ? (errors / requests * 100).toFixed(2) : "0.00"}%`; $("totalCost").textContent = money(cost);
  $("requestChange").textContent = `${rows.length} daily records`; $("errorChange").textContent = `${number(errors)} errors`; $("costNote").textContent = "Estimated spend";
  const names = [...new Set(rows.map(r => r.service))];
  $("serviceRows").innerHTML = names.length ? aggregate(rows).map(item => `<tr><td><span class="service-dot ${item.service === "exports" ? "dot-violet" : ""}"></span><b>${item.service}</b></td><td>${number(item.requests)}</td><td><span class="rate-pill ${item.errorRate > 1 ? "high" : ""}">${item.errorRate.toFixed(2)}%</span></td><td>${Math.round(item.latency)} <small>ms</small></td><td>${money(item.cost)}</td><td>${trendBars(rows, item.service)}</td></tr>`).join("") : `<tr><td colspan="6" class="empty">No records match those filters. Try widening the date range.</td></tr>`;
  $("rowCount").textContent = `${names.length} service${names.length === 1 ? "" : "s"}`;
  drawChart(rows); updateInsight(rows);
  if (data.quality.duplicates || data.quality.invalid_values) document.body.dataset.dataQuality = `${data.quality.duplicates} duplicate row removed · ${data.quality.invalid_values} missing/negative value(s) normalized`;
}
function setDefaultDates() {
  const end = new Date(), start = new Date(); start.setDate(end.getDate() - 29);
  ($( "end") as HTMLInputElement).value = end.toISOString().slice(0, 10); ($( "start") as HTMLInputElement).value = start.toISOString().slice(0, 10);
  const heading = document.querySelector(".eyebrow")!; const dateText = end.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).toUpperCase(); heading.firstChild!.textContent = dateText + " ";
}
$("service").addEventListener("change", load); $("start").addEventListener("change", load); $("end").addEventListener("change", load);
$("search").addEventListener("input", () => { window.clearTimeout((window as any).searchTimer); (window as any).searchTimer = window.setTimeout(load, 180); });
$("refresh").addEventListener("click", () => { $("refresh").classList.add("spinning"); load().finally(() => setTimeout(() => $("refresh").classList.remove("spinning"), 400)); });
$("reset").addEventListener("click", () => { $("service").value = "all"; $("search").value = ""; setDefaultDates(); load(); });
$("insightFilter").addEventListener("click", () => { if (activeInsight) { $("service").value = activeInsight; load(); } });
setDefaultDates();
fetch("/api/usage").then(r => r.json()).then((data: ResponseData) => { data.services.forEach(name => { const option = document.createElement("option"); option.value = name; option.textContent = name; $("service").appendChild(option); }); load(); }).catch(load);
