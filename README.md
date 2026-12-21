# Sigma & Alpha Dashboard (Inovally Prediction Analytics)

Standalone copy of the **Sigma Dashboard** and **Alpha Dashboard**.
Works locally with Python's standard library (zero extra packages) and deploys cleanly to **Vercel** from a **private** GitHub repository (pure static build, no Python runtime required).

## Deploy on Vercel (keeps repo private)

1. Open [vercel.com/new](https://vercel.com/new) and import **`vijay-1806/Inovally-Prediction-Analytics`**.
2. Keep the defaults — [vercel.json](vercel.json) configures everything automatically:
   - **Framework Preset:** Other (`null`)
   - **Build Command:** *(empty)*
   - **Output Directory:** `dist`
3. Click **Deploy**.

`.vercelignore` excludes local-only files (`server.py`, `/data`, `README.md`, `/.git`), while deploying `dist/` (including `dist/data/` and `dist/data/evidence/`). All asset and JSON paths are relative (`./...`), so no rewrites are needed.

## Run locally

```bash
python3 server.py
```

Open **http://localhost:8766/** (pass a custom port as `python3 server.py 9000` or `PORT=9000`).

## Included

- **Sigma Dashboard**: KPI cards, snapshot popover, average bid size bars, win rate by deal size table, lost-value donut chart, quarterly trend chart (Dollars / Bid count / Win rate), Driver Scorecard (all 7 factor groups), Two-Factor Comparison (presets, dropdowns, search, sortable table), top loss reasons, top actions.
- **Alpha Dashboard**: Deal-size tier pills (All $50K+, T1, T2), methodology modal (margin band matrix), KPI cards, top loss reasons donut chart, top win drivers bars, quote size vs. margin gap scatter plot (click any dot to inspect project details), action cards, won vs. lost averages, win rate across all deal sizes.
- **Shared features**: Project Explorer modal (filters, Wilson 95% CI, business line × bid size heatmap, CSV export), Project Detail modal (summary, flags, saved historical outlook, plain input fields, work scopes, local notes), Review Notebook (pins & notes + CSV export), Command Search (`Ctrl+K` / `⌘K`, scoped to Sigma, Alpha, metrics, cohorts, and projects), light/dark theme toggle, logout dialog, tooltips, keyboard shortcuts (`Alt+1`, `Alt+2`).
- **Optional local CSV supplements**: When running `server.py` locally, place `customer_pricing.csv` or `project_details.csv` in `data/` and refresh. `POST /pricing` and `POST /project-details` remain available locally.
