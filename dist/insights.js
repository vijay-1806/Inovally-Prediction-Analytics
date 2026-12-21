import { $, esc, num, money, compactMoney, pct, totals } from './ui.js'

// Locked audit facts from the data quality scorecard, column lineage map,
// data guide and December 19 executive model comparison.
const audit = {
  scopeRows: 19906,
  matchedReasons: 18175,
  incompleteRetained: 33,
  highNullRetained: 22,
  emptyDropped: 3,
  highNullDropped: 7,
  excludedOpportunity: 27,
  excludedScope: 56,
  changeOrders: 732,
  externalFields: ['Customer pricing level','Internal labor cost','Project phase']
}

const gapFilters = [
  ['all','All Gaps'],['missing','Missing from Export'],
  ['blank','Incomplete / Blank'],['hygiene','Data Hygiene Issue']
]
const statuses = {missing:'Not in export',blank:'Frequently blank',hygiene:'Needs standardization'}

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
  const segment = predicate=>rate(rows.filter(predicate))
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

function gapRecords(m) {
  return [
    {name:'Customer pricing level (Green / Yellow / Red)',status:'missing',evidence:'Documented absent from the locked export',why:'We cannot segment price-sensitive accounts or tell whether discounts match customer expectations.',fix:'Salesforce admin: export the account pricing level with the effective date and opportunity link.'},
    {name:'Internal labor cost only',status:'missing',evidence:'Quoted labor value is available; internal labor cost is absent',why:'Quoted labor revenue and total estimated expense cannot isolate crew cost or pricing headroom.',fix:'Estimating: capture estimated labor hours, loaded labor rate and internal labor cost separately from materials.'},
    {name:'Project phase at initial bid',status:'missing',evidence:'Documented absent from the locked export',why:'Early-budget estimates and award-ready bids may have very different chances of conversion.',fix:'Sales Operations: export a standardized phase captured when the first quote is submitted.'},
    {name:'Comparable competitor quotes and bid spread',status:'missing',evidence:'Historical price-reason tags exist; comparable actual quotes are unavailable',why:'A price-above-competitor label cannot tell us which scope, price or allowance caused the gap.',fix:'Sales / estimating: record competitor count, comparable scope, quoted spread and quote date when known.'},
    {name:'Owner budget and financing confirmation',status:'missing',evidence:'Budget and financing loss tags exist; quote-time confirmation is unavailable',why:'Large estimating effort may be spent on projects that cannot secure funding.',fix:'Sales: record confirmed budget, funding status and confirmation date before submitting a large bid.'},
    {name:'Customer relationship and incumbent status',status:'hygiene',evidence:'Customer identity and historical bid counts exist; structured relationship context is limited',why:'Repeat-customer history cannot reveal whether the incumbent, decision maker or relationship influenced the award.',fix:'Sales Operations: capture incumbent, decision maker, relationship status and timestamped prior purchase activity.'},
    {name:'Documented outcome and on-hold reason',status:'blank',evidence:`${num(m.missingReasons)} lost projects with a missing reason or missing-reason tag`,why:'A stalled project may be a funding delay, a competitive loss or an incomplete follow-up. The current note may not distinguish them.',fix:'Salesforce admin: require one primary reason, optional secondary reasons, customer feedback and a dated next step.'},
    {name:'First quote date and planned decision date',status:'blank',evidence:`${num(m.missingDate)} projects missing a first quote date; planned decision dates are not supplied`,why:'Without dated milestones, it is harder to monitor decision delays and separate seasonal effects from incomplete records.',fix:'Sales Operations: require first quote date, expected decision date and next follow-up date.'},
    {name:'Detailed construction project type',status:'blank',evidence:`${num(m.missingType)} project records missing the detailed type`,why:'Missing classifications prevent fair comparison of bids with similar construction needs.',fix:'Salesforce admin: use a controlled project-type picklist and require it before estimate handoff.'},
    {name:'Target margin and crew type',status:'blank',evidence:`${num(m.missingTarget)} projects without target margin; ${num(m.missingCrew)} without resolved crew type`,why:'Margin exceptions and labor-resource comparisons lose precision when their source fields are incomplete.',fix:'Estimating: validate the target margin and crew classification at quote creation.'},
    {name:'Actual start date and award date',status:'blank',evidence:'47.78% of scope rows lack project actual start date; 95.02% lack won date',why:'Missing dates limit delivery and award-cycle analysis. Actual dates are recorded after the bid and may be inapplicable for losses.',fix:'Project Operations: capture actual award and start events for eligible won projects and distinguish not applicable from missing.'},
    {name:'Original quote vs. revisions and change orders',status:'hygiene',evidence:`${num(audit.changeOrders)} projects include change orders; original and final values are already available`,why:'Later revisions and change orders can inflate historical quoted amounts and reveal information unavailable at the initial bid.',fix:'Salesforce admin: retain an immutable first-quote snapshot and timestamp each subsequent revision or change order.'},
    {name:'Sales activity and handoff timeline',status:'missing',evidence:'Detailed contact and follow-up history is not in the locked project data',why:'We cannot reliably explain how follow-up timing, site visits or assignment changes influence a customer decision.',fix:'Sales Operations: export calls, meetings, site visits, responses, next steps and assignment dates keyed to opportunity.'},
    {name:'Duplicate work orders and inconsistent scope labels',status:'hygiene',evidence:'239 duplicate rows and 783 join-related duplicate work-order rows removed in cleaning',why:'Multiple copies of the same work can distort totals and overlapping categories can confuse reporting.',fix:'Salesforce admin: establish a unique scope/quote key and standardize scope names across exports.'}
  ]
}

const metricTile = (value,label,detail) => `<div class="insight-metric"><span>${esc(label)}</span><strong>${value}</strong><p>${esc(detail)}</p></div>`
const sectionHead = (id,title,description) => `<div class="insight-section-heading" id="${id}"><h2>${title}</h2><p>${description}</p></div>`
const context = (title,body)=>`<details class="insight-context"><summary>${title}</summary><div>${body}</div></details>`
const rateRow = (label,rate,detail,loss=false)=>`<div class="insight-rate-row" ${detail?`data-tip="${esc(detail)}"`:''}><span>${esc(label)}</span><div class="insight-track"><i class="${loss?'loss':''}" style="width:${Math.max(0,Math.min(rate*100,100))}%"></i></div><b>${pct(rate,1)}</b></div>`

function findings(data,m) {
  const t1=m.groups[0]
  const alpha=data.alphaData.both
  const [winGap,lostGap]=alpha.averages[2]
  const winReasons=alpha.winReasons
  const reasonRows=data.alphaData.T1.lossReasons.slice(0,2)
  return `<div class="insight-findings">
    <article class="insight-card insight-hotspot">
      <div class="insight-card-heading"><h3>Large bids are the highest-value loss hotspot</h3><span class="insight-badge risk">Priority opportunity</span></div>
      <div class="insight-highlight"><div><strong>${pct(1-t1.rate,1)}</strong><span>T1 loss rate</span></div><div><strong>${compactMoney(t1.lost)}</strong><span>T1 lost quoted value</span></div></div>
      <p>Only ${t1.wonCount} of ${t1.n} bids of $100K+ were won (${pct(t1.rate,1)} win rate). T1 alone represents ${pct(t1.lost/m.lostValue,1)} of all lost quoted dollars. Concentrate early qualification and estimating effort here.</p>
      <div class="insight-bars">${m.groups.map(g=>rateRow(({T1:'$100K+',T2:'$50K–$100K',T3:'Under $50K'})[g.tier],1-g.rate,`${num(g.n-g.wonCount)} losses of ${num(g.n)} projects · ${money(g.lost)} lost quoted value`,true)).join('')}</div>
      <div class="insight-top-reasons"><strong>Leading T1 recorded loss reasons</strong>${reasonRows.map(([label,count,value])=>`<div><span>${esc(label)}<small>${count} projects</small></span><b>${money(value)}</b></div>`).join('')}</div>
      ${context('How to interpret the loss hotspot',`<p>T1 and T2 together account for ${pct(m.large.n/m.count,1)} of closed projects and ${pct(m.largeLost/m.lostValue,1)} of lost quoted value. Lost quoted value is the quoted amount of lost opportunities, and recorded reasons can overlap across scopes.</p>`)}
    </article>
    <article class="insight-card">
      <h3>Discounting alone does not explain wins</h3>
      <div class="insight-highlight"><div><strong>${Math.abs(winGap).toFixed(1)} pp</strong><span>Won bids below target</span></div><div><strong>${Math.abs(lostGap).toFixed(1)} pp</strong><span>Lost bids below target</span></div></div>
      <p>Across $50K+ bids, the average losing quote was ${Math.abs(lostGap-winGap).toFixed(1)} percentage points further below its target margin than the average winning quote. Review scope, competitor quotes and margin before approving discounts.</p>
      <div class="insight-bars">${rateRow('More than 10 pp below target',m.deep.rate,`${m.deep.wins} wins of ${m.deep.n} large bids`)}${rateRow('At or above target',m.target.rate,`${m.target.wins} wins of ${m.target.n} large bids`)}</div>
      ${context('What the margin comparison means','<p>Percentage points compare quoted margin with target margin. Lower observed conversion for heavily discounted bids is an association; difficult projects may receive bigger discounts. Comparable quotes and confirmed budgets are needed to test whether price changes cause wins.</p>')}
    </article>
    <article class="insight-card">
      <h3>Quality, experience and timing lead wins</h3>
      <div class="insight-highlight"><div><strong>${pct(winReasons[0][1]/alpha.won,1)}</strong><span>Quality or experience</span></div><div><strong>${pct(winReasons[3][1]/alpha.won,1)}</strong><span>Lowest bid</span></div></div>
      <p>Winning large bids often cite trust in delivery and a workable schedule. Make comparable completed work and clear crew availability part of every major quote.</p>
      <div class="insight-bars">${winReasons.map(([label,n])=>rateRow(label,n/alpha.won,`${n} of ${alpha.won} won projects`)).join('')}</div>
      ${context('How win reasons are recorded',`<p>These are the combined recorded tags among ${alpha.won} won large projects. A project can have more than one driver, so the percentages may add up to more than 100%.</p>`)}
    </article>
    <article class="insight-card insight-patterns">
      <h3>Portfolio patterns and recordkeeping need context</h3>
      <div class="insight-pattern-grid">
        <div><strong>${pct(m.multi.rate,1)}</strong><b>Four or more scopes</b><p>Compared with ${pct(m.fewer.rate,1)} for 1–3 scopes. Larger multi-scope projects carry ${compactMoney(data.rows.filter(r=>!r.won&&r.scopeCount>=4).reduce((s,r)=>s+r.amount,0))} in lost value.</p></div>
        <div><strong>${pct(m.winter.rate,1)}</strong><b>Winter win rate</b><p>Other dated seasons combined: ${pct(m.otherSeason.rate,1)}. Seasonality may reflect job mix and volume; ${num(m.missingDate)} projects are undated.</p></div>
        <div><strong>${pct(m.stalled.rate,1)}</strong><b>31–60 days to close</b><p>${num(m.stalled.n-m.stalled.wins)} of ${num(m.stalled.n)} projects were lost. Review decision timing and follow-up history.</p></div>
        <div><strong>${num(m.missingReasons)}</strong><b>Lost projects with missing reason</b><p>${pct(m.missingReasons/m.lostCount,1)} of lost projects have no reason or a missing-reason tag, representing ${compactMoney(m.missingReasonValue)} in whole-project quoted value.</p></div>
      </div>
      ${context('What is measured and what remains uncertain','<p>Scope count and season are descriptive comparisons across the portfolio. Quote-to-close duration is only known after a decision. A missing-reason tag may coexist with another reason on a different scope; it is a recordkeeping signal.</p>')}
    </article>
  </div>`
}

function gapTable(records) {
  return `<div class="insight-gap-table-wrap"><table class="insight-gap-table"><thead><tr><th scope="col">Field or dataset</th><th scope="col">Status</th><th scope="col">Why it matters</th><th scope="col">Recommended fix</th></tr></thead><tbody>
    ${records.map(g=>`<tr><td><strong>${esc(g.name)}</strong><small>${esc(g.evidence)}</small></td><td><span class="insight-badge ${g.status}">${statuses[g.status]}</span></td><td>${esc(g.why)}</td><td>${esc(g.fix)}</td></tr>`).join('')}
  </tbody></table></div>`
}

function briefing(data) {
  const m=metrics(data)
  return `<section class="insight-section" aria-labelledby="insight-findings">
    ${sectionHead('insight-findings','Key loss & win insights','What the locked record tells us about the largest commercial opportunities.')}
    ${findings(data,m)}
  </section>
  <section class="insight-section" aria-labelledby="insight-advice">
    ${sectionHead('insight-advice','Data advice','Measure the completeness of the original export and the safeguards used for prediction.')}
    <div class="insight-audit-strip">
      ${metricTile(num(audit.externalFields.length),'Missing external fields','Documented optional fields absent from the locked export.')}
      ${metricTile(num(audit.incompleteRetained),'Incomplete / high-null columns',`${audit.highNullRetained} at least 20% blank; ${audit.emptyDropped+audit.highNullDropped} additional empty or >95% blank columns were dropped.`)}
      ${metricTile(num(audit.excludedOpportunity),'Excluded post-outcome columns',`${audit.excludedScope} scope-level fields also excluded from initial-bid prediction.`)}
    </div>
    <article class="insight-card insight-advice-callout">
      <h3>Capture the decision context before the quote, and the outcome reason at close.</h3><p>The data quality audit matched ${num(audit.matchedReasons)} of ${num(audit.scopeRows)} cleaned scope records to the reason dataset (${pct(audit.matchedReasons/audit.scopeRows,1)}). A matched record still needs a meaningful, consistent business reason. Start with funding, competitor spread, customer relationship, and the follow-up date.</p>
      ${context('What the audit counts include',`<p>The three missing external fields are ${audit.externalFields.join(', ')}. These are explicitly documented absent columns. The table below also includes additional recommended datasets and business capture gaps, which are not a count of unique columns. Incomplete columns are the 33 of 80 retained raw fields with at least one blank clean scope record; high-null here means at least 20% blank. Some post-award fields legitimately do not apply to lost projects. The 27 excluded opportunity fields and 56 excluded scope fields are separate dataset counts, not additive.</p>`)}
    </article>
  </section>
  <section class="insight-section" aria-labelledby="insight-gaps">
    ${sectionHead('insight-gaps','Missing columns & fields','A practical capture plan for leadership, Sales Operations, estimating and the Salesforce admin team.')}
    <div class="insight-card insight-gap-card">
      <div class="insight-filter-bar" role="group" aria-label="Filter data gaps">${gapFilters.map(([key,label])=>`<button type="button" data-insight-filter="${key}" aria-pressed="${key==='all'}">${label}</button>`).join('')}</div>
      <p class="insight-gap-count" aria-live="polite" id="insight-gap-count">${gapRecords(m).length} gap records</p>
      <div id="insight-gap-table">${gapTable(gapRecords(m))}</div>
    </div>
  </section>
  <section class="insight-section" aria-labelledby="insight-model">
    ${sectionHead('insight-model','Honest limitations & model context','A prediction is useful when it is evaluated with the information available at the time of the initial bid.')}
    <article class="insight-card insight-model">
      <div class="insight-model-lead"><span class="insight-badge">Historical evaluation</span><strong>73–79%</strong><p>Range discussed across historical evaluations and diagnostics. The upper end is conditional on the inputs used.</p></div>
      <div class="insight-model-copy"><h3>Strengthen the inputs before expecting a material accuracy increase.</h3><p>The December model comparison achieved 73.96% accuracy on 699 held-out projects and 76% for leading candidates on a fixed 100-project diagnostic sample. A separate 79% diagnostic on 100 projects included later quote revision information, whose availability at the first bid is unverified. Those results are useful context; they require fresh independent validation.</p>
        <p>Initial-bid predictions deliberately exclude completed work, actual costs, final dates and outcome reasons. Competitive prices, budget confirmation, incumbent relationships and timestamped customer activity are high-value additions. More reliable outcome labels will also improve learning and evaluation.</p>
        ${context('Why higher retrospective scores can mislead','<p>A final revision count or eventual decision duration is only useful for an initial-bid model if its value was known at the initial bid. Historical comparisons have reused development evaluation sets. Freeze the quote-time inputs and validate on a new forward-looking cohort before operational rollout.</p>')}
      </div>
    </article>
  </section>
  <section class="insight-section" aria-labelledby="insight-next">
    ${sectionHead('insight-next','Actionable next steps','Translate the commercial findings and capture gaps into a practical operating plan.')}
    <div class="insight-action-grid">
      <article class="insight-card"><span class="insight-action-owner">Sales Operations · Qualification</span><h3>Review $100K+ bids before estimating</h3><p>Confirm funding, competitive landscape, decision date and incumbent status. Track completion of the pre-bid checklist and T1 conversion.</p></article>
      <article class="insight-card"><span class="insight-action-owner">Estimating · Margin discipline</span><h3>Compare scope and price explicitly</h3><p>Record comparable competitor quotes, internal labor cost and scope exclusions. Review deep margin reductions with a manager before issuing a revised price.</p></article>
      <article class="insight-card"><span class="insight-action-owner">Salesforce admin · Data quality</span><h3>Make reasons and dates reliable</h3><p>Require a primary outcome reason and structured next step, standardize quote snapshots, and monitor blank fields and duplicate records monthly.</p></article>
      <article class="insight-card"><span class="insight-action-owner">Analytics · Validation</span><h3>Test predictions on future bids</h3><p>Capture time-stamped initial-bid features, freeze the evaluation cohort and report conversion, accuracy and missed-win rates by deal size.</p></article>
    </div>
    <p class="insight-source">Source basis: locked Solid LLC opportunity dataset, scope data quality scorecard, column lineage audit, historical model comparison and executive analysis. Recommendations are proposed actions informed by observed associations.</p>
  </section>`
}

export function insights(data) {
  const m=metrics(data)
  $('#page-brief').innerHTML = `<section class="decision-hero insight-hero"><div>
    <span class="studio-eyebrow">INNO VALLEY · EXECUTIVE BRIEFING</span>
    <h1>What the numbers really tell Inno Valley — and what data is still missing.</h1>
    <p>${num(m.count)} closed projects · ${num(audit.scopeRows)} scope rows — winning ${pct(m.winRate,1)} of projects captures only ${pct(m.wonValue/(m.wonValue+m.lostValue),1)} of quoted value.</p>
    <div class="insight-jump" role="group" aria-label="Jump to briefing section">
      ${[['insight-findings','Key Loss & Win Insights'],['insight-advice','Data Advice'],['insight-gaps','Missing Columns & Fields'],['insight-next','Actionable Next Steps']].map(([id,label])=>`<button type="button" data-insight-jump="${id}">${label} ↓</button>`).join('')}
    </div>
  </div></section>`
  const page=$('#page')
  page.innerHTML = briefing(data)
  const records=gapRecords(m)
  page.querySelectorAll('[data-insight-filter]').forEach(button=>button.addEventListener('click',()=>{
    const key=button.dataset.insightFilter
    const filtered=key==='all'?records:records.filter(g=>g.status===key)
    page.querySelectorAll('[data-insight-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    page.querySelector('#insight-gap-count').textContent=`Showing ${filtered.length} of ${records.length} gap records`
    page.querySelector('#insight-gap-table').innerHTML=gapTable(filtered)
  }))
  $('#page-brief').querySelectorAll('[data-insight-jump]').forEach(button=>button.addEventListener('click',()=>{
    page.querySelector('#'+button.dataset.insightJump)?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
  }))
}
