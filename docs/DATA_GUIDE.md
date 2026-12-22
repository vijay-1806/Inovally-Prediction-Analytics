# Sigma & Alpha Dashboard — Data & Metric Explanation Guide

> **Audit update:** The original interface descriptions in this guide predate the current Alpha drill-down and Insights features. For current figures, corrected field definitions, complete source traceability and validation limitations, use the [authenticity audit](AUTHENTICITY_AUDIT.md) and [detailed reconciliation](AUTHENTICITY_RECONCILIATION.md).

This guide explains **every number, chart, table, filter, label, formula, and caveat** currently displayed on the **Sigma** and **Alpha** dashboards — without requiring any ML models, Python libraries, or access to the upstream pipeline repository.

All supporting non-ML reference tables and lineage metadata live in [`docs/reference/`](reference/).

---

## 1. Where the Numbers Come From

### Locked portfolio baseline

Each Salesforce opportunity is counted **once**, using its final `Won` or `Loss` outcome (`target_stage` from raw `StageRenamed`).

| Metric | Value | Source / Formula |
|---|---:|---|
| Unique closed projects | **3,491** | `rows.length` (`opportunity_group_id` unique) |
| Won projects | **1,476** | `won == 1` |
| Lost projects | **2,015** | `won == 0` |
| Total quoted value | **$125,853,447.20** | Sum of `total_quoted_amount` (`amount`) |
| Won quoted value | **$32,484,625.70** | Sum of `amount` where `won == 1` |
| Lost quoted value | **$93,368,821.50** | Sum of `amount` where `won == 0` |
| Count win rate | **42.28%** | `1,476 / 3,491` |
| Dollar win rate (capture) | **25.81%** | `$32,484,625.70 / $125,853,447.20` |
| Average won bid | **$22,008.55** | `$32,484,625.70 / 1,476` |
| Average lost bid | **$46,336.88** | `$93,368,821.50 / 2,015` |
| Loss vs. win average ratio | **2.11×** (`+$24,328` gap) | `$46,336.88 / $22,008.55` |
| Date range (first quote date) | **2023-03-16 to 2026-12-01** | `2,959` dated, `532` undated (2023 & 2026 are partial years) |

### Deal-size tiers (`tier`)

| Tier | Definition (`total_quoted_amount`) | Projects | Won | Lost | Count Win Rate | Quoted $ | Lost $ | Share of Lost $ |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| **T1** | `$100,000+` | 306 | 52 | 254 | **16.99%** | $56,850,092.39 | $48,804,700.00 | **52.27%** |
| **T2** | `$50,000` to under `$100,000` | 440 | 124 | 316 | **28.18%** | $31,513,839.07 | $22,973,125.00 | **24.60%** |
| **T3** | Under `$50,000` | 2,745 | 1,300 | 1,445 | **47.36%** | $37,489,515.74 | $21,590,996.50 | **23.12%** |

> **Key takeaway:** T1 + T2 represent **21.4%** of bid count (**746** of 3,491) but **76.88%** of all lost dollars (**$71,777,825.00** of $93,368,821.50).

### Upstream data cleaning summary

Full step-by-step audit is in [`reference/data_quality_scorecard.md`](reference/data_quality_scorecard.md):

- **Raw CRM export:** 20,949 rows × 318 columns
- **Removed during cleaning:** 239 exact duplicates, 6 missing/non-final target rows, 15 test/dummy records, 783 join-induced duplicate workorder rows (while preserving `is_fully_canceled` and `is_change_order` flags)
- **Clean scope table:** 19,906 rows × 124 columns (11,100 Won / 8,806 Loss; 2,591 change-order rows)
- **Clean opportunity roll-up:** 3,491 unique projects × 78 columns (732 projects include at least one change order)
- **`Win_Loss Reasons.csv` join coverage:** 18,175 of 19,906 scope rows matched (**91.30%**) — 16,015 by `opportunity_id`, 2,160 by `opportunity_group_id` fallback

### Original brief vs. locked dataset snapshot

Displayed inside the Sigma `i` popover (*"Why the averages changed"*):

| Metric | Original Brief | Locked Dataset | Difference |
|---|---:|---:|---:|
| Closed bids | 3,490 | 3,491 | +1 |
| Total quoted | $129.2M | $125.85M | −$3.35M |
| Avg. lost bid | $49.7K | $46,336.88 | −$3.4K |
| Avg. won bid | $19.7K | $22,008.55 | +$2.3K |

The exact bridge explaining the snapshot difference remains **unconfirmed** because the brief's original raw extract is not in this dataset.

---

## 2. File Map Inside This Repository

| Path | What It Contains |
|---|---|
| `dist/data/dashboard_data.json` | All **3,491** project rows (`rows`, 33 fields each) plus pre-aggregated Alpha summaries (`alphaData`). |
| `dist/data/evidence/meta.json` + `0.json`–`34.json` | Per-project details (100 projects per chunk): Salesforce ID, partition, data-quality flags, 29 input field values (descriptions stored once in `meta.json`), total `scope_rows`, up to the first **30** scope/quote rows, and saved replay metadata. |
| `data/project_keys.json` | Lookup table (`opportunity_group_id`, `account_id`, `tier`, `won`, `amount`) used by local CSV-join endpoints in `server.py`. |
| `docs/reference/tier_summary.csv` | Portfolio tier breakdown (T1/T2/T3). |
| `docs/reference/verified_baseline.csv` | Reconciled portfolio baseline counts and dollars. |
| `docs/reference/baseline_reconciliation.csv` | Brief vs. locked dataset comparison table. |
| `docs/reference/top_10_loss_drivers.csv` | Top 10 statistically supported loss-dollar associations (Wilson 95% CI, Fisher exact p-value, BH FDR q-value). |
| `docs/reference/time_trends.csv` | Monthly and quarterly quoted/won/lost dollars, counts, and win rates (including undated bucket). |
| `docs/reference/factor_win_loss.csv` | Factor-by-factor win/loss metrics, CIs, and significance tests across all requested dimensions. |
| `docs/reference/customer_segments.csv` | Account-level volume, average size, and conversion segment definitions backing `row.history`. |
| `docs/reference/t1_t2_category_reasons.csv` | Normalized loss reason ranking for T1 & T2 lost bids (authoritative scope-level dollars). |
| `docs/reference/t1_t2_granular_reasons.csv` | Top 20 raw CRM `Win_Loss Reasons` strings for T1 & T2 lost bids (scope-level and proportional dollars). |
| `docs/reference/data_quality_scorecard.md` | Full cleaning funnel, column pruning summary, null counts, and leakage classifications. |
| `docs/reference/column_lineage_map.json` | Full mapping from raw Salesforce column names to cleaned `snake_case` names and descriptions. |

---

## 3. Section-by-Section Guide: Sigma Dashboard (`#sigma`)

Sigma answers: **"Why are lost bids bigger?"** (source code: `dist/sigma.js`).

### Step 1 — Wins vs. losses by deal size
- **4 KPI Cards:**
  - *Total quoted* (`$125.85M`, 3,491 closed bids) + `i` popover comparing the brief vs. locked dataset.
  - *Lost value* (`$93.37M`, 2,015 lost bids).
  - *Win rate (count)* (`42.3%`, subtitle `25.8% dollar win rate · 1,476 wins`).
  - *Loss vs. win size* (`2.11×`, `$24,328 larger on average`).
- **Average bid size bars:** Compares average won (`$22,009`, 1,476 bids) vs. average lost (`$46,337`, 2,015 bids).
- **Win rate by deal size table:** Groups `rows` by `tier` (T1, T2, T3) — sortable by Group, Total Bids, Win Rate, Avg Win / Avg Loss, and Lost Value.
- **Where lost dollars concentrate (Donut chart):** Sums `amount` of lost bids (`won == 0`) by tier (`T1`: `$48.8M`, `T2`: `$23.0M`, `T3`: `$21.6M`). Caption: *"Bids of $50K+ represent 77% of lost value"* (exact: `76.88%`).
- **Quarterly bidding trend:** Groups dated bids (`row.date`) by `YYYY Q1–Q4` (excludes the `532` undated bids). Toggle modes:
  - **Dollars:** Stacked bars of won vs. lost quoted dollars.
  - **Bid count:** Stacked bars of won vs. lost bid counts.
  - **Win rate:** Dual lines for count win rate (`wins / count`) and dollar win rate (`wonVal / (wonVal + lostVal)`).

### Step 2 — Driver Scorecard
- 7 category pills controlling the `Group by` dropdown (`explorer.js` `groupBy` logic):
  1. **Sales Team:** `sales`, `estimator`, `owner`
  2. **Price & Margin:** `gap`, `band`, `tier`, `price`, `margin`, `target`, `floor`, `base`
  3. **Labor & Crew:** `labor` is the recorded quoted labor amount, `cost` is internal labor cost from an optional external CSV, `share` is quoted labor ÷ final quote, `crew` is recorded staffing arrangement, and `expense` is total estimated expense. The source lineage calls the raw labor field estimated labor total. Confirm its definition before treating the field as internal cost.
  4. **Scope:** `scopes`, `scopeCount` *(overlapping — a project with 3 scopes counts in all 3 rows!)*
  5. **Phase & Timing:** `phase` is absent from the locked export, `days` is recorded quote-to-close duration, `prep` is elapsed time from creation to first quote, and `revisions` counts historical scope records. A closing duration requires a recorded first quote date. The 532 undated records have stored duration zero and are grouped as Not recorded.
  6. **Customer & Group:** `volume`, `customer`, `repeat`, `pricing`, `history`, `typical` *(`pricing` requires optional CSV)*
  7. **Business Line:** `line`, `type`, `structure`
- **Curated findings shown in the banner** (verified against `dashboard_data.json`):
  - Two top salespeople by lost value (`Rick Degree` `$24.87M` + `Todd Pfeilsticker` `$23.34M` = **`$48.21M`** combined — compare deal sizes before judging performance).
  - `SF New Construction` lost **`$35.72M`** (645 bids, 22.8% win rate) vs. `SF Remodeling` **`$29.05M`** (2,416 bids, 49.8% win rate).
  - Margin `>10 pp below target`: **`28.1%`** win rate (508 bids, `$32.96M` lost).
  - Bids including `Windows`: **`$73.53M`** lost across 1,696 bids (38.9% win rate; overlapping with other scopes).
  - Quoted labor `$100K+`: **`15.6%`** win rate (301 bids, `$48.80M` lost).
  - Time to close `31–60 days`: **`22.8%`** win rate (1,041 bids, `$36.95M` lost).
  - Customer volume `20+ bids`: **`48.05%`** win rate (1,638 bids) vs. `1–4 bids`: **`26.08%`** (602 bids).

### Step 3 — Two-Factor Comparison
- Combines any two dimensions simultaneously with presets, search filter, and sortable table. The presets are *Business Line + Project Size*, *Price/Margin + Quoted Labor Value*, and *Customer Group + Close Timing* when the optional internal labor cost and project phase fields are unavailable. When those fields are supplied, the corresponding presets use them directly.
- Default preset (`SF New Construction` × `T1 $100K+`): **`$20.36M`** in lost bids (152 bids, 16.4% win rate).
- Optional fields (`cost`, `phase`, `pricing`) show a fallback button switching to `labor`, `days`, or `volume` when no supplemental CSV is loaded.

### Step 4 — Why do we lose, and how can we win larger deals?
- **Top 3 reasons we lose (project-level, ALL tiers T1+T2+T3):**
  - Sums the **entire project's `amount`** whenever a lost bid has at least one matching tag in `row.lossReasons`. A single lost bid can count in more than one bar — **do not add the bars together**.
  - *Stalled / No Decision* (`On hold without explanation`, `No decision after 60 days`): **768** lost bids, **`$36,939,630`** (`$36.9M`).
  - *Price / Over Budget* (`Price above competitors`, `Over the owner’s budget`): **438** lost bids, **`$28,919,739`** (`$28.9M`).
  - *Regular subcontractor or in-house crew*: **210** lost bids, **`$10,323,625`** (`$10.3M`).
- **Top 3 actions:** Recommended commercial actions based on those findings (qualify `$50K+` bids early, offer tiered scope options, fast-track repeat customers).

---

## 4. Section-by-Section Guide: Alpha Dashboard (`#alpha`)

Alpha answers: **"Why do we lose large projects, and what wins them?"** (source code: `dist/alpha.js`).

### Tier filter pills
- **All $50K+ bids (`both`):** 176 won, 570 lost (746 total, **23.6%** win rate, **`$71,777,825`** lost)
- **$100K+ (`T1`):** 52 won, 254 lost (306 total, **17.0%** win rate, **`$48,804,700`** lost)
- **$50K–$100K (`T2`):** 124 won, 316 lost (440 total, **28.2%** win rate, **`$22,973,125`** lost)

### Top loss reasons (Donut chart)
- Uses **authoritative scope-level lost dollars** (`reference/t1_t2_category_reasons.csv`), keeping only the **top 5** categories for the selected tier.
- Across all $50K+ lost projects, **2,220 authoritative scope rows** across 570 lost bids reconcile **to the exact dollar** (`$71,777,825`).
- Why totals differ from Sigma Step 4:
  1. Alpha covers **only T1 & T2** (excludes T3).
  2. Alpha aggregates **scope-level dollars** by reason (one scope = one dollar share), whereas Sigma Step 4 aggregates **whole-project dollars** per grouped reason tag across all tiers.
  3. Alpha lists separate categories (`On hold` vs `No decision 60d`; `Price` vs `Over budget`).

| Tier | #1 Loss Reason | #2 | #3 | #4 | #5 |
|---|---|---|---|---|---|
| **All $50K+** | On hold ($18.03M, 152 opps) | Price above competitors ($15.72M, 99) | No decision >60d ($9.37M, 87) | No reason recorded ($8.20M, 71) | Over owner's budget ($7.93M, 75) |
| **T1 ($100K+)** | Price above competitors ($12.35M, 51) | On hold ($11.18M, 59) | No reason recorded ($6.14M, 33) | No decision >60d ($5.68M, 35) | Another GC won ($5.01M, 29) |
| **T2 ($50K–$100K)** | On hold ($6.85M, 93) | No decision >60d ($3.68M, 52) | Price above competitors ($3.37M, 48) | Over owner's budget ($3.00M, 45) | Regular sub / in-house ($2.28M, 35) |

### Top win drivers (Mini-bars)
- Counts **won projects** flagged with each win reason (non-exclusive; one win can carry multiple tags):
  - **All $50K+ (176 wins):** Quality or experience `110` (62.5%), Schedule fit `71` (40.3%), Only bidder `51` (29.0%), Lowest bid `14` (8.0%).
  - **T1 (52 wins):** Quality `39` (75.0%), Schedule `18` (34.6%), Only bidder `16` (30.8%), Lowest bid `4` (7.7%).
  - **T2 (124 wins):** Quality `71` (57.3%), Schedule `53` (42.7%), Only bidder `35` (28.2%), Lowest bid `10` (8.1%).

### Quote size vs. margin gap scatter plot
- X-axis: `total_quoted_amount` (log scale, excluding `$0` bids).
- Y-axis: `margin_vs_target_pct` in percentage points (clamped visually to `[−45, +40]` pp; dashed horizontal line at `0 pp` = at target margin). Excludes bids with missing target margin (`2` bids in T2, `0` in T1).
- Clicking any dot opens that project's **Project Detail modal**.

### Won vs. lost averages table

| Measure | All $50K+ (Won / Lost) | T1 (Won / Lost) | T2 (Won / Lost) |
|---|---:|---:|---:|
| Quoted amount | $94,239 / $125,926 | $154,719 / $192,144 | $68,877 / $72,700 |
| Quoted margin | 33.9% / 32.8% | 34.0% / 33.0% | 33.8% / 32.6% |
| Points below target (`-gap`) | 6.3 pp / 7.7 pp | 6.1 pp / 7.9 pp | 6.3 pp / 7.5 pp |
| Scopes per bid | 4.4 / 3.9 | 4.7 / 4.0 | 4.2 / 3.8 |

*(Missing target margin counts: `2` in `both`, `0` in `T1`, `2` in `T2`, `318` in `T3` — `320` total.)*

### View methodology modal (Margin Guardrail Band Matrix)
Displays count win rate and dollar win rate for `T1`, `T2`, and `T3` × `Above Target`, `Floor to Target`, `Below Floor`, and `Missing` (unavailable target margin). Counts match `alphaData.margins`.

### Win rate across all deal sizes
Dual bars per tier (`T1`, `T2`, `T3`): **Bids won %** (count win rate) vs. **Dollars won %** (dollar capture rate).

---

## 5. Project Explorer, Detail Modal & Review Notebook (`dist/workspace.js`)

- **Explore projects / Filter large bids:** Client-side filtering over all 3,491 `rows` by search text (name, customer, salesperson, business line), business line, tier, and outcome. Shows project count, win rate vs. portfolio delta, lost quote value, and **Wilson 95% confidence interval** (`z = 1.95996`). Includes a business line × bid size heatmap and filtered CSV export.
- **Project Detail modal:** Lazy-loads `./data/evidence/<chunk>.json` (100 projects/chunk) + `meta.json` and displays:
  - Base quote vs. final quoted amount (difference = change orders / revisions)
  - Dataset partition (`Training` / `Evaluation`), first quote date, and data-quality flags
  - Key project fields and descriptions
  - Work scopes & quotes table (up to the **first 30** rows; see caveat below)
  - Personal browser notes (saved only in `localStorage`)
- **Review Notebook:** Pinned projects + personal browser notes + CSV export (`localStorage` only; never modifies repo data).

---

## 6. Data Dictionary — `rows` (33 Fields per Project)

Every project in `dist/data/dashboard_data.json` → `rows`:

| JSON Key | Source Column | Raw CRM Column | Group | Meaning / Formula |
|---|---|---|---|---|
| `name` | `parent_opportunity_name` | `ParentOppName` | identifier | Project name (falls back to `opportunity_group_id` if blank). |
| `tier` | `project_tier` | derived from `total_quoted_amount` | pre-bid | `T1` ($100K+), `T2` ($50K–<$100K), `T3` (<$50K). |
| `line` | `business_line` | `Solid_LLC_Business_Line__c` | pre-bid | 8 values: `SF`/`MF`/`COM`/`IND` × `Remodeling`/`New Construction`. |
| `sales` | `salesperson_name` | `SalesPersonMerged` | pre-bid | Assigned salesperson (`Unassigned` if blank). |
| `estimator` | `estimator_name` | `EstimatorMerged` | pre-bid | Assigned estimator (`Unassigned` if blank). |
| `owner` | `opportunity_owner_name` | `Owner.Name` | pre-bid | Salesforce Opportunity owner. |
| `customer` | `account_name` | `Account.Name` | identifier | General contractor / customer account name. |
| `history` | derived | `customer_segments.csv` | rollup | Account conversion vs. portfolio: `Higher win rate`, `Lower win rate`, `No clear difference`, `Fewer than 10 bids`. |
| `customerBids` | derived | `account_id` count | rollup | Total bids for this account across **all 3,491** projects. |
| `customerAverage` | derived | `account_id` mean | rollup | Mean `total_quoted_amount` for this account across **all 3,491** projects. |
| `type` | `project_type` | `Solid_LLC_Project_Type__c` | pre-bid | Detailed construction type (`735` missing). |
| `crew` | `resource_type_final` | `Final_RT` | pre-bid | `W2` (Employees), `1099` (Contractors), `Both` (Mixed crew); `307` missing. |
| `structure` | `record_type_name` | `Recordtype_Name` | pre-bid | `FB` (Fixed bid) or `HB` (Hourly bid). **See anomaly below (1 row).** |
| `revisions` | `quote_revision_count` | derived | historical | Count of historical clean scope rows, including revisions. |
| `scopeCount` | `distinct_scope_count` | `nunique(scope_name)` | pre-bid | Distinct trade scopes on the project. |
| `target` | `weighted_target_margin_pct` | pricebook target margin | pre-bid | Dollar-weighted target gross margin % (`320` missing). |
| `floor` | `weighted_floor_margin_pct` | pricebook floor margin | pre-bid | Dollar-weighted minimum (floor) gross margin %. |
| `band` | `margin_guardrail_band` | derived | pre-bid | `Above Target`, `Floor to Target`, `Below Floor` (`320` missing). |
| `prep` | `days_created_to_quote` | `QuoteDatenew - CreatedDate` | pre-bid | Days from opportunity creation to first quote (`532` missing). |
| `lossReasons` | derived | `reason_*` flags | post-outcome | Empty `[]` for wins; list of reason labels for lost bids (`445` logged as `No reason recorded`). |
| `season` | `quote_season` | derived from `first_quote_date` | pre-bid | Minnesota seasons: `Winter` (Nov–Mar), `Spring` (Apr–May), `Summer` (Jun–Aug), `Fall` (Sep–Oct), `Undated` (`532`). |
| `won` | `is_won` | `StageRenamed == 'Won'` | target | `1` = Won, `0` = Lost. |
| `amount` | `total_quoted_amount` | sum of authoritative scopes | rollup | Non-double-counted total quoted dollars (includes change orders on 732 projects). |
| `base` | `base_bid_quoted_amount` | sum where `is_change_order == False` | pre-bid | Base bid quoted dollars excluding change orders. |
| `date` | `first_quote_date` | `min(quote_date)` | pre-bid | Earliest quote issue date (ISO-8601; `532` missing). |
| `scopes` | derived | `scope_name` list | pre-bid | Distinct trade scope names on the project (`305` empty). |
| `labor` | `total_labor_amount` | sum of `labor_total` | rollup | **Quoted labor value billed to customer — NOT internal labor cost** (see caveat below). |
| `expense` | `total_estimated_expense` | sum of `estimated_expense` | rollup | Total estimated pre-bid expense (not labor-only cost). |
| `days` | `turnaround_quote_to_close_days` | `TurnaroundDateQuoteAndCloseDate` | post-outcome | Days elapsed from quote date to close date. |
| `gap` | `margin_vs_target_pct` | `margin - target` | pre-bid | Percentage points above (+) or below (−) target margin (`320` missing). |
| `margin` | `weighted_quoted_margin_pct` | quote-weighted `quoted_margin_pct` | pre-bid | Dollar-weighted quoted gross margin %. |
| `test` | derived | split flag | metadata | `true` = held-out evaluation split; `false` = training split. |
| `chance` | pre-saved field | — | metadata | Pre-saved historical score kept only for schema compatibility; omit from non-model explanations. |

### Binning rules used in Sigma tables (`dist/explorer.js`)
- **Size bands (`price`, `base`, `labor`, `expense`, `typical`):** `$0`, `Under $10K`, `$10K to under $25K`, `$25K to under $50K`, `$50K to under $100K`, `$100K+`
- **Margin bands (`margin`, `target`, `floor`):** `20% or less`, `Over 20% to 30%`, `Over 30% to 40%`, `Over 40%`
- **Margin gap (`gap`):** `At or above target` (`>= 0`), `Up to 5 points below` (`[-5, 0)`), `Over 5 to 10 points below` (`[-10, -5)`), `Over 10 points below` (`< -10`)
- **Timing (`prep`, `days`):** `Dates out of order` (`< 0`), `Same day` (`0`), `1–7 days`, `8–30 days`, `31–60 days`, `61–90 days`, `Over 90 days`
- **Labor share (`labor / amount`):** `Under 50%`, `50% to under 75%`, `75% to under 100%`, `100%`, `Above 100% · check quote` (zero-dollar quotes = `Not recorded`)
- **Customer bid count (`volume`):** `1–4 bids`, `5–19 bids`, `20+ bids`
- **Historical scope records (`revisions`):** recorded clean scope-row count, including revisions, with `5 or more` grouped together

---

## 7. Known Data Caveats & Anomalies (Important When Presenting)

1. **`total_labor_amount` is quoted price, NOT internal labor cost.** Note that the raw upstream lineage file briefly describes it as "estimated labor cost", while the verified analysis reports confirm the export has **no labor-cost-only field**. Always refer to it as *"quoted labor value"*, and `total_estimated_expense` as *"total estimated expense"*.
2. **Retrospective associations, not causal proof.** Employee, customer, scope, and margin comparisons are not adjusted for project size or opportunity mix.
3. **Overlapping scopes & loss reasons cannot be added.** A project with multiple scopes appears in each scope's row on Sigma, and a lost bid with multiple reasons appears in each matching bar in Sigma Step 4.
4. **Historical rollup / post-outcome fields.** `amount`, `labor`, `expense`, `revisions`, and `customerBids`/`customerAverage` reflect the locked project roll-up across all closed bids (732 projects contain change orders). `days` (`turnaround_quote_to_close_days`) and `lossReasons` are strictly **post-outcome** fields.
5. **Zero-dollar quotes (`306` projects).** Retained in bid counts and count win rates; contribute `$0` to dollar metrics and have no labor share.
6. **Missing values in the locked dataset:** `type` (`735`), `date` / `prep` / `season=Undated` (`532`), `lossReasons=No reason recorded` among lost bids (`445`), `target` / `gap` / `band` (`320`), `crew` (`307`), `scopes` (`305`).
7. **Bid structure.** The authenticity audit corrected the corrupted `West Residence` label to `FB`. The audited bundle contains 3,246 fixed-bid and 245 hourly-bid records.
8. **Scope preview cap in Project Detail modal.** **33 projects** have more than 30 scope rows (`scope_rows > 30`); `dist/data/evidence/*.json` keeps the total `scope_rows` count and displays the first **30** rows.
9. **Optional CRM fields not in the locked dataset.** Project `phase`, internal `labor_cost`, and `Customer Pricing Level (Green / Yellow / Red)` are absent from the locked exports. They show as `Not recorded` unless supplied via local CSV files when running `server.py`.
10. **Partial years in quarterly trends.** `2023` starts `2023-03-16` and `2026` runs through `2026-12-01`.
11. **Winter quote season ≠ causal weather effect.** Winter is defined as Nov–Mar by `first_quote_date`. In T1/T2 specifically, winter quotes did not show a statistically significant penalty (`24.84%` vs `22.55%` non-winter, chi-square `p = 0.525`).
12. **Pre-saved `chance` / `prediction` values.** Both `row.chance` and `evidence.prediction` are static historical outputs bundled for UI compatibility. No ML models or training dependencies are included in this repo, and explanations of the business data should focus on the recorded Salesforce facts above.
