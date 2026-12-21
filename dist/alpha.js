import { $, num, money, compactMoney, pct, panel, pair, table, cards, totals, esc, syncSlidingPill, chartNote } from './ui.js'
import { explainGroup, showExplanation } from './workspace.js'

// Alpha-only reason snapshot from solid_llc_master_scope.csv and solid_llc_master_opportunity.csv.
// Lost values use authoritative quote scopes; won values use whole-project quoted amounts.
// Keys match the locked dashboard row order; each entry maps a raw CRM reason index to dollars.
// Raw CRM labels, in reason index order: ["Customer using in house crew", "Customer's Regular subcontractor is selected", "Material Supplied by others", "Missing / No Reason Logged", "No decision after 60 days", "Other GC Selected", "Project is placed on hold - no reason", "Project lost its financing", "Project over owner's budget", "Selected based on Solid Experience", "Selected based on Solid Schedule", "Selected based on Solid quality", "Solid best fit the customer schedule", "Solid had issues on previous project", "Solid is Low Bidder", "Solid is the Only Bidder", "Solid price is 10% too high compared to competitor quotes", "Solid price is 15% too high compared to competitor quotes", "Solid price is 5% too high compared to competitor quotes", "Solid price is >15% high compared to competitor quotes", "Unable to reach customer to review quote."]
let projectReasons = {}
let groupedPriceValues = {}

const spotlightThreshold = 200000
const tierNames = ['T1 · $100K+', 'T2 · $50K to under $100K', 'T3 · Under $50K']
const reviewActions = {
  both:'Show comparable work and confirm crew availability before offering a price reduction.',
  T1:'Compare competing quotes and require approval before pricing below target margin.',
  T2:'Confirm customer funding and decision dates, then verify crew availability before quoting.'
}
const overlapNote = 'Note: One project can carry multiple loss reasons, so dollar amounts may count the same project twice.'
const executiveStat = (value,label,detail='')=>`<div class="alpha-executive-stat"${detail?` tabindex="0" ${tip(detail)}`:''}><strong>${value}</strong><span>${label}</span></div>`
const executivePill = (value,label,kind='')=>`<span class="alpha-executive-pill ${kind}"><b>${value}</b> ${label}</span>`
function reviewFinding(data,key,wonValue,size,amount) {
  const {won,winReasons,lossReasons} = data[key]
  const wins = Object.fromEntries(winReasons)
  const [label,,value] = lossReasons[0]
  const focus = key==='both'
    ? executivePill(num(wins['Quality or experience'])+' / '+num(won),'quality or experience')+executivePill(num(wins['Lowest bid']),'lowest price')
    : executivePill(compactMoney(value),esc(label),'risk')+executivePill(num(wins[key==='T1'?'Quality or experience':'Fit the customer’s schedule'])+' / '+num(won),key==='T1'?'quality or experience':'schedule fit')
  return `<div class="alpha-executive-grid">${executiveStat(compactMoney(wonValue),'Won quoted value',money(wonValue))}${executiveStat(pct(wonValue/(wonValue+amount),1),'Dollar win rate')}${executiveStat((size[1]/size[0]).toFixed(2)+'×','Average lost vs. won bid')}</div><div class="alpha-executive-pills">${focus}</div>`
}

/* Preserved exports so app.js & explorer.js stay cleanly wired. */
let imported = null
export function setPricing(value) {
  imported = value
  if (!value) sessionStorage.removeItem('solidPricing')
}
export async function readPricing(file) {
  if (!file.size || file.size > 5000000) throw new Error('Select a nonempty CSV up to 5 MB.')
  const response = await fetch('/pricing', { method: 'POST', body: file })
  if (!response.ok) throw new Error('Could not read the pricing file.')
  const result = await response.json()
  if (result.error) throw new Error(result.error)
  sessionStorage.setItem('solidPricing', JSON.stringify(result))
  setPricing(result)
}
export function pricingLabels() {
  return imported?.labels
}

function matrix(groups, columns) {
  const rows = tierNames.map(tier => {
    const values = groups[tier.slice(0, 2)] || {}
    return [tier, ...columns.map(([key]) => {
      const item = values[key]
      if (!item) return '<span class="muted-cell">No bids</span>'
      return `<button class="explain-label explain-matrix-cell" data-margin-tier="${tier.slice(0, 2)}" data-margin-band="${key}" aria-label="Explain ${tier}, ${key}" title="View explanation"><b>${pct(item.wins / item.count, 1)}</b><span class="explain-cue" aria-hidden="true">↗</span><small class="cell-sub">${num(item.wins)} of ${num(item.count)} won · ${item.dollarRate == null ? '—' : pct(item.dollarRate, 1)} value</small></button>`
    })]
  })
  return table(['Deal size', ...columns.map(([, title]) => title)], rows, 'matrix')
}

function openMethodologyModal(margins, rows) {
  let dlg = document.getElementById('alpha-method-dialog')
  if (!dlg) {
    dlg = document.createElement('dialog')
    dlg.id = 'alpha-method-dialog'
    dlg.className = 'workspace-dialog method-dialog'
    dlg.setAttribute('aria-labelledby', 'method-dialog-title')
    document.body.append(dlg)
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.closest('[data-close-method]')) dlg.close()
    })
  }
  dlg.innerHTML = `<div class="workspace-dialog-head">
      <div><span class="studio-eyebrow">HOW THE FIGURES ARE CALCULATED</span><h2 id="method-dialog-title">How to read win rates and profit margin groups</h2></div>
      <button data-close-method aria-label="Close methodology">×</button>
    </div>
    <div class="method-dialog-body">
      <p>Each completed bid counts once, based on whether Solid won or lost that work. Bids are grouped by the amount Solid quoted: <b>T1 ($100K+)</b>, <b>T2 ($50K–under $100K)</b>, and <b>T3 (under $50K)</b>.</p>
      <h3>Bid win rates by profit margin group</h3>
      ${chartNote('Cells show project and dollar win rates. Click a percentage to inspect bids; unavailable = missing margin group.')}
      ${matrix(margins, [['Above Target', 'At or above target'], ['Floor to Target', 'Minimum to target'], ['Below Floor', 'Below minimum'], ['Missing', 'Unavailable']])}
    </div>`
  dlg.querySelectorAll('[data-margin-band]').forEach(button=>{
    button.onclick=()=>{
      const {marginTier,marginBand}=button.dataset
      const subset=rows.filter(r=>r.tier===marginTier&&(r.band??'Missing')===marginBand)
      explainGroup(marginTier+' · '+marginBand,subset,rows,'Completed bids in '+marginTier+' with the recorded profit margin group '+marginBand+'.')
    }
  })
  dlg.showModal()
}

const averageMeasures = [
  ['Quoted amount','amount','The average final price Solid quoted for a project, calculated separately for won and lost bids.',money,money],
  ['Quoted margin','margin','The average expected gross profit as a share of the quoted price. Work items are weighted by their quoted amounts within each project, then each project counts once in the average.',n=>n.toFixed(1)+'%',n=>n.toFixed(4)],
  ['Points below target','gap','The planned profit margin minus the quoted margin, in percentage points (pp). A positive number means the quote was below target. Only projects with a recorded difference are included.',n=>n.toFixed(1)+' pp',n=>n.toFixed(4)],
  ['Work items per bid','scopeCount','Average number of different types of work included in a project, such as framing or windows.',n=>n.toFixed(1),num]
]

function explainAverage(index, rows) {
  const [label,key,description,format,formatSum]=averageMeasures[index]
  const outcomes=[['Won',1],['Lost',0]].map(([name,outcome])=>{
    const subset=rows.filter(r=>r.won===outcome)
    const recorded=subset.filter(r=>r[key]!=null)
    const sum=recorded.reduce((total,r)=>total+(key==='gap'?-r[key]:r[key]),0)
    return [name,num(recorded.length),num(subset.length-recorded.length),formatSum(sum),recorded.length?format(sum/recorded.length):'—']
  })
  showExplanation(label,`<p>${description}</p>
    ${table(['Bid result','Projects with a recorded value','Projects missing a value','Total of recorded values','Average per project'],outcomes)}
    <p class="chart-caption">Selected bid group · Rounded averages · Historical comparisons.</p>`)
}

// Labels, interpretations and follow-up prompts for every CRM reason in the snapshot.
const reasonCopy = [
  ['Customer used in-house crew','Customer assigned work to employees.','Internal crew capacity.','Ask about overflow work.'],
  ['Regular subcontractor selected','Customer chose its usual subcontractor.','Existing supplier relationship.','Identify the preferred contractor.'],
  ['Materials supplied by others','Another party supplied materials.','Material responsibility differs.','Confirm materials and reprice remaining work.'],
  ['No reason recorded','Salesforce lacks a reason for this work item.','Decision feedback missing.','Contact customer and record the reason.'],
  ['No decision after 60 days','Quote undecided for at least 60 days.','Delayed customer decision.','Assign a decision owner and follow-up date.'],
  ['Another general contractor won','A different general contractor was selected.','Contractor selection.','Identify the winning contractor.'],
  ['On hold without explanation','Project paused without a recorded explanation.','Funding, pricing or timing unconfirmed.','Confirm hold reason and follow-up date.'],
  ['Financing fell through','Project funding withdrawn or unavailable.','Funding obstacle.','Verify funding before revising the estimate.'],
  ['Over the owner’s budget','Quoted work exceeded available budget.','Customer budget limit.','Confirm budget and offer priced alternatives.'],
  ['Selected for experience','Customer cited Solid’s project experience.','Relevant completed work.','Show similar completed projects.'],
  ['Selected for Solid’s schedule','Customer cited Solid’s work schedule.','Promised work dates.','Confirm crew availability and start date.'],
  ['Selected for quality','Customer cited Solid’s workmanship.','Work quality.','Show evidence of comparable quality.'],
  ['Fit the customer’s schedule','Solid’s availability matched required dates.','Customer timing.','Confirm milestones and available crew dates.'],
  ['Issues on a previous project','Customer reported concerns from prior work.','Past delivery or service issues.','Resolve the previous issue.'],
  ['Lowest bid','Solid recorded as the lowest-priced bidder.','Price competitiveness.','Compare equivalent work and protect margin.'],
  ['Only bidder','Solid recorded as the sole bidder.','Limited competition.','Confirm how the opportunity was sourced.'],
  ['Price 10% above competitors','Quote recorded as 10% above competitors.','Work and cost differences.','Compare included work and labor assumptions.'],
  ['Price 15% above competitors','Quote recorded as 15% above competitors.','Recorded price difference.','Compare included work and cost options.'],
  ['Price 5% above competitors','Quote recorded as 5% above competitors.','Recorded price difference.','Confirm which items influenced the decision.'],
  ['Price more than 15% above competitors','Quote recorded as over 15% above competitors.','Recorded price difference.','Obtain a comparable competing quote.'],
  ['Unable to reach customer','Customer could not be reached.','Decision unconfirmed.','Verify contact and arrange follow-up.']
]
const positiveReasons = new Set([9,10,11,12,14,15])
const tip = html => `data-tip="${esc(html)}"`
const question = text => `<h2 class="alpha-reading-heading">${esc(text)}</h2>`
const questionIcons = { 'Top loss reasons':'pie', 'Top win drivers':'bars', 'Quote size vs. margin gap':'scatter', 'What the numbers show':'bars', 'How to win more':'target', 'Won vs. lost averages':'compare', 'Win rate across all deal sizes':'trend' }
const questionPanel = (text, title, body, extra = '') => panel(title,
  (text ? '<p class="alpha-card-intro">'+esc(text)+'</p>' : '') + body, extra, questionIcons[title])
const dollars = n => '$' + n.toLocaleString('en-US', {maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0})

const groupedReasons = {
  quality: { label: 'Quality or experience', ids: [9,11], won: true },
  schedule: { label: 'Fit the customer’s schedule (combined)', ids: [10,12], won: true },
  price: { label: 'Price above competitors', ids: [16,17,18,19], won: false }
}
const tierLabels = {both:'All $50K+',T1:'T1 · $100K+',T2:'T2 · $50K–under $100K'}
function cohortRows(rows, key) {
  return rows.filter(r=>key==='both'?['T1','T2'].includes(r.tier):r.tier===key)
}
function reasonSelection(key, won) {
  return groupedReasons[key] || {label:reasonCopy[Number(key)][0],ids:[Number(key)],won}
}
function matchingProjects(rows, tier, key, won) {
  const reason = reasonSelection(key,won)
  const cohort = cohortRows(rows,tier).filter(r=>Boolean(r.won)===reason.won)
  const projects = cohort.filter(r=>key==='price'
    ? Object.hasOwn(groupedPriceValues,r.id)
    : reason.ids.some(id=>Object.hasOwn(projectReasons[r.id] || {},id)))
  const attributed = r=>reason.won?r.amount:key==='price'?groupedPriceValues[r.id]:projectReasons[r.id][reason.ids[0]]
  return {reason,cohort,projects,attributed}
}
function drillTrigger(key, won) {
  return `data-drill-reason="${key}" data-drill-won="${won?1:0}" aria-haspopup="dialog" aria-pressed="false"`
}
function highlightReason(rows, won, tuple, caption) {
  const label = tuple[0]
  const group = Object.entries(groupedReasons).find(([,reason])=>reason.label===label && reason.won===won)
  const selection = group?.[0] ?? String(reasonCopy.findIndex(([name])=>name===label))
  const text = won ? `${tuple[1]} of ${rows.filter(r=>r.won).length} wins` : dollars(tuple[2])
  return `<button type="button" class="alpha-highlight-trigger" ${drillTrigger(selection,won)}><span>${caption || (won?'Most common recorded win reason':'Largest recorded loss reason')}<b>${esc(label)}</b></span><strong>${text} <span aria-hidden="true">↗</span></strong></button>`
}

function reasonItems(rows, won) {
  const items = new Map()
  for (const r of rows.filter(r => Boolean(r.won) === won)) {
    for (const [id, value] of Object.entries(projectReasons[r.id] || {})) {
      const item = items.get(id) || { id: Number(id), count: 0, value: 0, quoted: 0 }
      item.count++
      item.value += value
      item.quoted += r.amount
      items.set(id, item)
    }
  }
  return [...items.values()].sort((a,b) => won ? Number(positiveReasons.has(b.id))-Number(positiveReasons.has(a.id)) || b.count-a.count : b.value-a.value)
}

const lossColors = [
  '#b91c1c','#475569','#0f766e','#e11d48','#64748b','#059669',
  '#991b1b','#334155','#047857','#f43f5e','#94a3b8','#10b981',
  '#be123c','#1e293b','#115e59','#fb7185','#64748b','#34d399',
  '#ef4444','#0f172a','#14b8a6'
]

function lossDonut(items, total) {
  const attributed = items.reduce((sum,item)=>sum+item.value,0)
  let angle = -Math.PI/2
  const polar = (r,a) => `${(190+r*Math.cos(a)).toFixed(3)} ${(190+r*Math.sin(a)).toFixed(3)}`
  const slices = items.map(item=>{
    const sweep = attributed ? 2*Math.PI*item.value/attributed : 0
    if (sweep <= 0) return ''
    const gap = Math.min(.024,sweep*.14)
    const start = angle+gap/2, end=angle+sweep-gap/2, mid=angle+sweep/2
    angle += sweep
    const large = end-start>Math.PI ? 1 : 0
    const path = `M ${polar(139,start)} A 139 139 0 ${large} 1 ${polar(139,end)} L ${polar(100,end)} A 100 100 0 ${large} 0 ${polar(100,start)} Z`
    const label = reasonCopy[item.id][0]
    return `<g class="alpha-donut-slice" tabindex="0" role="button" aria-label="${esc(label)}, ${dollars(item.value)}, ${pct(item.value/total,2)}, ${item.count} bids" ${drillTrigger(item.id,false)} data-loss-id="${item.id}" data-loss-value="${dollars(item.value)}" data-loss-detail="${pct(item.value/total,2)} · ${item.count} bids" data-loss-label="${esc(label)}" style="--slice-x:${(7*Math.cos(mid)).toFixed(2)}px;--slice-y:${(7*Math.sin(mid)).toFixed(2)}px">
      <path d="${path}" fill="transparent" class="alpha-donut-hit"/>
      <g class="alpha-donut-art"><path d="${path}" fill="${lossColors[item.id]}" class="alpha-donut-depth" transform="translate(0 5)"/>
      <path d="${path}" fill="${lossColors[item.id]}" stroke="${lossColors[item.id]}" stroke-width=".6" stroke-linejoin="round"/>
      <path d="M ${polar(132,start)} A 132 132 0 ${large} 1 ${polar(132,end)}" fill="none" stroke="white" stroke-opacity=".25" stroke-width="4" stroke-linecap="round"/></g>
    </g>`
  }).join('')
  return `<div class="alpha-donut" data-loss-total="$${(total/1e6).toFixed(1)}M" aria-label="All recorded loss reasons">
    <svg viewBox="0 0 380 380" class="alpha-donut-svg" aria-label="Loss reason attributed value distribution">
      <circle cx="190" cy="190" r="153" class="alpha-donut-rim"/>
      <circle cx="190" cy="190" r="95" class="alpha-donut-inner"/>
      ${slices}
    </svg>
    <div class="alpha-donut-center" aria-live="polite"><span data-donut-label>Total lost</span><strong data-donut-value>$${(total/1e6).toFixed(1)}M</strong><span data-donut-detail>Quoted value</span></div>
  </div>
  <p class="alpha-donut-note">${overlapNote}</p><p class="alpha-donut-note">Percentages use total lost quotes; slice sizes include overlapping amounts.</p>`
}

function alphaBar(percent, kind) {
  return `<div class="alpha-bar-track" aria-hidden="true"><div class="alpha-bar-fill alpha-bar-${kind}" style="--bar-width:${Math.max(0,Math.min(100,percent))}%"></div></div>`
}

function alphaScatter(points) {
  if (!points.length) return '<p>No matching bids with margin data.</p>'
  const W=780,H=365,left=82,right=24,top=25,bottom=64
  const width=W-left-right,height=H-top-bottom
  const minX=Math.min(50000,...points.map(p=>p.x)),maxX=Math.max(150000,...points.map(p=>p.x))
  const minY=Math.max(-45,Math.min(-25,Math.floor(Math.min(...points.map(p=>p.y))/5)*5))
  const maxY=Math.min(40,Math.max(15,Math.ceil(Math.max(...points.map(p=>p.y))/5)*5))
  const x=v=>left+Math.log10(v/minX)/Math.log10(maxX/minX)*width
  const y=v=>top+(maxY-Math.max(minY,Math.min(maxY,v)))/(maxY-minY)*height
  const zero=y(0)
  const thresholdVisible = spotlightThreshold>=minX && spotlightThreshold<=maxX
  const xTicks=[50000,100000,200000,400000,800000,1500000].filter(t=>t>=minX&&t<=maxX)
  const yTicks=[minY,Math.round(minY/10)*5,0,maxY]
  return `<div class="svg-mini-legend"><span><i style="background:var(--emerald)"></i>Won bid</span><span><i style="background:var(--solid)"></i>Lost bid</span><span>Horizontal dashed line = target margin</span>${thresholdVisible?'<span><i class="alpha-threshold-key"></i>$200K threshold</span>':''}</div>
    <div class="alpha-scatter-scroll"><svg viewBox="0 0 ${W} ${H}" class="alpha-scatter" aria-label="Large-bid quoted prices and difference from planned profit margin">
    <rect x="${left}" y="${top}" width="${width}" height="${zero-top}" rx="5" fill="var(--emerald)" fill-opacity=".08"/>
    <rect x="${left}" y="${zero}" width="${width}" height="${top+height-zero}" rx="5" fill="var(--solid)" fill-opacity=".07"/>
    ${[...new Set(yTicks)].map(t=>`<line x1="${left}" y1="${y(t)}" x2="${W-right}" y2="${y(t)}" class="${t===0?'chart-ref':'chart-grid'}"/><text x="${left-9}" y="${y(t)+5}" text-anchor="end" class="chart-axis">${t>0?'+':''}${t} pp</text>`).join('')}
    ${xTicks.map(t=>`<line x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${top+height}" class="chart-grid"/><text x="${x(t)}" y="${H-33}" text-anchor="middle" class="chart-axis">${t>=1e6?'$'+(t/1e6)+'M':'$'+(t/1000)+'K'}</text>`).join('')}
    ${thresholdVisible?`<line x1="${x(spotlightThreshold)}" x2="${x(spotlightThreshold)}" y1="${top}" y2="${top+height}" class="alpha-threshold-line"/><text x="${x(spotlightThreshold)+7}" y="${top-7}" class="alpha-threshold-label">$200K threshold</text>`:''}
    ${[...points].sort((a,b)=>Number(a.won)-Number(b.won)).map(p=>`<circle cx="${x(p.x)}" cy="${y(p.y)}" r="${p.won?6:5}" fill="${p.won?'var(--emerald)':'var(--solid)'}" class="scatter-dot" tabindex="0" role="button" aria-label="${esc(p.label)}" data-alpha-project="${p.id}" ${tip(`<b>${esc(p.label)}</b><br>${dollars(p.x)}<br>Quoted margin: ${marginText(p.margin)} · Target: ${marginText(p.target)}<br>Difference from target: ${gapText(p.y)}<br>${p.won?'Won':'Lost'} · Click to inspect`)}/>`).join('')}
    <text x="${left+width/2}" y="${H-5}" text-anchor="middle" class="chart-axis-title">Quoted price (scale grows by multiples)</text>
    <text x="17" y="${top+height/2}" text-anchor="middle" transform="rotate(-90 17 ${top+height/2})" class="chart-axis-title">Quoted margin vs target (pp)</text>
    </svg></div>`
}

function reasonList(rows, won, total, highlight) {
  const items = reasonItems(rows, won)
  const count = rows.filter(r => Boolean(r.won) === won).length
  return `<div class="alpha-highlight">${highlight}</div>
    ${won?'':lossDonut(items,total)}
    <div class="alpha-list-head"><b>Showing all ${items.length} recorded reasons</b><span>Click to inspect projects</span></div>
    <div class="alpha-reason-list" tabindex="0" aria-label="${won ? 'All win drivers and recorded tags' : 'All loss reasons'}">
    ${items.map(item => {
      const [label, meaning, why, next] = reasonCopy[item.id]
      const mixed = item.id !== 3 && positiveReasons.has(item.id) !== won
      const share = total ? item.value / total : 0
      const explanation = `<b>${esc(label)}</b><br>${esc(meaning)}<br><br><b>What to check</b><br>${esc(why)}${mixed?'<br>Reason differs from final bid result.':''}<br><br><b>Bids &amp; dollars</b><br>${item.count} bids · ${dollars(item.quoted/item.count)} average bid<br>${dollars(item.value)} linked quotes · ${pct(share,2)} of ${won?'won':'lost'} quoted dollars<br><br><b>Action</b><br>${esc(next)}`
      return `<div class="alpha-reason ${won?'alpha-win-reason':'alpha-loss-reason'}" tabindex="0" role="button" ${drillTrigger(item.id,won)} ${won?'':'data-loss-row="'+item.id+'"'} ${tip(explanation)}><div class="alpha-reason-title"><b>${won?'':'<i class="alpha-reason-swatch" style="background:'+lossColors[item.id]+'"></i>'}${esc(label)}</b><small class="alpha-reason-context">${esc(meaning.replace(/\.$/,'')+' — '+next.charAt(0).toLowerCase()+next.slice(1))}</small>${mixed ? '<small>Reason differs from final bid result</small>' : ''}</div><div class="alpha-reason-metrics"><strong>${won ? `${item.count} of ${count}` : dollars(item.value)}</strong><span>${won ? pct(item.count/count,1) : `${pct(share,2)} · ${item.count} projects`}</span></div>${won?alphaBar(100*item.count/count,'win'):''}</div>`
    }).join('')}</div>
    ${chartNote(won?'One win can have several reasons; conflicting entries remain visible.':'Each project counts once per reason.')}`
}

function snapshot(r) {
  const reasons = Object.entries(projectReasons[r.id] || {}).sort((a,b)=>b[1]-a[1])
  const primary = r.won ? reasons.find(([id])=>positiveReasons.has(Number(id))) : reasons[0]
  const labels = primary ? reasonCopy[Number(primary[0])][0] : 'No confirmed reason recorded'
  return `<div class="alpha-snapshot-head"><span class="outcome-pill ${r.won?'won':'lost'}">${r.won?'Won':'Lost'}</span><button type="button" data-close-snapshot aria-label="Close project snapshot">×</button></div>
    <h3>Project Snapshot</h3><h4>${esc(r.name || 'Unnamed project')}</h4>
    <dl><div><dt>Quoted amount</dt><dd>${dollars(r.amount)}</dd></div><div><dt>Quoted margin / target margin</dt><dd>${r.margin==null?'—':r.margin.toFixed(2)+'%'} / ${r.target==null?'—':r.target.toFixed(2)+'%'}<small>${r.gap==null?'Gap unavailable':(r.gap>0?'+':'')+r.gap.toFixed(4)+' pp'}</small></dd></div><div><dt>Number of different work items</dt><dd>${r.scopeCount}</dd></div><div><dt>${r.won?'Recorded win driver':'Loss reason linked to the most quoted dollars'}</dt><dd>${esc(labels)}</dd></div></dl>
    ${chartNote(r.won?'Showing one recorded win reason.':'Showing the reason with greatest linked quoted value; ties permitted.')}`
}

function filteredProjects(projects, search, sort) {
  const term = search.trim().toLocaleLowerCase()
  const matches = projects.filter(r=>[r.name,r.customer,...(r.scopes || [])].some(value=>String(value || '').toLocaleLowerCase().includes(term)))
  const compareName = (a,b)=>String(a.name || '').localeCompare(String(b.name || ''))
  const comparators = {
    high: (a,b)=>b.amount-a.amount,
    low: (a,b)=>a.amount-b.amount,
    margin: (a,b)=>(b.gap??-Infinity)-(a.gap??-Infinity),
    name: compareName
  }
  return matches.sort((a,b)=>comparators[sort](a,b)||compareName(a,b)||a.id-b.id)
}
const marginText = n=>n==null?'—':n.toFixed(2)+'%'
const gapText = n=>n==null?'Gap unavailable':(n>0?'+':'')+n.toFixed(4)+' pp'
function recordedReasonIds(r) {
  return Object.keys(projectReasons[r.id] || {}).map(Number)
}
function projectTableRows(projects, selection) {
  return projects.map(r=>{
    const tags=recordedReasonIds(r).map(id=>`<span class="alpha-drill-tag ${selection.reason.ids.includes(id)?'is-matching':''}">${esc(reasonCopy[id][0])}</span>`).join('')
    return `<tr data-drill-project="${r.id}" class="alpha-drill-project">
      <td><button type="button" class="alpha-drill-project-name" aria-expanded="false">${esc(r.name || 'Unnamed project')} <span aria-hidden="true">↗</span></button>${r.customer?`<small>${esc(r.customer)}</small>`:''}</td>
      <td class="alpha-drill-numeric"><b>${dollars(r.amount)}</b>${!selection.reason.won?`<small>${dollars(selection.attributed(r))} linked to this reason</small>`:''}</td>
      <td><b class="alpha-drill-numeric">${marginText(r.margin)} / ${marginText(r.target)}</b><span class="alpha-gap-badge ${r.gap==null?'':r.gap<0?'below':'above'}">${gapText(r.gap)}</span></td>
      <td class="alpha-drill-numeric">${r.scopeCount??'—'}</td>
      <td><div class="alpha-drill-tags">${tags || '<span>Not recorded</span>'}</div></td>
    </tr>`
  }).join('')
}
function projectCsv(projects, selection) {
  const cell = value=>{
    let str=String(value??'')
    if (typeof value==='string' && /^[=+@-]/.test(str)) str="'"+str
    return '"'+str.replaceAll('"','""')+'"'
  }
  const headings=['Project','Account','Outcome','Tier','Quoted amount','Quoted margin (%)','Target margin (%)','Margin gap (pp)','Scopes','Scope names','Selected reason or driver','Attributed value','Recorded reasons or drivers']
  const lines=projects.map(r=>[r.name,r.customer,r.won?'Won':'Lost',r.tier,r.amount,r.margin,r.target,r.gap,r.scopeCount,(r.scopes || []).join('; '),selection.reason.label,selection.attributed(r),recordedReasonIds(r).map(id=>reasonCopy[id][0]).join('; ')])
  return [headings,...lines].map(line=>line.map(cell).join(',')).join('\r\n')
}

function tierRates(tiers, key, selected) {
  const countTip = 'Project win rate is the share of completed bids Solid won in this price group.'
  const valueTip = 'Dollar win rate is the share of total quoted dollars that came from won bids in this price group.'
  const groups = key === 'both' ? [['Selected · All $50K+',selected],...tiers] : tiers
  return `<div class="legend"><span ${tip(countTip)}><i class="dot teal"></i>Project win rate</span><span ${tip(valueTip)}><i class="dot navy"></i>Dollar win rate</span></div>` + groups.map(([name, bids])=>{
    const [n,rate,won,lost] = totals(bids)
    const dollarRate = won/(won+lost)
    const active = name.startsWith('Selected') || name.startsWith(key)
    const wonCount=bids.filter(r=>r.won).length
    return `<div class="alpha-rate-group ${active?'alpha-rate-active':''}" tabindex="0" ${tip(`<b>${esc(name)}</b><br>${num(wonCount)} won · ${num(n-wonCount)} lost<br>Won: ${dollars(won)}<br>Lost: ${dollars(lost)}<br>Total quoted: ${dollars(won+lost)}<br><br>${countTip}<br>${valueTip}`)}><div class="alpha-rate-heading"><b>${esc(name)}</b><span>${num(n)} bids${active?' · Selected':''}</span></div><div class="alpha-rate-bars"><div><div class="alpha-rate-value"><span>Project win rate</span><b>${pct(rate,1)}</b></div>${alphaBar(rate*100,'win')}</div><div><div class="alpha-rate-value"><span>Dollar win rate</span><b>${pct(dollarRate,1)}</b></div>${alphaBar(dollarRate*100,'value')}</div></div></div>`
  }).join('')
}

function heroContext(rows) {
  const [totalProjects,,,allLostValue] = totals(rows)
  const [largeCount,,,largeLostValue] = totals(cohortRows(rows,'both'))
  return `Large bids ($50K+) represent ${pct(largeCount/totalProjects,1)} of projects and ${pct(largeLostValue/allLostValue,1)} of lost quoted dollars (${compactMoney(largeLostValue)}).`
}

function spotlightMetrics(rows) {
  const projects = rows.filter(r=>r.amount>=spotlightThreshold)
  const [count,rate,wonValue,lostValue] = totals(projects)
  const wins = projects.filter(r=>r.won).sort((a,b)=>b.amount-a.amount)
  const losses = projects.filter(r=>!r.won)
  const quality = wins.filter(r=>groupedReasons.quality.ids.some(id=>recordedReasonIds(r).includes(id))).length
  const averageGap = bids=>{
    const values = bids.filter(r=>r.gap!=null).map(r=>r.gap)
    return values.length?values.reduce((sum,n)=>sum+n,0)/values.length:null
  }
  return {projects,count,rate,wonValue,lostValue,wins,losses,quality,winGap:averageGap(wins),lossGap:averageGap(losses)}
}

function spotlight(rows) {
  const m = spotlightMetrics(rows)
  const gapLabel = gap=>gap==null?'Unavailable':`${gap>0?'+':''}${gap.toFixed(1)} pp`
  const takeaway = m.wins.length
    ? `${num(m.quality)} of ${num(m.wins.length)} wins cite quality or experience. Average margin gaps: ${gapLabel(m.winGap)} won vs. ${gapLabel(m.lossGap)} lost.`
    : 'No $200K+ wins in this deal-size selection.'
  return `<section class="alpha-spotlight" aria-labelledby="alpha-spotlight-title">
    <div class="alpha-spotlight-heading"><div><h3 id="alpha-spotlight-title">$200K+ winning bids</h3><p>Closed bids of $200,000 or more in the selected deal-size group.</p></div><span class="alpha-spotlight-badge">${num(m.count)} projects</span></div>
    <div class="alpha-spotlight-kpis">
      ${executiveStat(num(m.wins.length),'Won bids')}${executiveStat(num(m.losses.length),'Lost bids')}${executiveStat(m.count?pct(m.rate,1):'—','Win rate')}${executiveStat(dollars(m.wonValue),'Won quotes')}${executiveStat(dollars(m.lostValue),'Lost quotes')}
    </div>
    <p class="alpha-spotlight-takeaway">${esc(takeaway)}</p>
    ${m.wins.length?`<div class="alpha-spotlight-projects">${m.wins.map(r=>{
      const ids = recordedReasonIds(r)
      const drivers = ids.filter(id=>positiveReasons.has(id))
      const other = ids.filter(id=>!positiveReasons.has(id))
      return `<button type="button" class="alpha-spotlight-project" data-alpha-spotlight-project="${r.id}" aria-haspopup="dialog">
        <span class="alpha-spotlight-project-head"><span class="outcome-pill won">Won</span><strong>${dollars(r.amount)}</strong></span>
        <b class="alpha-spotlight-name">${esc(r.name||'Unnamed project')}</b>
        <span class="alpha-spotlight-margin">${marginText(r.margin)} quoted / ${marginText(r.target)} target <b class="alpha-gap-badge ${r.gap==null?'':r.gap<0?'below':'above'}">${gapText(r.gap)}</b></span>
        <span class="alpha-spotlight-driver-label">Recorded win drivers</span>
        <span class="alpha-spotlight-tags">${drivers.map(id=>`<span>${esc(reasonCopy[id][0])}</span>`).join('')||'No confirmed win driver recorded'}</span>
        ${other.length?`<small>Other recorded tags: ${esc(other.map(id=>reasonCopy[id][0]).join(', '))}</small>`:''}
        <span class="alpha-spotlight-open">Inspect project ↗</span>
      </button>`
    }).join('')}</div>`:`<div class="alpha-spotlight-empty">${m.count?'No winning projects at or above $200K.':'No bids at or above $200K in this tier. Select All $50K+ or T1 to inspect them.'}</div>`}
    <p class="chart-caption">Recorded reasons can overlap. Historical margin differences are descriptive.</p>
  </section>`
}

const networkFilters = [['all','All $50K+'],['large','$200K+ Only'],['wins','Wins Only'],['losses','Losses Only']]
const networkFilterLabel = filter=>networkFilters.find(([id])=>id===filter)?.[1]||networkFilters[0][1]
function networkRows(rows, filter) {
  return rows.filter(r=>filter==='large'?r.amount>=spotlightThreshold:filter==='wins'?Boolean(r.won):filter==='losses'?!r.won:true)
}

// Use the same grouped and raw CRM reason selections as Alpha's drill-down.
function networkModel(rows, tier, filter='all') {
  const projects = networkRows(cohortRows(rows,tier),filter)
  const hubs = [true,false].flatMap(won=>{
    const groups = Object.entries(groupedReasons).filter(([,reason])=>reason.won===won)
    const groupedIds = new Set(groups.flatMap(([,reason])=>reason.ids))
    const raw = reasonItems(projects,won).filter(item=>positiveReasons.has(item.id)===won&&!groupedIds.has(item.id))
    const candidates = [...groups.map(([key])=>key),...raw.map(item=>String(item.id))]
    return candidates.map(key=>{
      const selection = matchingProjects(projects,tier,key,won)
      return {key,won,label:selection.reason.label,projects:selection.projects,value:selection.projects.reduce((sum,r)=>sum+selection.attributed(r),0)}
    }).filter(hub=>hub.projects.length).sort((a,b)=>won?b.projects.length-a.projects.length:b.value-a.value).slice(0,6)
  })
  const tiers = ['T1','T2'].map(key=>({key,projects:projects.filter(r=>r.tier===key)})).filter(group=>group.projects.length)
  return {projects,hubs,tiers}
}

const networkWidth = 1200, networkHeight = 720
function networkMarkup(model,filter) {
  if (!model.projects.length) return '<div class="alpha-network-empty">No projects match this filter and selected deal-size tier.</div>'
  const nodes = [], links = []
  const projectNodes = new Map()
  const maxAmount = Math.max(...model.projects.map(r=>r.amount))
  const quoteTotal = bids=>bids.reduce((sum,r)=>sum+r.amount,0)
  const summary = bids=>`${num(bids.length)} projects · ${dollars(quoteTotal(bids))}`
  const nodeGroup = (id,attrs,content)=>`<g data-network-node="${id}" class="alpha-network-node" ${attrs}>${content}</g>`
  const link = (a,b,kind)=>links.push(`<line class="alpha-network-link ${kind}" data-network-from="${a.id}" data-network-to="${b.id}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`)
  const wrapLabel = text=>{
    const lines = ['']
    for (const word of text.split(' ')) {
      const last = lines.length-1
      if (lines[last] && (lines[last]+' '+word).length>22) lines.push(word)
      else lines[last]+=(lines[last]?' ':'')+word
    }
    return lines
  }
  for (const [index,tier] of model.tiers.entries()) {
    const top = model.tiers.length===1?150:90+index*295
    const height = model.tiers.length===1?420:245
    const center = {id:'tier-'+tier.key,x:600,y:top+height/2}
    const [n,rate,wonValue,lostValue] = totals(tier.projects)
    nodes.push(nodeGroup(center.id,`tabindex="0" aria-label="${esc(tierLabels[tier.key])}" ${tip(`<b>${esc(tierLabels[tier.key])}</b><br>${summary(tier.projects)}<br>${pct(rate,1)} won · ${dollars(wonValue)} won quotes<br>${dollars(lostValue)} lost quotes`)}`,`<rect class="alpha-network-tier" x="537" y="${center.y-35}" width="126" height="70" rx="10"/><text x="600" y="${center.y-13}" text-anchor="middle" class="alpha-network-tier-title">${tier.key}</text><text x="600" y="${center.y+7}" text-anchor="middle" class="alpha-network-count">${tier.key==='T1'?'$100K+':'$50K–&lt;$100K'}</text><text x="600" y="${center.y+26}" text-anchor="middle" class="alpha-network-count">${num(n)} bids</text>`))
    for (const won of [true,false]) {
      const bids = tier.projects.filter(r=>Boolean(r.won)===won).sort((a,b)=>b.amount-a.amount||a.id-b.id)
      if (!bids.length) continue
      const x0 = won?282:672, width=246
      const cols = Math.max(1,Math.ceil(Math.sqrt(bids.length*width/height)))
      const rowCount = Math.ceil(bids.length/cols)
      const stepX = width/cols, stepY=height/rowCount
      const kind = won?'won':'lost'
      bids.forEach((r,i)=>{
        const x=x0+(i%cols+.5)*stepX,y=top+(Math.floor(i/cols)+.5)*stepY
        const id='project-'+r.id, point={id,x,y}
        projectNodes.set(r.id,point)
        const radius=Math.min(7.2,Math.max(3.3,3.3+4*Math.sqrt(r.amount/maxAmount)),Math.max(2.8,Math.min(stepX,stepY)*.39))
        nodes.push(nodeGroup(id,`role="button" tabindex="0" data-alpha-network-project="${r.id}" aria-haspopup="dialog" aria-label="${esc((r.name||'Unnamed project')+' · '+dollars(r.amount)+' · '+kind)}" ${tip(`<b>${esc(r.name||'Unnamed project')}</b><br>${dollars(r.amount)} · ${won?'Won':'Lost'}<br>${esc(tierLabels[r.tier])}<br>Margin gap: ${gapText(r.gap)}<br>Click to inspect project`)}`,`<circle class="alpha-network-project ${kind}" cx="${x}" cy="${y}" r="${radius}"/>`))
        link(center,point,'tier-link')
      })
    }
  }
  for (const won of [true,false]) {
    const hubs = model.hubs.filter(hub=>hub.won===won)
    hubs.forEach((hub,i)=>{
      const point={id:'hub-'+Number(won)+'-'+hub.key,x:won?232:968,y:95+(i+.5)*530/hubs.length}
      const radius=12+Math.min(9,Math.sqrt(hub.projects.length)*.7)
      const kind=won?'won':'lost', labelX=won?207:993
      const lines=wrapLabel(hub.label)
      const textY=point.y-(lines.length-1)*10-2
      nodes.push(nodeGroup(point.id,`role="button" tabindex="0" ${drillTrigger(hub.key,won)} data-network-filter="${filter}" aria-label="${esc(hub.label+' · '+num(hub.projects.length)+' projects')}" ${tip(`<b>${esc(hub.label)}</b><br>${num(hub.projects.length)} matching ${kind} projects<br>${dollars(hub.value)} ${won?'won quotes':'attributed lost quotes'}<br>Click to inspect linked projects`)}`,
        `<circle cx="${point.x}" cy="${point.y}" r="${radius+5}" class="alpha-network-halo ${kind}"/><circle cx="${point.x}" cy="${point.y}" r="${radius}" class="alpha-network-hub ${kind}"/><text x="${labelX}" y="${textY}" text-anchor="${won?'end':'start'}" class="alpha-network-hub-label">${lines.map((line,j)=>`<tspan x="${labelX}" dy="${j?20:0}">${esc(line)}</tspan>`).join('')}<tspan x="${labelX}" dy="20" class="alpha-network-count">${num(hub.projects.length)} projects</tspan></text>`))
      hub.projects.forEach(r=>link(point,projectNodes.get(r.id),kind+'-link'))
    })
  }
  return `<div class="alpha-network-viewport"><svg class="alpha-network-svg" viewBox="0 0 ${networkWidth} ${networkHeight}" aria-label="Relationship network of ${num(model.projects.length)} bids, tiers and leading recorded reasons">
    <text x="24" y="38" class="alpha-network-column won">WIN DRIVERS</text><text x="294" y="38" class="alpha-network-column won">WON BIDS</text><text x="600" y="38" text-anchor="middle" class="alpha-network-column">DEAL SIZE</text><text x="680" y="38" class="alpha-network-column lost">LOST BIDS</text><text x="1176" y="38" text-anchor="end" class="alpha-network-column lost">LOSS REASONS</text>
    <g class="alpha-network-links">${links.join('')}</g><g class="alpha-network-nodes">${nodes.join('')}</g>
  </svg></div>`
}

function networkPanel() {
  return `<section class="card alpha-network-card" aria-labelledby="alpha-network-title">
    <div class="alpha-network-heading"><div><h3 id="alpha-network-title">Win/loss relationship network</h3><p class="alpha-card-intro">Explore individual bids, deal-size tiers and leading recorded reasons. Select a hub to see its matching projects.</p></div></div>
    <div class="alpha-network-controls"><div role="group" aria-label="Filter relationship network" class="alpha-network-filters">${networkFilters.map(([key,label])=>`<button type="button" data-network-filter-button="${key}" aria-pressed="${key==='all'}">${label}</button>`).join('')}</div><div class="alpha-network-navigation"><button type="button" data-network-zoom="out" aria-label="Zoom out">−</button><button type="button" data-network-zoom="in" aria-label="Zoom in">+</button><button type="button" data-network-reset>Reset view</button></div></div>
    <div class="alpha-network-legend"><span><i class="alpha-network-legend-dot tier"></i> Deal-size tier</span><span><i class="alpha-network-legend-dot won"></i> Won project</span><span><i class="alpha-network-legend-dot lost"></i> Lost project</span><span><i class="alpha-network-legend-dot hub"></i> Reason / driver hub</span><span>Dot size follows quote value</span></div>
    <div class="alpha-network-summary" aria-live="polite"></div><div class="alpha-network-graph"></div>
    <p class="chart-caption">Hover to highlight direct connections. Drag to pan and scroll to zoom. Every project connects to its tier; hubs show the leading outcome-appropriate recorded reasons.</p>
  </section>`
}

function installNetwork(root,rows,tier,filter='all') {
  const graph=root.querySelector('.alpha-network-graph')
  const summary=root.querySelector('.alpha-network-summary')
  let currentFilter=filter, view={x:0,y:0,w:networkWidth,h:networkHeight}
  let svg=null, nodes=[], links=[], drag=null, suppressClick=false
  const applyView=()=>{
    view.x=Math.max(0,Math.min(networkWidth-view.w,view.x))
    view.y=Math.max(0,Math.min(networkHeight-view.h,view.y))
    svg?.setAttribute('viewBox',`${view.x} ${view.y} ${view.w} ${view.h}`)
  }
  function resetView() {
    view={x:0,y:0,w:networkWidth,h:networkHeight}
    applyView()
  }
  function highlight(id) {
    const connected=new Set(id?[id]:[])
    links.forEach(line=>{
      const a=line.dataset.networkFrom,b=line.dataset.networkTo
      const active=Boolean(id&&(a===id||b===id))
      line.classList.toggle('is-connected',active)
      if(active){connected.add(a);connected.add(b)}
    })
    nodes.forEach(node=>node.classList.toggle('is-connected',connected.has(node.dataset.networkNode)))
    svg?.classList.toggle('has-highlight',Boolean(id))
  }
  function zoom(factor,clientX,clientY) {
    if(!svg) return
    const matrix=svg.getScreenCTM()
    if(!matrix) return
    const point=svg.createSVGPoint()
    point.x=clientX;point.y=clientY
    const anchor=point.matrixTransform(matrix.inverse())
    const w=Math.max(networkWidth/5,Math.min(networkWidth,view.w*factor))
    const ratio=w/view.w
    view={x:anchor.x+(view.x-anchor.x)*ratio,y:anchor.y+(view.y-anchor.y)*ratio,w,h:networkHeight*w/networkWidth}
    applyView()
  }
  function render() {
    const model=networkModel(rows,tier,currentFilter)
    const [n,rate,wonValue,lostValue]=totals(model.projects)
    summary.textContent=`${tierLabels[tier]} · ${num(n)} projects · ${num(model.projects.filter(r=>r.won).length)} won · ${num(model.projects.filter(r=>!r.won).length)} lost${n?' · '+pct(rate,1)+' won · '+compactMoney(wonValue+lostValue)+' quoted':''}`
    graph.innerHTML=networkMarkup(model,currentFilter)
    svg=graph.querySelector('svg')
    nodes=[...graph.querySelectorAll('[data-network-node]')]
    links=[...graph.querySelectorAll('[data-network-from]')]
    resetView()
    root.querySelectorAll('[data-network-filter-button]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.networkFilterButton===currentFilter)))
    root.querySelectorAll('[data-network-zoom],[data-network-reset]').forEach(button=>button.disabled=!svg)
    if(!svg)return
    svg.addEventListener('pointerover',event=>{if(!drag?.started)highlight(event.target.closest('[data-network-node]')?.dataset.networkNode)})
    svg.addEventListener('pointerout',event=>{const node=event.target.closest('[data-network-node]');if(node&&!node.contains(event.relatedTarget))highlight(null)})
    svg.addEventListener('focusin',event=>highlight(event.target.closest('[data-network-node]')?.dataset.networkNode))
    svg.addEventListener('focusout',()=>highlight(null))
    svg.addEventListener('wheel',event=>{event.preventDefault();zoom(Math.exp(event.deltaY*.0015),event.clientX,event.clientY)},{passive:false})
    svg.addEventListener('pointerdown',event=>{
      if(event.button!==0)return
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,started:false}
      suppressClick=false
    })
    svg.addEventListener('pointermove',event=>{
      if(!drag||drag.id!==event.pointerId)return
      if(event.buttons===0&&event.pointerType==='mouse'){drag=null;return}
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y
      if(!drag.started&&Math.hypot(dx,dy)<5)return
      if(!drag.started){drag.started=true;svg.setPointerCapture(event.pointerId);highlight(null)}
      const scale=svg.getScreenCTM()?.a||1
      view.x-=dx/scale;view.y-=dy/scale
      drag.x=event.clientX;drag.y=event.clientY
      applyView()
    })
    const endDrag=()=>{suppressClick=Boolean(drag?.started);drag=null}
    svg.addEventListener('pointerup',endDrag)
    svg.addEventListener('pointercancel',endDrag)
    svg.addEventListener('pointerleave',()=>{if(!drag?.started)drag=null})
    svg.addEventListener('click',event=>{if(suppressClick){event.stopPropagation();event.preventDefault();suppressClick=false}},true)
  }
  root.querySelectorAll('[data-network-filter-button]').forEach(button=>button.onclick=()=>{currentFilter=button.dataset.networkFilterButton;render()})
  root.querySelector('[data-network-reset]').onclick=resetView
  root.querySelectorAll('[data-network-zoom]').forEach(button=>button.onclick=()=>{
    if(!svg)return
    const rect=svg.getBoundingClientRect()
    zoom(button.dataset.networkZoom==='in'?.8:1.25,rect.left+rect.width/2,rect.top+rect.height/2)
  })
  render()
}

function evidence(data, key, rows) {
  const { won, lost, amount, lossReasons, winReasons, averages, missingTargets } = data[key]
  const count = won + lost
  const [size, margin, gap, scopes] = averages
  const [leadingLoss,,leadingValue] = lossReasons[0]
  const winCounts = Object.fromEntries(winReasons)
  const tiers = tierNames.map(name => [name, rows.filter(r => r.tier === name.slice(0, 2))])
  const selected = cohortRows(rows,key)
  const t1Rate = totals(tiers[0][1])[1]
  const t3Rate = totals(tiers[2][1])[1]
  const wonValue = selected.filter(r=>r.won).reduce((sum,r)=>sum+r.amount,0)
  const scatterPts = selected.filter(r => r.gap != null && r.amount > 0).map(r => ({
    id: r.id, x: r.amount, y: r.gap, margin:r.margin, target:r.target, won:r.won, label:r.name || 'Project'
  }))
  const gaps = scatterPts.map(p=>p.y)
  const minGap = Math.max(-45,Math.min(-25,Math.floor(Math.min(...gaps)/5)*5))
  const maxGap = Math.min(40,Math.max(15,Math.ceil(Math.max(...gaps)/5)*5))
  const additional = [
    ['Target margin','target','Average planned gross profit as a share of the quote, calculated separately for won and lost bids.',n=>n.toFixed(1)+'%'],
    ['Historical scope records','revisions','Average number of Salesforce work records per project, including later versions of quotes.',n=>n.toFixed(1)],
    ['Recorded days to close','days','Average of the longest recorded time between quote and decision for each project’s primary work records.',n=>n.toFixed(1)]
  ]
  const mean = (outcome,field) => {
    const values = selected.filter(r=>r.won===outcome && r[field]!=null).map(r=>r[field])
    return values.length ? values.reduce((a,b)=>a+b,0)/values.length : null
  }
  return question('How are large bids performing?') + cards([
    ['Projects', num(count), `${won} won · ${lost} lost`, '', 'Each completed bid represents one customer decision, including both awarded and unsuccessful projects.', 'projects'],
    ['Win rate', pct(won / count, 1), 'Share of bids won', 'success', `Solid won ${num(won)} of ${num(count)} bids, showing how often estimates convert into awarded work.`, 'percent'],
    ['Lost value', compactMoney(amount), money(amount) + ' lost quoted value', 'risk', 'Unsuccessful bids represent quoted work Solid did not secure, revealing the scale of missed opportunities.', 'loss'],
    ['Avg. winning bid', money(size[0]), money(size[1]) + ' avg. loss', '', 'Lost bids average more than winning bids, showing greater quote value at risk per loss.', 'gavel']
  ]) +
  pair(
    questionPanel(`${leadingLoss} accounts for ${compactMoney(leadingValue)} in linked lost quotes, making it a priority to investigate.`,'Top loss reasons', reasonList(selected,false,amount,highlightReason(selected,false,lossReasons[0])+(lossReasons[0][0]==='Price above competitors'?'':highlightReason(selected,false,lossReasons.find(([label])=>label==='Price above competitors'),'All recorded competitor-price reasons')))),
    questionPanel(`Quality or experience appears in ${num(winCounts['Quality or experience'])} wins versus ${num(winCounts['Lowest bid'])} for lowest price, highlighting customer priorities.`,'Top win drivers',reasonList(selected,true,wonValue,highlightReason(selected,true,winReasons[0])+highlightReason(selected,true,['Fit the customer’s schedule (combined)',winReasons.find(([label])=>label==='Fit the customer’s schedule')[1]],'All recorded reasons related to schedule fit')))
  ) +
  questionPanel('Dots below 0 pp show bids quoted below target profit margin, revealing where pricing concessions occur.','Quote size vs. margin gap',
    `<div class="alpha-margin-guide"><div><b>+${maxGap} pp · Above target</b><span>Above planned profit margin</span></div><div><b>0 pp · At target</b><span>Matches planned margin</span></div><div><b>−${Math.abs(minGap)} pp · Below target</b><span>Below planned profit margin</span></div></div>`+
    chartNote('pp = percentage points · Click any dot to inspect the project · Price scale grows by multiples.')+
    alphaScatter(scatterPts)+`<small class="chart-caption">${num(scatterPts.length)} of ${num(count)} projects with a recorded price and margin gap.</small><div id="alpha-snapshot" class="alpha-snapshot" hidden aria-live="polite"></div>`+spotlight(selected)) + networkPanel() +
  pair(
    questionPanel(`Lost bids average ${money(size[1])} versus ${money(size[0])} for wins, concentrating more quoted value in each loss.`,'Won vs. lost averages',chartNote('Hover over a measure for details. Click underlined measures for calculations.')+
      table(['Measure','Won','Lost'],[size,margin,gap.map(n=>-n),scopes].map((values,i)=>[
        `<button class="explain-label" data-average="${i}" ${tip(averageMeasures[i][2])}>${averageMeasures[i][0]}<span class="explain-cue" aria-hidden="true">↗</span></button>`,...values.map(averageMeasures[i][3])
      ]).concat(additional.map(([label,field,description,format])=>[
        `<span tabindex="0" ${tip(description)}>${label}</span>`,...[1,0].map(outcome=>{const value=mean(outcome,field);return value==null?'—':format(value)})
      ]))) + (missingTargets ? `<small class="chart-caption">${num(missingTargets)} bids without a recorded target margin.</small>` : '')),
    questionPanel(`$100K+ bids win ${pct(t1Rate,1)} versus ${pct(t3Rate,1)} under $50K, highlighting lower conversion on bigger opportunities.`,'Win rate across all deal sizes',chartNote('T1: $100K+ · T2: $50K–under $100K · T3: under $50K')+tierRates(tiers,key,selected))
  ) + `<section class="alpha-discussion"><h2>Executive discussion &amp; next steps</h2>${pair(
    questionPanel(`Solid won ${pct(wonValue/(wonValue+amount),1)} of quoted dollars, highlighting how much bid value remains unconverted in this group.`,'What the numbers show',reviewFinding(data,key,wonValue,size,amount),'why alpha-advisory'),
    questionPanel(`${compactMoney(leadingValue)} in quotes linked to ${leadingLoss.toLowerCase()} highlights where the team should investigate customer decisions.`,'How to win more',`<div class="alpha-executive-pills">${executivePill(compactMoney(lossReasons[0][2]),esc(lossReasons[0][0]),'risk')}</div><div class="alpha-action-line"><span aria-hidden="true">→</span><strong>${reviewActions[key]}</strong></div><span class="alpha-owner-badge">Sales &amp; Estimating</span>`,'next alpha-advisory')
  )}</section>`
}

export function alpha({ alphaData, rows, reasonEvidence }) {
  projectReasons = reasonEvidence.projects
  groupedPriceValues = reasonEvidence.groupedPrice
  $('#page').innerHTML = `<div class="alpha-toolbar">
      <div class="tier-controls has-sliding-pill" id="alpha-tier-pills" role="group" aria-label="Project size filter">
        <button data-tier="both">All $50K+ bids</button>
        <button data-tier="T1">$100K+ (T1)</button>
        <button data-tier="T2">$50K–under $100K (T2)</button>
      </div>
      <button type="button" class="method-btn" id="alpha-methodology">How the figures are calculated</button>
    </div>
    <div id="evidence"></div>
    <dialog id="alpha-project-dialog" class="workspace-dialog alpha-project-dialog" aria-label="Project Snapshot"><div class="alpha-snapshot"></div></dialog>
    <dialog id="alpha-drill-dialog" class="alpha-drill-dialog workspace-dialog" aria-labelledby="alpha-drill-title">
      <div class="alpha-drill-header">
        <div class="alpha-drill-heading"><div><div class="alpha-drill-badges" data-drill-badges></div><h2 id="alpha-drill-title"></h2><p data-drill-count></p></div><button type="button" data-drill-close aria-label="Close project drill-down">×</button></div>
        <div class="alpha-drill-kpis" data-drill-kpis></div>
        <p class="alpha-drill-attribution" data-drill-attribution></p>
      </div>
      <div class="alpha-drill-controls">
        <label class="alpha-drill-search">Search projects<input type="search" data-drill-search placeholder="Search project, customer or work item..."></label>
        <label>Sort by<select data-drill-sort><option value="high">Highest quoted value</option><option value="low">Lowest quoted value</option><option value="margin">Margin vs target (highest first)</option><option value="name">Project name A–Z</option></select></label>
        <label>Deal size<select data-drill-tier><option value="both">All $50K+</option><option value="T1">$100K+ (T1)</option><option value="T2">$50K–under $100K (T2)</option></select></label>
        <button type="button" data-drill-export>Export CSV ↓</button>
      </div>
      <div class="alpha-drill-results" aria-live="polite" data-drill-results></div>
      <div class="alpha-drill-table-scroll">
        <table class="alpha-drill-table"><thead><tr><th scope="col">Project and customer</th><th scope="col">Quoted amount</th><th scope="col">Quoted / planned profit margin</th><th scope="col">Work items</th><th scope="col">Recorded reasons for the result</th></tr></thead><tbody data-drill-body></tbody></table>
      </div>
    </dialog>`

  const bar = $('#alpha-tier-pills')
  const buttons = bar.querySelectorAll('[data-tier]')
  const box = $('#evidence')
  const dialog = $('#alpha-drill-dialog')
  const projectDialog = $('#alpha-project-dialog')
  let projectTrigger = null
  const search = dialog.querySelector('[data-drill-search]')
  const sort = dialog.querySelector('[data-drill-sort]')
  const tier = dialog.querySelector('[data-drill-tier]')
  const tbody = dialog.querySelector('[data-drill-body]')
  const exportButton = dialog.querySelector('[data-drill-export]')
  let currentTier = 'both'
  let drill = null
  let selection = null
  let visibleProjects = []

  function markDrillSelection() {
    box.querySelectorAll('[data-drill-reason]').forEach(target=>{
      const active = Boolean(drill && target.dataset.drillReason===drill.key && target.dataset.drillWon===String(Number(drill.won)))
      target.setAttribute('aria-pressed',String(active))
      target.classList.toggle('is-drill-selected',active)
    })
  }

  function renderDrillRows() {
    visibleProjects = filteredProjects(selection.projects,search.value,sort.value)
    dialog.querySelector('[data-drill-results]').textContent = `Showing ${num(visibleProjects.length)} of ${num(selection.projects.length)} matching projects`
    tbody.innerHTML = projectTableRows(visibleProjects,selection) || `<tr><td colspan="5" class="alpha-drill-empty">${selection.projects.length?'No projects match your search. Try another project, customer or work item.':'No matching projects in this price group.'}</td></tr>`
    dialog.querySelector('.alpha-drill-table-scroll').scrollTop = 0
    exportButton.disabled = !visibleProjects.length
  }

  function renderDrill() {
    selection = matchingProjects(networkRows(rows,drill.filter),currentTier,drill.key,drill.won)
    const {reason,cohort,projects,attributed} = selection
    const quoted = projects.reduce((sum,r)=>sum+r.amount,0)
    const attributedValue = projects.reduce((sum,r)=>sum+attributed(r),0)
    const outcome = reason.won?'won':'lost'
    dialog.dataset.outcome = outcome
    dialog.querySelector('[data-drill-badges]').innerHTML = `<span class="outcome-pill ${outcome}">${outcome.toUpperCase()}</span><span class="alpha-drill-tier-badge">${tierLabels[currentTier]}</span>${drill.filter&&drill.filter!=='all'?'<span class="alpha-drill-tier-badge">'+networkFilterLabel(drill.filter)+'</span>':''}`
    dialog.querySelector('#alpha-drill-title').textContent = reason.label
    dialog.querySelector('[data-drill-count]').textContent = `Showing ${num(projects.length)} of ${num(cohort.length)} ${outcome} projects — ${reason.label}`
    dialog.querySelector('[data-drill-kpis]').innerHTML = [
      ['Matching projects',num(projects.length)],
      ['Total quoted value',dollars(quoted)],
      ['Average bid size',projects.length?dollars(quoted/projects.length):'—']
    ].map(([label,value])=>`<div><span>${label}</span><strong>${value}</strong></div>`).join('')
    dialog.querySelector('[data-drill-attribution]').textContent = reason.won
      ? 'A won bid can have several reasons recorded. Each matching project is counted once in these totals.'
      : `Quoted value of work linked to this loss reason: ${dollars(attributedValue)}. ${overlapNote}`
    tier.value = currentTier
    markDrillSelection()
    renderDrillRows()
  }

  function openDrill(target) {
    drill = {key:target.dataset.drillReason,won:target.dataset.drillWon==='1',trigger:target,filter:target.dataset.networkFilter||'all'}
    search.value = ''
    sort.value = 'high'
    renderDrill()
    const tooltip = $('#solid-tip')
    if (tooltip) tooltip.hidden = true
    dialog.showModal()
    updateDonut(null)
    search.focus({preventScroll:true})
  }

  dialog.addEventListener('close',()=>{
    const trigger = drill?.trigger
    drill = null
    markDrillSelection()
    updateDonut(null)
    if (trigger?.isConnected) trigger.focus({preventScroll:true})
    else buttons.forEach(button=>{if(button.dataset.tier===currentTier)button.focus({preventScroll:true})})
  })
  dialog.querySelector('[data-drill-close]').onclick = ()=>dialog.close()
  search.addEventListener('input',renderDrillRows)
  sort.addEventListener('change',renderDrillRows)
  tier.addEventListener('change',()=>select(tier.value))
  exportButton.onclick = ()=>{
    const blob = new Blob(['\uFEFF',projectCsv(visibleProjects,selection)],{type:'text/csv;charset=utf-8'})
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `alpha-${currentTier}-${selection.reason.label.toLowerCase().replaceAll(/[^a-z0-9]+/g,'-')}.csv`
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  tbody.addEventListener('click',event=>{
    const previous = tbody.querySelector('[data-drill-snapshot]')
    if (event.target.closest('[data-close-snapshot]')) {
      const projectRow = previous?.previousElementSibling
      previous?.remove()
      projectRow?.querySelector('button')?.setAttribute('aria-expanded','false')
      projectRow?.querySelector('button')?.focus()
      return
    }
    const row = event.target.closest('[data-drill-project]')
    if (!row) return
    const alreadyOpen = previous?.previousElementSibling===row
    previous?.previousElementSibling?.querySelector('button')?.setAttribute('aria-expanded','false')
    previous?.remove()
    if (alreadyOpen) return
    const project = visibleProjects.find(r=>r.id===Number(row.dataset.drillProject))
    row.insertAdjacentHTML('afterend',`<tr data-drill-snapshot><td colspan="5"><div class="alpha-snapshot">${snapshot(project)}</div></td></tr>`)
    row.querySelector('button').setAttribute('aria-expanded','true')
    row.nextElementSibling.scrollIntoView({block:'nearest',behavior:'smooth'})
  })

  function select(key, animate = true) {
    const networkFilter=box.querySelector('[data-network-filter-button][aria-pressed="true"]')?.dataset.networkFilterButton||'all'
    currentTier = key
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tier === key)))
    syncSlidingPill(bar, 'button[aria-pressed="true"]', 'x')
    if (animate) box.classList.remove('view-enter')
    const tooltip = $('#solid-tip')
    if (tooltip) tooltip.hidden = true
    box.innerHTML = evidence(alphaData, key, rows)
    installNetwork(box.querySelector('.alpha-network-card'),rows,key,networkFilter)
    const subset = cohortRows(rows,key)
    if (drill && dialog.open) renderDrill()
    box.querySelectorAll('[data-average]').forEach(button=>{
      button.onclick=()=>explainAverage(Number(button.dataset.average),subset)
    })
    const updateHero = () => {
      if (!box.isConnected) return
      const hero = $('#page-brief .decision-hero')
      if (!hero) return
      const {won,lost,amount} = alphaData[key]
      hero.querySelector('h1').textContent = `${won} wins from ${won+lost} bids ${key==='both'?'of $50K+':key==='T1'?'of $100K+':'of $50K–under $100K'}.`
      hero.querySelector('p').innerHTML = `<span class="alpha-hero-context">${heroContext(rows)}</span><span class="alpha-hero-result">${num(lost)} lost bids · ${money(amount)} lost quotes</span>`
    }
    if (animate) updateHero()
    else queueMicrotask(updateHero)
    if (animate) {
      void box.offsetWidth
      box.classList.add('view-enter')
    }
  }
  function inspectNetworkProject(target) {
    const id=Number(target.dataset.alphaSpotlightProject??target.dataset.alphaNetworkProject)
    const project=rows.find(r=>r.id===id)
    if(!project)return
    projectTrigger=target
    projectDialog.querySelector('.alpha-snapshot').innerHTML=snapshot(project)
    const tooltip=$('#solid-tip')
    if(tooltip)tooltip.hidden=true
    projectDialog.showModal()
    projectDialog.querySelector('[data-close-snapshot]').focus({preventScroll:true})
  }
  projectDialog.addEventListener('click',event=>{
    if(event.target===projectDialog||event.target.closest('[data-close-snapshot]'))projectDialog.close()
  })
  projectDialog.addEventListener('close',()=>{
    if(projectTrigger?.isConnected)projectTrigger.focus({preventScroll:true})
    projectTrigger=null
  })
  function inspect(point) {
    const project = rows[Number(point.dataset.alphaProject)]
    const card = box.querySelector('#alpha-snapshot')
    box.querySelectorAll('[data-alpha-project]').forEach(dot=>dot.setAttribute('aria-pressed',String(dot===point)))
    card.innerHTML = snapshot(project)
    card.hidden = false
    card.scrollIntoView({block:'nearest',behavior:'smooth'})
  }
  function updateDonut(target) {
    const donut = box.querySelector('.alpha-donut')
    if (!donut) return
    const id = target?.dataset.lossId ?? target?.dataset.lossRow ?? (dialog.open && drill && !drill.won ? drill.key : null)
    const slice = id == null ? null : donut.querySelector(`[data-loss-id="${id}"]`)
    donut.querySelectorAll('.alpha-donut-slice').forEach(item=>item.classList.toggle('is-active',item===slice))
    box.querySelectorAll('[data-loss-row]').forEach(item=>item.classList.toggle('is-active',item.dataset.lossRow===id))
    donut.classList.toggle('has-selection',Boolean(slice))
    donut.querySelector('[data-donut-label]').textContent = slice?.dataset.lossLabel || 'Total lost'
    donut.querySelector('[data-donut-value]').textContent = slice?.dataset.lossValue || donut.dataset.lossTotal
    donut.querySelector('[data-donut-detail]').textContent = slice?.dataset.lossDetail || 'Quoted value'
  }
  box.addEventListener('pointerover',event=>{
    const target=event.target.closest('[data-loss-id],[data-loss-row]')
    if (target) updateDonut(target)
  })
  box.addEventListener('pointerout',event=>{
    const target=event.target.closest('[data-loss-id],[data-loss-row]')
    if (target && !target.contains(event.relatedTarget)) updateDonut(null)
  })
  box.addEventListener('focusin',event=>{
    const target=event.target.closest('[data-loss-id],[data-loss-row]')
    if (target) updateDonut(target)
  })
  box.addEventListener('focusout',event=>{
    if (event.target.closest('[data-loss-id],[data-loss-row]')) updateDonut(null)
  })
  box.addEventListener('focusin',event=>{
    const element = event.target.closest('[data-tip]')
    const tooltip = $('#solid-tip')
    if (!element || !tooltip) return
    const rect = element.getBoundingClientRect()
    tooltip.innerHTML = element.dataset.tip
    tooltip.hidden = false
    tooltip.style.left = Math.max(8,Math.min(rect.left,window.innerWidth-tooltip.offsetWidth-10)) + 'px'
    tooltip.style.top = Math.max(8,rect.bottom+tooltip.offsetHeight+10<window.innerHeight?rect.bottom+8:rect.top-tooltip.offsetHeight-8) + 'px'
  })
  box.addEventListener('focusout',()=>{
    const tooltip = $('#solid-tip')
    if (tooltip) tooltip.hidden = true
  })
  box.addEventListener('click',event=>{
    const trigger = event.target.closest('[data-drill-reason]')
    if (trigger) {
      openDrill(trigger)
      return
    }
    const project = event.target.closest('[data-alpha-spotlight-project],[data-alpha-network-project]')
    if(project){inspectNetworkProject(project);return}
    const point = event.target.closest('[data-alpha-project]')
    if (point) inspect(point)
    if (event.target.closest('[data-close-snapshot]')) {
      box.querySelector('#alpha-snapshot').hidden = true
      const selected = box.querySelector('[data-alpha-project][aria-pressed="true"]')
      selected?.setAttribute('aria-pressed','false')
      selected?.focus()
    }
  })
  box.addEventListener('keydown', event=>{
    const trigger = event.target.closest('[data-drill-reason]')
    if (trigger && trigger.tagName!=='BUTTON' && ['Enter',' '].includes(event.key)) {
      event.preventDefault()
      openDrill(trigger)
      return
    }
    const networkProject = event.target.closest('[data-alpha-network-project]')
    if(networkProject&&['Enter',' '].includes(event.key)){event.preventDefault();inspectNetworkProject(networkProject);return}
    const point = event.target.closest('[data-alpha-project]')
    if (point && ['Enter',' '].includes(event.key)) {
      event.preventDefault()
      inspect(point)
    }
  })
  buttons.forEach(button => button.onclick = () => select(button.dataset.tier, true))
  $('#alpha-methodology').onclick = () => openMethodologyModal(alphaData.margins, rows)
  select('both', false)
}
