# Solid LLC authenticity reconciliation

Rebuilt source directory: raw export replay (3,491 opportunities, 19,906 scope rows). Numerical tolerance: 1e-8 absolute / 1e-10 relative. Percentages are checked before presentation rounding. Source file timestamps are filesystem metadata, not Salesforce refresh dates.

## Source inventory

| Source | Rows / columns | Modified (UTC) | SHA-256 |
|---|---:|---|---|
| `Dataset/WLRatio_Final_Deferred_CS_2026-12-10.csv` | 20,949 × 318 | 2026-12-18T06:36:19+00:00 | `4a199734a543ca49ef572c378fd3f59a01e17712ba3dcdb1571a5fa154d36e70` |
| `Dataset/Win_Loss Reasons.csv` | 10,562 × 15 | 2026-12-18T06:36:19+00:00 | `a5d012cfa2ae53501b66ae52581d78b811c5b1131066ed49d66222cf9ed4b443` |
| `solid_llc_pipeline/outputs/solid_llc_master_scope.csv` | 19,906 × 124 | 2026-12-18T07:34:18+00:00 | `b261ff695e8b5119c03e7a20ec90c11f6463e262d3d0405a165cd04bdfe8602e` |
| `solid_llc_pipeline/outputs/solid_llc_master_opportunity.csv` | 3,491 × 78 | 2026-12-18T07:34:18+00:00 | `9f9246cdc0e9ff399305ee16e3118aca1b2c9e3a5c364427208ff4486867a0fb` |
| `solid_llc_pipeline/outputs/solid_llc_master.csv` | 3,491 × 78 | 2026-12-20T12:17:40+00:00 | `bd4321f9c90677b96ccaa648658f32a68c59c37009d7e542e447e7fa5dea48ba` |
| `solid_llc_pipeline/outputs/data_quality_scorecard.csv` | 362 × 9 | 2026-12-18T05:53:10+00:00 | `4dc409af122dc5f1d1e551fecbefcce7a1253491ee62e6e49b9956407507ad00` |
| `solid_llc_pipeline/outputs/data_quality_scorecard.md` | — | 2026-12-18T07:34:18+00:00 | `bf65a45240788d6d1e42a184f82cf57a44b729f4e0e515432871c8c14c86ae28` |
| `solid_llc_pipeline/outputs/column_lineage_map.json` | 6 top-level keys | 2026-12-18T07:34:18+00:00 | `e6dc4bf397c4f13a7e4c3872822d6b4880954ea7e73c528bb5567fec0f21fa65` |
| `solid_llc_pipeline/outputs/solid_llc_pre_bid_test.csv` | 699 × 37 | 2026-12-19T04:51:16+00:00 | `1df0890b19d2f65f6e1b44c3c444faef981de867e96b407d5e2ecaedb52491a6` |
| `solid_llc_pipeline/outputs/solid_llc_pre_bid_manifest.json` | 15 top-level keys | 2026-12-19T04:51:17+00:00 | `ec0517ec5a4c4bd570fa14017ce4b895a796ab346bf52a51e9ade4ac3fc02aee` |
| `solid_llc_pipeline/solid_llc_pricing_root_cause_analysis/outputs/model_comparison.csv` | 23 × 17 | 2026-12-19T05:00:17+00:00 | `906339cb7453ed160d2aa97961157ccdd4e9c6d594da592bb3b6d2f5ed119471` |
| `solid_llc_pipeline/solid_llc_pricing_root_cause_analysis/outputs/model_comparison_100.csv` | 23 × 12 | 2026-12-19T05:00:17+00:00 | `5d2413597c5a1d0229f65b8c4495c083d4b80921b4ec17950f8e2ba21a8daec7` |
| `solid_llc_pipeline/outputs/local_pre_bid_100_review_20261219/all_model_predictions.csv` | 2,300 × 6 | 2026-12-19T05:58:02+00:00 | `8186b7ba5526625349e26e89fec45e15bba30476a57ed220a630b3b1728f4d6c` |
| `solid_llc_pipeline/outputs/databricks_balanced_reproduction_20261219/predictions.csv` | 9,786 × 8 | 2026-12-20T12:17:40+00:00 | `1b6a07d6b19831fdde8ba44371b618dc54e0284d12ebb451f13576a57958b8ba` |
| `solid_llc_pipeline/outputs/databricks_balanced_reproduction_20261219/all_comparisons.csv` | 56 × 19 | 2026-12-20T12:17:40+00:00 | `33b041e1e9dfb5ac6268d6a03f44a7bff8a531b6c8f2d6ebcf3d54db27125319` |
| `solid_llc_pipeline/outputs/databricks_balanced_reproduction_20261219/protocol.json` | 28 top-level keys | 2026-12-20T12:17:40+00:00 | `3e16c70b10085ea59ceeef1098572a6572b880d1a8cf0a2b79b0e12dc2616150` |
| `reports/databricks-audit/all_experiments.csv` | 16 × 6 | 2026-12-18T19:15:52+00:00 | `0f4603fd79e1264c3741ece0e6214a9dd503f1454ac7176daddff039b7bf04bc` |
| `solid_llc_pipeline/dashboard/bid_model.json` | 7 top-level keys | 2026-12-20T13:15:19+00:00 | `01741ee8d67dabe44a99ae093c0a0b818decfbbab6f1a5eb425bc5bb1ab10ffa` |
| `solid_llc_pipeline/outputs/databricks_balanced_reproduction_20261219/LightGBM_unbalanced.pkl` | — | 2026-12-20T12:17:40+00:00 | `9723eac46ebda9388df4e0f671c1069d7bb6c4633de0aac0e0d94631396823d4` |
| `sigma_alpha_dashboard/dist/data/dashboard_data.json` | 3,491 records | 2026-12-21T18:17:28+00:00 | `6687d6b7157839b86058c38ff89bdc8763b77d8411817469f438e8b490801345` |
| `sigma_alpha_dashboard/data/project_keys.json` | 3,491 records | 2026-12-21T09:11:11+00:00 | `05d9d6824b6d4a1a12cc17e09ade29ede1998a0cf0c6afc953d0afec7ee3c709` |
| `sigma_alpha_dashboard/dist/data/supplements.json` | 0 top-level keys | 2026-12-21T09:27:29+00:00 | `44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a` |
| `sigma_alpha_dashboard/docs/reference/baseline_reconciliation.csv` | 8 × 4 | 2026-12-21T10:33:34+00:00 | `1080f15510e6f21d979dcd91e047a0ef2653959e5074b81ceaa7482bb555de52` |
| `sigma_alpha_dashboard/docs/reference/column_lineage_map.json` | 6 top-level keys | 2026-12-21T10:33:34+00:00 | `e6dc4bf397c4f13a7e4c3872822d6b4880954ea7e73c528bb5567fec0f21fa65` |
| `sigma_alpha_dashboard/docs/reference/customer_segments.csv` | 520 × 19 | 2026-12-21T10:33:34+00:00 | `504e43c7be80d8045ff65e1007c6658506065120f023191d0a2322434f4f11c5` |
| `sigma_alpha_dashboard/docs/reference/data_quality_scorecard.md` | — | 2026-12-21T10:33:34+00:00 | `bf65a45240788d6d1e42a184f82cf57a44b729f4e0e515432871c8c14c86ae28` |
| `sigma_alpha_dashboard/docs/reference/factor_win_loss.csv` | 674 × 25 | 2026-12-21T10:33:34+00:00 | `e76ed44b4511a7b89716eef552e55d531491636b3300955a466d6330e150bf38` |
| `sigma_alpha_dashboard/docs/reference/t1_t2_category_reasons.csv` | 12 × 7 | 2026-12-21T10:33:34+00:00 | `a961451c2e4b3dfca2c785c62879ce7a40a33c0c8445dded3f6e23385f360a35` |
| `sigma_alpha_dashboard/docs/reference/t1_t2_granular_reasons.csv` | 20 × 7 | 2026-12-21T10:33:34+00:00 | `603f7c72ca090538cc7e34116d7218880aeb94a440ba955698badb01016e55fb` |
| `sigma_alpha_dashboard/docs/reference/tier_summary.csv` | 3 × 23 | 2026-12-21T10:33:34+00:00 | `1e82fac77c9f06147b824043fd0fa67885e1ae103f6b4071901ab712c83ee85c` |
| `sigma_alpha_dashboard/docs/reference/time_trends.csv` | 64 × 15 | 2026-12-21T10:33:34+00:00 | `6e85365a9e5d2bb4bbcda1bae20d7c09b8f7fb41813f9aff1e054e13bf68bfc5` |
| `sigma_alpha_dashboard/docs/reference/top_10_loss_drivers.csv` | 10 × 25 | 2026-12-21T10:33:34+00:00 | `958dec5d4bb70574418354a92aee4d14854f914afd04594d8d2e84358ef03ba3` |
| `sigma_alpha_dashboard/docs/reference/verified_baseline.csv` | 1 × 13 | 2026-12-21T10:33:34+00:00 | `5abaefed57f7f8054fa016a423668b2e79ab7b30ba7dfc5f9a40e1bb1c6a5f7e` |
| `sigma_alpha_dashboard/dist/data/evidence/0.json` | 100 records | 2026-12-21T18:14:49+00:00 | `98e0757081bba5f33ebdc1255557ab49845e1026e922c80cec6833c9d23f050f` |
| `sigma_alpha_dashboard/dist/data/evidence/1.json` | 100 records | 2026-12-21T18:14:55+00:00 | `c39ab63a938e1662c2dc3dd602d6302f24181d2211fb949111271c534c01accb` |
| `sigma_alpha_dashboard/dist/data/evidence/10.json` | 100 records | 2026-12-21T18:14:52+00:00 | `5ad2a0f4fc0ff146f91503fcf40508b853a98437f178ee179e91736f610c2265` |
| `sigma_alpha_dashboard/dist/data/evidence/11.json` | 100 records | 2026-12-21T18:14:49+00:00 | `4c1fd5ba32820a81410e8e9c1515135c8825f1d209c15d7e215870de1980d3ae` |
| `sigma_alpha_dashboard/dist/data/evidence/12.json` | 100 records | 2026-12-21T18:14:56+00:00 | `c401ddf38b8628b58ce2993bf386ae6c4eddded52580caa82db60bbe1e6031b3` |
| `sigma_alpha_dashboard/dist/data/evidence/13.json` | 100 records | 2026-12-21T18:14:59+00:00 | `c9ede926bb027dc2708dc022ac0062b8665b9e1c93274a8e6f2bfc97f50a9b6e` |
| `sigma_alpha_dashboard/dist/data/evidence/14.json` | 100 records | 2026-12-21T18:14:58+00:00 | `e05ff548ff842bc000eb97374d3a44cdee2d0f53f10ea3e4effb4122c693e5f4` |
| `sigma_alpha_dashboard/dist/data/evidence/15.json` | 100 records | 2026-12-21T18:14:49+00:00 | `358a4ab8a4a3b9235a75106c41a34edeffa4c039e7d23be2db052119804f9cdb` |
| `sigma_alpha_dashboard/dist/data/evidence/16.json` | 100 records | 2026-12-21T18:14:58+00:00 | `c96e388ef87619054b51f0f0b7c098257674512ff288beb0fd9c8cb28d2c4ae4` |
| `sigma_alpha_dashboard/dist/data/evidence/17.json` | 100 records | 2026-12-21T18:14:57+00:00 | `264463d9d278fd8b803e112ec797263ede8dbaa15d5a81446c9f38a30464e1f6` |
| `sigma_alpha_dashboard/dist/data/evidence/18.json` | 100 records | 2026-12-21T18:14:50+00:00 | `e93b58aee5ae28a65365dfc3c8386df75a3e13a300feef3b90ab4880575d9102` |
| `sigma_alpha_dashboard/dist/data/evidence/19.json` | 100 records | 2026-12-21T18:14:52+00:00 | `3846672ad112ed99c74ae68d8fa211464546ec0bd3d7887b7178856b92cef339` |
| `sigma_alpha_dashboard/dist/data/evidence/2.json` | 100 records | 2026-12-21T18:14:50+00:00 | `ac0dd364cb1e1811e90a519b9f7c07e7494beb1b986517cc214958651a2df961` |
| `sigma_alpha_dashboard/dist/data/evidence/20.json` | 100 records | 2026-12-21T18:14:59+00:00 | `9f91042ed006a3cdca9fa6d5b318c44485b79354acee3ac38b8fdd9aa0db0f8b` |
| `sigma_alpha_dashboard/dist/data/evidence/21.json` | 100 records | 2026-12-21T18:14:47+00:00 | `a4f195a4e40d4bcd399fef48a96a27d92c9fbed1adf4314e9f57a372ecbb4156` |
| `sigma_alpha_dashboard/dist/data/evidence/22.json` | 100 records | 2026-12-21T18:14:51+00:00 | `e0ebeeb738fe7df2c2183c56975d64002572f78c2561bb8730218ecff898c067` |
| `sigma_alpha_dashboard/dist/data/evidence/23.json` | 100 records | 2026-12-21T18:14:47+00:00 | `f6c5eb41e7210e534fce8e808b6f6ec2cd5e7555645d752a85f793d0a577744f` |
| `sigma_alpha_dashboard/dist/data/evidence/24.json` | 100 records | 2026-12-21T18:14:54+00:00 | `7b2857202127f9b3ef9da0f22823a310ec6bc4fbae1e48d0ef39e92298992918` |
| `sigma_alpha_dashboard/dist/data/evidence/25.json` | 100 records | 2026-12-21T18:14:53+00:00 | `fc15199c88eca2ad854af94dc104cf23a6b3b6e9aaa23fff44f1bcdf5d7f54d8` |
| `sigma_alpha_dashboard/dist/data/evidence/26.json` | 100 records | 2026-12-21T18:14:56+00:00 | `ae39a8f9cbdf5edba2f85e4f6794f0f43d12747ed2103222eaaa157140a870ef` |
| `sigma_alpha_dashboard/dist/data/evidence/27.json` | 100 records | 2026-12-21T18:14:48+00:00 | `50018f8cdeafb5e3e46e170830bb43d13d2d362f4800813117bd6497538964e2` |
| `sigma_alpha_dashboard/dist/data/evidence/28.json` | 100 records | 2026-12-21T18:14:54+00:00 | `29f7da80254bf8f526ba4d59b42c8043d4c729baecb0bd989cc89dcfb12b86f1` |
| `sigma_alpha_dashboard/dist/data/evidence/29.json` | 100 records | 2026-12-21T18:14:53+00:00 | `c25439e9794bb372a87b560005d078f7c8ff90b9f0f184c0f677e8cdae241763` |
| `sigma_alpha_dashboard/dist/data/evidence/3.json` | 100 records | 2026-12-21T18:15:00+00:00 | `acfbf3e79c632d5e034fd804ec5208402ddb03130e714459a3125dd86c978948` |
| `sigma_alpha_dashboard/dist/data/evidence/30.json` | 100 records | 2026-12-21T18:14:54+00:00 | `4a2d1d6ef9bfeceeaf4dce7b4e9c3f6d273140886748868314967164ee6e69ea` |
| `sigma_alpha_dashboard/dist/data/evidence/31.json` | 100 records | 2026-12-21T18:14:55+00:00 | `755c74afe0e33764f695faaf3b972cb1fb15e7617ea863c311af9cf3fc201eda` |
| `sigma_alpha_dashboard/dist/data/evidence/32.json` | 100 records | 2026-12-21T18:14:56+00:00 | `349e86a6a60d0f98e23c6a86158fa7f770bd439d6253de10eb2440c8b9eb7d0f` |
| `sigma_alpha_dashboard/dist/data/evidence/33.json` | 100 records | 2026-12-21T18:14:51+00:00 | `50528a9adb02192223d5bc44bf7812a6ae72350ce6f6dffa850314235cde3dcb` |
| `sigma_alpha_dashboard/dist/data/evidence/34.json` | 91 records | 2026-12-21T18:15:00+00:00 | `0ec63ec666b6e14fd51a0980ac464dbc9b8b358a91c4a07a45bdef979d925fb2` |
| `sigma_alpha_dashboard/dist/data/evidence/4.json` | 100 records | 2026-12-21T18:14:58+00:00 | `89051c2ae99d559397e6dc89d78d6ec078d129addc0f6ee598edb136faf1fdb4` |
| `sigma_alpha_dashboard/dist/data/evidence/5.json` | 100 records | 2026-12-21T18:14:57+00:00 | `368cb472acf910276d93791e8116e08a572d646cebcc1aac5c510c5f65dccd46` |
| `sigma_alpha_dashboard/dist/data/evidence/6.json` | 100 records | 2026-12-21T18:14:52+00:00 | `1475f95b5c9bda2016429d7001525fb0f6e23a8cef677de965f973d0124b5c37` |
| `sigma_alpha_dashboard/dist/data/evidence/7.json` | 100 records | 2026-12-21T18:15:00+00:00 | `a3977742130ca816ed7fefd858ba163fcca873ee31acebb10ce6fa99fbc11e0d` |
| `sigma_alpha_dashboard/dist/data/evidence/8.json` | 100 records | 2026-12-21T18:14:48+00:00 | `3600eca73b672d5f926f99b9ccec668f8eec520bad22bed1d841ba2966008676` |
| `sigma_alpha_dashboard/dist/data/evidence/9.json` | 100 records | 2026-12-21T18:14:51+00:00 | `7bb0b4fa57aa9391dfb27462019ca0618e675ed0c48095b914013f948c434202` |
| `sigma_alpha_dashboard/dist/data/evidence/meta.json` | 3 top-level keys | 2026-12-21T09:27:29+00:00 | `ba970458dbca16ce57bff828a48f4a9d30c509f619cbb959aba147af16a92447` |

## Reconciliation table

| Tab | Metric / label | Shown / bundled value | Authentic dataset value | Status | Exact source & rule |
|---|---|---|---|---|---|
| Source | solid_llc_master_opportunity.csv all cells | 272298 | 272298 | Match | Raw WLRatio + Win_Loss Reasons → clean/join/roll-up; exact except floating tolerance |
| Source | solid_llc_master_scope.csv all cells | 2468344 | 2468344 | Match | Raw WLRatio + Win_Loss Reasons → clean/join/roll-up; exact except floating tolerance |
| All | Project key order | 3,491/3,491 matching | 3,491/3,491 matching | Match | Opportunity group ID, exactly one per row |
| All | Project keys account_id | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| All | Project keys won | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| All | Project keys amount | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| All | All project rows · name | 3,491/3,491 matching | 3,491/3,491 matching | Match | parent_opportunity_name in rebuilt opportunity master |
| All | All project rows · line | 3,491/3,491 matching | 3,491/3,491 matching | Match | business_line in rebuilt opportunity master |
| All | All project rows · sales | 3,491/3,491 matching | 3,491/3,491 matching | Match | salesperson_name in rebuilt opportunity master |
| All | All project rows · estimator | 3,491/3,491 matching | 3,491/3,491 matching | Match | estimator_name in rebuilt opportunity master |
| All | All project rows · owner | 3,491/3,491 matching | 3,491/3,491 matching | Match | opportunity_owner_name in rebuilt opportunity master |
| All | All project rows · customer | 3,491/3,491 matching | 3,491/3,491 matching | Match | account_name in rebuilt opportunity master |
| All | All project rows · type | 3,491/3,491 matching | 3,491/3,491 matching | Match | project_type in rebuilt opportunity master |
| All | All project rows · crew | 3,491/3,491 matching | 3,491/3,491 matching | Match | resource_type_final in rebuilt opportunity master |
| All | All project rows · structure | 3,491/3,491 matching | 3,491/3,491 matching | Match | record_type_name in rebuilt opportunity master |
| All | All project rows · revisions | 3,491/3,491 matching | 3,491/3,491 matching | Match | quote_revision_count in rebuilt opportunity master |
| All | All project rows · scopeCount | 3,491/3,491 matching | 3,491/3,491 matching | Match | distinct_scope_count in rebuilt opportunity master |
| All | All project rows · target | 3,491/3,491 matching | 3,491/3,491 matching | Match | weighted_target_margin_pct in rebuilt opportunity master |
| All | All project rows · floor | 3,491/3,491 matching | 3,491/3,491 matching | Match | weighted_floor_margin_pct in rebuilt opportunity master |
| All | All project rows · band | 3,491/3,491 matching | 3,491/3,491 matching | Match | margin_guardrail_band in rebuilt opportunity master |
| All | All project rows · prep | 3,491/3,491 matching | 3,491/3,491 matching | Match | days_created_to_quote in rebuilt opportunity master |
| All | All project rows · won | 3,491/3,491 matching | 3,491/3,491 matching | Match | is_won in rebuilt opportunity master |
| All | All project rows · amount | 3,491/3,491 matching | 3,491/3,491 matching | Match | total_quoted_amount in rebuilt opportunity master |
| All | All project rows · base | 3,491/3,491 matching | 3,491/3,491 matching | Match | base_bid_quoted_amount in rebuilt opportunity master |
| All | All project rows · date | 3,491/3,491 matching | 3,491/3,491 matching | Match | first_quote_date in rebuilt opportunity master |
| All | All project rows · labor | 3,491/3,491 matching | 3,491/3,491 matching | Match | total_labor_amount in rebuilt opportunity master |
| All | All project rows · expense | 3,491/3,491 matching | 3,491/3,491 matching | Match | total_estimated_expense in rebuilt opportunity master |
| All | All project rows · days | 3,491/3,491 matching | 3,491/3,491 matching | Match | turnaround_quote_to_close_days in rebuilt opportunity master |
| All | All project rows · gap | 3,491/3,491 matching | 3,491/3,491 matching | Match | margin_vs_target_pct in rebuilt opportunity master |
| All | All project rows · margin | 3,491/3,491 matching | 3,491/3,491 matching | Match | weighted_quoted_margin_pct in rebuilt opportunity master |
| Sigma | All scope memberships | 3,491/3,491 matching | 3,491/3,491 matching | Match | Distinct recorded historical scope names across clean scope rows |
| Sigma | Account bid counts | 3,491/3,491 matching | 3,491/3,491 matching | Match | Count opportunities per account |
| Sigma | Account average quote | 3,491/3,491 matching | 3,491/3,491 matching | Match | Mean final quote per account |
| All | Tier | 3,491/3,491 matching | 3,491/3,491 matching | Match | Final quoted amount thresholds |
| All | Season | 3,491/3,491 matching | 3,491/3,491 matching | Match | First quote month, winter Nov–Mar |
| Sigma | All grouped project reason labels | 3,491/3,491 matching | 3,491/3,491 matching | Match | Opportunity reason flags + missing flag; historical whole-project exposure |
| Sigma | Customer history classifications | 3,491/3,491 matching | 3,491/3,491 matching | Match | All-account win rate Wilson 95% interval compared with portfolio; min 10 bids |
| All | Quoted dollars independently summed from authoritative scopes | 3,491/3,491 matching | 3,491/3,491 matching | Match | Scope flag or syncing/date/amount fallback, sum quoted_amount |
| Alpha | Project-reason attribution and drill membership | 3,491/3,491 matching | 3,491/3,491 matching | Match | Lost: each reason on authoritative scope; won: exact unique raw project tags |
| Alpha | Grouped competitor-price attribution per project | 99 | 99 | Match | Authoritative scope price flag, each scope counted once |
| Alpha | Grouped competitor-price attribution amounts | 3,491/3,491 matching | 3,491/3,491 matching | Match | Authoritative scope category flag per project |
| Alpha/Sigma | both · Projects | 746 | 746 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | both · Won | 176 | 176 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | both · Lost | 570 | 570 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | both · Total quoted | 88363931.46 | 88363931.46 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | both · Won quoted | 16586106.46 | 16586106.46 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | both · Lost quoted | 71777825 | 71777825 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | both · Project win rate | 0.235924932976 | 0.235924932976 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | both · Dollar win rate | 0.18770222404 | 0.18770222404 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | both · Average won | 94239.24125 | 94239.24125 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | both · Average lost | 125926.008772 | 125926.008772 | Match | Opportunity master grouped by tier and final outcome |
| Alpha | both cached Won | 176 | 176 | Match | Rebuilt opportunity cohort |
| Alpha | both cached Lost | 570 | 570 | Match | Rebuilt opportunity cohort |
| Alpha | both cached Lost dollars | 71777825 | 71777825 | Match | Rebuilt opportunity cohort |
| Alpha | both cached Missing target gap | 2 | 2 | Match | Rebuilt opportunity cohort |
| Alpha | both averages total_quoted_amount | [94239.24125, 125926.0087719298] | [94239.24125, 125926.0087719298] | Match | Mean of nonblank project values per outcome |
| Alpha | both averages weighted_quoted_margin_pct | [33.8617630682, 32.7765749123] | [33.8617630682, 32.7765749123] | Match | Mean of nonblank project values per outcome |
| Alpha | both averages margin_vs_target_pct | [-6.2641113636, -7.7030058099] | [-6.2641113636, -7.7030058099] | Match | Mean of nonblank project values per outcome |
| Alpha | both averages distinct_scope_count | [4.3693181818, 3.8947368421] | [4.3693181818, 3.8947368421] | Match | Mean of nonblank project values per outcome |
| Alpha | both Quality or experience | 110 | 110 | Match | Unique won opportunities with normalized reason flag |
| Alpha | both Fit the customer’s schedule | 71 | 71 | Match | Unique won opportunities with normalized reason flag |
| Alpha | both Only bidder | 51 | 51 | Match | Unique won opportunities with normalized reason flag |
| Alpha | both Lowest bid | 14 | 14 | Match | Unique won opportunities with normalized reason flag |
| Alpha | both grouped On hold without explanation | [152, 18027150.0] | [152, 18027150.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | both grouped Price above competitors | [99, 15724950.0] | [99, 15724950.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | both grouped No decision after 60 days | [87, 9365525.0] | [87, 9365525.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | both grouped No reason recorded | [71, 8196375.0] | [71, 8196375.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | both grouped Over the owner’s budget | [75, 7928225.0] | [75, 7928225.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | both lost · Customer using in house crew | [15, 1211225.0, 1.6875] | [15, 1211225.0, 1.6875] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Customer's Regular subcontractor is selected | [55, 5873375.0, 8.1827] | [55, 5873375.0, 8.1827] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Material Supplied by others | [6, 736300.0, 1.0258] | [6, 736300.0, 1.0258] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Missing / No Reason Logged | [71, 8196375.0, 11.4191] | [71, 8196375.0, 11.4191] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · No decision after 60 days | [87, 9365525.0, 13.0479] | [87, 9365525.0, 13.0479] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Other GC Selected | [58, 7082100.0, 9.8667] | [58, 7082100.0, 9.8667] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Project is placed on hold - no reason | [152, 18027150.0, 25.1152] | [152, 18027150.0, 25.1152] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Project lost its financing | [18, 2082325.0, 2.9011] | [18, 2082325.0, 2.9011] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Project over owner's budget | [75, 7928225.0, 11.0455] | [75, 7928225.0, 11.0455] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Selected based on Solid Experience | [2, 103050.0, 0.1436] | [2, 103050.0, 0.1436] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Selected based on Solid quality | [3, 232725.0, 0.3242] | [3, 232725.0, 0.3242] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Solid best fit the customer schedule | [1, 77500.0, 0.108] | [1, 77500.0, 0.108] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Solid had issues on previous project | [6, 591750.0, 0.8244] | [6, 591750.0, 0.8244] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Solid is Low Bidder | [1, 24350.0, 0.0339] | [1, 24350.0, 0.0339] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Solid is the Only Bidder | [3, 159475.0, 0.2222] | [3, 159475.0, 0.2222] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Solid price is 10% too high compared to competitor quotes | [26, 3712725.0, 5.1725] | [26, 3712725.0, 5.1725] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Solid price is 15% too high compared to competitor quotes | [16, 1683475.0, 2.3454] | [16, 1683475.0, 2.3454] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Solid price is 5% too high compared to competitor quotes | [4, 685125.0, 0.9545] | [4, 685125.0, 0.9545] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Solid price is >15% high compared to competitor quotes | [56, 9724800.0, 13.5485] | [56, 9724800.0, 13.5485] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both lost · Unable to reach customer to review quote. | [3, 505475.0, 0.7042] | [3, 505475.0, 0.7042] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Customer using in house crew | [15, 1274947.9, 8.5227] | [15, 1274947.9, 8.5227] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Customer's Regular subcontractor is selected | [32, 2960604.82, 18.1818] | [32, 2960604.82, 18.1818] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Material Supplied by others | [1, 98575.0, 0.5682] | [1, 98575.0, 0.5682] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Missing / No Reason Logged | [1, 81025.0, 0.5682] | [1, 81025.0, 0.5682] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · No decision after 60 days | [2, 126525.0, 1.1364] | [2, 126525.0, 1.1364] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Other GC Selected | [2, 178310.9, 1.1364] | [2, 178310.9, 1.1364] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Project is placed on hold - no reason | [18, 2499414.25, 10.2273] | [18, 2499414.25, 10.2273] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Project over owner's budget | [2, 152060.0, 1.1364] | [2, 152060.0, 1.1364] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Selected based on Solid Experience | [53, 5653841.18, 30.1136] | [53, 5653841.18, 30.1136] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Selected based on Solid Schedule | [19, 1664404.95, 10.7955] | [19, 1664404.95, 10.7955] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Selected based on Solid quality | [92, 9445474.01, 52.2727] | [92, 9445474.01, 52.2727] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Solid best fit the customer schedule | [63, 5458301.87, 35.7955] | [63, 5458301.87, 35.7955] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Solid is Low Bidder | [14, 1327915.88, 7.9545] | [14, 1327915.88, 7.9545] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Solid is the Only Bidder | [51, 5014051.55, 28.9773] | [51, 5014051.55, 28.9773] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Solid price is 10% too high compared to competitor quotes | [1, 51130.0, 0.5682] | [1, 51130.0, 0.5682] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Solid price is 15% too high compared to competitor quotes | [1, 186645.0, 0.5682] | [1, 186645.0, 0.5682] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Solid price is 5% too high compared to competitor quotes | [1, 146693.04, 0.5682] | [1, 146693.04, 0.5682] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both won · Solid price is >15% high compared to competitor quotes | [2, 249925.0, 1.1364] | [2, 249925.0, 1.1364] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | both scatter eligible points | 744 | 744 | Match | One point per quote with recorded gap and positive amount; fields covered above |
| Alpha/Sigma | T1 · Projects | 306 | 306 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T1 · Won | 52 | 52 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T1 · Lost | 254 | 254 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T1 · Total quoted | 56850092.39 | 56850092.39 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T1 · Won quoted | 8045392.39 | 8045392.39 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T1 · Lost quoted | 48804700 | 48804700 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T1 · Project win rate | 0.169934640523 | 0.169934640523 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T1 · Dollar win rate | 0.141519425066 | 0.141519425066 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T1 · Average won | 154719.084423 | 154719.084423 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T1 · Average lost | 192144.488189 | 192144.488189 | Match | Opportunity master grouped by tier and final outcome |
| Alpha | T1 cached Won | 52 | 52 | Match | Rebuilt opportunity cohort |
| Alpha | T1 cached Lost | 254 | 254 | Match | Rebuilt opportunity cohort |
| Alpha | T1 cached Lost dollars | 48804700 | 48804700 | Match | Rebuilt opportunity cohort |
| Alpha | T1 cached Missing target gap | 0 | 0 | Match | Rebuilt opportunity cohort |
| Alpha | T1 averages total_quoted_amount | [154719.0844230769, 192144.4881889764] | [154719.084423077, 192144.4881889764] | Match | Mean of nonblank project values per outcome |
| Alpha | T1 averages weighted_quoted_margin_pct | [33.9829288462, 33.0489003937] | [33.9829288462, 33.0489003937] | Match | Mean of nonblank project values per outcome |
| Alpha | T1 averages margin_vs_target_pct | [-6.0947096154, -7.9145507874] | [-6.0947096154, -7.9145507874] | Match | Mean of nonblank project values per outcome |
| Alpha | T1 averages distinct_scope_count | [4.6923076923, 3.9724409449] | [4.6923076923, 3.9724409449] | Match | Mean of nonblank project values per outcome |
| Alpha | T1 Quality or experience | 39 | 39 | Match | Unique won opportunities with normalized reason flag |
| Alpha | T1 Fit the customer’s schedule | 18 | 18 | Match | Unique won opportunities with normalized reason flag |
| Alpha | T1 Only bidder | 16 | 16 | Match | Unique won opportunities with normalized reason flag |
| Alpha | T1 Lowest bid | 4 | 4 | Match | Unique won opportunities with normalized reason flag |
| Alpha | T1 grouped Price above competitors | [51, 12352200.0] | [51, 12352200.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T1 grouped On hold without explanation | [59, 11179000.0] | [59, 11179000.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T1 grouped No reason recorded | [33, 6139525.0] | [33, 6139525.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T1 grouped No decision after 60 days | [35, 5682675.0] | [35, 5682675.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T1 grouped Another general contractor won | [29, 5012775.0] | [29, 5012775.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T1 lost · Customer using in house crew | [4, 534025.0, 1.0942] | [4, 534025.0, 1.0942] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Customer's Regular subcontractor is selected | [30, 4176725.0, 8.558] | [30, 4176725.0, 8.558] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Material Supplied by others | [4, 574050.0, 1.1762] | [4, 574050.0, 1.1762] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Missing / No Reason Logged | [33, 6139525.0, 12.5798] | [33, 6139525.0, 12.5798] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · No decision after 60 days | [35, 5682675.0, 11.6437] | [35, 5682675.0, 11.6437] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Other GC Selected | [29, 5012775.0, 10.2711] | [29, 5012775.0, 10.2711] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Project is placed on hold - no reason | [59, 11179000.0, 22.9056] | [59, 11179000.0, 22.9056] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Project lost its financing | [10, 1515500.0, 3.1052] | [10, 1515500.0, 3.1052] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Project over owner's budget | [30, 4930725.0, 10.103] | [30, 4930725.0, 10.103] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Selected based on Solid quality | [1, 96075.0, 0.1969] | [1, 96075.0, 0.1969] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Solid had issues on previous project | [2, 312900.0, 0.6411] | [2, 312900.0, 0.6411] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Solid price is 10% too high compared to competitor quotes | [14, 2899025.0, 5.9401] | [14, 2899025.0, 5.9401] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Solid price is 15% too high compared to competitor quotes | [9, 1216750.0, 2.4931] | [9, 1216750.0, 2.4931] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Solid price is 5% too high compared to competitor quotes | [3, 618525.0, 1.2673] | [3, 618525.0, 1.2673] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Solid price is >15% high compared to competitor quotes | [28, 7699075.0, 15.7753] | [28, 7699075.0, 15.7753] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 lost · Unable to reach customer to review quote. | [2, 441500.0, 0.9046] | [2, 441500.0, 0.9046] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Customer using in house crew | [4, 564394.13, 7.6923] | [4, 564394.13, 7.6923] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Customer's Regular subcontractor is selected | [12, 1506371.31, 23.0769] | [12, 1506371.31, 23.0769] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Other GC Selected | [1, 121140.9, 1.9231] | [1, 121140.9, 1.9231] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Project is placed on hold - no reason | [10, 1880921.87, 19.2308] | [10, 1880921.87, 19.2308] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Selected based on Solid Experience | [19, 3334850.06, 36.5385] | [19, 3334850.06, 36.5385] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Selected based on Solid Schedule | [5, 666153.75, 9.6154] | [5, 666153.75, 9.6154] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Selected based on Solid quality | [33, 5362456.26, 63.4615] | [33, 5362456.26, 63.4615] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Solid best fit the customer schedule | [15, 2154235.91, 28.8462] | [15, 2154235.91, 28.8462] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Solid is Low Bidder | [4, 562235.0, 7.6923] | [4, 562235.0, 7.6923] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Solid is the Only Bidder | [16, 2657843.34, 30.7692] | [16, 2657843.34, 30.7692] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Solid price is 15% too high compared to competitor quotes | [1, 186645.0, 1.9231] | [1, 186645.0, 1.9231] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Solid price is 5% too high compared to competitor quotes | [1, 146693.04, 1.9231] | [1, 146693.04, 1.9231] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 won · Solid price is >15% high compared to competitor quotes | [2, 249925.0, 3.8462] | [2, 249925.0, 3.8462] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T1 scatter eligible points | 306 | 306 | Match | One point per quote with recorded gap and positive amount; fields covered above |
| Alpha/Sigma | T2 · Projects | 440 | 440 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T2 · Won | 124 | 124 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T2 · Lost | 316 | 316 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T2 · Total quoted | 31513839.07 | 31513839.07 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T2 · Won quoted | 8540714.07 | 8540714.07 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T2 · Lost quoted | 22973125 | 22973125 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T2 · Project win rate | 0.281818181818 | 0.281818181818 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T2 · Dollar win rate | 0.2710147136 | 0.2710147136 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T2 · Average won | 68876.726371 | 68876.726371 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T2 · Average lost | 72699.7626582 | 72699.7626582 | Match | Opportunity master grouped by tier and final outcome |
| Alpha | T2 cached Won | 124 | 124 | Match | Rebuilt opportunity cohort |
| Alpha | T2 cached Lost | 316 | 316 | Match | Rebuilt opportunity cohort |
| Alpha | T2 cached Lost dollars | 22973125 | 22973125 | Match | Rebuilt opportunity cohort |
| Alpha | T2 cached Missing target gap | 2 | 2 | Match | Rebuilt opportunity cohort |
| Alpha | T2 averages total_quoted_amount | [68876.7263709677, 72699.7626582278] | [68876.7263709678, 72699.7626582278] | Match | Mean of nonblank project values per outcome |
| Alpha | T2 averages weighted_quoted_margin_pct | [33.8109516129, 32.5576803797] | [33.8109516129, 32.5576803797] | Match | Mean of nonblank project values per outcome |
| Alpha | T2 averages margin_vs_target_pct | [-6.3351508065, -7.5318834395] | [-6.3351508065, -7.5318834395] | Match | Mean of nonblank project values per outcome |
| Alpha | T2 averages distinct_scope_count | [4.2338709677, 3.832278481] | [4.2338709677, 3.832278481] | Match | Mean of nonblank project values per outcome |
| Alpha | T2 Quality or experience | 71 | 71 | Match | Unique won opportunities with normalized reason flag |
| Alpha | T2 Fit the customer’s schedule | 53 | 53 | Match | Unique won opportunities with normalized reason flag |
| Alpha | T2 Only bidder | 35 | 35 | Match | Unique won opportunities with normalized reason flag |
| Alpha | T2 Lowest bid | 10 | 10 | Match | Unique won opportunities with normalized reason flag |
| Alpha | T2 grouped On hold without explanation | [93, 6848150.0] | [93, 6848150.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T2 grouped No decision after 60 days | [52, 3682850.0] | [52, 3682850.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T2 grouped Price above competitors | [48, 3372750.0] | [48, 3372750.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T2 grouped Over the owner’s budget | [45, 2997500.0] | [45, 2997500.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T2 grouped Regular subcontractor or in-house crew | [35, 2278725.0] | [35, 2278725.0] | Match | Unique lost projects and sum of category-matching authoritative scope quotes |
| Alpha | T2 lost · Customer using in house crew | [11, 677200.0, 2.9478] | [11, 677200.0, 2.9478] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Customer's Regular subcontractor is selected | [25, 1696650.0, 7.3854] | [25, 1696650.0, 7.3854] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Material Supplied by others | [2, 162250.0, 0.7063] | [2, 162250.0, 0.7063] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Missing / No Reason Logged | [38, 2056850.0, 8.9533] | [38, 2056850.0, 8.9533] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · No decision after 60 days | [52, 3682850.0, 16.0311] | [52, 3682850.0, 16.0311] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Other GC Selected | [29, 2069325.0, 9.0076] | [29, 2069325.0, 9.0076] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Project is placed on hold - no reason | [93, 6848150.0, 29.8094] | [93, 6848150.0, 29.8094] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Project lost its financing | [8, 566825.0, 2.4673] | [8, 566825.0, 2.4673] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Project over owner's budget | [45, 2997500.0, 13.0479] | [45, 2997500.0, 13.0479] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Selected based on Solid Experience | [2, 103050.0, 0.4486] | [2, 103050.0, 0.4486] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Selected based on Solid quality | [2, 136650.0, 0.5948] | [2, 136650.0, 0.5948] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Solid best fit the customer schedule | [1, 77500.0, 0.3374] | [1, 77500.0, 0.3374] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Solid had issues on previous project | [4, 278850.0, 1.2138] | [4, 278850.0, 1.2138] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Solid is Low Bidder | [1, 24350.0, 0.106] | [1, 24350.0, 0.106] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Solid is the Only Bidder | [3, 159475.0, 0.6942] | [3, 159475.0, 0.6942] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Solid price is 10% too high compared to competitor quotes | [12, 813700.0, 3.542] | [12, 813700.0, 3.542] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Solid price is 15% too high compared to competitor quotes | [7, 466725.0, 2.0316] | [7, 466725.0, 2.0316] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Solid price is 5% too high compared to competitor quotes | [1, 66600.0, 0.2899] | [1, 66600.0, 0.2899] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Solid price is >15% high compared to competitor quotes | [28, 2025725.0, 8.8178] | [28, 2025725.0, 8.8178] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 lost · Unable to reach customer to review quote. | [1, 63975.0, 0.2785] | [1, 63975.0, 0.2785] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Customer using in house crew | [11, 710553.77, 8.871] | [11, 710553.77, 8.871] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Customer's Regular subcontractor is selected | [20, 1454233.51, 16.129] | [20, 1454233.51, 16.129] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Material Supplied by others | [1, 98575.0, 0.8065] | [1, 98575.0, 0.8065] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Missing / No Reason Logged | [1, 81025.0, 0.8065] | [1, 81025.0, 0.8065] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · No decision after 60 days | [2, 126525.0, 1.6129] | [2, 126525.0, 1.6129] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Other GC Selected | [1, 57170.0, 0.8065] | [1, 57170.0, 0.8065] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Project is placed on hold - no reason | [8, 618492.38, 6.4516] | [8, 618492.38, 6.4516] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Project over owner's budget | [2, 152060.0, 1.6129] | [2, 152060.0, 1.6129] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Selected based on Solid Experience | [34, 2318991.12, 27.4194] | [34, 2318991.12, 27.4194] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Selected based on Solid Schedule | [14, 998251.2, 11.2903] | [14, 998251.2, 11.2903] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Selected based on Solid quality | [59, 4083017.75, 47.5806] | [59, 4083017.75, 47.5806] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Solid best fit the customer schedule | [48, 3304065.96, 38.7097] | [48, 3304065.96, 38.7097] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Solid is Low Bidder | [10, 765680.88, 8.0645] | [10, 765680.88, 8.0645] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Solid is the Only Bidder | [35, 2356208.21, 28.2258] | [35, 2356208.21, 28.2258] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 won · Solid price is 10% too high compared to competitor quotes | [1, 51130.0, 0.8065] | [1, 51130.0, 0.8065] | Match | Count, attributed dollars, % share; reason overlap permitted and disclosed |
| Alpha | T2 scatter eligible points | 438 | 438 | Match | One point per quote with recorded gap and positive amount; fields covered above |
| Alpha/Sigma | T3 · Projects | 2745 | 2745 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T3 · Won | 1300 | 1300 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T3 · Lost | 1445 | 1445 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T3 · Total quoted | 37489515.74 | 37489515.74 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T3 · Won quoted | 15898519.24 | 15898519.24 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T3 · Lost quoted | 21590996.5 | 21590996.5 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T3 · Project win rate | 0.473588342441 | 0.473588342441 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T3 · Dollar win rate | 0.424079077208 | 0.424079077208 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T3 · Average won | 12229.6301846 | 12229.6301846 | Match | Opportunity master grouped by tier and final outcome |
| Alpha/Sigma | T3 · Average lost | 14941.86609 | 14941.86609 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Projects | 3491 | 3491 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Won | 1476 | 1476 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Lost | 2015 | 2015 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Total quoted | 125853447.2 | 125853447.2 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Won quoted | 32484625.7 | 32484625.7 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Lost quoted | 93368821.5 | 93368821.5 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Project win rate | 0.422801489545 | 0.422801489545 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Dollar win rate | 0.258114707405 | 0.258114707405 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Average won | 22008.5539973 | 22008.5539973 | Match | Opportunity master grouped by tier and final outcome |
| Portfolio | portfolio · Average lost | 46336.8841191 | 46336.8841191 | Match | Opportunity master grouped by tier and final outcome |
| Alpha | both weighted_target_margin_pct mean, won | 40.1258755682 | 40.1258755682 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | both weighted_target_margin_pct mean, lost | 40.4936205986 | 40.4936205986 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | both quote_revision_count mean, won | 15.5284090909 | 15.5284090909 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | both quote_revision_count mean, lost | 5.8298245614 | 5.8298245614 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | both turnaround_quote_to_close_days mean, won | 98.8068181818 | 98.8068181818 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | both turnaround_quote_to_close_days mean, lost | 80.3368421053 | 80.3368421053 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T1 weighted_target_margin_pct mean, won | 40.0776326923 | 40.0776326923 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T1 weighted_target_margin_pct mean, lost | 40.9634515748 | 40.9634515748 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T1 quote_revision_count mean, won | 19.1923076923 | 19.1923076923 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T1 quote_revision_count mean, lost | 5.92125984252 | 5.92125984252 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T1 turnaround_quote_to_close_days mean, won | 99.1153846154 | 99.1153846154 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T1 turnaround_quote_to_close_days mean, lost | 80.6496062992 | 80.6496062992 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T2 weighted_target_margin_pct mean, won | 40.1461064516 | 40.1461064516 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T2 weighted_target_margin_pct mean, lost | 40.113566242 | 40.113566242 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T2 quote_revision_count mean, won | 13.9919354839 | 13.9919354839 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T2 quote_revision_count mean, lost | 5.75632911392 | 5.75632911392 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T2 turnaround_quote_to_close_days mean, won | 98.6774193548 | 98.6774193548 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T2 turnaround_quote_to_close_days mean, lost | 80.085443038 | 80.085443038 | Match | Mean over nonblank values in rebuilt opportunity master |
| Alpha | T1 margin matrix Above Target | [35, 9, 0.212449182] | [35, 9, 0.212449182] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T1 margin matrix Below Floor | [7, 2, 0.217045968] | [7, 2, 0.217045968] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T1 margin matrix Floor to Target | [264, 41, 0.1304736073] | [264, 41, 0.1304736073] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T2 margin matrix Above Target | [40, 11, 0.2650316151] | [40, 11, 0.2650316151] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T2 margin matrix Below Floor | [24, 9, 0.3505113598] | [24, 9, 0.3505113598] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T2 margin matrix Floor to Target | [374, 104, 0.2680905589] | [374, 104, 0.2680905589] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T2 margin matrix Missing | [2, 0, 0.0] | [2, 0, 0.0] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T3 margin matrix Above Target | [406, 253, 0.5171631107] | [406, 253, 0.5171631107] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T3 margin matrix Below Floor | [45, 25, 0.3050952142] | [45, 25, 0.3050952142] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T3 margin matrix Floor to Target | [1976, 949, 0.4193259971] | [1976, 949, 0.4193259971] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Alpha | T3 margin matrix Missing | [318, 73, 0.0] | [318, 73, 0.0] | Match | Opportunity margin guardrail; dollar rate undefined at zero total |
| Project explorer | Total evidence projects | 3491 | 3491 | Match | All 35 evidence chunks |
| Project explorer | project_id | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| Project explorer | name | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| Project explorer | customer | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| Project explorer | recorded_outcome | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| Project explorer | base_amount | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| Project explorer | total_amount | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| Project explorer | quote_date | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity master |
| Project explorer | Input business_line | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input business_sector | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input construction_type | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input record_type_name | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input salesperson_name | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input estimator_name | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input opportunity_owner_name | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input project_type | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input resource_type_final | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input margin_guardrail_band | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input quote_season | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input base_project_tier | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input __account | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input base_bid_quoted_amount | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input weighted_quoted_margin_pct | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input weighted_target_margin_pct | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input weighted_floor_margin_pct | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input margin_vs_target_pct | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input margin_vs_floor_pct | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input is_below_floor_margin | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input distinct_scope_count | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input has_framing | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input has_demo | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input has_windows | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input has_trim | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input has_cabinets | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input has_decks | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input quote_month | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | Input quote_quarter | 3,491/3,491 matching | 3,491/3,491 matching | Match | Rebuilt opportunity/model feature definition |
| Project explorer | All data-quality flags | 3,491/3,491 matching | 3,491/3,491 matching | Match | Source null dates/margin/crew, zero base quote and change-order flag |
| Project explorer | Historical scope counts | 3,491/3,491 matching | 3,491/3,491 matching | Match | All clean historical scope rows per opportunity |
| Project explorer | Displayed scope record values | 19906 | 19906 | Match | Source scope rows in clean CSV order |
| Project explorer | Scope record coverage | 19906 | 19906 | Match | All historical rows including revisions |
| Project explorer | 699 saved evaluation probabilities | 699/699 matching | 699/699 matching | Match | Saved prediction CSV, same source row and model |
| Project explorer | Evaluation partition count | 699 | 699 | Match | Saved prediction split |
| Project explorer | Evaluation partition IDs | 699 values (exact sequence checked) | 699 values (exact sequence checked) | Match | Saved prediction split |
| Insights | Selected model full accuracy | 0.723891273247 | 0.723891273247 | Match | Saved LightGBM_unbalanced predictions @ 0.48 |
| Insights | Selected model fixed 100 accuracy | 0.79 | 0.79 | Match | Saved fixed diagnostic subset |
| Insights | Historical comparison accuracy (699) | 0.7396 | 0.7396 | Match | Historical model comparison CSV, best rounded accuracy |
| Insights | Historical comparison accuracy (100) | 0.76 | 0.76 | Match | Historical 100-row comparison CSV, best rounded accuracy |
| Insights | Separate revision-count diagnostic (100) | 0.79 | 0.79 | Match | Databricks audit, later revision count diagnostic |
| Model | Artifact fingerprint | 9723eac46ebda9388df4e0f671c1069d7bb6c4633de0aac0e0d94631396823d4 | 9723eac46ebda9388df4e0f671c1069d7bb6c4633de0aac0e0d94631396823d4 | Match | Selected model configuration |
| Project explorer | All historical model replay probabilities | 3,491/3,491 matching | 3,491/3,491 matching | Match | Replayed saved model using reconstructed source features; historical, not prospective |
| Project explorer | All historical model replay outcomes | 3,491/3,491 matching | 3,491/3,491 matching | Match | Verified saved model cutoff |
| Insights | scopeRows | 19906 | 19906 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | matchedReasons | 18175 | 18175 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | incompleteRetained | 33 | 33 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | highNullRetained | 22 | 22 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | emptyDropped | 3 | 3 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | highNullDropped | 7 | 7 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | excludedOpportunity | 27 | 27 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | excludedScope | 56 | 56 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | changeOrders | 732 | 732 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | retainedRawColumns | 80 | 80 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | populatedReasons | 18171 | 18171 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | actualStartBlankRate | 0.477795639506 | 0.477795639506 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | wonDateBlankRate | 0.950165779162 | 0.950165779162 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | duplicateRows | 239 | 239 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | duplicateWorkorders | 783 | 783 | Match | Fresh pipeline quality scorecard/lineage/source row flags |
| Insights | Four or more scopes | [1350, 586, 0.4340740741, 50435625.0] | [1350, 586, 0.4340740741, 50435625.0] | Match | Count, wins, win rate, lost dollars; independent source masks |
| Insights | One to three scopes | [1836, 817, 0.4449891068, 42933196.5] | [1836, 817, 0.4449891068, 42933196.5] | Match | Count, wins, win rate, lost dollars; independent source masks |
| Insights | Winter | [989, 365, 0.3690596562, 37126100.0] | [989, 365, 0.3690596562, 37126100.0] | Match | Count, wins, win rate, lost dollars; independent source masks |
| Insights | Other dated seasons | [1970, 828, 0.4203045685, 56238925.0] | [1970, 828, 0.4203045685, 56238925.0] | Match | Count, wins, win rate, lost dollars; independent source masks |
| Insights | 31–60 days to close | [1041, 237, 0.2276657061, 36953750.0] | [1041, 237, 0.2276657061, 36953750.0] | Match | Count, wins, win rate, lost dollars; independent source masks |
| Insights | Large >10pp below target | [239, 37, 0.1548117155, 29012600.0] | [239, 37, 0.1548117155, 29012600.0] | Match | Count, wins, win rate, lost dollars; independent source masks |
| Insights | Large at/above target | [75, 20, 0.2666666667, 7350150.0] | [75, 20, 0.2666666667, 7350150.0] | Match | Count, wins, win rate, lost dollars; independent source masks |
| Insights | Missing detailed project type | 735 | 735 | Match | project_type blank count in opportunity master |
| Insights | Missing first quote date | 532 | 532 | Match | first_quote_date blank count in opportunity master |
| Insights | Missing target margin | 320 | 320 | Match | weighted_target_margin_pct blank count in opportunity master |
| Insights | Missing crew | 307 | 307 | Match | resource_type_final blank count in opportunity master |
| Insights | Missing-reason lost projects and whole-project dollars | [445, 10317744.0] | [445, 10317744.0] | Match | Missing reason flag, lost opportunities only |
| Insights | Displayed selected model full correct/total | [506, 699] | [506, 699] | Match | Saved evaluation predictions |
| Insights | Displayed selected model diagnostic correct/total | [79, 100] | [79, 100] | Match | Saved evaluation predictions, fixed diagnostic subset |
| Insights | Displayed historical full comparison accuracy | 0.7396 | 0.7396 | Match | Saved historical comparison CSV |
| Insights | Displayed historical 100 accuracy | [76, 100] | [76, 100] | Match | Saved per-case historical evaluation predictions |
| Insights | Displayed revision diagnostic accuracy | 0.79 | 0.79 | Match | Saved audit all_experiments.csv |
| Alpha | All plotted margin gap arithmetic within 0.0001 pp | 744 | 744 | Match | Weighted quoted minus target margin; upstream fields independently rounded to 4 decimals |
| Sigma | Quarter 2023Q1 | [5, 1, 7100.0, 90000.0] | [5, 1, 7100.0, 90000.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2023Q2 | [38, 18, 194030.0, 460700.0] | [38, 18, 194030.0, 460700.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2023Q3 | [214, 99, 2337234.0, 5352300.0] | [214, 99, 2337234.0, 5352300.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2023Q4 | [234, 88, 3385301.9299999997, 11639750.0] | [234, 88, 3385301.9299999997, 11639750.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2024Q1 | [199, 69, 2833037.69, 7544000.0] | [199, 69, 2833037.69, 7544000.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2024Q2 | [233, 101, 2267732.5, 8871250.0] | [233, 101, 2267732.5, 8871250.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2024Q3 | [252, 109, 2079393.35, 6860750.0] | [252, 109, 2079393.35, 6860750.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2024Q4 | [165, 69, 1588686.6099999999, 4664975.0] | [165, 69, 1588686.6099999999, 4664975.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2025Q1 | [174, 70, 2349780.1399999997, 4723175.0] | [174, 70, 2349780.1399999997, 4723175.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2025Q2 | [227, 104, 2423450.63, 4984350.0] | [227, 104, 2423450.63, 4984350.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2025Q3 | [189, 85, 2063094.6900000004, 5102675.0] | [189, 85, 2063094.6900000004, 5102675.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2025Q4 | [215, 78, 2614983.63, 6100925.0] | [215, 78, 2614983.63, 6100925.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2026Q1 | [235, 82, 2413411.9899999998, 10619400.0] | [235, 82, 2413411.9899999998, 10619400.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2026Q2 | [251, 98, 2436952.33, 7455850.0] | [251, 98, 2436952.33, 7455850.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2026Q3 | [255, 86, 2290573.89, 7167575.0] | [255, 86, 2290573.89, 7167575.0] | Match | First quote calendar quarter; undated excluded |
| Sigma | Quarter 2026Q4 | [73, 36, 980799.11, 1727350.0] | [73, 36, 980799.11, 1727350.0] | Match | First quote calendar quarter; undated excluded |

## Result

{'Match': 377}
