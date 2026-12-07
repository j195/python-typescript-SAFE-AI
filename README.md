# Ops Usage Dashboard

A small operations dashboard for reviewing 30 days of usage across eight services. It has a Python standard-library API and a TypeScript frontend with a checked-in browser bundle.

## Run the app

Requires Python 3.10 or newer.

On Windows, from this folder run `run.bat` in Command Prompt or `.\run.bat` in PowerShell. The launcher uses `PYTHON_HOME`, `py -3`, or `python`, in that order.

On macOS or Linux, run `python3 app.py`.

Then open <http://127.0.0.1:8000>. Node.js is not needed to run the app.

## What it shows

- Total requests, error rate, and estimated cost
- Service, date-range, and service-name search filters
- Daily request volume and a per-service breakdown with latency and error rate
- An automatic callout when a service's daily requests trend upward

## API and sample data

- `GET /api/usage` returns cleaned usage records and supports service, date, and search filters.
- `GET /api/health` reports whether the API is running.
- The first run creates synthetic 30-day data for eight services in `data/usage.csv`.
- Ingestion removes duplicate date/service rows and replaces missing or negative numeric values with zero.

The sample data is synthetic; costs and usage are for demonstration only.

## Rebuild the frontend

The compiled `web/app.js` is included, so Node.js is not required to run the app. If you edit `src/app.ts` and want to rebuild the bundle, install the locked development dependency and build it:

```bash
npm install
npm run build
```

Git ignores `node_modules`; `package.json` and `package-lock.json` specify the TypeScript compiler.

Added an optional Rebuild the frontend section to README.md Clones don’t need node_modules or Node.js to run the app because web/app.js is committed. To rebuild after editing TypeScript, they can run npm install and npm run build