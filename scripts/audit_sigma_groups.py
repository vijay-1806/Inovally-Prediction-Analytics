"""Cross-check every Sigma one- and two-factor grouping using independent Python aggregation.

Generate bindings with:
  node --experimental-default-type=module scripts/audit_ui.mjs > /tmp/solid-ui-audit.json
Then run:
  python scripts/audit_sigma_groups.py /tmp/solid-ui-audit.json
"""
import collections
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
rows = json.loads((ROOT/'dist/data/dashboard_data.json').read_text())['rows']
ui = json.loads(Path(sys.argv[1]).read_text())
UNKNOWN = 'Not recorded'

def size(v):
    if v is None:return UNKNOWN
    if v==0:return '$0'
    if v<10000:return 'Under $10K'
    if v<25000:return '$10K to under $25K'
    if v<50000:return '$25K to under $50K'
    if v<100000:return '$50K to under $100K'
    return '$100K+'

def margin(v):
    if v is None:return UNKNOWN
    if v<=20:return '20% or less'
    if v<=30:return 'Over 20% to 30%'
    if v<=40:return 'Over 30% to 40%'
    return 'Over 40%'

def timing(v):
    if v is None:return UNKNOWN
    if v<0:return 'Dates out of order'
    if v==0:return 'Same day'
    if v<=7:return '1–7 days'
    if v<=30:return '8–30 days'
    if v<=60:return '31–60 days'
    if v<=90:return '61–90 days'
    return 'Over 90 days'

def gap(v):
    if v is None:return UNKNOWN
    if v>=0:return 'At or above target'
    if v < -10:return 'Over 10 points below'
    if v < -5:return 'Over 5 to 10 points below'
    return 'Up to 5 points below'

def share(r):
    if not r['amount'] or r['labor'] is None:return UNKNOWN
    v=r['labor']/r['amount']
    if v>1:return 'Above 100% · check quote'
    if v==1:return '100%'
    if v>=.75:return '75% to under 100%'
    if v>=.5:return '50% to under 75%'
    return 'Under 50%'

def line(v):
    prefix, rest=v.split(' ',1)
    return {'SF':'Single-family','MF':'Multifamily','COM':'Commercial','IND':'Industrial'}.get(prefix,prefix)+' '+rest

labels={
 'tier':lambda r:{'T1':'T1 · $100K+','T2':'T2 · $50K to under $100K','T3':'T3 · Under $50K'}[r['tier']],
 'line':lambda r:line(r['line']),'sales':lambda r:r['sales'],'estimator':lambda r:r['estimator'],
 'owner':lambda r:r['owner'],'customer':lambda r:r['customer'],'repeat':lambda r:'One bid' if r['customerBids']==1 else 'Multiple bids',
 'volume':lambda r:'20+ bids' if r['customerBids']>=20 else '5–19 bids' if r['customerBids']>=5 else '1–4 bids',
 'history':lambda r:r['history'],'typical':lambda r:size(r['customerAverage']),'price':lambda r:size(r['amount']),'base':lambda r:size(r['base']),
 'margin':lambda r:margin(r['margin']),'target':lambda r:margin(r['target']),'floor':lambda r:margin(r['floor']),'gap':lambda r:gap(r['gap']),
 'band':lambda r:r['band'],'phase':lambda r:UNKNOWN,'cost':lambda r:UNKNOWN,'pricing':lambda r:UNKNOWN,'share':share,
 'labor':lambda r:size(r['labor']),'expense':lambda r:size(r['expense']),
 'crew':lambda r:{'W2':'Employees','1099':'Contractors','Both':'Mixed crew'}.get(r['crew']),
 'scopes':lambda r:sorted(set(r['scopes'] or [UNKNOWN])),'scopeCount':lambda r:str(r['scopeCount']) if r['scopeCount'] is not None else UNKNOWN,
 'type':lambda r:r['type'],'structure':lambda r:{'FB':'Fixed bid','HB':'Hourly bid'}.get(r['structure']),
 'prep':lambda r:timing(r['prep']),'days':lambda r:timing(r['days']) if r['date'] else UNKNOWN,
 'revisions':lambda r:'5 or more' if r['revisions']>=5 else str(r['revisions']),
 'season':lambda r:r['season'],'year':lambda r:r['date'][:4] if r['date'] else None,'month':lambda r:r['date'][:7] if r['date'] else None
}
assert set(labels)==set(ui['dimensionsList'])
independent={}
for dimension, fn in labels.items():
    values=[]
    for row in rows:
        value=fn(row)
        values.append(value if isinstance(value,list) else [UNKNOWN if value is None else value])
    assert all(sorted(a)==sorted(b) for a,b in zip(values,ui['dimLabels'][dimension])),dimension
    independent[dimension]=values

def digest(records):
    hashes=sorted(hashlib.sha256(json.dumps(record,ensure_ascii=False,separators=(',',':')).encode()).hexdigest() for record in records)
    return hashlib.sha256(''.join(hashes).encode()).hexdigest()

cents=[(int(row['won']),round(row['amount']*100)) for row in rows]
checked_groups=0
for combo in ui['combinations']:
    first,second=combo['first'],combo['second']
    groups=collections.defaultdict(lambda:[0,0,0,0])
    for i,(won,amount) in enumerate(cents):
        for a in independent[first][i]:
            for b in independent[second][i] if second else ['']:
                g=groups[a,b]
                g[0]+=1;g[1]+=won;g[2 if won else 3]+=amount
    assert len(groups)==combo['groups'],(first,second,'group count')
    assert digest([[a,b,*values] for (a,b),values in groups.items()])==combo['hash'],(first,second,'metric values')
    checked_groups+=len(groups)
print(f'{len(labels)} dimensions × {len(rows):,} projects; {len(ui["combinations"])} one/two-factor combinations; {checked_groups:,} group rows; all counts, wins, and integer-cent won/lost totals match.')
