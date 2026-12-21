import { $, num, money, pct, esc, panel, pair, cards, table, track, miniBars, field, syncSlidingPill, chartNote } from './ui.js'
import { dimensions, groupBy, loadDetails } from './explorer.js'
import { donutChart, trendChart } from './charts.js'
import { explainGroup } from './workspace.js'

const factors = [
  ['Sales Team','sales','estimator','owner'],
  ['Price & Margin','gap','band','tier','price','margin','target','floor','base'],
  ['Labor Cost','labor','cost','share','crew','expense'],
  ['Scope','scopes','scopeCount'],
  ['Phase','phase','days','prep','revisions'],
  ['Customer & Group','volume','customer','repeat','pricing','history','typical'],
  ['Business Line','line','type','structure']
]
const presets = [
  ['Business Line + Project Size','line','tier'],
  ['Price/Margin + Labor Cost','gap','cost'],
  ['Customer Group + Phase','repeat','phase']
]
const names = {
  tier:'Project size',gap:'Margin compared with target',band:'Margin tier',labor:'Quoted labor value',
  share:'Labor share of quote',phase:'Project phase',days:'Days from quote to decision',
  pricing:'Customer pricing tier (Green / Yellow / Red)',volume:'Number of bids per customer',
  owner:'Project owner',sales:'Salesperson',repeat:'Customer group · repeat bids'
}
const option = key=>[key,names[key]||dimensions[key][0]]
const sizeBands = 'Dollar bands are $0, under $10K, $10K–under $25K, $25K–under $50K, $50K–under $100K and $100K+.'
const marginBands = 'Percentage bands are 20% or less, over 20%–30%, over 30%–40%, and over 40%.'
const timeBands = 'Day ranges are same day, 1–7, 8–30, 31–60, 61–90 and over 90. Negative durations are grouped as dates out of order.'
const definitions = {
  sales:'Groups by recorded salesperson. Compare similar deal sizes, business lines and customer mix when interpreting employee performance.',
  estimator:'Groups by recorded estimator. Bid mix can influence each estimator’s observed conversion rate.',
  owner:'Groups by recorded opportunity owner in Salesforce.',
  tier:'T1 is $100K+, T2 is $50K to under $100K, and T3 is under $50K, using final quoted amount.',
  gap:'Quoted margin minus target margin, in percentage points. Groups are at or above target, up to 5 points below, over 5 to 10 below, and over 10 below.',
  band:'Compares quoted margin against the project’s target and minimum margin. At or above target, minimum to below target, and below minimum form the recorded bands.',
  price:'Groups by final quoted amount. '+sizeBands,
  base:'Groups by original quote amount before later revisions. '+sizeBands,
  margin:'Groups by project-level dollar-weighted quoted gross margin. '+marginBands,
  target:'Groups by dollar-weighted target gross margin. '+marginBands,
  floor:'Groups by dollar-weighted minimum gross margin. '+marginBands,
  labor:'Groups by the quoted labor value charged to the customer. '+sizeBands,
  cost:'Groups by internal labor cost from an optional supplemental CRM export. '+sizeBands,
  share:'Quoted labor divided by final quote. Groups are under 50%, 50–under 75%, 75–under 100%, 100%, and over 100%. Zero-dollar quotes have no recorded share.',
  crew:'Groups by recorded crew type: employees, contractors or mixed crews.',
  expense:'Groups by total estimated expense, which can include later changes. '+sizeBands,
  scopes:'Each project appears under every recorded work scope it includes. Scope rows overlap and their dollars cannot be added.',
  scopeCount:'Groups by the number of distinct work scopes recorded for a project.',
  phase:'Groups by project phase supplied through the optional project-details CSV.',
  days:'Elapsed days from first quote to final decision. '+timeBands+' This is a historical, post-outcome measure.',
  prep:'Elapsed days to first quote. '+timeBands,
  revisions:'Groups by recorded number of quote versions, with five or more grouped together.',
  volume:'Groups accounts by total bids in the locked portfolio: 1–4, 5–19 and 20+.',
  customer:'Groups by the recorded customer account name.',
  repeat:'Groups customers with one bid versus multiple bids in the locked portfolio.',
  pricing:'Groups by Green, Yellow or Red customer pricing level from a supplemental CRM export.',
  history:'Groups by the recorded customer conversion-history segment using the locked portfolio.',
  typical:'Groups customers by their average quote across the locked portfolio. '+sizeBands,
  line:'Groups by recorded business line, such as single-family remodeling or new construction.',
  type:'Groups by recorded project type.',
  structure:'Groups by fixed-bid or hourly-bid structure. Missing or invalid values appear as Not recorded.',
  season:'Groups by first-quote season; winter covers November–March.',
  year:'Groups by first-quote calendar year. 2023 and 2026 are partial years.',
  month:'Groups by first-quote calendar month.'
}
const tableDescription = 'Each row counts the projects matching its group. Win rate is won bids ÷ total bids. Average win and loss are the respective quoted dollars ÷ outcome counts. Lost value sums all lost quotes in the group; the red bar is relative to the largest loss value in this table. Click a group name to see calculations, deal sizes and recorded loss reasons.'
const labels = {
  'T1 · $100K+':'$100K+', 'T2 · $50K to under $100K':'$50K to under $100K','T3 · Under $50K':'Under $50K',
  'Floor to Target':'Minimum to below target','Above Target':'At or above target','Below Floor':'Below minimum',
  'Demo':'Demolition', 'Unmatched':'Not recorded'
}
const plain = value=>labels[value]||value
const millions = n=>'$'+(n/1e6).toFixed(1)+'M'
const heading=(number,title,sub)=>`<div class="step"><span>${number}</span><div><h3>${title}</h3>${sub?`<small>${sub}</small>`:''}</div></div>`
const pills=(items,id)=>`<div class="tier-controls" id="${id}">${items.map(([label],i)=>`<button data-choice="${i}" aria-pressed="${i===0}">${esc(label)}</button>`).join('')}</div>`
const info=`<button class="sig-info" aria-label="Compare the original brief with this report" popovertarget="snapshot">i</button>
  <div id="snapshot" popover><b>Why the averages changed</b>
  <p>The brief used 3,490 bids totaling $129.2M, with average losses of $49.7K and wins of $19.7K.</p>
  <p>These 3,491 closed bids average $46,336.88 lost and $22,008.55 won. The reason for the snapshot difference remains unconfirmed.</p></div>`

function core(){
  return heading(1,'Wins vs. losses by deal size','Larger projects account for most missed revenue.')+
    cards([
      ['Total quoted '+info,'$125.85M','3,491 closed bids','','Sum of final quoted amounts for all won and lost projects.'],
      ['Lost value','$93.37M','2,015 lost bids','risk','Sum of final quoted amounts for projects marked Lost.'],
      ['Win rate (count)','42.3%','25.8% dollar win rate · 1,476 wins','success','1,476 ÷ 3,491 bids. Dollar win rate is $32.48M won ÷ $125.85M quoted.'],
      ['Loss vs. win size','2.11×','$24,328 larger on average','','Average lost bid ($46,336.88) ÷ average won bid ($22,008.55).']
    ])+`<div class="core-grid">
    ${panel('<span class="bid-card-title"><svg class="bid-gavel" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(-45 12 12)"><rect x="4" y="3" width="12" height="7" rx="1"/><path d="M7 3v7M13 3v7M9 10v10a1 1 0 0 0 2 0V10"/></g><path d="M2 22h11M4 19h7v3"/></svg>Average bid size</span>',chartNote('Total quoted dollars for each outcome divided by its number of projects. Bar lengths compare the two averages.')+miniBars([['Won',22008.55,'$22,009','1,476 bids'],['Lost',46336.88,'$46,337','2,015 bids']],'outcome'))}
    <section class="card"><h3>Win rate by deal size</h3><p class="card-sub">Under $50K wins 47% of the time; $100K+ wins only 17%.</p>
    ${chartNote(definitions.tier+' '+tableDescription)}<div id="sizes"></div></section></div>
    <div class="pair">
      ${panel('Where lost dollars concentrate', chartNote('Each slice is the sum of lost project quote values in its tier divided by total portfolio lost value. The center is total lost value.')+`<div id="sig-donut"></div><small class="chart-caption">Bids of $50K+ represent 77% of lost value.</small>`)}
      ${panel('Quarterly bidding trend', `<div class="tier-controls has-sliding-pill" id="trendMode"><button data-tmode="dollars" aria-pressed="true">Dollars</button><button data-tmode="count" aria-pressed="false">Bid count</button><button data-tmode="rate" aria-pressed="false">Win rate</button></div><div id="trend-description"></div><div id="sig-trend"></div>`)}
    </div>`
}

function showTable(id,groups,rows,keys,initial='lost'){
  const box=$(id)
  const columns=[['group','Group'],['count','Total Bids'],['rate','Win Rate'],['avgWon','Avg Win / Avg Loss'],['lost','Lost Value']]
  let key=initial,dir=-1
  const max=Math.max(1,...groups.map(g=>g.lost))
  for(const g of groups) g.group=[plain(g.a),plain(g.b)].filter(Boolean).join(' · ')
  function draw(){
    const sorted=[...groups]
    if(key) sorted.sort((a,b)=>a[key]==null||b[key]==null ? Number(a[key]==null)-Number(b[key]==null) :
      dir*(key==='group'?a.group.localeCompare(b.group):a[key]-b[key]))
    const avg=n=>n==null?'—':money(n)
    box.innerHTML=table(columns.map(([k,title])=>`<button data-key="${k}" aria-label="Sort by ${title}" title="Sort by ${title}">${title}</button>`),
      sorted.map((g,i)=>[`<button class="explain-label" data-explain-row="${i}" aria-label="Explain ${esc(g.group)}" title="View explanation">${esc(g.group)}<span class="explain-cue" aria-hidden="true">↗</span></button>`,num(g.count),pct(g.rate),`<span class="good">${avg(g.avgWon)}</span> / ${avg(g.avgLost)}`,
        money(g.lost)+track(100*g.lost/max)]),'sig-table')
    box.querySelectorAll('[data-explain-row]').forEach(button=>{
      button.onclick=()=>{
        const group=sorted[Number(button.dataset.explainRow)]
        explainGroup(group.group,group.rows,rows,keys.map((dimension,i)=>option(dimension)[1]+' = '+plain(i?group.b:group.a)).join(' and ')+'. '+keys.map(dimension=>definitions[dimension]).join(' '))
      }
    })
    if(key) box.querySelector('[data-key="'+key+'"]').parentNode.setAttribute('aria-sort',dir===1?'ascending':'descending')
  }
  box.onclick=e=>{
    const button=e.target.closest('button[data-key]')
    if(!button) return
    const next=button.dataset.key
    dir=key===next?-dir:next==='group'?1:-1
    key=next
    draw()
    box.querySelector('[data-key="'+key+'"]').focus({preventScroll:true})
  }
  draw()
}

function actionPlan(rows){
  const reasons=[
    ['Stalled / No Decision','On hold without explanation','No decision after 60 days'],
    ['Price / Over Budget','Price above competitors','Over the owner’s budget'],
    ['Regular subcontractor or in-house crew','Regular subcontractor or in-house crew']
  ].map(([label,...tags])=>[label,rows.reduce((sum,r)=>sum+(!r.won&&r.lossReasons.some(reason=>tags.includes(reason))?r.amount:0),0)])
  const actions=[
    ['Check $50K+ bids before estimating','Confirm the budget, decision maker and award date before committing estimating hours.'],
    ['Offer tiered scope options','Price essential work and optional upgrades separately so the buyer can stay within budget.'],
    ['Fast-track repeat customers','Prioritize large bids from returning customers who have awarded Solid similar work.']
  ]
  return heading(4,'Why do we lose, and how can we win larger deals?','Sales teams recorded these reasons. Each bid counts once per reason and may appear in several bars.')+
    pair(panel('Top 3 reasons we lose',chartNote('Each bar sums the full quoted amount of lost projects tagged with a matching reason. Stalled combines holds and no decisions after 60 days; price combines competitor pricing and over-budget tags. Bar lengths are relative to the largest category.')+reasons.map(([label,n],i)=>`<div data-tip="${esc(`<b>${label}</b><br>${money(n)} in lost quote value`)}"><div class="spread"><span>${label}</span><b>${millions(n)}</b></div>${track(100*n/reasons[0][1],'coral',i*60)}</div>`).join(''),'sig-reasons'),
      panel('Top 3 actions to raise won deal size',actions.map(([title,body],i)=>`<div class="sig-action"><b>${i+1}. ${title}</b><div>${body}</div></div>`).join('')))
}

export function sigma({rows,supplements}){
  loadDetails(supplements)
  const options=[...new Set([...factors.flatMap(f=>f.slice(1)),...Object.keys(dimensions)])].map(option)
  $('#page').innerHTML=`<div class="sigma">
    ${core()}
    ${heading(2,'Performance by business driver','Select a category to compare win rates and lost dollars.')}
    ${panel('Driver Scorecard',chartNote(tableDescription)+pills(factors,'scorePills')+'<div class="sig-tools"><strong id="finding" aria-live="polite"></strong><div id="measure"></div></div><div id="score-description"></div><div id="scores"></div>')}
    ${heading(3,'Compare two drivers together','Spot where specific combinations outperform or fall behind.')}
    ${panel('Two-Factor Comparison',chartNote('Projects are grouped by both selected drivers simultaneously. '+tableDescription)+pills(presets,'comboPills')+'<div class="inputs">'+field('First driver','primary',options)+field('Second driver','secondary',options)+'<label>Search<input id="groupSearch" type="search" placeholder="Filter rows…"></label></div><p id="comparison" aria-live="polite"></p><div id="combo-description"></div><div id="combined"></div>')}
    ${actionPlan(rows)}</div>`
  showTable('#sizes',groupBy(rows,'tier').sort((a,b)=>b.a.localeCompare(a.a)),rows,['tier'],null)
  const tierColors={T1:'#dc2626',T2:'#d97706',T3:'#0d9488'}
  const tierLoss=['T1','T2','T3'].map(t=>{
    const sub=rows.filter(r=>r.tier===t&&!r.won)
    return {label:t==='T1'?'T1 · $100K+':t==='T2'?'T2 · $50K–$100K':'T3 · Under $50K',value:sub.reduce((s,r)=>s+r.amount,0),color:tierColors[t],extra:`${num(sub.length)} lost bids`}
  })
  $('#sig-donut').innerHTML=donutChart(tierLoss,{centerTop:'$93.4M',centerSub:'Lost value',size:204,formatVal:money})
  const qMap=new Map()
  for(const r of rows){
    if(!r.date||r.date.length<7) continue
    const y=r.date.slice(0,4), m=Number(r.date.slice(5,7)), q=`${y} Q${Math.ceil(m/3)}`
    if(!qMap.has(q)) qMap.set(q,{label:q,count:0,wins:0,wonVal:0,lostVal:0})
    const item=qMap.get(q); item.count++; item.wins+=r.won
    if(r.won) item.wonVal+=r.amount; else item.lostVal+=r.amount
  }
  const qSeries=[...qMap.values()].sort((a,b)=>a.label.localeCompare(b.label)).map(d=>({
    ...d,rate:d.count?d.wins/d.count:0,dollarRate:(d.wonVal+d.lostVal)?d.wonVal/(d.wonVal+d.lostVal):0
  }))
  const drawTrend=(mode,animate=true)=>{
    const modeBar=$('#trendMode')
    modeBar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tmode===mode)))
    syncSlidingPill(modeBar,'button[aria-pressed="true"]','x')
    const host=$('#sig-trend')
    if(animate) host.classList.remove('view-enter')
    host.innerHTML=trendChart(qSeries,mode)
    const explanation = {
      dollars:'Stacked bars sum won and lost quoted dollars for projects first quoted in each calendar quarter.',
      count:'Stacked bars count won and lost projects first quoted in each calendar quarter.',
      rate:'The solid line is won projects ÷ all projects; the dashed line is won quoted dollars ÷ total quoted dollars in each quarter.'
    }
    $('#trend-description').innerHTML=chartNote(explanation[mode]+' The horizontal axis is the first-quote quarter. '+num(rows.filter(r=>!r.date||r.date.length<7).length)+' undated projects are excluded; 2023 and 2026 are partial years.')
    if(animate){ void host.offsetWidth; host.classList.add('view-enter') }
  }
  $('#trendMode').onclick=e=>{const b=e.target.closest('[data-tmode]');if(b) drawTrend(b.dataset.tmode,true)}
  drawTrend('dollars',false)
  function choose(id,index){
    const bar=$(id)
    bar.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
    syncSlidingPill(bar,'button[aria-pressed="true"]','x')
  }
  function score(key){
    const groups=groupBy(rows,key).sort((a,b)=>b.lost-a.lost)
    const top=groups[0]
    const label=plain(top.a)
    const insights={
      sales:'Two salespeople handled $48.2M in lost bids. Compare project sizes before judging individual results.',
      line:'Single-family new construction lost $35.72M, compared with $29.05M for single-family remodeling.',
      gap:'Bids more than 10 percentage points below target margin won only 28.1% of the time.',
      scopes:'Bids including windows lost $73.53M. Scopes overlap, so their loss amounts cannot be added.',
      labor:'Bids with $100K+ in quoted labor won 15.6%. Quoted labor is the customer price, not internal cost.',
      share:'Labor share is quoted labor divided by the total quote. Zero-dollar quotes have no share.',
      days:'Bids that closed in 31–60 days won 22.8% of the time.',
      volume:'Solid won 48.05% of bids from customers requesting 20+ quotes, versus 26.08% for those requesting 1–4.'
    }
    $('#finding').textContent=insights[key]|| (label==='Not recorded' ? 'Groups reflect the details recorded on closed bids.' :
      label+' accounted for '+millions(top.lost)+' in losses and won '+pct(top.rate,1)+' of bids.')
    $('#score-description').innerHTML=chartNote(esc(definitions[key])+' Missing values are shown as Not recorded.')
    showTable('#scores',groups,rows,[key])
  }
  function selectScore(i){
    choose('#scorePills',i)
    const [, ...keys]=factors[i]
    $('#measure').innerHTML=field('Group by','single',keys.map(option))
    if(keys[0]==='phase'&&!rows.some(r=>dimensions.phase[1](r))) $('#single').value='days'
    $('#single').onchange=()=>score($('#single').value)
    score($('#single').value)
  }
  $('#scorePills').onclick=e=>{if(e.target.dataset.choice!=null) selectScore(+e.target.dataset.choice)}
  selectScore(0)
  const first=$('#primary'),second=$('#secondary'),search=$('#groupSearch')
  let groups=[]
  function filter(){
    const term=search.value.trim().toLowerCase()
    const result=groups.filter(g=>[plain(g.a),plain(g.b)].join(' ').toLowerCase().includes(term))
    if(result.length) showTable('#combined',result,rows,[first.value,second.value])
    else $('#combined').textContent='No matching groups. Try a shorter search.'
  }
  function compare(a,b){
    first.value=a
    second.value=b
    for(const opt of second.options) opt.disabled=opt.value===a
    choose('#comboPills',presets.findIndex(p=>p[1]===a&&p[2]===b))
    groups=groupBy(rows,a,b)
    const keys=[a,b]
    $('#combo-description').innerHTML=chartNote(keys.map(k=>esc(option(k)[1]+'. '+definitions[k])).join(' '))
    const blank=keys.find(k=>['cost','phase','pricing'].includes(k)&&rows.every(r=>['Not recorded','Unmatched',undefined,null].includes(dimensions[k][1](r))))
    const alternatives={cost:['labor','Compare quoted labor value'],phase:['days','Compare days to decision'],pricing:['volume','Compare customer bid counts']}
    const note=$('#comparison')
    note.textContent=keys.includes('scopes')?'A bid can include several scopes. Do not add the rows.':a==='line'&&b==='tier'?'Single-family new construction bids of $100K+ accounted for $20.36M in losses.':''
    if(blank){
      const [alt,label]=alternatives[blank]
      if(!keys.includes(alt)){
        const btn=document.createElement('button')
        btn.textContent=label
        btn.onclick=()=>compare(a===blank?alt:a,b===blank?alt:b)
        note.append(btn)
      }
    }
    search.value=''
    filter()
  }
  $('#comboPills').onclick=e=>{if(e.target.dataset.choice!=null) compare(...presets[e.target.dataset.choice].slice(1))}
  first.onchange=()=>compare(first.value,first.value===second.value?(first.value==='tier'?'line':'tier'):second.value)
  second.onchange=()=>compare(first.value,second.value)
  search.oninput=filter
  compare('line','tier')
}
