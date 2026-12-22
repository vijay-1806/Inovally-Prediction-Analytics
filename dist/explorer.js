import { $, num, money, pct, esc, field, panel, table, track, totals } from './ui.js'
import { pricingLabels } from './alpha.js'

const tierLabels = {T1:'T1 · $100K+', T2:'T2 · $50K to under $100K', T3:'T3 · Under $50K'}
const unknown = 'Not recorded'
const sizeBand = value => {
  if(value==null) return unknown
  if(value===0) return '$0'
  if(value<10000) return 'Under $10K'
  if(value<25000) return '$10K to under $25K'
  if(value<50000) return '$25K to under $50K'
  if(value<100000) return '$50K to under $100K'
  return '$100K+'
}
function marginBand(value){
  if(value==null) return unknown
  if(value<=20) return '20% or less'
  if(value<=30) return 'Over 20% to 30%'
  if(value<=40) return 'Over 30% to 40%'
  return 'Over 40%'
}
function timing(days){
  if(days==null) return unknown
  if(days<0) return 'Dates out of order'
  if(days===0) return 'Same day'
  if(days<=7) return '1–7 days'
  if(days<=30) return '8–30 days'
  if(days<=60) return '31–60 days'
  if(days<=90) return '61–90 days'
  return 'Over 90 days'
}

let extra
function laborShare(row){
  if(!row.amount || row.labor==null) return unknown
  const share=row.labor/row.amount
  if(share>1) return 'Above 100% · check quote'
  if(share===1) return '100%'
  if(share>=.75) return '75% to under 100%'
  if(share>=.5) return '50% to under 75%'
  return 'Under 50%'
}
export const dimensions = {
  tier:['Project size',r=>tierLabels[r.tier]],
  line:['Business line',r=>r.line.replace(/^SF /,'Single-family ').replace(/^MF /,'Multifamily ').replace(/^COM /,'Commercial ').replace(/^IND /,'Industrial ')],
  sales:['Sales team · salesperson',r=>r.sales],
  estimator:['Estimator',r=>r.estimator],
  owner:['Opportunity owner',r=>r.owner],
  customer:['Customer',r=>r.customer],
  repeat:['Customer group · repeat bids',r=>r.customerBids===1?'One bid':'Multiple bids'],
  volume:['Customer group · bid count',r=>r.customerBids>=20?'20+ bids':r.customerBids>=5?'5–19 bids':'1–4 bids'],
  history:['Customer group · historical conversion',r=>r.history],
  typical:['Customer group · average bid',r=>sizeBand(r.customerAverage)],
  price:['Total quoted price',r=>sizeBand(r.amount)],
  base:['Base bid amount (excluding change orders)',r=>sizeBand(r.base)],
  margin:['Quoted margin',r=>marginBand(r.margin)],
  target:['Target margin',r=>marginBand(r.target)],
  floor:['Minimum margin',r=>marginBand(r.floor)],
  gap:['Margin vs. target',r=>{
    if(r.gap==null) return unknown
    if(r.gap>=0) return 'At or above target'
    if(r.gap < -10) return 'Over 10 points below'
    return r.gap < -5 ? 'Over 5 to 10 points below' : 'Up to 5 points below'
  }],
  band:['Price / Margin tier',r=>r.band],
  phase:['Project phase',r=>extra[r.id]?.phase],
  cost:['Internal labor cost',r=>sizeBand(extra[r.id]?.cost)],
  share:['Labor share %',laborShare],
  pricing:['Pricing tier · Green / Yellow / Red',r=>pricingLabels()?.[r.id]??unknown],
  labor:['Quoted labor value',r=>sizeBand(r.labor)],
  expense:['Total estimated expense',r=>sizeBand(r.expense)],
  crew:['Crew type',r=>({W2:'Employees','1099':'Contractors',Both:'Mixed crew'})[r.crew]],
  scopes:['Scope of work',r=>r.scopes.length?r.scopes:[unknown]],
  scopeCount:['Number of scopes',r=>r.scopeCount==null?unknown:String(r.scopeCount)],
  type:['Project type',r=>r.type],
  structure:['Bid structure',r=>({FB:'Fixed bid',HB:'Hourly bid'})[r.structure]],
  prep:['Days to first quote',r=>timing(r.prep)],
  days:['Recorded quote to close',r=>r.date?timing(r.days):unknown],
  revisions:['Historical scope records',r=>r.revisions>=5?'5 or more':String(r.revisions)],
  season:['Quote season',r=>r.season],
  year:['Quote year',r=>r.date?.slice(0,4)],
  month:['Quote month',r=>r.date?.slice(0,7)]
}
const presets = [
  ['Size & business line','tier','line'],
  ['Sales & estimating','sales','estimator'],
  ['Customer groups & size','volume','tier'],
  ['Scope & margin','scopes','gap'],
  ['Labor value & timing','labor','days'],
  ['Quote year','year',''],
  ['Quote season','season',''],
  ['Customer history','history',''],
  ['Project type & scope count','type','scopeCount'],
  ['Historical scope records & turnaround','revisions','prep'],
  ['Phase & labor cost','phase','cost'],
  ['Price tier & labor share','band','share'],
  ['Customer & repeat bids','customer','volume'],
  ['Customer group & pricing tier','volume','pricing'],
  ['Project size & price tier','tier','band']
]

export function stats(rows){
  const [count,rate,won,lost] = totals(rows)
  const wins = Math.round(count*rate)
  const losses = count-wins
  return {count,rate,won,lost,wins,losses, dollarRate:won+lost ? won/(won+lost) : null,
    avgWon:wins?won/wins:null,avgLost:losses?lost/losses:null}
}

function labels(row,key){
  const value = dimensions[key][1](row) ?? unknown
  return Array.isArray(value)?[...new Set(value)]:[value]
}

export function groupBy(rows, first, second){
  const groups = new Map()
  for(const row of rows){
    for(const a of labels(row,first)){
      for(const b of second?labels(row,second):['']){
        const key=JSON.stringify([a,b])
        if(!groups.has(key)) groups.set(key,{a,b,rows:[]})
        groups.get(key).rows.push(row)
      }
    }
  }
  return Array.from(groups.values(),group=>({...group,...stats(group.rows)}))
}

export function loadDetails(supplements={}){
  extra = supplements.detailsError ? {} : supplements.details ?? {}
}

export function explorer(){
  return panel('Compare factors on their own or together',`
    <p>Choose one factor or combine two. Select a group in the table to narrow the comparison.</p>
    <div class="tier-controls" id="presets">${presets.map(([label],i)=>`<button data-preset="${i}">${label}</button>`).join('')}</div>
    <div class="inputs">
      ${field('Compare by','primary',[])}
      ${field('Combine with','secondary',[])}
      <label>Find a group<input type="search" id="groupSearch" placeholder="Name or category"></label>
      <button id="resetGroups">Reset</button>
    </div>
    <div id="selections"></div>
    <p id="groupTotals" class="fair" aria-live="polite"></p>
    <div id="groupTable"></div>
    <div id="groupNotes"></div>
    <small id="coverage"></small>`)
}

export function setupExplorer(rows,phaseOne=false,supplements={}){
  loadDetails(supplements)
  const measures = [
    ['count','Bids',num],['rate','Win Rate',pct],
    ...(phaseOne ? [['dollarRate','Dollars Won %',pct],['won','Won Dollars',money]]
                  : [['avgWon','Avg. win',money],['avgLost','Avg. loss',money]]),
    ['lost','Lost Dollars',money]
  ]
  const first = $('#primary')
  const second = $('#secondary')
  const search = $('#groupSearch')
  const tableBox = $('#groupTable')
  const selected = new Map()
  let groups = []
  let sort = 'lost'
  let order = -1

  function setDimensions(a,b){
    const choices = Object.entries(dimensions)
    first.replaceChildren(...choices.map(([key,[label]])=>new Option(label,key)))
    first.value=a
    second.replaceChildren(new Option('None · one factor',''),
      ...choices.filter(([key])=>key!==a).map(([key,[label]])=>new Option(label,key)))
    second.value=a===b?'':b
  }

  function renderTable(){
    const term=search.value.trim().toLowerCase()
    const filtered=groups.filter(({a,b})=>(a+' '+b).toLowerCase().includes(term))
    if(!filtered.length){
      tableBox.innerHTML='<p>No matching group. Clear the search or reset the comparison.</p>'
      return
    }
    filtered.sort((left,right)=>{
      const a=left[sort], b=right[sort]
      if(a==null || b==null) return Number(a==null)-Number(b==null)
      return order*(typeof a==='string'?a.localeCompare(b):a-b)
    })
    const headings=[['a',dimensions[first.value][0]]]
    if(second.value) headings.push(['b',dimensions[second.value][0]])
    const headers=[...headings,...measures].map(([key,title])=>
      `<button data-sort="${key}">${title}${key===sort?(order===1?' ↑':' ↓'):' ↕'}</button>`)
    const maxLost=Math.max(...filtered.map(row=>row.lost))
    tableBox.innerHTML=table(headers,filtered.map(row=>{
      const cells=headings.map(([key])=>`<button class="drill" data-dimension="${key==='a'?first.value:second.value}">${esc(row[key])}</button>`)
      for(const [key,,format] of measures){
        let value=row[key]==null?'—':format(row[key])
        if(key==='lost' && maxLost) value+=track(100*row.lost/maxLost)
        cells.push(value)
      }
      return cells
    }),'breakdown')
  }

  function update(){
    search.value=''
    if(sort==='b'&&!second.value) sort='lost'
    const filters=[...selected]
    const subset=rows.filter(row=>filters.every(([key,value])=>labels(row,key).includes(value)))
    groups=groupBy(subset,first.value,second.value)
    const pending=['phase','cost','pricing'].filter(k=>!rows.some(r=>![unknown,'Unmatched'].includes(labels(r,k)[0])))
    $('#coverage').textContent=pending.length?'Awaiting optional CRM exports for '+pending.map(k=>({phase:'project phase',cost:'internal labor cost',pricing:'customer pricing (Green / Yellow / Red)'})[k]).join(', ')+'.':''
    $('#selections').innerHTML=filters.map(([key,value])=>
      `<button data-remove="${key}">${dimensions[key][0]} · ${esc(value)} ×</button>`).join('')
    const s=stats(subset)
    $('#groupTotals').textContent=`${num(s.count)} projects · ${num(s.wins)} won · ${num(s.losses)} lost · ${pct(s.rate)} win rate · ${money(s.won)} won · ${money(s.lost)} lost`
    document.querySelectorAll('[data-preset]').forEach(button=>{
      const [,a,b]=presets[button.dataset.preset]
      button.setAttribute('aria-pressed',String(a===first.value&&b===second.value))
    })
    const notes=[]
    const keys=new Set([first.value,second.value,...selected.keys()])
    if(keys.has('share')) notes.unshift('Labor share = quoted labor value ÷ total quote. Zero-dollar quotes have no share.')
    if(keys.has('pricing')) notes.unshift('Unmatched projects have no verified customer level.')
    if(keys.has('scopes')) notes.unshift('Scope rows show whole projects and can overlap. Do not add their dollar totals.')
    if(['sales','owner','estimator'].some(key=>keys.has(key))) notes.unshift('Compare similar project sizes and scopes before using team results for coaching.')
    if(keys.has('volume')||keys.has('typical')) notes.unshift('Customer groups use each account’s full history across the locked portfolio.')
    if(keys.has('labor')||keys.has('expense')) notes.unshift('Quoted labor value and total expense can include later changes.')
    if(keys.has('year')) notes.push('2023 and 2026 cover partial years. Undated bids appear separately.')
    if(keys.has('season')) notes.unshift('Minnesota winter runs November through March by quote date. Older start dates are unreliable.')
    if(keys.has('days')||keys.has('revisions')) notes.unshift('Recorded closing duration and historical scope rows describe past projects and can include later revisions.')
    $('#groupNotes').innerHTML=`<small>${notes.join(' ')}</small>`
    renderTable()
  }

  tableBox.onclick=event=>{
    const button=event.target.closest('button')
    if(!button) return
    const {sort:key,dimension}=button.dataset
    if(key){
      order=sort===key?-order:key==='a'||key==='b'?1:-1
      sort=key
      renderTable()
      return
    }
    selected.set(dimension,button.textContent)
    const keep=dimension===first.value?second.value:first.value
    const fallback=['line','tier','sales','customer'].find(key=>!selected.has(key))||'line'
    setDimensions(keep||fallback,'')
    update()
  }
  $('#selections').onclick=event=>{
    if(selected.delete(event.target.dataset.remove)) update()
  }
  $('#presets').onclick=event=>{
    const preset=presets[event.target.dataset.preset]
    if(!preset) return
    setDimensions(preset[1],preset[2])
    update()
  }
  first.onchange=()=>{setDimensions(first.value,second.value);update()}
  second.onchange=update
  search.oninput=renderTable
  function reset(){
    selected.clear()
    sort='lost'
    order=-1
    setDimensions(phaseOne?'line':'tier',phaseOne?'':'line')
    update()
  }
  $('#resetGroups').onclick=reset
  reset()
}
