import { $, num, money, compactMoney, pct, esc, panel, pair, cards, table, track, miniBars, field, syncSlidingPill, chartNote, headingLabel } from './ui.js'
import { dimensions, groupBy, loadDetails, stats } from './explorer.js'
import { donutChart, trendChart } from './charts.js'
import { explainGroup, showExplanation } from './workspace.js'

const factors = [
  ['Sales Team','sales','estimator','owner'],
  ['Price & Margin','gap','band','tier','price','margin','target','floor','base'],
  ['Labor & Crew','labor','cost','share','crew','expense'],
  ['Scope','scopes','scopeCount'],
  ['Phase & Timing','phase','days','prep','revisions'],
  ['Customer & Group','volume','customer','repeat','pricing','history','typical'],
  ['Business Line','line','type','structure']
]
const names = {
  tier:'Project size',gap:'Margin compared with target (pp)',band:'Margin tier',labor:'Quoted labor value',
  share:'Quoted labor share of total quote',phase:'Project phase (CRM export)',days:'Days from quote to recorded close',
  pricing:'Customer pricing tier (Green / Yellow / Red)',volume:'Number of bids per customer',
  owner:'Project owner',sales:'Salesperson',repeat:'Customer group · repeat bids',history:'Customer group · historical win rate',typical:'Customer group · typical quote size'
}
const option = key=>[key,names[key]||dimensions[key][0]]
const sizeBands = 'Dollar bands are $0, under $10K, $10K–under $25K, $25K–under $50K, $50K–under $100K and $100K+.'
const marginBands = 'Percentage bands are 20% or less, over 20%–30%, over 30%–40%, and over 40%.'
const timeBands = 'Day ranges are same day, 1–7, 8–30, 31–60, 61–90 and over 90. Negative durations are grouped as dates out of order.'
const definitions = {
  sales:'Each row contains bids assigned to a recorded Salesforce salesperson. Compare similar deal sizes, business lines and customers before interpreting the observed win rate.',
  estimator:'Each row contains bids assigned to the recorded estimator. Deal size and job mix can influence conversion.',
  owner:'Groups by the Salesforce opportunity owner assigned to manage the record. This is a separate role from salesperson and estimator.',
  tier:'T1 is $100K+, T2 is $50K to under $100K, and T3 is under $50K, using final quoted amount.',
  gap:'Margin gap (pp) = quoted gross margin % − pricebook target gross margin %. Both are quote-dollar-weighted across scopes. Example 28% − 40% = −12 percentage points (over 10 points below). The bands are below −10, −10 to below −5, −5 to below 0, and 0 or above.',
  band:'Uses the recorded pricebook guardrails. Quoted margin ≥ target is at or above target. Quoted margin below target and ≥ minimum is minimum to below target. Quoted margin below minimum is below minimum. Missing source margins produce an unavailable band.',
  price:'Final quoted amount sums authoritative quote scopes, including recorded change orders. '+sizeBands,
  base:'Base bid sums authoritative non-change-order quote amounts. The first quote snapshot is unavailable. '+sizeBands,
  margin:'Quoted gross margin is the recorded margin percentage after discounts, weighted by quote dollars across scopes. Zero-dollar records carry the stored margin value and require review. '+marginBands,
  target:'Target is the recorded pricebook target gross margin, weighted by quoted scope dollars. '+marginBands,
  floor:'Minimum is the recorded pricebook floor margin, weighted by quoted scope dollars. '+marginBands,
  labor:'Quoted labor value uses total_labor_amount, summed from the recorded labor field across authoritative scopes. The bands apply to that amount. Total quoted value is a separate field. The locked export has no internal labor-cost-only field. '+sizeBands,
  cost:'Internal labor cost uses the labor_cost field supplied through the optional project-details export. The locked dataset has no separate internal labor-cost-only field. '+sizeBands,
  share:'Labor share = recorded quoted labor amount ÷ final project quote × 100. Example $20K labor on a $50K quote = 40%. Zero-dollar quotes have unavailable shares. Values above 100% indicate an inconsistency requiring source review.',
  crew:'Groups by recorded crew arrangement. W2 = employees, 1099 = contractors, Both = mixed crew. Blank entries require review.',
  expense:'Total estimated expense sums recorded estimated expenses across authoritative scopes, potentially including change orders. It covers total estimated expenses. Separate internal labor costs require an additional export. '+sizeBands,
  scopes:'Each project appears under every historical recorded scope name. This may include scope names from prior revisions; authoritative scope counts are separate. Scope rows overlap and their dollars cannot be added.',
  scopeCount:'Counts distinct work scopes in the audited project roll-up. Zero means no scope recorded. Historical scope labels may also include earlier revisions.',
  phase:'Project phase at the time of quotation requires the phase field in the optional project-details export. Closing durations describe elapsed time, and phase information requires its own recorded field.',
  days:'Uses the maximum recorded quote-to-close duration across authoritative primary scope rows. A first quote date is required to interpret the duration. '+timeBands+' These observed durations are available after closing.',
  prep:'Elapsed days from opportunity creation to first quote (estimating turnaround). '+timeBands,
  revisions:'Groups by the number of historical clean scope rows per opportunity, including revisions, with five or more grouped together.',
  volume:'Each Salesforce account is assigned to 1–4, 5–19 or 20+ closed opportunities across the full locked portfolio. Every opportunity inherits its account’s group. Customer counts and bid counts are shown separately.',
  customer:'Groups by recorded Salesforce customer account name. Account-level business types and specialization tags are available in Customer Intelligence.',
  repeat:'One-bid accounts have exactly one closed opportunity in the locked portfolio. Repeat accounts have two or more. Each row counts all opportunities belonging to that account group.',
  pricing:'Uses Green, Yellow or Red pricing levels supplied in a supplemental CRM export and matched by account or opportunity ID. The locked records have no such pricing-level field.',
  history:'Accounts with fewer than 10 bids form a separate group. For accounts with 10+ bids, compare the 95% Wilson interval for their win rate with the overall portfolio rate. Higher means the interval is entirely above it, lower means entirely below it, and no clear difference means it overlaps. This uses the full closed history.',
  typical:'Each account’s typical quote = sum of its final quoted dollars ÷ its total closed opportunities across the locked portfolio, including records at $0. Every bid inherits that account’s size group. '+sizeBands,
  line:'Groups the bid by Solid’s recorded business line, including single-family, multifamily, commercial and industrial work. New construction and remodeling are separate lines.',
  type:'Groups by recorded project type.',
  structure:'Groups by fixed-bid or hourly-bid structure. Missing or invalid values appear as Not recorded.',
  season:'Groups by first-quote season; winter covers November–March.',
  year:'Groups by first-quote calendar year. 2023 and 2026 are partial years.',
  month:'Groups by first-quote calendar month.'
}
const tableDescription = 'Each row counts matching closed Salesforce records. Rates use the recorded Won/Lost stages, including $0 quotes. Values sum recorded final quotes. The red bar compares lost quoted value. Select a group for calculations and source evidence.'
const labels = {
  'T1 · $100K+':'$100K+', 'T2 · $50K to under $100K':'$50K to under $100K','T3 · Under $50K':'Under $50K',
  'Floor to Target':'Minimum to below target','Above Target':'At or above target','Below Floor':'Below minimum',
  'Demo':'Demolition', 'Unmatched':'Not recorded'
}
const plain = value=>labels[value]||value
const heading=(title,sub,icon)=>`<div class="step"><div><h2>${headingLabel(title,icon)}</h2>${sub?`<small>${sub}</small>`:''}</div></div>`
const pills=(items,id)=>`<div class="tier-controls" id="${id}">${items.map(([label],i)=>`<button data-choice="${i}" aria-pressed="${i===0}">${esc(label)}</button>`).join('')}</div>`
const kpiLabel=(title,icon,key)=>headingLabel(title,icon)+`<button type="button" class="sig-info" data-kpi-info="${key}" aria-label="View details for ${esc(title)}" title="View details">i</button>`
const exactMoney=value=>value.toLocaleString('en-US',{style:'currency',currency:'USD'})

function explainKpi(key,rows){
  const s=stats(rows),total=s.won+s.lost
  const countFormula=(n)=>`${num(n)} ÷ ${num(s.count)} × 100`
  const dollarFormula=(value)=>`${exactMoney(value)} ÷ ${exactMoney(total)} × 100`
  const details={
    total:['Total quoted','Combined final quoted value across all unique closed Salesforce opportunities.',[
      ['Won quoted value',`Sum of ${num(s.wins)} won quotes`,exactMoney(s.won)],
      ['Lost quoted value',`Sum of ${num(s.losses)} lost quotes`,exactMoney(s.lost)],
      ['Total quoted',`${exactMoney(s.won)} + ${exactMoney(s.lost)}`,exactMoney(total)]
    ]],
    won:['Win value','Total final quoted dollars for opportunities recorded as Won.',[
      ['Win value',`Sum of ${num(s.wins)} won quotes`,exactMoney(s.won)],
      ['Average winning bid',`${exactMoney(s.won)} ÷ ${num(s.wins)}`,exactMoney(s.avgWon)],
      ['Share of total quoted value',dollarFormula(s.won),pct(s.dollarRate)]
    ]],
    lost:['Lost value','Total final quoted dollars for opportunities recorded as Lost.',[
      ['Lost value',`Sum of ${num(s.losses)} lost quotes`,exactMoney(s.lost)],
      ['Average lost bid',`${exactMoney(s.lost)} ÷ ${num(s.losses)}`,exactMoney(s.avgLost)],
      ['Share of total quoted value',dollarFormula(s.lost),pct(s.lost/total)]
    ]],
    winRate:['Win rate','The percentage of closed opportunities that were won, measured both by project count and quoted value.',[
      ['Count win rate',countFormula(s.wins),pct(s.rate)],
      ['Dollar win rate',dollarFormula(s.won),pct(s.dollarRate)]
    ]],
    lossRate:['Lost rate','The percentage of closed opportunities that were lost, measured both by project count and quoted value.',[
      ['Count loss rate',countFormula(s.losses),pct(s.losses/s.count)],
      ['Dollar loss rate',dollarFormula(s.lost),pct(s.lost/total)]
    ]]
  }
  const [title,description,calculations]=details[key]
  const tiers=groupBy(rows,'tier').sort((a,b)=>b.a.localeCompare(a.a))
  showExplanation(title,`<p>${description}</p>
    <h3>How this metric is calculated</h3>
    ${table(['Measure','Calculation','Result'],calculations,'explanation-table')}
    <h3>Breakdown by deal size</h3>
    ${table(['Deal size','Bids','Won','Lost','Win value','Lost value','Win rate','Lost rate'],tiers.map(g=>[
      esc(plain(g.a)),num(g.count),num(g.wins),num(g.losses),money(g.won),money(g.lost),pct(g.rate),pct(g.losses/g.count)
    ]))}
    ${key==='total'?'<p>The earlier brief used a different snapshot whose underlying records are not available for reconciliation. Current figures use the audited raw export.</p>':''}
    <p class="chart-caption">Source: the project-level Salesforce dataset, counting each opportunity once using its final Won or Lost outcome. Compact KPI values are rounded; dollar amounts in tables retain cents where present.</p>`)
}

function quoteCoverage(rows) {
  const zeros=rows.filter(row=>row.amount===0)
  const positive=stats(rows.filter(row=>row.amount>0))
  const won=zeros.filter(row=>row.won).length
  return `<div class="sigma-data-note"><b>Quote coverage</b><span>${num(zeros.length)} closed records have a $0 final quote (${num(won)} won · ${num(zeros.length-won)} lost). They count toward recorded outcome rates. Among ${num(positive.count)} records above $0, ${num(positive.wins)} were won (${pct(positive.rate,1)}). Dollar figures use final quotes.</span></div>`
}

function core(rows){
  const s=stats(rows)
  const total=s.won+s.lost
  return heading('Bid outcomes by deal size','Recorded closed opportunities, final quoted dollars and outcome conversion.','bars')+
    cards([
      [kpiLabel('Total quoted','money','total'),compactMoney(total),num(s.count)+' closed bids','','Sum of final quoted amounts for all won and lost projects.'],
      [kpiLabel('Win value','win','won'),compactMoney(s.won),num(s.wins)+' won bids','success','Sum of final quoted amounts for projects marked Won.'],
      [kpiLabel('Lost value','loss','lost'),compactMoney(s.lost),num(s.losses)+' lost bids','risk','Sum of final quoted amounts for projects marked Lost.'],
      [kpiLabel('Win rate (count)','percent','winRate'),pct(s.rate,1),pct(s.dollarRate,1)+' dollar win rate','success',`${num(s.wins)} ÷ ${num(s.count)} bids. Dollar win rate is ${compactMoney(s.won)} ÷ ${compactMoney(total)} quoted.`],
      [kpiLabel('Lost rate (count)','percent','lossRate'),pct(s.losses/s.count,1),pct(s.lost/total,1)+' dollar loss rate','risk',`${num(s.losses)} ÷ ${num(s.count)} bids. Dollar loss rate is ${compactMoney(s.lost)} ÷ ${compactMoney(total)} quoted.`]
    ])+quoteCoverage(rows)+`<div class="core-grid">
    ${panel(headingLabel('Average bid size','gavel'),chartNote('Final quoted dollars divided by all recorded projects of that outcome, including records at $0. Bar lengths compare the two averages.')+miniBars([['Won',s.avgWon,money(s.avgWon),num(s.wins)+' bids'],['Lost',s.avgLost,money(s.avgLost),num(s.losses)+' bids']],'outcome'))}
    <section class="card"><h3>${headingLabel('Win rate by deal size','bars')}</h3><p class="card-sub">Under $50K wins ${pct(groupBy(rows,'tier').find(g=>g.a.startsWith('T3')).rate,1)} of the time; $100K+ wins ${pct(groupBy(rows,'tier').find(g=>g.a.startsWith('T1')).rate,1)}.</p>
    ${chartNote(definitions.tier+' '+tableDescription)}<div id="sizes"></div></section></div>
    <div class="pair">
      ${panel(headingLabel('Where lost dollars concentrate','pie'), chartNote('Each slice is the sum of lost project quote values in its tier divided by total portfolio lost value. The center is total lost value.')+`<div id="sig-donut"></div><small class="chart-caption">Bids of $50K+ represent ${pct(stats(rows.filter(r=>r.amount>=50000)).lost/s.lost,1)} of lost value.</small>`)}
      ${panel(headingLabel('Quarterly bidding trend','trend'), `<div class="tier-controls has-sliding-pill" id="trendMode"><button data-tmode="dollars" aria-pressed="true">Dollars</button><button data-tmode="count" aria-pressed="false">Bid count</button><button data-tmode="rate" aria-pressed="false">Win rate</button></div><div id="trend-description"></div><div id="sig-trend"></div>`)}
    </div>`
}

// A missing factor is a data-availability group. Keep its recorded outcomes
// and quote totals intact and explain the field that prevented classification.
const missingFieldDetails = {
  sales:['Salesperson not supplied','The recorded salesperson field is blank or unassigned for these bids.'],
  estimator:['Estimator not assigned','These opportunities have no recorded assigned estimator.'],
  owner:['Project owner not supplied','The Salesforce opportunity owner is blank or unassigned.'],
  tier:['Deal-size tier unavailable','A usable quoted amount and derived deal-size tier are required.'],
  price:['Final quote amount unavailable','The final quoted amount is missing from the project record.'],
  base:['Base bid amount unavailable','The non-change-order bid amount is missing from the project record.'],
  gap:['Margin comparison unavailable','The comparison requires a quoted gross margin and a target gross margin.'],
  band:['Margin tier unavailable','The recorded margin tier requires quoted, target and minimum gross margins.'],
  margin:['Quoted margin missing','The project-level quoted gross margin is missing.'],
  target:['Target margin missing','The project has no recorded target gross margin, so the target cannot be evaluated.'],
  floor:['Minimum margin missing','The project has no recorded minimum gross margin.'],
  labor:['Quoted labor value missing','The customer-facing quoted labor amount is unavailable for these bids.'],
  cost:['Internal labor cost unavailable','Internal labor cost requires the optional project_details.csv export with labor_cost and matching opportunity IDs. No matching cost value is available for these bids.'],
  share:['Labor share unavailable','Labor share requires a recorded labor value and a nonzero final quoted amount.'],
  crew:['Crew type missing','The source has no usable employee, contractor or mixed-crew classification for these bids.'],
  expense:['Estimated expense missing','No total estimated expense is recorded for these bids.'],
  scopes:['No work scope recorded','No historical work-scope name is available on these projects.'],
  scopeCount:['No work scope count recorded','The source has no distinct work scopes available for this group.'],
  phase:['Project phase unavailable','Project phase requires the optional project_details.csv export with phase and matching opportunity IDs. No matching phase value is available for these bids.'],
  days:['Closing duration unavailable','The recorded quote-to-close duration requires a first quote date. A stored zero without a quote date cannot establish a same-day close.'],
  prep:['Quote preparation time missing','The elapsed time to the first quote is unavailable because the required dates or duration are missing.'],
  revisions:['Historical scope records missing','The source does not contain a usable historical scope record count.'],
  volume:['Customer bid count unavailable','The account-level count of closed bids is unavailable.'],
  customer:['Customer name missing','No usable customer account name is recorded.'],
  repeat:['Customer relationship unavailable','The record lacks the account-level bid history needed to group one-bid and repeat customers.'],
  pricing:['Customer pricing tier unavailable','Green, Yellow or Red pricing levels require the optional customer_pricing.csv export. No matching pricing level is available for these bids.'],
  history:['Historical customer conversion unavailable','The account-level historical conversion group is unavailable.'],
  typical:['Customer average quote unavailable','The account-level average quoted value is missing.'],
  line:['Business line missing','The project business-line classification is unavailable.'],
  type:['Project type missing','The detailed construction project type is blank in these project records.'],
  structure:['Bid structure unavailable','The recorded structure is blank or cannot be classified as fixed bid or hourly bid.'],
  season:['First quote date missing','The first quote date is missing, so the quote season cannot be determined.'],
  year:['First quote date missing','The first quote date is missing, so the quote year cannot be determined.'],
  month:['First quote date missing','The first quote date is missing, so the quote month cannot be determined.']
}

function isMissingFactor(key, value) {
  return ['Not recorded','Unmatched','Unknown','Unassigned','Undated',null,undefined,''].includes(value) ||
    (key==='scopeCount' && String(value)==='0') || value==='Dates out of order' || (key==='share' && value==='Above 100% · check quote')
}

function missingFactors(group, keys) {
  return keys.flatMap((key,index)=>{
    const value=index?group.b:group.a
    if(!isMissingFactor(key,value)) return []
    let [label,detail]=missingFieldDetails[key] || ['Source field unavailable','The source does not contain a usable value for this grouping.']
    if(['gap','band'].includes(key)) {
      if(group.rows.every(row=>row.target==null)) label='Target margin missing'
      else if(group.rows.every(row=>row.margin==null)) label='Quoted margin missing'
      else if(key==='band' && group.rows.every(row=>row.floor==null)) label='Minimum margin missing'
    }
    if(key==='share' && group.rows.every(row=>row.amount===0)) label='$0 quote amount prevents labor share calculation'
    if(value==='Dates out of order') { label='Recorded duration is negative'; detail='The stored duration is negative, indicating inconsistent date ordering. Review the source dates before interpreting this timing group.' }
    if(key==='share' && value==='Above 100% · check quote') { label='Quoted labor exceeds total quote'; detail='The recorded labor amount is greater than the final quoted amount. Review these source records before using labor-share comparisons.' }
    return [{key,label,detail}]
  })
}

function quoteAmountCounts(rows) {
  const zero=rows.filter(row=>row.amount===0)
  const won=zero.filter(row=>row.won).length
  const positive=rows.filter(row=>row.amount>0)
  const positiveWon=positive.filter(row=>row.won).length
  return {zeroWon:won,zeroLost:zero.length-won,positiveWon,positiveLost:positive.length-positiveWon}
}

function missingExplanation(group, fields, amounts) {
  const zeroWinValue=group.wins>0 && amounts.zeroWon===group.wins
  const zeroLostValue=group.losses>0 && amounts.zeroLost===group.losses
  if(!fields.length && !zeroWinValue && !zeroLostValue) return ''
  const count=group.rows.length
  const fieldDetails=fields.map(({key,label,detail})=>{
    const missingCount=key=>group.rows.filter(row=>row[key]==null || row[key]==='').length
    const counts=[]
    if(['gap','band'].includes(key)) {
      for(const [field,name] of [['target','target margin'],['margin','quoted margin'],...(key==='band'?[['floor','minimum margin']]:[])]) {
        const n=missingCount(field)
        if(n) counts.push(`${num(n)} of ${num(count)} bids have no recorded ${name}.`)
      }
    }
    if(key==='share') {
      if(amounts.zeroWon+amounts.zeroLost) counts.push(`${num(amounts.zeroWon+amounts.zeroLost)} bids have a final quote of $0.`)
      const n=missingCount('labor')
      if(n) counts.push(`${num(n)} bids have no quoted labor value.`)
    }
    if(key==='prep' || key==='days') {
      const n=missingCount('date')
      if(n) counts.push(`${num(n)} bids have no recorded first quote date.`)
    }
    return `<div class="sigma-missing-field"><b>${esc(option(key)[1])} · ${esc(label)}</b><p>${esc(detail)} ${esc(counts.join(' '))}</p></div>`
  }).join('')
  const zeroTotal=amounts.zeroWon+amounts.zeroLost
  const positiveTotal=amounts.positiveWon+amounts.positiveLost
  const zeroRows=group.rows.filter(row=>row.amount===0)
  const zeroWithoutDate=zeroRows.filter(row=>!row.date).length
  const positiveRows=group.rows.filter(row=>row.amount>0).sort((a,b)=>b.amount-a.amount)
  const projectTable=projects=>table(['Project','Recorded outcome','Final quote','First quote date'],projects.map(row=>[
    `<button class="project-link" data-project="${row.id}">${esc(row.name || 'Unnamed project')}</button>`,row.won?'Won':'Lost',money(row.amount),esc(row.date || 'Not recorded')
  ]),'explanation-table')
  const wonNote=zeroWinValue ? `<p><b>Why win value is $0</b> All ${num(group.wins)} recorded wins have a final quoted amount of $0. The win rate remains ${pct(group.rate)} because it counts the recorded Won outcomes.</p>` : ''
  const lostNote=zeroLostValue ? `<p><b>Why lost value is $0</b> All ${num(group.losses)} recorded losses have a final quoted amount of $0. The loss rate still counts their recorded Lost outcomes.</p>` : ''
  const examples=[...zeroRows.filter(row=>row.won).slice(0,3),...zeroRows.filter(row=>!row.won).slice(0,3)]
  const hasAnomaly=fields.some(field=>['Recorded duration is negative','Quoted labor exceeds total quote'].includes(field.label))
  return `<section class="evidence-callout sigma-missing-explanation">
    <h3>${headingLabel(hasAnomaly?'Data quality review':fields.length?'Why data is not recorded':'Why quoted value is $0','reasons')}</h3>
    ${fields.length?`<p>These ${num(count)} records ${hasAnomaly?'have inconsistent source values':'have incomplete information'} for the selected factor${fields.length>1?'s':''}. Their final Won/Lost outcomes and recorded quote values remain included.</p>${fieldDetails}`:''}
    <h4>Reconciliation of recorded outcomes</h4>
    <p>The outcomes come from the original Salesforce Won/Lost stage. Quoted amounts are separate source fields. A recorded outcome can exist with a $0 quote amount.</p>
    ${table(['Recorded outcome','Total records','At $0','Above $0','Quoted value'],[
      ['Won',num(group.wins),num(amounts.zeroWon),num(amounts.positiveWon),money(group.won)],
      ['Lost',num(group.losses),num(amounts.zeroLost),num(amounts.positiveLost),money(group.lost)],
      ['<b>Total</b>',`<b>${num(count)}</b>`,`<b>${num(zeroTotal)}</b>`,`<b>${num(positiveTotal)}</b>`,`<b>${money(group.won+group.lost)}</b>`]
    ],'explanation-table sigma-missing-values')}
    ${zeroTotal?`<p><b>Count reconciliation</b> ${num(zeroTotal)} records have a $0 quote amount and ${num(positiveTotal)} have a positive quote amount. ${zeroWithoutDate?`${num(zeroWithoutDate)} of the $0 records also lack a first quote date. `:''}${positiveTotal?`Among the ${num(positiveTotal)} records above $0, ${num(amounts.positiveWon)} were won and ${num(amounts.positiveLost)} were lost (${pct(amounts.positiveWon/positiveTotal)} win rate).`:''}</p>`:''}
    ${wonNote}${lostNote}
    ${positiveTotal?`<details class="sigma-positive-records"><summary>${positiveTotal<=20?`View all ${num(positiveTotal)} records with positive quote amounts`:`View the 20 largest of ${num(positiveTotal)} records with positive quote amounts`}</summary>${projectTable(positiveRows.slice(0,20))}</details>`:''}
    ${examples.length?`<h4>Example $0 source records</h4>${projectTable(examples)}`:''}
    <p>Open a project to check its recorded stage and quote evidence.</p>
    </section>`
}

function factorContext(key, rows, unavailable) {
  const withQuote=rows.filter(row=>row.amount>0)
  const notes=[]
  if(['labor','share','crew','expense'].includes(key) && unavailable.has('cost')) notes.push('Internal labor-cost-only data is unavailable. The analysis guide interprets the recorded labor total as quoted labor value. The source lineage describes it as estimated labor total, so confirm the field definition with Salesforce before using it as a cost measure.')
  if(key==='labor' || key==='share') {
    const zeroLabor=withQuote.filter(row=>row.labor===0).length
    const overQuote=withQuote.filter(row=>row.labor>row.amount).length
    notes.push(`${num(zeroLabor)} positive-quote records have $0 labor. ${num(overQuote)} have labor above the final quote and require review.`)
    const example=rows.find(row=>row.amount>=50000&&row.labor>=25000&&row.labor<50000)
    if(key==='labor' && example) notes.push(`Recorded example — ${example.name}, ${money(example.amount)} total quote and ${money(example.labor)} labor, in the $25K–under $50K labor band.`)
  }
  if(key==='margin') notes.push(`${num(rows.filter(row=>row.amount===0).length)} $0 quote records carry stored quoted margins. These values require source review.`)
  if(key==='floor') notes.push(`${num(rows.filter(row=>row.target==null && row.floor===0).length)} records have a missing target and a stored minimum margin of 0%.`)
  if(key==='band') notes.push(`${num(rows.filter(row=>row.target!=null && row.floor>row.target).length)} records have minimum margin above target. The source margin bands are retained.`)
  if(['days','prep','revisions'].includes(key) && unavailable.has('phase')) notes.push('Project phase is unavailable. These timing and record-count metrics are separate historical fields.')
  if(key==='days') notes.push(`${num(rows.filter(row=>!row.date).length)} records lack a first quote date and are grouped as Not recorded. ${num(rows.filter(row=>row.date && row.days<0).length)} dated records have negative closing durations.`)
  if(key==='prep') notes.push(`${num(rows.filter(row=>row.prep!=null&&row.prep<0).length)} records have negative preparation durations.`)
  return notes.length?`<p class="sigma-factor-note">${esc(notes.join(' '))}</p>`:''
}

function factorExample(group, keys) {
  const examples=[]
  if(keys.includes('gap') || keys.includes('band')) {
    const row=group.rows.find(row=>row.gap!=null && row.margin!=null && row.target!=null && Math.abs(row.margin-row.target-row.gap)<.00001)
    if(row) examples.push(`<p><b>Recorded margin example.</b> <button class="project-link" data-project="${row.id}">${esc(row.name || 'Project')}</button> · ${row.margin.toFixed(4)}% quoted − ${row.target.toFixed(4)}% target = ${row.gap.toFixed(4)} percentage points.</p>`)
  }
  if(keys.includes('labor') || keys.includes('share')) {
    const row=group.rows.find(row=>row.amount>0 && row.labor!=null)
    if(row) examples.push(`<p><b>Recorded labor example.</b> <button class="project-link" data-project="${row.id}">${esc(row.name || 'Project')}</button> · ${money(row.labor)} quoted labor and ${money(row.amount)} final quote (${pct(row.labor/row.amount,1)} labor share).</p>`)
  }
  return examples.length?`<div class="sigma-factor-example">${examples.join('')}</div>`:''
}

function showTable(id,groups,rows,keys,initial='lost'){
  const box=$(id)
  const columns=[['group',keys.length===1?option(keys[0])[1]:'Group'],['count','Total Bids'],['rate','Win Rate'],['lostRate','Lost Rate'],['won','Win Value'],['lost','Lost Value']]
  let key=initial,dir=-1
  const max=Math.max(1,...groups.map(g=>g.lost))
  for(const g of groups){
    g.group=[plain(g.a),plain(g.b)].filter(Boolean).join(' · ')
    g.lostRate=g.losses/g.count
    g.missing=missingFactors(g,keys)
    g.quoteAmounts=quoteAmountCounts(g.rows)
  }
  function draw(){
    const sorted=[...groups]
    if(key) sorted.sort((a,b)=>a[key]==null||b[key]==null ? Number(a[key]==null)-Number(b[key]==null) :
      dir*(key==='group'?a.group.localeCompare(b.group):a[key]-b[key]))
    box.innerHTML=table(columns.map(([k,title])=>`<button data-key="${k}" aria-label="Sort by ${title}" title="Sort by ${title}">${title}</button>`),
      sorted.map((g,i)=>{
        const groupLabel=keys.map((dimension,index)=>{
          const value=index?g.b:g.a
          return isMissingFactor(dimension,value)?`<span class="sigma-missing-pill">${esc(plain(value))}</span>`:esc(plain(value))
        }).join(' · ')
        const customerNote=keys.some(dimension=>['volume','repeat','history','typical','customer','pricing'].includes(dimension))?`<small class="sigma-account-count">${num(new Set(g.rows.map(row=>row.customer)).size)} customer accounts</small>`:''
        const missingNote=g.missing.length?`<small class="sigma-missing-note">${esc(g.missing.map(field=>field.label).join(' · '))}</small>`:''
        const zeroTotal=g.quoteAmounts.zeroWon+g.quoteAmounts.zeroLost
        const positiveTotal=g.quoteAmounts.positiveWon+g.quoteAmounts.positiveLost
        const countNote=g.missing.length && zeroTotal?`<small class="sigma-zero-note">${num(zeroTotal)} at $0 · ${num(positiveTotal)} above $0</small>`:''
        const valueNote=(outcome,total,zero,positive,value)=>{
          if(g.missing.length && zeroTotal) return `<small class="sigma-zero-note">${num(total)} ${outcome} records<br>${num(zero)} at $0 · ${num(positive)} above $0</small>`
          return zero && value===0?`<small class="sigma-zero-note">${num(zero)} ${outcome} records at $0</small>`:''
        }
        return [`<button class="explain-label" data-explain-row="${i}" aria-label="Explain ${esc(g.group)}" title="${g.missing.length?'View missing data details':'View explanation'}">${groupLabel}<span class="explain-cue" aria-hidden="true">↗</span>${missingNote}${customerNote}</button>`,num(g.count)+countNote,pct(g.rate),pct(g.lostRate),`<span class="good">${money(g.won)}</span>${valueNote('won',g.wins,g.quoteAmounts.zeroWon,g.quoteAmounts.positiveWon,g.won)}`,money(g.lost)+valueNote('lost',g.losses,g.quoteAmounts.zeroLost,g.quoteAmounts.positiveLost,g.lost)+track(100*g.lost/max)]
      }),'sig-table')
    box.querySelector('.sig-table').classList.toggle('sigma-short-table',sorted.length<=5)
    box.querySelectorAll('[data-explain-row]').forEach(button=>{
      const group=sorted[Number(button.dataset.explainRow)]
      if(group.missing.length) button.closest('tr').classList.add('sigma-missing-row')
      button.onclick=()=>{
        const membership=keys.map((dimension,i)=>option(dimension)[1]+' = '+plain(i?group.b:group.a)).join(' and ')+'. '+keys.map(dimension=>definitions[dimension]).join(' ')
        explainGroup(group.group,group.rows,rows,membership,missingExplanation(group,group.missing,group.quoteAmounts)+factorExample(group,keys))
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

function recordedReasons(rows){
  return [
    ['Stalled / No Decision','Project placed on hold or no award decision after 60 days.','On hold without explanation','No decision after 60 days'],
    ['Price / Over Budget','The recorded quote exceeded competitor pricing or the owner’s budget.','Price above competitors','Over the owner’s budget'],
    ['Regular subcontractor or in-house crew','The customer chose its regular subcontractor or an internal crew.','Regular subcontractor or in-house crew']
  ].map(([label,description,...tags])=>{
    const projects=rows.filter(r=>!r.won&&r.lossReasons.some(reason=>tags.includes(reason)))
    return {label,description,tags,projects,value:projects.reduce((sum,r)=>sum+r.amount,0)}
  })
}

function actionPlan(rows,reasons){
  const portfolio=stats(rows)
  const large=stats(rows.filter(r=>r.amount>=50000))
  const largeStalled=stats(reasons[0].projects.filter(r=>r.amount>=50000))
  const repeat=stats(rows.filter(r=>r.amount>=50000&&r.customerBids>1))
  const single=stats(rows.filter(r=>r.amount>=50000&&r.customerBids===1))
  const actions=[
    ['Check $50K+ bids before estimating','Confirm the budget, decision maker and award date before committing estimating hours.',`Bids of $50K+ accounted for ${pct(large.lost/portfolio.lost,1)} of portfolio lost value. Within those large bids, ${num(largeStalled.losses)} stalled projects represented ${compactMoney(largeStalled.lost)} in lost quotes. Earlier qualification can help identify bids that are unlikely to progress.`],
    ['Offer tiered scope options','Price essential work and optional upgrades separately so the buyer can stay within budget.',`Price or budget reasons were recorded on ${num(reasons[1].projects.length)} lost projects with ${compactMoney(reasons[1].value)} in combined quoted value. Separate scope options give customers more flexibility to fit their budget.`],
    ['Review repeat-customer history','Review previous awards, relationship history and comparable project scopes before estimating large bids.',`Solid won ${num(repeat.wins)} of ${num(repeat.count)} large bids (${pct(repeat.rate,1)}) from customers with multiple bids in the dataset, compared with ${num(single.wins)} of ${num(single.count)} (${pct(single.rate,1)}) for one-bid customers. This historical comparison supports reviewing customer history when prioritizing bids.`]
  ]
  return heading('Loss drivers and actions to increase won value','Documented CRM loss reasons and proposed commercial actions. Each project can carry several reason tags.','target')+
    pair(panel(headingLabel('Three tracked loss-reason groups','reasons'),chartNote('Each bar sums the full quoted amount of lost projects tagged with a matching reason. Click a reason to inspect its calculations and projects.')+reasons.map((reason,i)=>`<div class="reason-row"><div class="spread"><button class="explain-label" data-reason="${i}" title="View supporting projects" aria-label="Explain ${esc(reason.label)}">${esc(reason.label)}<span class="explain-cue" aria-hidden="true">↗</span></button><b>${compactMoney(reason.value)}</b></div>${track(100*reason.value/Math.max(1,...reasons.map(r=>r.value)),'coral',i*60)}<p class="reason-description">${reason.description} <strong>${num(reason.projects.length)} lost bids · ${pct(reason.value/portfolio.lost,1)} of lost quote value.</strong></p></div>`).join(''),'sig-reasons'),
      panel(headingLabel('Actions to raise the amount won','target'),actions.map(([title,body,evidence])=>`<div class="sig-action"><b>${title}</b><div>${body}</div><p class="action-evidence"><strong>Why this action</strong> ${evidence}</p></div>`).join('')))
}

export function sigma({rows,supplements}){
  loadDetails(supplements)
  const unavailable=new Set(['cost','phase','pricing'].filter(key=>
    rows.every(r=>['Not recorded','Unmatched',undefined,null,''].includes(dimensions[key][1](r)))))
  const presets=[
    ['Business Line + Project Size','line','tier'],
    unavailable.has('cost') ?
      ['Price/Margin + Quoted Labor Value','gap','labor'] :
      ['Price/Margin + Internal Labor Cost','gap','cost'],
    unavailable.has('phase') ?
      ['Customer Group + Close Timing','repeat','days'] :
      ['Customer Group + Phase','repeat','phase']
  ]
  const reasons=recordedReasons(rows)
  const options=[...new Set([...factors.flatMap(f=>f.slice(1)),...Object.keys(dimensions)])].map(option)
  $('#page').innerHTML=`<div class="sigma">
    ${core(rows)}
    ${heading('Individual factor analysis','Compare recorded sales assignments, price and margin, quoted labor, crews, scopes, timing, customer groups and business lines.','factors')}
    ${panel(headingLabel('Driver Scorecard','factors'),chartNote(tableDescription)+pills(factors,'scorePills')+'<div class="sig-tools"><strong id="finding" aria-live="polite"></strong><div id="measure"></div></div><div id="score-description"></div><div id="scores"></div>')}
    ${heading('Combined factor analysis','Compare closed outcomes and quoted values using two recorded factors.','compare')}
    ${panel(headingLabel('Two-Factor Comparison','compare'),chartNote('Projects are grouped by both selected drivers simultaneously. '+tableDescription)+pills(presets,'comboPills')+'<div class="inputs">'+field('First driver','primary',options)+field('Second driver','secondary',options)+'<label>Search<input id="groupSearch" type="search" placeholder="Filter rows…"></label></div><p id="comparison" aria-live="polite"></p><div id="combo-description"></div><div id="combined"></div>')}
    ${actionPlan(rows,reasons)}</div>`
  $('#page').querySelectorAll('[data-kpi-info]').forEach(button=>{
    button.onclick=()=>explainKpi(button.dataset.kpiInfo,rows)
  })
  $('#page').querySelectorAll('[data-reason]').forEach(button=>{
    button.onclick=()=>{
      const reason=reasons[Number(button.dataset.reason)]
      explainGroup(reason.label,reason.projects,rows,'Lost projects with one or more of these recorded reason tags: '+reason.tags.join(', ')+'.')
    }
  })
  showTable('#sizes',groupBy(rows,'tier').sort((a,b)=>b.a.localeCompare(a.a)),rows,['tier'],null)
  const tierColors={T1:'#dc2626',T2:'#d97706',T3:'#0d9488'}
  const tierLoss=['T1','T2','T3'].map(t=>{
    const sub=rows.filter(r=>r.tier===t&&!r.won)
    return {label:t==='T1'?'T1 · $100K+':t==='T2'?'T2 · $50K–under $100K':'T3 · Under $50K',value:sub.reduce((s,r)=>s+r.amount,0),color:tierColors[t],extra:`${num(sub.length)} lost bids`}
  })
  $('#sig-donut').innerHTML=donutChart(tierLoss,{centerTop:compactMoney(tierLoss.reduce((sum,t)=>sum+t.value,0)),centerSub:'Lost value',size:230,formatVal:money})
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
    const recorded=groups.filter(g=>!isMissingFactor(key,g.a))
    const featured={
      gap:['Over 10 points below'],
            labor:['$100K+'],
      days:['31–60 days'],
      volume:['20+ bids','1–4 bids']
    }[key]
    const selected=featured ? featured.map(label=>recorded.find(g=>g.a===label)).filter(Boolean) :
      recorded.slice(0,['sales','line','scopes'].includes(key)?2:1)
    const describe=g=>{
      const label=plain(g.a)
      const subject={
        gap:label==='Over 10 points below'?'Bids over 10 percentage points below target margin':label,
        scopes:'Bids including '+label,
        labor:'Bids with '+label+' in quoted labor',
        days:'Bids with a recorded close duration of '+label,
        volume:'Customers with '+label
      }[key] || label
      return `${subject} accounted for ${compactMoney(g.lost)} in lost bids and had a ${pct(g.rate,1)} win rate.`
    }
    let finding=selected.map(describe).join(' ')
    if(selected.length===1){
      const g=selected[0]
      if(g.avgWon!=null&&g.avgLost!=null) finding+=` Average won bid was ${money(g.avgWon)} and average lost bid was ${money(g.avgLost)}.`
    }
    $('#finding').textContent=finding || option(key)[1]+' is unavailable in the current dataset.'
    $('#score-description').innerHTML=chartNote(esc(definitions[key])+(groups.some(g=>isMissingFactor(key,g.a))?' Highlighted groups identify missing or inconsistent source data.':''))+factorContext(key,rows,unavailable)
    showTable('#scores',groups,rows,[key])
  }
  function selectScore(i){
    choose('#scorePills',i)
    const [, ...keys]=factors[i]
    $('#measure').innerHTML=field('Group by','single',keys.map(option))
    if(keys[0]==='phase'&&unavailable.has('phase')) $('#single').value='days'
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
    const notes=keys.map(k=>option(k)[1]+'. '+definitions[k])
    if(keys.includes('labor')&&unavailable.has('cost')) notes.push('Internal labor cost is unavailable in the locked export. Quoted labor value is the recorded customer-facing labor amount.')
    if(keys.includes('days')&&unavailable.has('phase')) notes.push('Project phase is unavailable in the locked export. Close timing measures the recorded duration after quotation.')
    $('#combo-description').innerHTML=chartNote(esc(notes.join(' ')))+[...new Set(keys.map(key=>factorContext(key,rows,unavailable)))].join('')
    const blank=keys.find(k=>unavailable.has(k))
    const alternatives={cost:['labor','Compare quoted labor value'],phase:['days','Compare recorded close timing'],pricing:['volume','Compare customer bid counts']}
    const note=$('#comparison')
    const top=groups.reduce((best,g)=>!best||g.lost>best.lost?g:best,null)
    note.textContent=blank ? option(blank)[1]+' is unavailable in the current dataset. ' :
      top ? `${plain(top.a)} · ${plain(top.b)} accounted for ${compactMoney(top.lost)} in lost bids, with a ${pct(top.rate,1)} win rate. ` : ''
    if(keys.includes('scopes')) note.textContent+='A bid can include several scopes. Do not add the rows.'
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
