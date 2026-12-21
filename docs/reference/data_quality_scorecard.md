# Solid LLC Master Dataset — Data Quality Scorecard

## 1. Executive Summary (Before vs. After)

| Metric | Raw CRM Export | Clean Scope Master | Clean Opportunity Roll-Up |
|---|---:|---:|---:|
| Rows | 20,949 | 19,906 | 3,491 |
| Columns | 318 | 124 | 78 |
| Target `Won` Rows | — | 11,100 | 1,476 |
| Target `Loss` Rows | — | 8,806 | 2,015 |
| Change Order Rows (`is_change_order=True`) | — | 2,591 | 732 opps w/ CO |

## 2. Row Cleaning Funnel

| Step | Description | Rows Before | Rows After | Rows Removed | Cols Before | Cols After |
|---|---|---:|---:|---:|---:|---:|
| `drop_blank_rows` | Drop completely blank rows (all columns null) | 20,949 | 20,949 | 0 | 318 | 318 |
| `drop_exact_duplicates` | Drop exact duplicate rows across all raw columns | 20,949 | 20,710 | 239 | 318 | 318 |
| `drop_invalid_target_rows` | Drop rows with missing or non-final StageRenamed (e.g. Customer Responded) | 20,710 | 20,704 | 6 | 318 | 318 |
| `drop_test_records` | Drop production test/dummy opportunities (test, dummy, sandbox, do not use) | 20,704 | 20,689 | 15 | 318 | 318 |
| `extract_flags_and_drop_duplicate_workorders` | Preserve is_fully_canceled & is_change_order flags, then drop join-induced Duplicateworkorder rows | 20,689 | 19,906 | 783 | 318 | 320 |
| `normalize_text_and_scopes` | Strip whitespace on text columns and normalize ScopeNameMerged (e.g. Frame -> Framing) | 19,906 | 19,906 | 0 | 320 | 321 |
| `standardize_dates` | Replace 1970-01-01 placeholder dates with NaT and format dates as ISO-8601 | 19,906 | 19,906 | 0 | 321 | 321 |
| `audit_and_prune_columns` | Drop 100% empty, >95% null, constant, and redundant CRM BI columns; retain all schema-registered core features | 19,906 | 19,906 | 0 | 321 | 83 |
| `rename_and_typecast_columns` | Rename retained columns to snake_case, scale decimal margins x100 to %, and cast booleans/numerics cleanly | 19,906 | 19,906 | 0 | 83 | 83 |

## 3. Column Pruning Summary

Total raw columns: **318** | Retained raw columns: **80** | Dropped raw columns: **238**

| Drop Reason | Columns Dropped |
|---|---:|
| `constant_zero_variance` | 10 |
| `empty_100pct_null` | 3 |
| `high_missing_gt95pct` | 7 |
| `non_authoritative_or_redundant_target_alias` | 3 |
| `redundant_bi_date_decomposition` | 109 |
| `redundant_bi_display_text` | 17 |
| `redundant_bi_or_duplicate_alias` | 89 |

## 4. `Win_Loss Reasons.csv` Join Coverage

| Metric | Value |
|---|---:|
| Raw reason rows | 10,562 |
| Deduplicated `(Opportunity, ScopeFamily)` keys | 10,185 |
| Scope rows matched via `opportunity_id` | 16,015 |
| Scope rows matched via `opportunity_group_id` fallback | 2,160 |
| Total matched scope rows | 18,175 (91.30%) |

## 5. Ask 2 Project Tier Distribution (Opportunity Roll-Up)

| Project Tier | Opportunities | Won | Loss | Total Quoted ($) |
|---|---:|---:|---:|---:|
| T1: >= $100K | 306 | 52 | 254 | $56,850,092.39 |
| T2: $50K-$100K | 440 | 124 | 316 | $31,513,839.07 |
| T3: < $50K | 2,745 | 1,300 | 1,445 | $37,489,515.74 |

## 6. Leakage Guardrails (`pre_bid` vs. `post_outcome`)

| Feature Group | Scope Dataset Columns | Opportunity Roll-Up Columns | Live Day-Zero ML Allowed? |
|---|---:|---:|---|
| `identifier` | 18 | 5 | No (Entity Keys) |
| `target` | 2 | 2 | Target Variable |
| `pre_bid` | 48 | 44 | **Yes** |
| `post_outcome` | 56 | 27 | **No (Strictly Excluded — RCA / RAG Only)** |

## 7. Retained Raw Column Null Counts (Before vs. After Cleaning)

| Clean Column | Raw Column | Feature Group | Raw Nulls (%) | Clean Nulls (%) |
|---|---|---|---:|---:|
| `opportunity_id` | `Id` | `identifier` | 0 (0.00%) | 0 (0.00%) |
| `parent_opportunity_id` | `Solid_LLC_Parent_Opportunity__c` | `identifier` | 17,578 (83.91%) | 17,306 (86.94%) |
| `crm_parent_opportunity_id` | `ParentOpp` | `identifier` | 0 (0.00%) | 0 (0.00%) |
| `parent_opportunity_name` | `ParentOppName` | `identifier` | 0 (0.00%) | 0 (0.00%) |
| `opportunity_name` | `Name` | `identifier` | 0 (0.00%) | 0 (0.00%) |
| `account_id` | `AccountId` | `identifier` | 0 (0.00%) | 0 (0.00%) |
| `account_name` | `Account.Name` | `identifier` | 0 (0.00%) | 0 (0.00%) |
| `scope_id` | `Scope.Id` | `identifier` | 3,955 (18.88%) | 3,179 (15.97%) |
| `quote_id` | `Scope.Solid_LLC_Quote__c` | `identifier` | 3,955 (18.88%) | 3,179 (15.97%) |
| `synced_quote_id` | `SyncedQuoteId` | `identifier` | 4,028 (19.23%) | 3,244 (16.30%) |
| `quote_version_name` | `Scope.Quote.Name` | `identifier` | 3,958 (18.89%) | 3,179 (15.97%) |
| `record_type_id` | `RecordTypeId` | `identifier` | 0 (0.00%) | 0 (0.00%) |
| `project_id` | `Project.Id` | `identifier` | 8,942 (42.68%) | 8,686 (43.64%) |
| `project_name` | `Project.Name` | `identifier` | 8,945 (42.70%) | 8,686 (43.64%) |
| `project_number` | `Project.Solid_LLC_Project_Number__c` | `identifier` | 8,945 (42.70%) | 8,686 (43.64%) |
| `workorder_id` | `Workorder.Id` | `identifier` | 14,905 (71.15%) | 14,645 (73.57%) |
| `line_id` | `Line.Id` | `identifier` | 17,316 (82.66%) | 17,048 (85.64%) |
| `target_stage` | `StageRenamed` | `target` | 0 (0.00%) | 0 (0.00%) |
| `salesperson_name` | `SalesPersonMerged` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `estimator_name` | `EstimatorMerged` | `pre_bid` | 46 (0.22%) | 43 (0.22%) |
| `opportunity_owner_name` | `Owner.Name` | `pre_bid` | 6 (0.03%) | 0 (0.00%) |
| `scope_name` | `ScopeNameMerged` | `pre_bid` | 322 (1.54%) | 321 (1.61%) |
| `business_line` | `Solid_LLC_Business_Line__c` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `record_type_name` | `Recordtype_Name` | `pre_bid` | 6 (0.03%) | 0 (0.00%) |
| `resource_type_raw` | `ResourceType` | `pre_bid` | 17,582 (83.93%) | 17,312 (86.97%) |
| `resource_type_final` | `Final_RT` | `pre_bid` | 1,143 (5.46%) | 1,136 (5.71%) |
| `project_type` | `Solid_LLC_Project_Type__c` | `pre_bid` | 5,906 (28.19%) | 5,122 (25.73%) |
| `is_syncing_quote` | `Scope.Quote.IsSyncing` | `pre_bid` | 3,955 (18.88%) | 3,179 (15.97%) |
| `scope_count_flag` | `ScopeCountFlag` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `crm_row_number` | `RowNumber` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `target_margin_pct` | `PriceBook.Solid_LLC_Target_Margins__c` | `pre_bid` | 360 (1.72%) | 345 (1.73%) |
| `floor_margin_pct` | `PriceBook.Solid_LLC_Floor_Margins__c` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `target_bid_rate` | `PriceBook.Solid_LLC_Target_Bid_Rates__c` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `floor_bid_rate` | `PriceBook.Solid_LLC_Floor_Bid_Rates__c` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `quoted_margin_pct` | `MarginPercent` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `quoted_amount` | `ProjectQuoteAmt` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `scope_price` | `Price` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `quote_total_price` | `Scope.Quote.TotalPrice` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `labor_total` | `Scope.Solid_LLC_Labor_Total__c` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `estimated_expense` | `Expense` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `quoted_margin_dollars` | `Margin` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `opportunity_created_date` | `CreatedDate` | `pre_bid` | 0 (0.00%) | 0 (0.00%) |
| `scope_created_date` | `ScopeCreatedDate` | `pre_bid` | 0 (0.00%) | 321 (1.61%) |
| `quote_date` | `QuoteDatenew` | `pre_bid` | 0 (0.00%) | 3,179 (15.97%) |
| `scope_quote_date` | `Scope.Quote.Solid_LLC_Quote_Date__c` | `pre_bid` | 0 (0.00%) | 5,221 (26.23%) |
| `close_date` | `CloseDate` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `first_opportunity_close_date` | `FirstOpportunityClosedate` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `won_date` | `Won_Date__c` | `post_outcome` | 0 (0.00%) | 18,914 (95.02%) |
| `workorder_actual_start_date` | `Workorder.Solid_LLC_Actual_Start_Date__c` | `post_outcome` | 0 (0.00%) | 15,138 (76.05%) |
| `workorder_actual_end_date` | `Workorder.Solid_LLC_Actual_End_Date__c` | `post_outcome` | 0 (0.00%) | 16,102 (80.89%) |
| `first_scope_start_date` | `FirstScopeStartdate` | `post_outcome` | 0 (0.00%) | 15,465 (77.69%) |
| `last_scope_end_date` | `LastScopeEnddate` | `post_outcome` | 0 (0.00%) | 15,859 (79.67%) |
| `max_scope_end_date` | `MaxScopeEndDate` | `post_outcome` | 0 (0.00%) | 15,598 (78.36%) |
| `project_actual_start_date` | `Project.Solid_LLC_Project_Actual_Start_Date__c` | `post_outcome` | 0 (0.00%) | 9,511 (47.78%) |
| `project_actual_end_date` | `Project.Solid_LLC_Project_Actual_End_Date__c` | `post_outcome` | 0 (0.00%) | 11,213 (56.33%) |
| `max_project_end_date` | `MaxProjectEndDate` | `post_outcome` | 0 (0.00%) | 15,514 (77.94%) |
| `latest_billing_date` | `LatestAppl.LatestBillingDate` | `post_outcome` | 0 (0.00%) | 10,293 (51.71%) |
| `latest_paid_date` | `LatestAppl.LatestPaiddate` | `post_outcome` | 0 (0.00%) | 10,293 (51.71%) |
| `turnaround_quote_to_close_days` | `TurnaroundDateQuoteAndCloseDate` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `turnaround_won_to_scope_start_days` | `TurnaroundfromWontoScopeStart` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `turnaround_scope_start_to_end_days` | `TurnaroundfromScopeStarttoEnd` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `turnaround_project_start_to_end_days` | `TurnaroundDatePrjStartAndEnd` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `workorder_won_amount` | `WorkorderWonAmt` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `workorder_lost_amount` | `WorkorderLostAmt` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `labor_total_won` | `LabourTotalWon` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `labor_total_loss` | `LabourTotalLoss` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `actual_revenue` | `ActualRevenue` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `actual_expense` | `ActualExpense` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `actual_margin` | `ActualMargin` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `actual_margin_pct` | `ActualMarginPercent` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `actual_price` | `ActualPrice` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `workorder_actual_hours` | `Workorder.Solid_LLC_Actual_Hours__c` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `workorder_budget_dollars` | `Workorder.Solid_LLC_Budget_Dollars__c` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `incomplete_goback_count` | `Workorder.Solid_LLC_Incomplete_Goback_Count__c` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `project_billed_total` | `ProjectBilling.Billings.AcctSeed__Total__c` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `project_status` | `Project.Solid_LLC_Project_Status__c` | `post_outcome` | 8,945 (42.70%) | 8,686 (43.64%) |
| `workorder_status` | `Workorder.Status` | `post_outcome` | 14,905 (71.15%) | 14,645 (73.57%) |
| `is_project_completed` | `Iscompleted` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `is_scope_completed` | `IsScopecompleted` | `post_outcome` | 0 (0.00%) | 0 (0.00%) |
| `is_cancellation_opportunity` | `Solid_LLC_Is_Cancellation_Opportunity__c` | `post_outcome` | 6 (0.03%) | 0 (0.00%) |

## 8. Dropped Columns Audit Log

| Raw Column | Null Count | Null % | Unique Values | Drop Reason |
|---|---:|---:|---:|---|
| `Duplicateworkorder` | 19,906 | 100.00% | 0 | `empty_100pct_null` |
| `Workorder.ParentWorkOrderId` | 19,906 | 100.00% | 0 | `empty_100pct_null` |
| `Workorder.Solid_LLC_Scope_Of_Work__c` | 19,906 | 100.00% | 0 | `empty_100pct_null` |
| `FullCanceledStatus` | 19,810 | 99.52% | 1 | `high_missing_gt95pct` |
| `Isfullycanceled` | 19,784 | 99.39% | 1 | `high_missing_gt95pct` |
| `Won_Date__c_Day` | 18,914 | 95.02% | 31 | `high_missing_gt95pct` |
| `Won_Date__c_Month` | 18,914 | 95.02% | 10 | `high_missing_gt95pct` |
| `Won_Date__c_Quarter` | 18,914 | 95.02% | 4 | `high_missing_gt95pct` |
| `Won_Date__c_Week` | 18,914 | 95.02% | 38 | `high_missing_gt95pct` |
| `Won_Date__c_Year` | 18,914 | 95.02% | 2 | `high_missing_gt95pct` |
| `Workorder.Solid_LLC_Parent_Opportunity__c` | 17,989 | 90.37% | 755 | `redundant_bi_or_duplicate_alias` |
| `Line.Opportunit.Solid_LLC_Parent_Opportunity__c` | 17,331 | 87.06% | 731 | `redundant_bi_or_duplicate_alias` |
| `Line.Name` | 17,048 | 85.64% | 2,522 | `redundant_bi_or_duplicate_alias` |
| `ProjectBilling.Name` | 16,857 | 84.68% | 1,280 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Actual_End_Date__c_Day` | 16,102 | 80.89% | 31 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_End_Date__c_Month` | 16,102 | 80.89% | 12 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_End_Date__c_Quarter` | 16,102 | 80.89% | 4 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_End_Date__c_Week` | 16,102 | 80.89% | 53 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_End_Date__c_Year` | 16,102 | 80.89% | 4 | `redundant_bi_date_decomposition` |
| `LastScopeEnddate_Day` | 15,859 | 79.67% | 31 | `redundant_bi_date_decomposition` |
| `LastScopeEnddate_Month` | 15,859 | 79.67% | 12 | `redundant_bi_date_decomposition` |
| `LastScopeEnddate_Quarter` | 15,859 | 79.67% | 4 | `redundant_bi_date_decomposition` |
| `LastScopeEnddate_Week` | 15,859 | 79.67% | 53 | `redundant_bi_date_decomposition` |
| `LastScopeEnddate_Year` | 15,859 | 79.67% | 4 | `redundant_bi_date_decomposition` |
| `MaxScopeEndDate_Day` | 15,598 | 78.36% | 31 | `redundant_bi_date_decomposition` |
| `MaxScopeEndDate_Month` | 15,598 | 78.36% | 12 | `redundant_bi_date_decomposition` |
| `MaxScopeEndDate_Quarter` | 15,598 | 78.36% | 4 | `redundant_bi_date_decomposition` |
| `MaxScopeEndDate_Week` | 15,598 | 78.36% | 53 | `redundant_bi_date_decomposition` |
| `MaxScopeEndDate_Year` | 15,598 | 78.36% | 4 | `redundant_bi_date_decomposition` |
| `MaxProjectEndDate_Day` | 15,514 | 77.94% | 31 | `redundant_bi_date_decomposition` |
| `MaxProjectEndDate_Month` | 15,514 | 77.94% | 12 | `redundant_bi_date_decomposition` |
| `MaxProjectEndDate_Quarter` | 15,514 | 77.94% | 4 | `redundant_bi_date_decomposition` |
| `MaxProjectEndDate_Week` | 15,514 | 77.94% | 53 | `redundant_bi_date_decomposition` |
| `MaxProjectEndDate_Year` | 15,514 | 77.94% | 4 | `redundant_bi_date_decomposition` |
| `FirstScopeStartdate_Day` | 15,465 | 77.69% | 31 | `redundant_bi_date_decomposition` |
| `FirstScopeStartdate_Month` | 15,465 | 77.69% | 12 | `redundant_bi_date_decomposition` |
| `FirstScopeStartdate_Quarter` | 15,465 | 77.69% | 4 | `redundant_bi_date_decomposition` |
| `FirstScopeStartdate_Week` | 15,465 | 77.69% | 53 | `redundant_bi_date_decomposition` |
| `FirstScopeStartdate_Year` | 15,465 | 77.69% | 4 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_Start_Date__c_Day` | 15,138 | 76.05% | 31 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_Start_Date__c_Month` | 15,138 | 76.05% | 12 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_Start_Date__c_Quarter` | 15,138 | 76.05% | 4 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_Start_Date__c_Week` | 15,138 | 76.05% | 53 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_Start_Date__c_Year` | 15,138 | 76.05% | 4 | `redundant_bi_date_decomposition` |
| `ProjectandScopeKey` | 14,645 | 73.57% | 3,770 | `redundant_bi_or_duplicate_alias` |
| `ScopeStatusList` | 14,645 | 73.57% | 2 | `redundant_bi_or_duplicate_alias` |
| `StatusList` | 14,645 | 73.57% | 2 | `redundant_bi_or_duplicate_alias` |
| `Workorder.AccountId` | 14,645 | 73.57% | 260 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Opportunity__c` | 14,645 | 73.57% | 2,809 | `redundant_bi_or_duplicate_alias` |
| `Workorder.OwnerId` | 14,645 | 73.57% | 3 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Name_Scope__c` | 14,645 | 73.57% | 11 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Non_Billable_Change_Request__c` | 14,645 | 73.57% | 1 | `constant_zero_variance` |
| `Workorder.Solid_LLC_Opportunity__c` | 14,645 | 73.57% | 2,809 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Project__c` | 14,645 | 73.57% | 1,373 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Scope_RecordType__c` | 14,645 | 73.57% | 97 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Status_as_of_Date__c_Day` | 14,645 | 73.57% | 31 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Status_as_of_Date__c_Month` | 14,645 | 73.57% | 12 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Status_as_of_Date__c_Quarter` | 14,645 | 73.57% | 4 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Status_as_of_Date__c_Week` | 14,645 | 73.57% | 53 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Status_as_of_Date__c_Year` | 14,645 | 73.57% | 4 | `redundant_bi_date_decomposition` |
| `Workorder.WorkorderScopename` | 14,645 | 73.57% | 11 | `redundant_bi_or_duplicate_alias` |
| `Workorderscopeandprojectkey` | 14,645 | 73.57% | 3,770 | `redundant_bi_or_duplicate_alias` |
| `Project.Solid_LLC_Project_Actual_End_Date__c_Day` | 11,213 | 56.33% | 31 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_End_Date__c_Month` | 11,213 | 56.33% | 12 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_End_Date__c_Quarter` | 11,213 | 56.33% | 4 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_End_Date__c_Week` | 11,213 | 56.33% | 53 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_End_Date__c_Year` | 11,213 | 56.33% | 4 | `redundant_bi_date_decomposition` |
| `WonLoss.AmountWonLoss` | 10,453 | 52.51% | 2 | `redundant_bi_or_duplicate_alias` |
| `LatestAppl.AcctSeed__Paid_Date__c_Day` | 10,441 | 52.45% | 31 | `redundant_bi_date_decomposition` |
| `LatestAppl.AcctSeed__Paid_Date__c_Month` | 10,441 | 52.45% | 12 | `redundant_bi_date_decomposition` |
| `LatestAppl.AcctSeed__Paid_Date__c_Quarter` | 10,441 | 52.45% | 4 | `redundant_bi_date_decomposition` |
| `LatestAppl.AcctSeed__Paid_Date__c_Week` | 10,441 | 52.45% | 53 | `redundant_bi_date_decomposition` |
| `LatestAppl.AcctSeed__Paid_Date__c_Year` | 10,441 | 52.45% | 4 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestBillingDate_Day` | 10,293 | 51.71% | 31 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestBillingDate_Month` | 10,293 | 51.71% | 12 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestBillingDate_Quarter` | 10,293 | 51.71% | 4 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestBillingDate_Week` | 10,293 | 51.71% | 53 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestBillingDate_Year` | 10,293 | 51.71% | 4 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestPaiddate_Day` | 10,293 | 51.71% | 31 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestPaiddate_Month` | 10,293 | 51.71% | 12 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestPaiddate_Quarter` | 10,293 | 51.71% | 4 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestPaiddate_Week` | 10,293 | 51.71% | 53 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestPaiddate_Year` | 10,293 | 51.71% | 4 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_Start_Date__c_Day` | 9,511 | 47.78% | 31 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_Start_Date__c_Month` | 9,511 | 47.78% | 12 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_Start_Date__c_Quarter` | 9,511 | 47.78% | 4 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_Start_Date__c_Week` | 9,511 | 47.78% | 53 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_Start_Date__c_Year` | 9,511 | 47.78% | 4 | `redundant_bi_date_decomposition` |
| `LatestAppl.Project_Number__c` | 9,217 | 46.30% | 1,318 | `redundant_bi_or_duplicate_alias` |
| `LatestAppl.Solid_LLC_Project__c` | 9,217 | 46.30% | 1,318 | `redundant_bi_or_duplicate_alias` |
| `Project.Solid_LLC_Parent_Opportunity__c` | 8,686 | 43.64% | 1,388 | `redundant_bi_or_duplicate_alias` |
| `Scope.Quote.Solid_LLC_Quote_Date__c_Day` | 5,221 | 26.23% | 31 | `redundant_bi_date_decomposition` |
| `Scope.Quote.Solid_LLC_Quote_Date__c_Month` | 5,221 | 26.23% | 12 | `redundant_bi_date_decomposition` |
| `Scope.Quote.Solid_LLC_Quote_Date__c_Quarter` | 5,221 | 26.23% | 4 | `redundant_bi_date_decomposition` |
| `Scope.Quote.Solid_LLC_Quote_Date__c_Week` | 5,221 | 26.23% | 53 | `redundant_bi_date_decomposition` |
| `Scope.Quote.Solid_LLC_Quote_Date__c_Year` | 5,221 | 26.23% | 4 | `redundant_bi_date_decomposition` |
| `QuoteDatenew_Day` | 3,179 | 15.97% | 31 | `redundant_bi_date_decomposition` |
| `QuoteDatenew_Month` | 3,179 | 15.97% | 12 | `redundant_bi_date_decomposition` |
| `QuoteDatenew_Quarter` | 3,179 | 15.97% | 4 | `redundant_bi_date_decomposition` |
| `QuoteDatenew_Week` | 3,179 | 15.97% | 53 | `redundant_bi_date_decomposition` |
| `QuoteDatenew_Year` | 3,179 | 15.97% | 4 | `redundant_bi_date_decomposition` |
| `OppAndScopeKey` | 321 | 1.61% | 12,609 | `redundant_bi_or_duplicate_alias` |
| `OppAndScopeKeyAndStatus` | 321 | 1.61% | 40 | `redundant_bi_or_duplicate_alias` |
| `ParentOppAndScope` | 321 | 1.61% | 10,451 | `redundant_bi_or_duplicate_alias` |
| `ScopeAndSyncing` | 321 | 1.61% | 43 | `redundant_bi_or_duplicate_alias` |
| `ScopeCreatedDate_Day` | 321 | 1.61% | 31 | `redundant_bi_date_decomposition` |
| `ScopeCreatedDate_Month` | 321 | 1.61% | 12 | `redundant_bi_date_decomposition` |
| `ScopeCreatedDate_Quarter` | 321 | 1.61% | 4 | `redundant_bi_date_decomposition` |
| `ScopeCreatedDate_Week` | 321 | 1.61% | 53 | `redundant_bi_date_decomposition` |
| `ScopeCreatedDate_Year` | 321 | 1.61% | 4 | `redundant_bi_date_decomposition` |
| `ScopeNameChanged` | 321 | 1.61% | 10 | `redundant_bi_or_duplicate_alias` |
| `ScopeNameChanged2` | 321 | 1.61% | 11 | `redundant_bi_or_duplicate_alias` |
| `ScopeNameLossWon` | 321 | 1.61% | 20 | `redundant_bi_or_duplicate_alias` |
| `ScopeNameLossWon2` | 321 | 1.61% | 22 | `redundant_bi_or_duplicate_alias` |
| `Solid_LLC_Estimator__c` | 46 | 0.23% | 15 | `redundant_bi_or_duplicate_alias` |
| `User.Id` | 46 | 0.23% | 15 | `redundant_bi_or_duplicate_alias` |
| `User.Name` | 46 | 0.23% | 15 | `redundant_bi_or_duplicate_alias` |
| `ActualExpenseNew` | 0 | 0.00% | 10,053 | `redundant_bi_or_duplicate_alias` |
| `ActualMarginNew` | 0 | 0.00% | 10,723 | `redundant_bi_or_duplicate_alias` |
| `CloseDateAndStartDiff` | 0 | 0.00% | 31 | `redundant_bi_or_duplicate_alias` |
| `CloseDateMonth` | 0 | 0.00% | 12 | `redundant_bi_or_duplicate_alias` |
| `CloseDateQuarter` | 0 | 0.00% | 4 | `redundant_bi_or_duplicate_alias` |
| `CloseDateText` | 0 | 0.00% | 1,116 | `redundant_bi_display_text` |
| `CloseDateWeek` | 0 | 0.00% | 52 | `redundant_bi_or_duplicate_alias` |
| `CloseDateYear` | 0 | 0.00% | 4 | `redundant_bi_or_duplicate_alias` |
| `CloseDateYearText` | 0 | 0.00% | 4 | `redundant_bi_display_text` |
| `CloseDate_Day` | 0 | 0.00% | 31 | `redundant_bi_date_decomposition` |
| `CloseDate_Month` | 0 | 0.00% | 12 | `redundant_bi_date_decomposition` |
| `CloseDate_Month_Text` | 0 | 0.00% | 12 | `redundant_bi_display_text` |
| `CloseDate_Quarter` | 0 | 0.00% | 4 | `redundant_bi_date_decomposition` |
| `CloseDate_Quarter_Text` | 0 | 0.00% | 4 | `redundant_bi_display_text` |
| `CloseDate_Week` | 0 | 0.00% | 53 | `redundant_bi_date_decomposition` |
| `CloseDate_Year` | 0 | 0.00% | 4 | `redundant_bi_date_decomposition` |
| `CloseDate_day_epoch` | 0 | 0.00% | 1,116 | `redundant_bi_date_decomposition` |
| `CreatedDate_Day` | 0 | 0.00% | 31 | `redundant_bi_date_decomposition` |
| `CreatedDate_Month` | 0 | 0.00% | 12 | `redundant_bi_date_decomposition` |
| `CreatedDate_Quarter` | 0 | 0.00% | 4 | `redundant_bi_date_decomposition` |
| `CreatedDate_Week` | 0 | 0.00% | 53 | `redundant_bi_date_decomposition` |
| `CreatedDate_Year` | 0 | 0.00% | 4 | `redundant_bi_date_decomposition` |
| `CreatedDate_day_epoch` | 0 | 0.00% | 994 | `redundant_bi_date_decomposition` |
| `FirstOpportunityClosedate_Day` | 0 | 0.00% | 31 | `redundant_bi_date_decomposition` |
| `FirstOpportunityClosedate_Month` | 0 | 0.00% | 12 | `redundant_bi_date_decomposition` |
| `FirstOpportunityClosedate_Quarter` | 0 | 0.00% | 4 | `redundant_bi_date_decomposition` |
| `FirstOpportunityClosedate_Week` | 0 | 0.00% | 53 | `redundant_bi_date_decomposition` |
| `FirstOpportunityClosedate_Year` | 0 | 0.00% | 4 | `redundant_bi_date_decomposition` |
| `FirstOpportunityClosedate_day_epoch` | 0 | 0.00% | 674 | `redundant_bi_date_decomposition` |
| `FirstScopeStartdate_day_epoch` | 0 | 0.00% | 742 | `redundant_bi_date_decomposition` |
| `Flag` | 0 | 0.00% | 2 | `redundant_bi_or_duplicate_alias` |
| `IsCustomerResponded` | 0 | 0.00% | 1 | `constant_zero_variance` |
| `LastScopeEnddate_day_epoch` | 0 | 0.00% | 659 | `redundant_bi_date_decomposition` |
| `LatestAppl.AcctSeed__Balance__c` | 0 | 0.00% | 98 | `redundant_bi_or_duplicate_alias` |
| `LatestAppl.AcctSeed__Paid_Date__c` | 0 | 0.00% | 485 | `redundant_bi_or_duplicate_alias` |
| `LatestAppl.AcctSeed__Paid_Date__c_day_epoch` | 0 | 0.00% | 485 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestBillingDate_day_epoch` | 0 | 0.00% | 344 | `redundant_bi_date_decomposition` |
| `LatestAppl.LatestPaiddate_day_epoch` | 0 | 0.00% | 476 | `redundant_bi_date_decomposition` |
| `LatestAppl.TurnaroundFromProjectcompletedtoCollectiondate` | 0 | 0.00% | 173 | `redundant_bi_or_duplicate_alias` |
| `LatestBillingDateText` | 0 | 0.00% | 298 | `redundant_bi_display_text` |
| `LatestPaidDateText` | 0 | 0.00% | 432 | `redundant_bi_display_text` |
| `Line.TotalPrice` | 0 | 0.00% | 866 | `redundant_bi_or_duplicate_alias` |
| `Line.UnitPrice` | 0 | 0.00% | 821 | `redundant_bi_or_duplicate_alias` |
| `LineExpenseLoss` | 0 | 0.00% | 45 | `redundant_bi_or_duplicate_alias` |
| `LineExpenseWon` | 0 | 0.00% | 631 | `redundant_bi_or_duplicate_alias` |
| `LineItemMargin.Line_Bid_Margin` | 0 | 0.00% | 1,132 | `redundant_bi_or_duplicate_alias` |
| `LineItemMargin.Line_Expense` | 0 | 0.00% | 648 | `redundant_bi_or_duplicate_alias` |
| `LineItemMargin.Line_Margin_Percent` | 0 | 0.00% | 15 | `redundant_bi_or_duplicate_alias` |
| `LineItemMargin.W2_OR_1099` | 0 | 0.00% | 14 | `redundant_bi_or_duplicate_alias` |
| `LineMarginLoss` | 0 | 0.00% | 145 | `redundant_bi_or_duplicate_alias` |
| `LineMarginWon` | 0 | 0.00% | 1,048 | `redundant_bi_or_duplicate_alias` |
| `LineTotalPriceLost` | 0 | 0.00% | 124 | `redundant_bi_or_duplicate_alias` |
| `LineTotalPriceWon` | 0 | 0.00% | 833 | `redundant_bi_or_duplicate_alias` |
| `MaxProjectEndDateText` | 0 | 0.00% | 503 | `redundant_bi_display_text` |
| `MaxProjectEndDate_day_epoch` | 0 | 0.00% | 503 | `redundant_bi_date_decomposition` |
| `MaxScopeEndDateText` | 0 | 0.00% | 717 | `redundant_bi_display_text` |
| `MaxScopeEndDate_day_epoch` | 0 | 0.00% | 717 | `redundant_bi_date_decomposition` |
| `OppToFixedBid.Margin_Percent` | 0 | 0.00% | 12,628 | `redundant_bi_or_duplicate_alias` |
| `OppToFixedBid.Scope_Expense` | 0 | 0.00% | 13,053 | `redundant_bi_or_duplicate_alias` |
| `OppToFixedBid.Scope_Margin` | 0 | 0.00% | 13,589 | `redundant_bi_or_duplicate_alias` |
| `OppToFixedBid.Scope_Price` | 0 | 0.00% | 2,243 | `redundant_bi_or_duplicate_alias` |
| `OwnerId` | 0 | 0.00% | 26 | `redundant_bi_or_duplicate_alias` |
| `PriceBook.TargetMargin_new` | 0 | 0.00% | 28 | `redundant_bi_or_duplicate_alias` |
| `Primary_Sales_Person` | 0 | 0.00% | 19 | `redundant_bi_or_duplicate_alias` |
| `PrjEndDateText` | 0 | 0.00% | 419 | `redundant_bi_display_text` |
| `PrjStartDateText` | 0 | 0.00% | 571 | `redundant_bi_display_text` |
| `Project.Solid_LLC_Project_Actual_End_Date__c_day_epoch` | 0 | 0.00% | 419 | `redundant_bi_date_decomposition` |
| `Project.Solid_LLC_Project_Actual_Start_Date__c_day_epoch` | 0 | 0.00% | 571 | `redundant_bi_date_decomposition` |
| `ProjectJEExpense.JEExpense.AcctSeed__Credit__c` | 0 | 0.00% | 640 | `redundant_bi_or_duplicate_alias` |
| `ProjectJEExpense.JEExpense.AcctSeed__Debit__c` | 0 | 0.00% | 2,538 | `redundant_bi_or_duplicate_alias` |
| `ProjectJERevenue.JERevenue.AcctSeed__Credit__c` | 0 | 0.00% | 226 | `redundant_bi_or_duplicate_alias` |
| `ProjectJERevenue.JERevenue.AcctSeed__Debit__c` | 0 | 0.00% | 2 | `redundant_bi_or_duplicate_alias` |
| `ProjectNumberMeasure` | 0 | 0.00% | 1,389 | `redundant_bi_or_duplicate_alias` |
| `ProjectNumberText` | 0 | 0.00% | 1,389 | `redundant_bi_display_text` |
| `ProjectPayable.Payables.AcctSeed__Amount__c` | 0 | 0.00% | 989 | `redundant_bi_or_duplicate_alias` |
| `ProjectQuotesAmt_afterWorkorder` | 0 | 0.00% | 2,340 | `redundant_bi_or_duplicate_alias` |
| `ProjectStatusText` | 0 | 0.00% | 4 | `redundant_bi_display_text` |
| `QuoteBidDateText` | 0 | 0.00% | 865 | `redundant_bi_display_text` |
| `QuoteDatenew_day_epoch` | 0 | 0.00% | 865 | `redundant_bi_date_decomposition` |
| `RecordTypeAndOppKey` | 0 | 0.00% | 4,355 | `redundant_bi_or_duplicate_alias` |
| `RecordTypeFilter` | 0 | 0.00% | 4 | `redundant_bi_or_duplicate_alias` |
| `Scope.Quote.Name.Text` | 0 | 0.00% | 729 | `redundant_bi_display_text` |
| `Scope.Quote.Solid_LLC_Quote_Date__c_day_epoch` | 0 | 0.00% | 850 | `redundant_bi_date_decomposition` |
| `ScopeCreatedDate_day_epoch` | 0 | 0.00% | 986 | `redundant_bi_date_decomposition` |
| `ScopeEndDateText` | 0 | 0.00% | 659 | `redundant_bi_display_text` |
| `ScopeExpenseLoss` | 0 | 0.00% | 6,382 | `redundant_bi_or_duplicate_alias` |
| `ScopeExpensewon` | 0 | 0.00% | 3,263 | `redundant_bi_or_duplicate_alias` |
| `ScopeMarginLoss` | 0 | 0.00% | 6,485 | `redundant_bi_or_duplicate_alias` |
| `ScopeMarginWon` | 0 | 0.00% | 3,308 | `redundant_bi_or_duplicate_alias` |
| `ScopeNameDisplay` | 0 | 0.00% | 2 | `redundant_bi_or_duplicate_alias` |
| `ScopeStartDateText` | 0 | 0.00% | 742 | `redundant_bi_display_text` |
| `ScopeWonLoss` | 0 | 0.00% | 2 | `non_authoritative_or_redundant_target_alias` |
| `ScopeWonLoss_new` | 0 | 0.00% | 2 | `non_authoritative_or_redundant_target_alias` |
| `Solid_LLC_Parent_Opportunity__c_formula` | 0 | 0.00% | 412 | `redundant_bi_or_duplicate_alias` |
| `StageName` | 0 | 0.00% | 2 | `non_authoritative_or_redundant_target_alias` |
| `TodayDate` | 0 | 0.00% | 1 | `constant_zero_variance` |
| `TodayDate_Day` | 0 | 0.00% | 1 | `constant_zero_variance` |
| `TodayDate_Month` | 0 | 0.00% | 1 | `constant_zero_variance` |
| `TodayDate_Quarter` | 0 | 0.00% | 1 | `constant_zero_variance` |
| `TodayDate_Week` | 0 | 0.00% | 1 | `constant_zero_variance` |
| `TodayDate_Year` | 0 | 0.00% | 1 | `constant_zero_variance` |
| `TodayDate_day_epoch` | 0 | 0.00% | 1 | `constant_zero_variance` |
| `TurnaroundDatePrjStartAndEnd1` | 0 | 0.00% | 287 | `redundant_bi_or_duplicate_alias` |
| `TurnaroundFromProjectcompletedtoCollectiondate` | 0 | 0.00% | 160 | `redundant_bi_or_duplicate_alias` |
| `TurnaroundfromScopeStarttoEnd1` | 0 | 0.00% | 285 | `redundant_bi_or_duplicate_alias` |
| `WeekText` | 0 | 0.00% | 191 | `redundant_bi_display_text` |
| `Won_Date__c_day_epoch` | 0 | 0.00% | 130 | `redundant_bi_date_decomposition` |
| `WorkordeMargin` | 0 | 0.00% | 10,022 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Actual_End_Date__c_day_epoch` | 0 | 0.00% | 726 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_Actual_Start_Date__c_day_epoch` | 0 | 0.00% | 824 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_PM_Complete__c` | 0 | 0.00% | 94 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Price_Round__c` | 0 | 0.00% | 2,018 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Price__c` | 0 | 0.00% | 2,104 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Status_as_of_Date__c` | 0 | 0.00% | 834 | `redundant_bi_or_duplicate_alias` |
| `Workorder.Solid_LLC_Status_as_of_Date__c_day_epoch` | 0 | 0.00% | 834 | `redundant_bi_date_decomposition` |
| `Workorder.Solid_LLC_WO_Cost_From_Round__c` | 0 | 0.00% | 346 | `redundant_bi_or_duplicate_alias` |
| `Workorder.TotalPrice` | 0 | 0.00% | 1 | `constant_zero_variance` |
| `WorkorderCompleteStatus` | 0 | 0.00% | 2 | `redundant_bi_or_duplicate_alias` |
| `WorkorderExpense` | 0 | 0.00% | 10,102 | `redundant_bi_or_duplicate_alias` |
| `WorkorderPrice` | 0 | 0.00% | 3,125 | `redundant_bi_or_duplicate_alias` |
| `WorkorderStatusNew` | 0 | 0.00% | 2 | `redundant_bi_or_duplicate_alias` |
