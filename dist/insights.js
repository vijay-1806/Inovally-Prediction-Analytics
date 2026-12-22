import { $, esc, num, money, compactMoney, pct, totals, headingLabel } from './ui.js'

// All figures come from the audited Salesforce history and its data-quality summary.
const gapFilters = [
  ['all','All data points'],['missing','Not in historical export'],
  ['blank','Partially filled'],['hygiene','Needs alignment']
]
const statuses = {missing:'Not in historical export',blank:'Partially filled',hygiene:'Needs alignment'}

function metrics(data) {
  const rows = data.rows
  const [count,winRate,wonValue,lostValue] = totals(rows)
  const groups = ['T1','T2','T3'].map(tier=>{
    const bids=rows.filter(r=>r.tier===tier)
    const [n,rate,won,lost]=totals(bids)
    return {tier,n,rate,won,lost,wonCount:bids.filter(r=>r.won).length}
  })
  const large = rows.filter(r=>['T1','T2'].includes(r.tier))
  const rate = bids=>({n:bids.length,wins:bids.filter(r=>r.won).length,rate:bids.length?bids.filter(r=>r.won).length/bids.length:0})
  const segment = predicate=>{
    const bids=rows.filter(predicate)
    const result=rate(bids)
    return {...result,lostValue:bids.filter(r=>!r.won).reduce((sum,r)=>sum+r.amount,0)}
  }
  const missingReasons=rows.filter(r=>!r.won&&(!r.lossReasons?.length||r.lossReasons.includes('No reason recorded')))
  return {
    count,winRate,wonValue,lostValue,groups,
    large:rate(large),largeLost:groups[0].lost+groups[1].lost,
    deep:rate(large.filter(r=>r.gap!=null&&r.gap < -10)),
    target:rate(large.filter(r=>r.gap!=null&&r.gap >= 0)),
    multi:segment(r=>r.scopeCount>=4),
    fewer:segment(r=>r.scopeCount>=1&&r.scopeCount<=3),
    winter:segment(r=>r.season==='Winter'),
    otherSeason:segment(r=>r.season&&r.season!=='Winter'&&r.season!=='Undated'),
    stalled:segment(r=>r.days!=null&&r.days>=31&&r.days<=60),
    missingReasons:missingReasons.length,
    missingReasonValue:missingReasons.reduce((sum,r)=>sum+r.amount,0),
    missingType:rows.filter(r=>r.type==null||r.type==='').length,
    missingDate:rows.filter(r=>!r.date).length,
    missingTarget:rows.filter(r=>r.target==null).length,
    missingCrew:rows.filter(r=>r.crew==null||r.crew==='').length,
    lostCount:rows.filter(r=>!r.won).length
  }
}

function gapRecords(m, audit) {
  return [
    {name:'Customer price sensitivity',status:'missing',definition:'Green / Yellow / Red price category',why:'Understanding price sensitivity helps tailor quotes to customer expectations and budgets.',fix:'Include customer pricing level (Green/Yellow/Red) with an effective date.'},
    {name:'Internal labor cost',status:'missing',definition:'Crew costs separate from quotes',why:'Separate labor costs support clearer comparisons of estimated effort and profit margins.',fix:'Record estimated hours, labor rates and crew costs together.'},
    {name:'Project buying stage',status:'missing',definition:'Buying stage at first quote',why:'Knowing the buying stage helps tailor conversations and prioritize award-ready opportunities.',fix:'Capture the buying stage when preparing initial quotes.'},
    {name:'Competitor quotes',status:'missing',definition:'Rival prices and included work',why:'Comparable competitor quotes help clarify whether price differences reflect differences in included work.',fix:'Log comparable competitor quotes alongside scope differences when available.'},
    {name:'Budget and funding',status:'missing',definition:'Confirmed customer budget and financing',why:'Confirmed budgets and funding help focus estimating time on viable opportunities.',fix:'Confirm customer budget and funding during early bid discussions.'},
    {name:'Customer relationship',status:'hygiene',definition:'Decision maker and preferred contractor',why:'Relationship details offer useful context about customer preferences and existing contractor relationships.',fix:'Note the decision maker and preferred contractor during customer conversations.'},
    {name:'Bid outcome reasons',status:'blank',definition:'Customer reason for bid outcome',evidence:`${num(m.missingReasons)} lost bids · ${compactMoney(m.missingReasonValue)} · missing reason entries`,why:'Adding this helps distinguish pricing, timing, and competitive factors more clearly.',fix:'Capture the primary loss reason when closing each bid.'},
    {name:'Quote and decision dates',status:'blank',definition:'Quote date and decision deadline',evidence:`${num(m.missingDate)} projects lacked first quote dates; planned decision dates absent from the historical export`,why:'Consistent decision dates help plan timely follow-ups and prioritize active opportunities.',fix:'Include quote, expected decision and follow-up dates in each bid record.'},
    {name:'Construction project type',status:'blank',definition:'Standard category of construction work',evidence:`${num(m.missingType)} projects lacked a recorded type`,why:'Consistent project categories support more meaningful comparisons across similar types of construction work.',fix:'Use a standard construction category when creating each project record.'},
    {name:'Target margin & crew',status:'blank',definition:'Planned profit margin and staffing',evidence:`${num(m.missingTarget)} projects lacked target margin · ${num(m.missingCrew)} projects lacked crew type`,why:'Planned margin and staffing details support more informative comparisons of profitability across bids.',fix:'Include target margin and planned crew when preparing each quote.'},
    {name:'Award and start dates',status:'blank',definition:'Contract award and work start',evidence:`${pct(audit.actualStartBlankRate,2)} start dates blank · ${pct(audit.wonDateBlankRate,2)} won dates blank`,why:'Award and start dates clarify the timeline from contract award to mobilization.',fix:'Record award and start dates for won projects where applicable.'},
    {name:'Original quote history',status:'hygiene',definition:'Initial quote and later revisions',evidence:`${num(audit.changeOrders)} projects with change orders; first quote unavailable in the historical export`,why:'Preserving original quotes supports clearer comparisons of the prices customers initially considered.',fix:'Retain the initial quote and record dates for later changes.'},
    {name:'Sales activity history',status:'missing',definition:'Calls, meetings and customer handovers',why:'A shared activity history supports coordinated customer conversations and timely follow-ups.',fix:'Record customer contacts, agreed next steps and relevant handovers.'},
    {name:'Duplicate work records',status:'hygiene',definition:'Repeated records for identical work',evidence:`${num(audit.duplicateRows)} duplicate rows · ${num(audit.duplicateWorkorders)} duplicate work orders removed`,why:'Aligned work records help maintain consistent quoted totals and accurate performance comparisons.',fix:'Use unique work references and consistent project naming conventions.'}
  ]
}

const overlapNote = 'Note: One project can carry multiple loss reasons, so dollar amounts may count the same project twice.'
const sectionHead = (id,title,description) => `<div class="insight-section-heading" id="${id}"><h2>${title}</h2><p>${description}</p></div>`
const metricTile = (value,label,detail,explanation) => `<div class="insight-metric"><span>${esc(label)}</span><strong>${value}</strong><span class="insight-stat-caption">${esc(detail)}</span><span class="insight-metric-explanation">${esc(explanation)}</span></div>`
const stat = (value,label,detail='')=>`<div class="insight-visual-stat"><strong>${value}</strong><span>${label}</span>${detail? `<small>${detail}</small>`:''}</div>`
const badge = (value,label,kind='')=>`<span class="insight-stat-pill ${kind}"><b>${value}</b> ${label}</span>`
const takeaway = text=>`<div class="insight-takeaway"><span aria-hidden="true">→</span><strong>${text}</strong></div>`
const context = (title,body)=>`<details class="insight-context"><summary>${title}</summary><div>${body}</div></details>`
const rateRow = (label,rate,detail,loss=false)=>`<div class="insight-rate-row" data-tip="${esc(detail)}"><span>${esc(label)}</span><div class="insight-track"><i class="${loss?'loss':''}" style="width:${Math.max(0,Math.min(rate*100,100))}%"></i></div><b>${pct(rate,1)}</b></div>`
const comparisonBar = (label,rate,detail,loss=false)=>`<div class="insight-compare-item"><span>${label}</span><strong>${pct(rate,1)}</strong><div class="insight-track"><i class="${loss?'loss':''}" style="width:${Math.max(0,Math.min(rate*100,100))}%"></i></div><small>${detail}</small></div>`

function findings(data,m) {
  const t1=m.groups[0]
  const alpha=data.alphaData.both
  const [winGap,lostGap]=alpha.averages[2]
  const winReasons=alpha.winReasons
  const wins=Object.fromEntries(winReasons)
  const reasonRows=data.alphaData.T1.lossReasons.slice(0,2)
  return `<div class="insight-findings insight-visual-findings">
    <article class="insight-card insight-hotspot">
      <div class="insight-card-heading"><h3>${headingLabel('Large bid opportunity','target')}</h3><span class="insight-badge risk">Largest share of lost quotes</span></div>
      <div class="insight-hotspot-grid">
        <div>
          <div class="insight-highlight">${stat(pct(1-t1.rate,1),'Bid loss rate',`${num(t1.n-t1.wonCount)} of ${num(t1.n)} bids`)}${stat(compactMoney(t1.lost),'Lost quotes',`${pct(t1.lost/m.lostValue,1)} of all lost dollars`)}</div>
          <div class="insight-pill-row">${badge(pct(t1.rate,1),'won · '+num(t1.wonCount)+' bids','good')}${badge(pct(m.winRate,1),'all bids won')}${badge(pct(m.wonValue/(m.wonValue+m.lostValue),1),'all quoted dollars won')}</div>
          <div class="insight-compare-items">
            ${comparisonBar('Large bids ($50K+)',m.large.n/m.count,`${num(m.large.n)} of ${num(m.count)} projects`)}
            ${comparisonBar('Share of lost dollars',m.largeLost/m.lostValue,compactMoney(m.largeLost)+' lost',true)}
          </div>
          ${takeaway(`$100K+ bids represented ${pct(t1.lost/m.lostValue,1)} of lost quoted dollars, suggesting value in early qualification.`)}
        </div>
        <div>
          <h4>Loss rate by bid size</h4>
          <div class="insight-bars">${m.groups.map(g=>rateRow(({T1:'$100K+',T2:'$50K–under $100K',T3:'Under $50K'})[g.tier],1-g.rate,`${num(g.n-g.wonCount)} of ${num(g.n)} bids lost · ${money(g.lost)} quoted.`,true)).join('')}</div>
          <div class="insight-top-reasons"><h4>Leading $100K+ loss reasons</h4>${reasonRows.map(([label,count,value])=>`<div><span>${esc(label)}<small>${count} projects</small></span><b>${money(value)}</b></div>`).join('')}</div>
        </div>
      </div>
      <p class="insight-note">${overlapNote}</p>
    </article>
    <article class="insight-card insight-compact-card">
      <h3>${headingLabel('Margin and win rates','compare')}</h3>
      <div class="insight-compare-items">
        ${comparisonBar('Over 10 pp below target',m.deep.rate,`${num(m.deep.wins)} of ${num(m.deep.n)} bids won`,true)}
        ${comparisonBar('At or above target',m.target.rate,`${num(m.target.wins)} of ${num(m.target.n)} bids won`)}
      </div>
      <div class="insight-pill-row">${badge(Math.abs(winGap).toFixed(1)+' pp','won below target')}${badge(Math.abs(lostGap).toFixed(1)+' pp','lost below target','risk')}${badge('−'+Math.abs(lostGap-winGap).toFixed(1)+' pp','lost vs. won','risk')}</div>
      <p class="insight-note">Win rates for $50K+ bids · pp = percentage points</p>
      ${takeaway(`Bids over 10 pp below target historically won ${pct(m.deep.rate,1)} versus ${pct(m.target.rate,1)} at/above target, informing pricing.`)}
    </article>
    <article class="insight-card insight-compact-card">
      <h3>${headingLabel('Quality led winning bids','win')}</h3>
      <div class="insight-highlight">${stat(pct(wins['Quality or experience']/alpha.won,1),'Quality or experience',`${num(wins['Quality or experience'])} of ${num(alpha.won)} wins`)}${stat(pct(wins['Lowest bid']/alpha.won,1),'Lowest bid',`${num(wins['Lowest bid'])} of ${num(alpha.won)} wins`)}</div>
      <div class="insight-bars">${winReasons.map(([label,n])=>rateRow(label,n/alpha.won,`${n} of ${alpha.won} wins recorded this reason.`)).join('')}</div>
      <p class="insight-note">Recorded win reasons can overlap.</p>
      ${takeaway(`Quality or experience (${pct(wins['Quality or experience']/alpha.won,1)}) and lowest price (${pct(wins['Lowest bid']/alpha.won,1)}) offer useful context for customer priorities.`)}
    </article>
    <article class="insight-card insight-patterns">
      <h3>${headingLabel('Portfolio insights to explore','factors')}</h3>
      <div class="insight-pattern-grid">
        <div><h4>Multi-scope bid opportunity</h4><strong>${pct(m.multi.rate,1)}</strong><small>4+ work items · win rate</small><div class="insight-pill-row">${badge(pct(m.fewer.rate,1),'1–3 work items')}${badge(compactMoney(m.multi.lostValue),'lost quotes','risk')}</div><div class="insight-detail-row"><span>Avg. lost: 4+ items</span><b>${money(m.multi.lostValue/(m.multi.n-m.multi.wins))}</b></div><div class="insight-detail-row"><span>Avg. lost: 1–3 items</span><b>${money(m.fewer.lostValue/(m.fewer.n-m.fewer.wins))}</b></div>${takeaway(`Multi-scope bids historically won ${pct(m.multi.rate,1)} versus ${pct(m.fewer.rate,1)} for smaller jobs, with ${compactMoney(m.multi.lostValue)} in lost quotes.`)}</div>
        <div><h4>Winter bid performance</h4><strong>${pct(m.winter.rate,1)}</strong><small>November–March win rate</small><div class="insight-pill-row">${badge(pct(m.otherSeason.rate,1),'other dated months')}${badge(num(m.missingDate),'without quote dates')}</div>${takeaway(`Winter bids historically won ${pct(m.winter.rate,1)} versus ${pct(m.otherSeason.rate,1)} in other dated months, informing seasonal planning.`)}</div>
        <div><h4>Decision timing opportunity</h4><strong>${pct(m.stalled.rate,1)}</strong><small>Win rate · 31–60 days to close</small><div class="insight-pill-row">${badge(num(m.stalled.n-m.stalled.wins)+' / '+num(m.stalled.n),'lost bids')}${badge(compactMoney(m.stalled.lostValue),'lost quotes','risk')}</div>${takeaway(`In the 31–60 day recorded closing-duration group, ${num(m.stalled.n-m.stalled.wins)} of ${num(m.stalled.n)} bids were lost (${compactMoney(m.stalled.lostValue)}), suggesting timely follow-ups.`)}</div>
        <div><h4>Richer loss reason context</h4><strong>${num(m.missingReasons)}</strong><small>Lost projects with missing reason entries</small><div class="insight-pill-row">${badge(pct(m.missingReasons/m.lostCount,1),'of lost projects')}${badge(compactMoney(m.missingReasonValue),'quoted value','risk')}</div>${takeaway(`For ${num(m.missingReasons)} lost bids (${compactMoney(m.missingReasonValue)}), richer reason entries can help clarify customer decisions.`)}</div>
      </div>
      ${context('Reading the comparisons','<ul><li>Work items are distinct types of construction work.</li><li>Historical time to close uses each project’s longest recorded duration.</li><li>Historical differences do not establish cause.</li></ul>')}
    </article>
  </div>`
}

function gapTable(records) {
  return `<div class="insight-gap-table-wrap"><table class="insight-gap-table insight-gap-compact insight-availability-table"><thead><tr><th scope="col">Field / Data Point</th><th scope="col">Historical availability</th><th scope="col">How It Helps</th><th scope="col">Suggested Next Step</th></tr></thead><tbody>
    ${records.map(g=>`<tr><td><div class="insight-gap-name"><strong>${esc(g.name)}</strong></div><small>${esc(g.definition)}</small>${g.evidence?`<small class="insight-gap-evidence">${esc(g.evidence)}</small>`: ''}</td><td><span class="insight-badge ${g.status}">${statuses[g.status]}</span></td><td>${esc(g.why)}</td><td><strong>${esc(g.fix)}</strong></td></tr>`).join('')}
  </tbody></table></div>`
}

function action(title,icon,statistic,success) {
  return `<article class="insight-card insight-advisory"><h3>${headingLabel(title,icon)}</h3><div class="insight-pill-row">${statistic}</div>${takeaway(success)}</article>`
}

function briefing(data) {
  const audit=data.auditData
  const m=metrics(data)
  const records=gapRecords(m,audit)
  const missing=records.filter(g=>g.status==='missing')
  const partiallyFilled=records.filter(g=>g.status==='blank')
  const [priceLabel,priceCount,priceValue]=data.alphaData.T1.lossReasons[0]
  const largePrice=data.alphaData.both.lossReasons.find(([label])=>label==='Price above competitors')
  return `<section class="insight-section" aria-labelledby="insight-findings">
    ${sectionHead('insight-findings','Key loss & win patterns','Compare where losses were concentrated, which bids converted, and which winning factors were recorded in the historical snapshot.')}
    ${findings(data,m)}
  </section>
  <section class="insight-section" aria-labelledby="insight-advice">
    ${sectionHead('insight-advice','Enrich Salesforce data','Additional buying details and outcome records can enrich our understanding of customer decisions.')}
    <div class="insight-audit-strip">
      ${metricTile(num(missing.length),'Missing historical export fields',missing.map(g=>g.name).join(' · '),'These data points in the table below can support pricing, qualification and customer follow-ups.')}
      ${metricTile(num(partiallyFilled.length),'Key partially filled areas',`${audit.incompleteRetained} of ${audit.retainedRawColumns} retained historical source fields had blanks · ${audit.highNullRetained} at least 20% blank`,'The table highlights grouped data-quality priorities from the wider source-field audit.')}
      ${metricTile(num(audit.excludedOpportunity),'Post-close project fields',`${audit.excludedScope} post-close work-item fields`,'The counts refer to fields classified as post-outcome in the project and work-item datasets, respectively. These details support reviews of completed bids.')}
    </div>
    <article class="insight-card insight-advice-callout">
      <h3>${headingLabel('Enrich the customer record','projects')}</h3>
      <div class="insight-evidence-grid">
        ${stat(num(audit.scopeRows),'Clean work records')}
        ${stat(num(audit.matchedReasons),'Linked to reason records',pct(audit.matchedReasons/audit.scopeRows,1))}
        ${stat(num(audit.populatedReasons),'Marked with a recorded reason')}
        ${stat(num(audit.emptyDropped+audit.highNullDropped),'Fields removed','Empty or >95% blank')}
      </div>
      ${takeaway('Capturing more buying context and outcome details can help explain customer decisions more clearly.')}
      ${context('Data quality notes','<ul><li>Lost jobs may legitimately lack a start date.</li><li>Project and work-item fields are separate counts.</li><li>Keeping post-close details separate supports clearer comparisons of information available when quoting.</li></ul>')}
    </article>
  </section>
  <section class="insight-section" aria-labelledby="insight-gaps">
    ${sectionHead('insight-gaps','Good to Have','Key data additions identified in the historical export to sharpen win/loss clarity and future planning.')}
    <div class="insight-card insight-gap-card">
      <div class="insight-filter-bar" role="group" aria-label="Filter data points by historical availability">${gapFilters.map(([key,label])=>`<button type="button" data-insight-filter="${key}" aria-pressed="${key==='all'}">${label}</button>`).join('')}</div>
      <p class="insight-gap-count" aria-live="polite" id="insight-gap-count">Showing all ${records.length} data points</p>
      <div id="insight-gap-table">${gapTable(records)}</div>
      <p class="insight-note">Historical availability reflects the locked Salesforce export snapshot.</p>
    </div>
  </section>
  <section class="insight-section" aria-labelledby="insight-next">
    ${sectionHead('insight-next','Executive discussion & next steps','Four opportunities connect the recorded findings with practical suggestions for future bids.')}
    <div class="insight-action-grid">
      ${action('Explore large bid qualification','target',badge(compactMoney(m.groups[0].lost),'lost $100K+ quotes','risk')+badge(pct(1-m.groups[0].rate,1),'lost'),`Confirm budget, funding status, and timeline before preparing $100K+ estimates.`)}
      ${action('Explore comparable quotes','compare',badge(compactMoney(largePrice[2]),'large-bid price losses','risk')+badge(num(largePrice[1]),'projects')+badge(compactMoney(priceValue),esc(priceLabel)+' · '+num(priceCount)+' $100K+ bids'),`Log comparable competitor quotes alongside scope differences when available.`)}
      ${action('Capture customer feedback','projects',badge(num(m.missingReasons),'lost projects with missing reasons','risk')+badge(compactMoney(m.missingReasonValue),'lost value'),`Capture the primary loss reason when closing each bid.`)}
      ${action('Support timely follow-ups','trend',badge(num(m.stalled.n-m.stalled.wins)+' / '+num(m.stalled.n),'lost in 31–60 days')+badge(compactMoney(m.stalled.lostValue),'lost quotes','risk'),`Agree on a decision timeline and follow-up dates for open bids.`)}
    </div>
    <p class="insight-source">Locked historical Solid LLC Salesforce export · Lost quotes = value of unsuccessful bids.</p>
  </section>`
}

export function insights(data) {
  const m=metrics(data)
  $('#page-brief').innerHTML = `<section class="decision-hero insight-hero"><div>
    <span class="studio-eyebrow">INNO VALLEY · EXECUTIVE BRIEFING</span>
    <h1>From <strong>${num(m.count)}</strong> bids (<strong>${compactMoney(m.wonValue+m.lostValue)}</strong> quoted), here is what the historical data shows—and a few helpful details worth capturing next.</h1>
    <div class="insight-hero-stats">${badge(num(m.count),"completed construction bids")}${badge(compactMoney(m.wonValue+m.lostValue),"total quoted")}<span>Solid LLC · Locked historical Salesforce snapshot</span></div>
    <div class="insight-jump" role="group" aria-label="Jump to briefing section">
      ${[['insight-findings','Key Loss & Win Insights'],['insight-advice','Data Advice'],['insight-gaps','Good to Have'],['insight-next','Actionable Next Steps']].map(([id,label])=>`<button type="button" data-insight-jump="${id}">${label} ↓</button>`).join('')}
    </div>
  </div></section>`
  const page=$('#page')
  page.innerHTML = briefing(data)
  const records=gapRecords(m,data.auditData)
  page.querySelectorAll('[data-insight-filter]').forEach(button=>button.addEventListener('click',()=>{
    const key=button.dataset.insightFilter
    const filtered=key==='all'?records:records.filter(g=>g.status===key)
    page.querySelectorAll('[data-insight-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    page.querySelector('#insight-gap-count').textContent=`Showing ${filtered.length} of ${records.length} data points`
    page.querySelector('#insight-gap-table').innerHTML=gapTable(filtered)
  }))
  $('#page-brief').querySelectorAll('[data-insight-jump]').forEach(button=>button.addEventListener('click',()=>{
    page.querySelector('#'+button.dataset.insightJump)?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
  }))
}
