# Sigma & Alpha Dashboard (Inovally Prediction Analytics)

Standalone copy of the **Sigma Dashboard** and **Alpha Dashboard**.
Hosted on **GitHub Pages** and runnable locally with Python's standard library (zero extra packages).

- **Live site:** https://vijay-1806.github.io/Inovally-Prediction-Analytics/

## GitHub Pages

Deployed automatically from `./dist` via [`.github/workflows/pages.yml`](.github/workflows/pages.yml) on every push to `main`.

- All asset and data fetches use relative paths (`./style.css`, `./app.js`, `./assets/...`, `./data/...`), so the site works cleanly under the repository subpath.
- Project detail modals lazy-load chunked JSON files from `./data/evidence/` (100 projects per chunk).

## Run locally

```bash
python3 server.py
```

Open **http://localhost:8766/** (pass a custom port as `python3 server.py 9000` or `PORT=9000`).

## Data & metric documentation

- **[`docs/DATA_GUIDE.md`](docs/DATA_GUIDE.md)** — complete plain-language guide to every KPI, chart, table, formula, binning rule, data-cleaning step, and caveat shown on Sigma and Alpha (no ML models or extra dependencies required).
- **[`docs/reference/`](docs/reference/)** — supporting non-ML reference CSVs, `data_quality_scorecard.md`, and `column_lineage_map.json`.

## Included

- **Sigma Dashboard**: KPI cards, snapshot popover, average bid size bars, win rate by deal size table, lost-value donut chart, quarterly trend chart (Dollars / Bid count / Win rate), Driver Scorecard (all 7 factor groups), Two-Factor Comparison (presets, dropdowns, search, sortable table), top loss reasons, top actions.
- **Alpha Dashboard**: Deal-size tier pills (All $50K+, T1, T2), methodology modal (margin band matrix), KPI cards, top loss reasons donut chart, top win drivers bars, quote size vs. margin gap scatter plot (click any dot to inspect project details), action cards, won vs. lost averages, win rate across all deal sizes.
- **Shared features**: Project Explorer modal (filters, Wilson 95% CI, business line × bid size heatmap, CSV export), Project Detail modal (summary, flags, saved historical outlook, plain input fields, work scopes, local notes), Review Notebook (pins & notes + CSV export), Command Search (`Ctrl+K` / `⌘K`, scoped to Sigma, Alpha, metrics, cohorts, and projects), light/dark theme toggle, logout dialog, tooltips, keyboard shortcuts (`Alt+1`, `Alt+2`).
- **Optional local CSV supplements**: When running `server.py` locally, place `customer_pricing.csv` or `project_details.csv` in `data/` and refresh. `POST /pricing` and `POST /project-details` remain available locally.
