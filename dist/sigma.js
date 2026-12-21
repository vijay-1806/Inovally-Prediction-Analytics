import { $, num, money, pct, esc, panel, pair, cards, table, track, miniBars, field, syncSlidingPill } from './ui.js'
import { dimensions, groupBy, loadDetails } from './explorer.js'
import { donutChart, trendChart } from './charts.js'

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
      ['Total quoted '+info,'$125.85M','3,491 closed bids'],
      ['Lost value','$93.37M','2,015 lost bids','risk'],
      ['Win rate (count)','42.3%','25.8% dollar win rate · 1,476 wins','success'],
      ['Loss vs. win size','2.11×','$24,328 larger on average']
    ])+`<div class="core-grid">
    ${panel('Average bid size',miniBars([['Won',22008.55,'$22,009','1,476 bids'],['Lost',46336.88,'$46,337','2,015 bids']],'outcome'))}
    <section class="card"><h3>Win rate by deal size</h3><p class="card-sub">Under $50K wins 47% of the time; $100K+ wins only 17%.</p>
    <div id="sizes"></div></section></div>
    <div class="pair">
      ${panel('Where lost dollars concentrate', `<div id="sig-donut"></div><small class="chart-caption">Bids of $50K+ represent 77% of lost value.</small>`)}
      ${panel('Quarterly bidding trend', `<div class="tier-controls has-sliding-pill" id="trendMode"><button data-tmode="dollars" aria-pressed="true">Dollars</button><button data-tmode="count" aria-pressed="false">Bid count</button><button data-tmode="rate" aria-pressed="false">Win rate</button></div><div id="sig-trend"></div>`)}
    </div>`
}

function showTable(id,groups,initial='lost'){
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
    box.innerHTML=table(columns.map(([k,title])=>`<button data-key="${k}" aria-label="Sort by ${title}">${title}<span aria-hidden="true">${key===k?(dir>0?' ↑':' ↓'):' ↕'}</span></button>`),
      sorted.map(g=>[esc(g.group),num(g.count),pct(g.rate),`<span class="good">${avg(g.avgWon)}</span> / ${avg(g.avgLost)}`,
        money(g.lost)+track(100*g.lost/max)]),'sig-table')
    if(key) box.querySelector('[data-key="'+key+'"]').parentNode.setAttribute('aria-sort',dir===1?'ascending':'descending')
  }
  box.onclick=e=>{
    const button=e.target.closest('button')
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
    pair(panel('Top 3 reasons we lose',reasons.map(([label,n],i)=>`<div data-tip="${esc(`<b>${label}</b><br>${money(n)} in lost quote value`)}"><div class="spread"><span>${label}</span><b>${millions(n)}</b></div>${track(100*n/reasons[0][1],'coral',i*60)}</div>`).join(''),'sig-reasons'),
      panel('Top 3 actions to raise won deal size',actions.map(([title,body],i)=>`<div class="sig-action"><b>${i+1}. ${title}</b><div>${body}</div></div>`).join('')))
}

export function sigma({rows,supplements}){
  loadDetails(supplements)
  const options=[...new Set([...factors.flatMap(f=>f.slice(1)),...Object.keys(dimensions)])].map(option)
  $('#page').innerHTML=`<div class="sigma">
    ${core()}
    ${heading(2,'Performance by business driver','Select a category to compare win rates and lost dollars.')}
    ${panel('Driver Scorecard',pills(factors,'scorePills')+'<div class="sig-tools"><strong id="finding" aria-live="polite"></strong><div id="measure"></div></div><div id="scores"></div>')}
    ${heading(3,'Compare two drivers together','Spot where specific combinations outperform or fall behind.')}
    ${panel('Two-Factor Comparison',pills(presets,'comboPills')+'<div class="inputs">'+field('First driver','primary',options)+field('Second driver','secondary',options)+'<label>Search<input id="groupSearch" type="search" placeholder="Filter rows…"></label></div><p id="comparison" aria-live="polite"></p><div id="combined"></div>')}
    ${actionPlan(rows)}</div>`
  showTable('#sizes',groupBy(rows,'tier').sort((a,b)=>b.a.localeCompare(a.a)),null)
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
    showTable('#scores',groups)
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
    if(result.length) showTable('#combined',result)
    else $('#combined').textContent='No matching groups. Try a shorter search.'
  }
  function compare(a,b){
    first.value=a
    second.value=b
    for(const opt of second.options) opt.disabled=opt.value===a
    choose('#comboPills',presets.findIndex(p=>p[1]===a&&p[2]===b))
    groups=groupBy(rows,a,b)
    const keys=[a,b]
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
