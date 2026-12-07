# Ops Usage Dashboard

A small operations dashboard for reviewing 30 days of usage across eight services. It has a Python standard-library API and a TypeScript frontend with a checked-in browser bundle.

## Run the app

Requires Python 3.10 or newer.

On Windows, from this folder run `run.bat` in Command Prompt or ` .\run.bat` in PowerShell (remove the leading space inside the command). The launcher uses `PYTHON_HOME`, `py -3`, or `python`, in that order.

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