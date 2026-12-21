"""Reconcile dashboard data against rebuilt Salesforce exports without modifying source files.

Run with the upstream pipeline's Python environment:
  ../venv/bin/python scripts/audit_authenticity.py --rebuild
Or reuse an independently rebuilt directory: --rebuilt /tmp/...
Writes the detailed reconciliation to docs/AUTHENTICITY_RECONCILIATION.md.
"""
import argparse
import collections
import csv
import datetime
import hashlib
import json
import math
from pathlib import Path
import sys
import tempfile

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
UP = ROOT.parent / 'solid_llc_pipeline'
OUTPUT = UP / 'outputs'
EVAL = UP / 'solid_llc_pricing_root_cause_analysis' / 'outputs'
BENCH = OUTPUT / 'databricks_balanced_reproduction_20261219'
REPORT = ROOT / 'docs/AUTHENTICITY_RECONCILIATION.md'
MAPPING = {
    'name':'parent_opportunity_name','line':'business_line','sales':'salesperson_name',
    'estimator':'estimator_name','owner':'opportunity_owner_name','customer':'account_name',
    'type':'project_type','crew':'resource_type_final','structure':'record_type_name',
    'revisions':'quote_revision_count','scopeCount':'distinct_scope_count',
    'target':'weighted_target_margin_pct','floor':'weighted_floor_margin_pct',
    'band':'margin_guardrail_band','prep':'days_created_to_quote','won':'is_won',
    'amount':'total_quoted_amount','base':'base_bid_quoted_amount','date':'first_quote_date',
    'labor':'total_labor_amount','expense':'total_estimated_expense',
    'days':'turnaround_quote_to_close_days','gap':'margin_vs_target_pct','margin':'weighted_quoted_margin_pct'
}
LOSS_FLAGS = {
    'reason_price_too_high':'Price above competitors',
    'reason_on_hold_no_reason':'On hold without explanation',
    'reason_no_decision_60d':'No decision after 60 days',
    'missing_no_reason_logged':'No reason recorded',
    'reason_over_budget':'Over the owner’s budget',
    'reason_other_gc_selected':'Another general contractor won',
    'reason_regular_sub_or_inhouse':'Regular subcontractor or in-house crew',
    'reason_lost_financing':'Financing fell through'
}
WIN_FLAGS = {
    'reason_quality_or_experience':'Quality or experience',
    'reason_schedule_fit':'Fit the customer’s schedule','reason_only_bidder':'Only bidder',
    'reason_low_bidder':'Lowest bid'
}
REASON_EMPTY = 'Missing / No Reason Logged'
checks = []


def normalize(v):
    if isinstance(v, (list, dict)):
        return v
    if pd.isna(v):
        return None
    if isinstance(v, np.generic):
        return v.item()
    return v


def equal(a, b):
    a, b = normalize(a), normalize(b)
    if isinstance(a, (float, int)) and isinstance(b, (float, int)):
        return math.isclose(a, b, rel_tol=1e-10, abs_tol=1e-8)
    if isinstance(a, list) and isinstance(b, list):
        return len(a)==len(b) and all(equal(x,y) for x,y in zip(a,b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys()==b.keys() and all(equal(a[k],b[k]) for k in a)
    return a == b


def check(tab,metric,shown,actual,source,status=None):
    checks.append((tab,metric,shown,actual,status or ('Match' if equal(shown,actual) else 'Mismatch'),source))


def coverage(tab,metric,shown,actual,source):
    mismatches=[i for i,(a,b) in enumerate(zip(shown,actual)) if not equal(a,b)]
    n=max(len(shown),len(actual))
    mismatch=len(mismatches)+abs(len(shown)-len(actual))
    check(tab,metric,f'{n-mismatch:,}/{n:,} matching',f'{n:,}/{n:,} matching',source+ (f'; first mismatching indices {mismatches[:5]}' if mismatches else ''))


def load(path):
    return pd.read_csv(path,low_memory=False)


def tokens(text):
    return [REASON_EMPTY] if pd.isna(text) or not str(text).strip() else list(dict.fromkeys(str(text).split(' | ')))


def stats(rows):
    wins=rows[rows.is_won==1]; losses=rows[rows.is_won==0]
    w=float(wins.total_quoted_amount.sum()); l=float(losses.total_quoted_amount.sum())
    return [len(rows),len(wins),len(losses),w+l,w,l,len(wins)/len(rows),w/(w+l) if w+l else None,
            float(wins.total_quoted_amount.mean()),float(losses.total_quoted_amount.mean())]


def authoritative(scopes):
    # Independently implement the scope-count flag, then syncing/latest quote fallback.
    flagged=scopes.groupby('opportunity_id').scope_count_flag.transform('any')
    fallback=scopes[~flagged].sort_values(['is_syncing_quote','quote_date','quoted_amount'],ascending=False,na_position='last',kind='mergesort').drop_duplicates(['opportunity_id','scope_name'])
    return pd.concat([scopes[flagged & scopes.scope_count_flag],fallback],ignore_index=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--rebuild',action='store_true')
    parser.add_argument('--rebuilt',type=Path)
    parser.add_argument('--report',type=Path,default=REPORT)
    args=parser.parse_args()
    sys.path.insert(0,str(ROOT.parent))
    sys.path.insert(0,str(UP))
    if args.rebuild:
        from solid_llc_pipeline.solid_llc_master_dataset_builder import run_pipeline
        from solid_llc_pipeline.solid_llc_dataset_repository import CSVDatasetRepository
        args.rebuilt=Path(tempfile.mkdtemp(prefix='solid-auth-audit-'))
        run_pipeline(CSVDatasetRepository(search_dirs=[ROOT.parent/'Dataset']),output_dir=args.rebuilt)
    if not args.rebuilt:
        parser.error('Supply --rebuild or --rebuilt from a fresh raw-source rebuild.')
    master=load(args.rebuilt/'solid_llc_master_opportunity.csv')
    scopes=load(args.rebuilt/'solid_llc_master_scope.csv')
    for name,frame in [('solid_llc_master_opportunity.csv',master),('solid_llc_master_scope.csv',scopes)]:
        saved=load(OUTPUT/name)
        matches = 0
        for col in frame:
            a,b=saved[col],frame[col]
            if pd.api.types.is_numeric_dtype(a) and pd.api.types.is_numeric_dtype(b):
                matches += int(np.isclose(a,b,rtol=1e-10,atol=1e-8,equal_nan=True).sum())
            else:
                matches += int(a.fillna('<null>').astype(str).eq(b.fillna('<null>').astype(str)).sum())
        check('Source',name+' all cells',matches,frame.size,'Raw WLRatio + Win_Loss Reasons → clean/join/roll-up; exact except floating tolerance')
    ids=master.opportunity_group_id.tolist()
    data=json.loads((ROOT/'dist/data/dashboard_data.json').read_text())
    rows=data['rows']; keys=json.loads((ROOT/'data/project_keys.json').read_text())
    coverage('All','Project key order', [r['opportunity_group_id'] for r in keys],ids,'Opportunity group ID, exactly one per row')
    for key,col in [('account_id','account_id'),('won','is_won'),('amount','total_quoted_amount')]:
        coverage('All','Project keys '+key,[x[key] for x in keys],master[col].tolist(),'Rebuilt opportunity master')
    for key,col in MAPPING.items():
        vals=master[col]
        if key in ('sales','estimator'): vals=vals.fillna('Unassigned')
        if key=='name': vals=vals.fillna(master.opportunity_group_id)
        coverage('All','All project rows · '+key,[r[key] for r in rows],vals.tolist(),col+' in rebuilt opportunity master')
    membership=scopes.dropna(subset=['scope_name']).groupby('opportunity_group_id').scope_name.agg(lambda s:list(dict.fromkeys(s))).to_dict()
    accounts=master.groupby('account_id').total_quoted_amount
    coverage('Sigma','All scope memberships',[sorted(r['scopes'] or []) for r in rows],[sorted(membership.get(i,[])) for i in ids],'Distinct recorded historical scope names across clean scope rows')
    coverage('Sigma','Account bid counts',[r['customerBids'] for r in rows],accounts.transform('size').tolist(),'Count opportunities per account')
    coverage('Sigma','Account average quote',[r['customerAverage'] for r in rows],accounts.transform('mean').tolist(),'Mean final quote per account')
    coverage('All','Tier',[r['tier'] for r in rows],master.project_tier.str[:2].tolist(),'Final quoted amount thresholds')
    coverage('All','Season',[r['season'] for r in rows],master.quote_season.str.split().str[0].fillna('Undated').tolist(),'First quote month, winter Nov–Mar')
    reason_expected=[]
    for r in master.itertuples():
        labels=[label for col,label in LOSS_FLAGS.items() if hasattr(r,col) and getattr(r,col)]
        if not r.has_win_loss_reason: labels=['No reason recorded']
        reason_expected.append([] if r.is_won else labels or ['Other recorded reason'])
    coverage('Sigma','All grouped project reason labels',[r['lossReasons'] for r in rows],reason_expected,'Opportunity reason flags + missing flag; historical whole-project exposure')
    def wilson(n,p):
        z=1.95996398454
        d=1+z*z/n
        mid=(p+z*z/(2*n))/d
        h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
        return max(0,mid-h),min(1,mid+h)
    portfolio=master.is_won.mean()
    history={}
    for id_, group in master.groupby('account_id'):
        low,high=wilson(len(group),group.is_won.mean())
        history[id_]='Fewer than 10 bids' if len(group)<10 else 'Higher win rate' if low>portfolio else 'Lower win rate' if high<portfolio else 'No clear difference'
    coverage('Sigma','Customer history classifications',[r['history'] for r in rows],master.account_id.map(history).tolist(),'All-account win rate Wilson 95% interval compared with portfolio; min 10 bids')
    auth=authoritative(scopes); auth_groups=auth.groupby('opportunity_group_id')
    coverage('All','Quoted dollars independently summed from authoritative scopes',master.total_quoted_amount.tolist(),master.opportunity_group_id.map(auth_groups.quoted_amount.sum()).tolist(),'Scope flag or syncing/date/amount fallback, sum quoted_amount')
    alpha_source=(ROOT/'dist/alpha.js').read_text()
    import re
    label_list=json.loads(re.search(r'Raw CRM labels, in reason index order: (\[.*\])',alpha_source).group(1))
    lookup={label:i for i,label in enumerate(label_list)}
    # Read source-bound history rather than rely on the bundled reason constants.
    expected=collections.defaultdict(dict); price={}
    for i,r in enumerate(master.itertuples()):
        if not str(r.project_tier).startswith(('T1','T2')): continue
        if r.is_won:
            for label in tokens(r.win_loss_reasons_list): expected[str(i)][str(lookup[label])]=r.total_quoted_amount
        else:
            group=auth_groups.get_group(r.opportunity_group_id)
            for s in group.itertuples():
                for label in tokens(s.win_loss_reasons_list):
                    key=str(lookup[label]); expected[str(i)][key]=expected[str(i)].get(key,0)+s.quoted_amount
                if s.reason_price_too_high: price[str(i)]=price.get(str(i),0)+s.quoted_amount
    # Snapshot may live in the generated data bundle or legacy JS.
    bundled=data.get('reasonEvidence')
    actual_reason=bundled['projects'] if bundled else json.loads(re.sub(r'(?m)^(  )(\d+):',r'\1"\2":',re.search(r'const projectReasons = (\{.*?\n\})',alpha_source,re.S).group(1)).replace(',\n}','\n}'))
    actual_price=bundled['groupedPrice'] if bundled else json.loads(re.search(r'const groupedPriceValues = (\{[^\n]*\})',alpha_source).group(1))
    coverage('Alpha','Project-reason attribution and drill membership',[actual_reason.get(str(i)) for i in range(len(master))],[expected.get(str(i)) for i in range(len(master))],'Lost: each reason on authoritative scope; won: exact unique raw project tags')
    check('Alpha','Grouped competitor-price attribution per project',len(actual_price),len(price),'Authoritative scope price flag, each scope counted once')
    coverage('Alpha','Grouped competitor-price attribution amounts',[actual_price.get(str(i)) for i in range(len(master))],[price.get(str(i)) for i in range(len(master))],'Authoritative scope category flag per project')
    for tier in ['both','T1','T2','T3','portfolio']:
        mask=master.project_tier.str[:2].isin(['T1','T2']) if tier=='both' else master.project_tier.str.startswith(tier) if tier!='portfolio' else pd.Series(True,index=master.index)
        m=master[mask]; r=pd.DataFrame([rows[i] for i in m.index])
        w=r[r.won==1];l=r[r.won==0];wv=w.amount.sum();lv=l.amount.sum()
        shown=[len(r),len(w),len(l),wv+lv,wv,lv,len(w)/len(r),wv/(wv+lv),w.amount.mean(),l.amount.mean()]
        for label,ui,src in zip(['Projects','Won','Lost','Total quoted','Won quoted','Lost quoted','Project win rate','Dollar win rate','Average won','Average lost'],shown,stats(m)):
            check('Portfolio' if tier=='portfolio' else 'Alpha/Sigma',tier+' · '+label,ui,src,'Opportunity master grouped by tier and final outcome')
        if tier not in ['both','T1','T2']: continue
        a=data['alphaData'][tier]; wins=m[m.is_won==1]; losses=m[m.is_won==0]
        for label,key,src in [('Won','won',len(wins)),('Lost','lost',len(losses)),('Lost dollars','amount',losses.total_quoted_amount.sum()),('Missing target gap','missingTargets',m.margin_vs_target_pct.isna().sum())]:
            check('Alpha',tier+' cached '+label,a[key],src,'Rebuilt opportunity cohort')
        for col,series in zip(['total_quoted_amount','weighted_quoted_margin_pct','margin_vs_target_pct','distinct_scope_count'],a['averages']):
            check('Alpha',tier+' averages '+col,series,[wins[col].mean(),losses[col].mean()],'Mean of nonblank project values per outcome')
        for col,label in WIN_FLAGS.items():
            check('Alpha',tier+' '+label,dict(a['winReasons'])[label],int(wins[col].sum()),'Unique won opportunities with normalized reason flag')
        lost_scope=auth[auth.opportunity_group_id.isin(losses.opportunity_group_id)]
        categories={}
        for col,label in LOSS_FLAGS.items():
            g=lost_scope[lost_scope.win_loss_reasons_list.fillna('').str.strip().eq('')] if col=='missing_no_reason_logged' else lost_scope[lost_scope[col]==True]
            categories[label]=[g.opportunity_group_id.nunique(),g.quoted_amount.sum()]
        for label,n,value in a['lossReasons']:
            check('Alpha',tier+' grouped '+label,[n,value],categories[label],'Unique lost projects and sum of category-matching authoritative scope quotes')
        for outcome in [0,1]:
            group=m[m.is_won==outcome]
            for idx,label in enumerate(label_list):
                key=str(idx)
                ui=[actual_reason[str(i)][key] for i in group.index if key in actual_reason.get(str(i),{})]
                src=[expected[str(i)][key] for i in group.index if key in expected.get(str(i),{})]
                if not ui and not src: continue
                denominator=len(wins) if outcome else losses.total_quoted_amount.sum()
                check('Alpha',f'{tier} {"won" if outcome else "lost"} · {label}',[len(ui),sum(ui),round((len(ui) if outcome else sum(ui))/denominator*100,4)],[len(src),sum(src),round((len(src) if outcome else sum(src))/denominator*100,4)],'Count, attributed dollars, % share; reason overlap permitted and disclosed')
        check('Alpha',tier+' scatter eligible points',sum(rows[i]['gap'] is not None and rows[i]['amount']>0 for i in m.index),int((m.margin_vs_target_pct.notna()&(m.total_quoted_amount>0)).sum()),'One point per quote with recorded gap and positive amount; fields covered above')
    for tier in ['both','T1','T2']:
        m=master[master.project_tier.str[:2].isin(['T1','T2'])] if tier=='both' else master[master.project_tier.str.startswith(tier)]
        for col,field in [('weighted_target_margin_pct','target'),('quote_revision_count','revisions'),('turnaround_quote_to_close_days','days')]:
            for w in [1,0]:
                subset=m[m.is_won==w]; vals=[rows[i][field] for i in subset.index if rows[i][field] is not None]
                check('Alpha',f'{tier} {col} mean, {"won" if w else "lost"}',sum(vals)/len(vals) if vals else None,subset[col].mean(),'Mean over nonblank values in rebuilt opportunity master')
    # Every margin band cell.
    for tier,bands in data['alphaData']['margins'].items():
        for band,item in bands.items():
            g=master[master.project_tier.str.startswith(tier)&master.margin_guardrail_band.fillna('Missing').eq(band)]
            n,w,_,total,wv,*_=stats(g)
            check('Alpha',tier+' margin matrix '+band,[item['count'],item['wins'],item['dollarRate']],[n,w,wv/total if total else None],'Opportunity margin guardrail; dollar rate undefined at zero total')
    # All evidence chunks and historical prediction records.
    evidence=[e for f in sorted((ROOT/'dist/data/evidence').glob('[0-9]*.json'),key=lambda p:int(p.stem)) for e in json.loads(f.read_text())]
    check('Project explorer','Total evidence projects',len(evidence),len(master),'All 35 evidence chunks')
    for key,col in [('project_id','opportunity_group_id'),('name','parent_opportunity_name'),('customer','account_name'),('recorded_outcome','target_stage'),('base_amount','base_bid_quoted_amount'),('total_amount','total_quoted_amount'),('quote_date','first_quote_date')]:
        coverage('Project explorer',key,[e[key] for e in evidence],master[col].tolist(),'Rebuilt opportunity master')
    cfg=json.loads((UP/'dashboard/bid_model.json').read_text())
    model_frame=master.copy();model_frame['__account']=master.account_id
    model_frame['base_project_tier']=pd.cut(master.base_bid_quoted_amount,[-np.inf,50000,100000,np.inf],right=False,labels=['T3: < $50K','T2: $50K-$100K','T1: >= $100K']).astype('object')
    for col in cfg['input_columns']:
        coverage('Project explorer','Input '+col,[dict(e['fields']).get(col) for e in evidence],model_frame[col].tolist(),'Rebuilt opportunity/model feature definition')
    sg=scopes.groupby('opportunity_group_id',sort=False)
    flags=[]
    for r in master.itertuples():
        f=[]
        for col,label in [('first_quote_date','Quote date missing'),('weighted_target_margin_pct','Target margin missing'),('resource_type_final','Crew arrangement missing')]:
            if pd.isna(getattr(r,col)):f.append(label)
        if r.base_bid_quoted_amount==0:f.append('Base bid is recorded as zero')
        if r.has_change_order:f.append('Includes change orders; model input timing requires review')
        flags.append(f)
    coverage('Project explorer','All data-quality flags',[e['flags'] for e in evidence],flags,'Source null dates/margin/crew, zero base quote and change-order flag')
    coverage('Project explorer','Historical scope counts',[e['scope_rows'] for e in evidence],[len(sg.get_group(i)) for i in ids],'All clean historical scope rows per opportunity')
    scope_cols=['scope_name','quote_id','quote_date','quoted_amount','is_change_order','target_stage']
    scope_mismatches=0; scope_total=0
    for e,id_ in zip(evidence,ids):
        source=sg.get_group(id_)[scope_cols].to_dict('records')
        for a,b in zip(e['scopes'],source):
            scope_total+=1
            if not equal(a,b): scope_mismatches+=1
    check('Project explorer','Displayed scope record values',scope_total-scope_mismatches,scope_total,'Source scope rows in clean CSV order')
    check('Project explorer','Scope record coverage',sum(len(e['scopes']) for e in evidence),len(scopes),'All historical rows including revisions')
    predictions=load(BENCH/'predictions.csv').query("model == 'LightGBM_unbalanced'")
    coverage('Project explorer','699 saved evaluation probabilities',[evidence[i]['prediction']['probability'] for i in predictions.source_row],predictions.probability_win.tolist(),'Saved prediction CSV, same source row and model')
    check('Project explorer','Evaluation partition count',sum(e['partition']=='Evaluation' for e in evidence),len(predictions),'Saved prediction split')
    check('Project explorer','Evaluation partition IDs',sorted(e['id'] for e in evidence if e['partition']=='Evaluation'),sorted(predictions.source_row.tolist()),'Saved prediction split')
    check('Insights','Selected model full accuracy',cfg['evaluation']['full_correct']/cfg['evaluation']['full_rows'],(predictions.actual_is_won==predictions.predicted_048).mean(),'Saved LightGBM_unbalanced predictions @ 0.48')
    sample=predictions[predictions.test_100==True]
    check('Insights','Selected model fixed 100 accuracy',cfg['evaluation']['sample_correct']/cfg['evaluation']['sample_rows'],(sample.actual_is_won==sample.predicted_048).mean(),'Saved fixed diagnostic subset')
    full=load(EVAL/'model_comparison.csv')
    fixed=load(EVAL/'model_comparison_100.csv')
    check('Insights','Historical comparison accuracy (699)',.7396,float(full.accuracy.max()),'Historical model comparison CSV, best rounded accuracy')
    check('Insights','Historical comparison accuracy (100)',.76,float(fixed.accuracy.max()),'Historical 100-row comparison CSV, best rounded accuracy')
    diagnostic=load(ROOT.parent/'reports/databricks-audit/all_experiments.csv')
    check('Insights','Separate revision-count diagnostic (100)',.79,float(diagnostic.loc[diagnostic.experiment=='diagnostic_add_quote_revision_count','accuracy_100'].iloc[0]),'Databricks audit, later revision count diagnostic')
    # Reproduce all historical probabilities using locally saved model (trusted local artifact).
    import joblib
    artifact=UP/cfg['artifact_path']
    check('Model','Artifact fingerprint',hashlib.sha256(artifact.read_bytes()).hexdigest(),cfg['artifact_sha256'],'Selected model configuration')
    model=joblib.load(artifact)
    probs=model.predict_proba(model_frame[cfg['input_columns']])[:,list(model.classes_).index(1)]
    coverage('Project explorer','All historical model replay probabilities',[e['prediction']['probability'] for e in evidence],probs.tolist(),'Replayed saved model using reconstructed source features; historical, not prospective')
    coverage('Project explorer','All historical model replay outcomes',[e['prediction']['outlook'] for e in evidence],['Win' if p>=cfg['decision_threshold'] else 'Loss' for p in probs],'Verified saved model cutoff')
    # Data audit derived from fresh raw rebuild.
    score=load(args.rebuilt/'data_quality_scorecard.csv')
    retained=score[score.status=='RETAINED']
    lineage=json.loads((args.rebuilt/'column_lineage_map.json').read_text())
    audit=data.get('auditData',{})
    actual_audit={'scopeRows':len(scopes),'matchedReasons':int(re.search(r'Total matched scope rows \| ([\d,]+)',(args.rebuilt/'data_quality_scorecard.md').read_text()).group(1).replace(',','')),
                  'incompleteRetained':int((retained.clean_null_count>0).sum()),'highNullRetained':int((retained.clean_null_pct>=20).sum()),
                  'emptyDropped':int((score.drop_reason=='empty_100pct_null').sum()),'highNullDropped':int((score.drop_reason=='high_missing_gt95pct').sum()),
                  'excludedOpportunity':len(lineage['feature_groups_summary']['opportunity_dataset']['post_outcome']),
                  'excludedScope':len(lineage['feature_groups_summary']['scope_dataset']['post_outcome']),
                  'changeOrders':int(master.has_change_order.sum()),'retainedRawColumns':len(retained),'populatedReasons':int(scopes.has_win_loss_reason.sum()),'actualStartBlankRate':scopes.project_actual_start_date.isna().mean(),'wonDateBlankRate':scopes.won_date.isna().mean(),'duplicateRows':int(re.search(r'drop_exact_duplicates[^\n]*?\| [\d,]+ \| [\d,]+ \| ([\d,]+) \|',(args.rebuilt/'data_quality_scorecard.md').read_text()).group(1).replace(',','')),'duplicateWorkorders':int(re.search(r'extract_flags_and_drop_duplicate_workorders[^\n]*?\| [\d,]+ \| [\d,]+ \| ([\d,]+) \|',(args.rebuilt/'data_quality_scorecard.md').read_text()).group(1).replace(',',''))}
    for key,value in actual_audit.items():
        if key in audit:check('Insights',key,audit[key],value,'Fresh pipeline quality scorecard/lineage/source row flags')
    segments={
        'Four or more scopes':master.distinct_scope_count>=4,
        'One to three scopes':master.distinct_scope_count.between(1,3),
        'Winter':master.quote_season.str.startswith('Winter',na=False),
        'Other dated seasons':master.quote_season.notna()&~master.quote_season.str.startswith('Winter',na=False),
        '31–60 days to close':master.turnaround_quote_to_close_days.between(31,60),
        'Large >10pp below target':master.project_tier.str[:2].isin(['T1','T2'])&(master.margin_vs_target_pct< -10),
        'Large at/above target':master.project_tier.str[:2].isin(['T1','T2'])&(master.margin_vs_target_pct>=0)
    }
    dr=pd.DataFrame(rows)
    ui_masks=[dr.scopeCount>=4,dr.scopeCount.between(1,3),dr.season.eq('Winter'),~dr.season.isin(['Winter','Undated']),dr.days.between(31,60),dr.tier.isin(['T1','T2'])&(dr.gap< -10),dr.tier.isin(['T1','T2'])&(dr.gap>=0)]
    for (label,mask),ui in zip(segments.items(),ui_masks):
        g=master[mask]; r=dr[ui]
        check('Insights',label,[len(r),int(r.won.sum()),r.won.mean(),r.loc[r.won==0,'amount'].sum()],[len(g),int(g.is_won.sum()),g.is_won.mean(),g.loc[g.is_won==0,'total_quoted_amount'].sum()],'Count, wins, win rate, lost dollars; independent source masks')
    for key,col in [('Missing detailed project type','project_type'),('Missing first quote date','first_quote_date'),('Missing target margin','weighted_target_margin_pct'),('Missing crew','resource_type_final')]:
        field={'project_type':'type','first_quote_date':'date','weighted_target_margin_pct':'target','resource_type_final':'crew'}[col]
        check('Insights',key,int(dr[field].isna().sum()),int(master[col].isna().sum()),col+' blank count in opportunity master')
    missing_flag=pd.Series(reason_expected).map(lambda labels:'No reason recorded' in labels)
    shown_missing=dr[(dr.won==0)&dr.lossReasons.map(lambda labels:not labels or 'No reason recorded' in labels)]
    check('Insights','Missing-reason lost projects and whole-project dollars',[len(shown_missing),shown_missing.amount.sum()],[int(missing_flag.sum()),master.loc[missing_flag,'total_quoted_amount'].sum()],'Missing reason flag, lost opportunities only')
    model_data=data['modelEvidence']
    check('Insights','Displayed selected model full correct/total',[model_data['fullCorrect'],model_data['fullRows']],[int((predictions.actual_is_won==predictions.predicted_048).sum()),len(predictions)],'Saved evaluation predictions')
    check('Insights','Displayed selected model diagnostic correct/total',[model_data['sampleCorrect'],model_data['sampleRows']],[int((sample.actual_is_won==sample.predicted_048).sum()),len(sample)],'Saved evaluation predictions, fixed diagnostic subset')
    check('Insights','Displayed historical full comparison accuracy',model_data['comparisonFullAccuracy'],float(full.accuracy.max()),'Saved historical comparison CSV')
    raw100=load(OUTPUT/'local_pre_bid_100_review_20261219/all_model_predictions.csv')
    best100=raw100.assign(correct=raw100.actual_is_won==raw100.predicted_is_won).groupby('model').correct.agg(['sum','size']).sort_values('sum',ascending=False).iloc[0]
    check('Insights','Displayed historical 100 accuracy',[model_data['comparisonSampleCorrect'],model_data['comparisonSampleRows']],[best100['sum'],best100['size']],'Saved per-case historical evaluation predictions')
    check('Insights','Displayed revision diagnostic accuracy',model_data['revisionDiagnosticAccuracy'],float(diagnostic.loc[diagnostic.experiment=='diagnostic_add_quote_revision_count','accuracy_100'].iloc[0]),'Saved audit all_experiments.csv')
    # Project/case denominators and actual margin arithmetic are explicit.
    scatter=master[master.project_tier.str[:2].isin(['T1','T2']) & master.margin_vs_target_pct.notna() & master.total_quoted_amount.gt(0)]
    check('Alpha','All plotted margin gap arithmetic within 0.0001 pp',int(np.isclose(scatter.weighted_quoted_margin_pct-scatter.weighted_target_margin_pct,scatter.margin_vs_target_pct,rtol=0,atol=.000101).sum()),len(scatter),'Weighted quoted minus target margin; upstream fields independently rounded to 4 decimals')
    # Full quarterly series reconciled per bucket.
    for quarter,group in master[master.first_quote_date.notna()].groupby(pd.to_datetime(master.first_quote_date).dt.to_period('Q')):
        mask=pd.to_datetime(dr.date).dt.to_period('Q')==quarter
        g=dr[mask]
        check('Sigma','Quarter '+str(quarter),[len(g),int(g.won.sum()),g.loc[g.won==1,'amount'].sum(),g.loc[g.won==0,'amount'].sum()],[len(group),int(group.is_won.sum()),group.loc[group.is_won==1,'total_quoted_amount'].sum(),group.loc[group.is_won==0,'total_quoted_amount'].sum()],'First quote calendar quarter; undated excluded')
    inventory=[ROOT.parent/'Dataset/WLRatio_Final_Deferred_CS_2026-12-10.csv',ROOT.parent/'Dataset/Win_Loss Reasons.csv',OUTPUT/'solid_llc_master_scope.csv',OUTPUT/'solid_llc_master_opportunity.csv',OUTPUT/'solid_llc_master.csv',OUTPUT/'data_quality_scorecard.csv',OUTPUT/'data_quality_scorecard.md',OUTPUT/'column_lineage_map.json',OUTPUT/'solid_llc_pre_bid_test.csv',OUTPUT/'solid_llc_pre_bid_manifest.json',EVAL/'model_comparison.csv',EVAL/'model_comparison_100.csv',OUTPUT/'local_pre_bid_100_review_20261219/all_model_predictions.csv',BENCH/'predictions.csv',BENCH/'all_comparisons.csv',BENCH/'protocol.json',ROOT.parent/'reports/databricks-audit/all_experiments.csv',UP/'dashboard/bid_model.json',artifact,ROOT/'dist/data/dashboard_data.json',ROOT/'data/project_keys.json',ROOT/'dist/data/supplements.json',*sorted((ROOT/'docs/reference').glob('*')),*sorted((ROOT/'dist/data/evidence').glob('*.json'))]
    def fmt(v):
        if isinstance(v,(list,dict)):
            if isinstance(v,list) and len(v)>12:return f'{len(v)} values (exact sequence checked)'
            return json.dumps([round(x,10) if isinstance(x,float) else x for x in v] if isinstance(v,list) else v,default=lambda x:normalize(x),ensure_ascii=False)
        value=normalize(v)
        if isinstance(value,float):return format(value,'.12g')
        return str(value)
    def safe(v):return fmt(v).replace('|','\\|').replace('\n',' ')
    out=['# Solid LLC authenticity reconciliation','',f'Rebuilt source directory: raw export replay ({len(master):,} opportunities, {len(scopes):,} scope rows). Numerical tolerance: 1e-8 absolute / 1e-10 relative. Percentages are checked before presentation rounding. Source file timestamps are filesystem metadata, not Salesforce refresh dates.','',
         '## Source inventory','','| Source | Rows / columns | Modified (UTC) | SHA-256 |','|---|---:|---|---|']
    for path in inventory:
        if not path.exists():continue
        dims='—'
        if path.suffix=='.csv':
            with path.open(encoding='utf-8-sig',newline='') as fh:
                reader=csv.reader(fh); cols=len(next(reader,[])); dims=f'{sum(1 for _ in reader):,} × {cols}'
        elif path.suffix=='.json':
            obj=json.loads(path.read_text())
            if isinstance(obj,list):dims=f'{len(obj):,} records'
            elif 'rows' in obj and isinstance(obj['rows'],list):dims=f'{len(obj["rows"]):,} records'
            else:dims=f'{len(obj)} top-level keys'
        modified=datetime.datetime.fromtimestamp(path.stat().st_mtime,datetime.timezone.utc).isoformat(timespec='seconds')
        out.append(f'| `{path.relative_to(ROOT.parent)}` | {dims} | {modified} | `{hashlib.sha256(path.read_bytes()).hexdigest()}` |')
    out+=['','## Reconciliation table','','| Tab | Metric / label | Shown / bundled value | Authentic dataset value | Status | Exact source & rule |','|---|---|---|---|---|---|']
    out.extend('| '+' | '.join(safe(v) for v in row)+' |' for row in checks)
    counts=collections.Counter(row[4] for row in checks)
    out.extend(['','## Result','',str(dict(counts))])
    args.report.write_text('\n'.join(out)+'\n')
    print(counts)
    for row in checks:
        if row[4]!='Match':print(row[0],row[1],str(row[2])[:120],str(row[3])[:120])
    print(args.report)
    if counts.get('Mismatch',0):
        raise SystemExit(1)

if __name__=='__main__':
    main()
