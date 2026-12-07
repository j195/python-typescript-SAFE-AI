# Northstar Ops — usage overview

A lightweight operations dashboard for 30 days of activity across eight services. The Python standard-library server exposes a small JSON API and serves the TypeScript-powered interface.

## Run it

Requires Python 3.10 or newer. From this folder, run:

```bash
run.bat
```

Then open <http://127.0.0.1:8000>. The Windows launcher uses `C:\python\Python314\python.exe` when present, then falls back to `python` on `PATH`. On other platforms, start it with `python3 app.py`. The server creates the deterministic sample CSV in `data/usage.csv` on first launch. The API is available at `/api/usage` and `/api/health`.

To rebuild the frontend from TypeScript, install the development dependency with `npm install` and run `npm run build`. The compiled `web/app.js` is checked in so running the app does not require Node.js or npm.

## Dashboard

- Request volume, error rate, and estimated spend for the selected window
- Service and date filters, plus service search
- Daily request trend and per-service breakdown with latency and error rate
- Automatic callout when a service's daily request average rises more than 8% in the second half of the selected period

## Data cleanup

The sample includes an intentional duplicate, a missing request count, and a negative cost. The API drops duplicate `(date, service)` records, replaces missing or negative numeric values with zero, and reports cleanup counts in the response. Filtering and aggregation happen server-side, so every card and chart uses the same cleaned rows.

The sample figures are synthetic and are only suitable for demonstrating the page.

## Optional Python PATH setup

The Windows launcher sets `PYTHON_HOME` for its own process and does not need a global PATH change. To make `python` available in new terminals too, run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\setup-python-env.ps1` once from this folder, then open a new terminal.