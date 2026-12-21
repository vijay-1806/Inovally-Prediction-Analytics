# Solid. Win/Loss Analytics — Authenticity audit

## Executive determination

The locked company-provided exports available in the sibling project directory were rebuilt in a temporary directory using the existing cleaning, reason-join and opportunity-rollup pipeline. The recreated scope and opportunity data match the saved scope and opportunity masters in **2,740,642 fields** (numeric tolerance 1e-8 absolute or 1e-10 relative). All quoted amounts and counts reconcile without adjustment to a target total.

The original main dashboard snapshot contained **two corrupted textual fields**, one corresponding stale historical replay probability, and deliberately truncated historical scope lists. The audit also found misleading wording, static display summaries, and mixed model-evaluation contexts. These have been corrected in the bundled project evidence and UI. Authentic CRM tags are preserved, including contradictory and missing-reason tags, so record-quality problems remain visible.

This is an audit of the available local Salesforce export and the checked-out application's active bindings. It establishes reproducibility from the supplied files and saved model artifacts. It does not independently establish the authenticity or completeness of Salesforce itself, freshness beyond the supplied export, provenance of an earlier unprovided CRM snapshot, or prospective prediction accuracy. An active browser was unavailable; the final rendered remote deployment and actual mouse/keyboard events could not be inspected. Local UI markup, data calculations and exposed route bindings were checked programmatically. Optional pricing, labor-cost and phase supplements are absent in the audited snapshot. Future locally supplied supplements require their own provenance review.

## Audit sources and traceability

[Complete source inventory and metric reconciliation](AUTHENTICITY_RECONCILIATION.md) records exact paths relative to the parent Data Science directory, file shapes, filesystem modification times, hashes, rules and status. Source timestamps are file metadata, not verified Salesforce update times.

| Layer | Source file | Shape / role |
|---|---|---|
| Company-provided CRM export | `../Dataset/WLRatio_Final_Deferred_CS_2026-12-10.csv` | 20,949 rows × 318 columns |
| Company-provided reason export | `../Dataset/Win_Loss Reasons.csv` | 10,562 rows × 15 columns |
| Rebuilt and saved scope master | `../solid_llc_pipeline/outputs/solid_llc_master_scope.csv` | 19,906 × 124 |
| Rebuilt and saved opportunity master | `../solid_llc_pipeline/outputs/solid_llc_master_opportunity.csv` | 3,491 × 78 |
| Historical modeling alias | `../solid_llc_pipeline/outputs/solid_llc_master.csv` | 3,491 × 78; two corrupted text values compared with the independently rebuilt opportunity master |
| Data audit metadata | `../solid_llc_pipeline/outputs/data_quality_scorecard.csv`, `data_quality_scorecard.md`, `column_lineage_map.json` | Raw-field pruning, null counts, join coverage and feature timing |
| Historical model results | `../solid_llc_pipeline/solid_llc_pricing_root_cause_analysis/outputs/model_comparison.csv`, `model_comparison_100.csv` | Historical comparison metrics |
| Independent saved diagnostic predictions | `../solid_llc_pipeline/outputs/local_pre_bid_100_review_20261219/all_model_predictions.csv` | 100 projects per evaluated model |
| Selected model evaluation | `../solid_llc_pipeline/outputs/databricks_balanced_reproduction_20261219/predictions.csv`, `all_comparisons.csv`, `protocol.json` | Exact 699 case predictions and 100 case subset |
| Selected scorer | `../solid_llc_pipeline/dashboard/bid_model.json`, `outputs/databricks_balanced_reproduction_20261219/LightGBM_unbalanced.pkl` | Saved threshold, feature contract and fingerprint-verified model |
| Separate revision-count diagnostic | `../reports/databricks-audit/all_experiments.csv` | Evaluation including later revision information |
| Website bundle | `dist/data/dashboard_data.json`, `data/project_keys.json`, `dist/data/evidence/*.json` | Audited project records, reason attribution, audit/model metadata, and per-project scope/model evidence |
| Optional local supplements | `dist/data/supplements.json` | Empty in this snapshot |

The original exports remain outside the deployment directory. They were not modified. The clean standalone dashboard bundle is a reproducible derivative of those files. The raw-to-master build deduplicates eligible scope dollar rows; the reason lists retain each recorded reason so overlapping reason exposure can be distinguished from unique quote value.

## Reconciliation of principal business metrics

| Tab | Metric | Shown and authentic value after correction | Status | Exact source and rule |
|---|---|---:|---|---|
| Portfolio | Closed opportunities | 3,491 | Match | Rebuilt opportunity master, one group ID per project |
| Portfolio | Clean scope rows | 19,906 | Match | Rebuilt scope master, after cleaning |
| Portfolio | Won / lost | 1,476 / 2,015 | Match | Opportunity final recorded outcome |
| Portfolio | Total quoted | $125,853,447.20 | Match | Authoritative scope quotes summed per opportunity |
| Portfolio | Won quoted | $32,484,625.70 | Match | Sum of final quotes for wins |
| Portfolio | Lost quoted | $93,368,821.50 | Match | Sum of final quotes for losses |
| Portfolio | Project win rate | 42.28014895% | Match | 1,476 ÷ 3,491 |
| Portfolio | Dollar win rate | 25.81147074% | Match | Won quoted dollars ÷ total quoted dollars |
| Alpha | All $50K+ | 746 bids; 176 won, 570 lost; $71,777,825 lost | Match | T1 + T2 opportunities |
| Alpha | T1 | 306 bids; 52 won, 254 lost; $48,804,700 lost | Match | Final quote ≥ $100,000 |
| Alpha | T2 | 440 bids; 124 won, 316 lost; $22,973,125 lost | Match | $50,000 ≤ final quote < $100,000 |
| Alpha | Quality or experience | 110 of 176 won | Match | Normalized outcome reason flag; project counted once |
| Alpha | Competitor pricing | 99 projects; $15,724,950 attributed | Match | Authoritative scope price category flag; scope counted once |
| Alpha | Hold without explanation | 152 projects; $18,027,150 attributed | Match | Authoritative scope recorded hold reason |
| Alpha | Scatter coverage | 744 of 746; 2 missing target gap | Match | One positive quote with recorded margin gap per point |
| Insights | Highest T1 loss rate | 83.0% | Match | 254 ÷ 306 |
| Insights | Missing-reason lost projects | 445; $10,317,744 whole-project quoted value | Match | Lost projects with missing-reason flag |
| Insights | Incomplete retained fields | 33 of 80; 22 at least 20% blank | Match | Raw-source quality scorecard |
| Insights | Excluded fields | 27 opportunity; 56 scope | Match | Separate post-outcome lineage groups |
| Insights | Selected model | 506/699 = 72.3891%; 79/100 diagnostic | Match | Saved LightGBM_unbalanced case predictions at 0.48 |
| Insights | Earlier models | 73.96% on 699; 76/100 | Match | Saved historical comparison and individual diagnostic predictions |

## Exceptions identified and fix plan executed

| Tab / component | Originally shown or stored | Authentic value / rule | Original status | Action implemented |
|---|---|---|---|---|
| Sigma, shared project detail | Corrupted bid structure containing a URL fragment (row 10) | Fixed bid, source record type FB | Mismatch | Replaced bundled value and evidence field with raw-rebuilt value |
| Sigma, shared project detail | Corrupted customer name containing an inserted text fragment (row 16) | Matching account name in raw-rebuilt opportunity master | Mismatch | Replaced bundled customer and evidence value |
| Historical model replay | Row 10 training replay probability 0.9982731198620166 | 0.9887141812509744 using the fingerprint-verified selected model and repaired source record | Mismatch | Replayed model from authentic reconstructed features; corrected stored probability and outcome |
| Insights model headline | 73–79% combined range described across different evaluations | Current selected model: 506/699 and 79/100; earlier model comparisons 73.96%, 76/100; separate later-revision experiment 79/100 | Format issue | Explicitly identified selected, historical and later-revision model outcomes separately |
| Shared evidence | 19,620 of the 19,906 scope rows stored, with 33 project scope tables limited to the first 30 | All 19,906 historical scope rows | Missing | Included every source scope row; disclosed revisions and dollar overlap |
| Shared, Sigma | Previous brief's 3,490 projects / $129.2M comparison | Earlier source records unavailable; 3,491 / $125,853,447.20 independently reproduced | Unverified | Removed unaudited numerical comparison from active UI; documented source limitation |
| Alpha hero, Sigma/shared | “Missed revenue” / “missed value” | Lost final quoted value is exposure to unsuccessful bids | Format issue | Reworded to lost quoted value |
| Alpha/Sigma quote version metric | “Quote revisions” / “Quote versions” | Pipeline counts all clean historical scope rows per project, including revisions | Format issue | Renamed to historical scope records and explained source rule |
| Quote-to-close timing | “Days from first quote to decision” | Pipeline takes maximum recorded quote-to-close field across primary authoritative rows | Format issue | Clarified timing measure in Alpha/Sigma/Insights |
| Base quote | “Original quote amount” | Authoritative non-change-order bid amount; immutable initial quote snapshot absent | Format issue | Corrected label and definition |
| Alpha donut | Recorded-reason slices and percentage shares | Arc denominator is sum of overlapping reason dollar amounts; percent denominator is actual lost value | Format issue | Explicit denominator and overlap disclosure |
| Alpha reason highlights | Grouped price shown only when leading; combined schedule not shown as an individual drill target | Both deduplicated grouped categories exist in the source | Missing | Added combined competitor-price and schedule drill targets |
| Alpha tier labels | $50K–$100K | $50K to strictly under $100K | Format issue | Clarified the boundary |
| Sigma/KPIs, Alpha insights, search | Static numeric summaries that matched this snapshot | Calculations from bundled authenticated records and reason summary | Stale-value risk | Replaced active summary literals with calculations |
| Insights audit details | Static audit numbers that matched the saved scorecard | Raw-replay-derived scorecard counts; 18,175 matches distinct from 18,171 populated reason flags | Format issue / stale-value risk | Bundled verified audit metadata and clarified the join distinction |
| Shared monetary tables | Rounded to whole dollars without consistent cents | Preserve source cents where present, explicitly round compact display values | Format issue | Unified exact dollar display and null rate representation |
| Sigma scope group labels | “Scope of work” could be confused with authoritative distinct scope count | Historical recorded names can include older revisions; six projects contain more historical names than authoritative distinct count | Format issue | Clarified scope membership and count distinction |
| Sigma tracked reason panel | “Top 3” implied exhaustive ranking | Three explicitly selected tracked reason groups | Format issue | Relabelled panel |
| Dashboard status | “Live” implied current Salesforce connection | Loaded historical locked dataset | Format issue | Changed status to “Locked snapshot” and clarified footer |
| Bundled data | Unused earlier-model probability on all project rows | Historical evidence uses the explicitly selected, verified model | Unverified unused value | Removed unused probability; retained and reconciled selected-model replays |
| Optional supplemental inputs | Cached session values could outlive source file availability | Current server-provided, ID-validated optional export if present | Stale-value risk | Removed stale session-storage fallback for active factor data |

No synthetic commercial entries were found in the reproduced core dataset or corrected bundle. The two corrupted text values originated in the later modeling alias of the master, rather than the rebuilt raw-source opportunity master. Their corrections are documented in the upstream experiment protocol and now independently reproduced.

The alpha raw reason snapshot was independently reconstructed from all 746 eligible opportunities, verified against every prior reason mapping, and moved from JavaScript literals into the authenticated data bundle. The grouped competitor-price amount retains unique authoritative scope attribution rather than summing overlapping price thresholds. The existing normalized reason summaries and margin band matrix reconciled to the raw-source calculations. A lost project can have positive reason tags and a won project may have loss-style tags; these are source data-quality findings, not fabricated categories. Broad business recommendations are proposed checks, not source-observed proof of causal effects.

## Verification coverage and reproducibility

**Final result:** 377 source-reconciliation checks matched, with no unresolved numerical mismatches in those checks. The separate Sigma factor audit also matched all 58,580 grouped rows. After restarting the local server, 47 served module/data assets and the /data endpoint were byte-for-byte identical to the audited local files.

- Raw rebuild: every field of the 19,906 × 124 scope master and 3,491 × 78 opportunity master matched the saved originals.
- Portfolio: every project key, displayed financial and outcome field, classification, customer history segment and scope membership reconciled. Rates use original numerators and denominators; precision is applied only for presentation.
- Alpha: all three filters, 102 individual reason/outcome/tier combinations, aggregated reason values, normalized win drivers, averages, margin-band cells, 744 unique eligible points and exact drill-down membership. The combined view plus both tier views contain 1,488 point appearances.
- Project Explorer: all 3,491 project records, all model input fields and flags, all 19,906 scope rows, and 3,491 historical selected-model probabilities independently replayed. Evaluation case probabilities match the original saved predictions. The training probabilities are historical replay, not independent test predictions.
- Sigma: 34 dimensions across 3,491 projects; 595 one/two-factor combinations and 58,580 group rows independently compared in Python using integer-cent won/lost sums, project counts, and wins. All first-quote quarterly series also reconcile. Optional fields without a supplied export are shown as missing.
- Insights: audit and lineage counts, source-based structural segments, missing-field counts and saved model evaluations reconciled. Proposed actions and the three documented absent external fields are distinguished from measured company outcomes.
- Frontend: generated route markup, drill-down membership and CSV rows and per-project scatter labels tested in Node. No live browser was available for pixel inspection or real pointer events. Public GitHub Pages deployment was not fetched or modified during this local audit.

Re-run the source audit with the sibling environment that contains the existing pipeline dependencies:

```bash
PYTHONDONTWRITEBYTECODE=1 ../venv/bin/python scripts/audit_authenticity.py --rebuild
node --experimental-default-type=module scripts/audit_ui.mjs > /tmp/solid-ui-audit.json
python scripts/audit_sigma_groups.py /tmp/solid-ui-audit.json
```

The source audit uses a temporary raw-rebuild output directory and writes the detailed Markdown reconciliation. It does not write to the supplied upstream master datasets.
