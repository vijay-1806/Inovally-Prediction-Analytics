import { $, num, money, compactMoney, pct, panel, pair, table, actions, cards, miniBars, rateChart, syncSlidingPill, chartNote, headingLabel } from './ui.js'
import { donutChart, scatterPlot } from './charts.js'
import { explainGroup, showExplanation } from './workspace.js'

const tierNames = ['T1 · $100K+', 'T2 · $50K to under $100K', 'T3 · Under $50K']
const review = {
  both: [
    'Quality or experience appeared on <b>110 of 176</b> wins. Lowest price appeared on only <b>14</b>.',
    'Showcase a comparable completed project and confirm schedule fit before offering a discount.'
  ],
  T1: [
    'Price led losses at <b>$12.35M</b>. Quality or experience appeared on <b>39 of 52</b> wins.',
    'Verify scope parity against competing quotes and get manager sign-off below target margin.'
  ],
  T2: [
    'Stalled holds cost <b>$6.85M</b> in lost bids. Schedule fit appeared on <b>53 of 124</b> wins.',
    'Confirm funding, lock a decision date, and commit to a realistic crew schedule.'
  ]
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
      <div><span class="studio-eyebrow">METHODOLOGY</span><h2 id="method-dialog-title">Win rate &amp; margin band definitions</h2></div>
      <button data-close-method aria-label="Close methodology">×</button>
    </div>
    <div class="method-dialog-body">
      <p>Every Salesforce opportunity is counted once using its final Won or Lost outcome. Large-bid tiers group projects by total quoted amount: <b>T1 ($100K+)</b>, <b>T2 ($50K–under $100K)</b>, and <b>T3 (under $50K)</b>.</p>
      <h3>Observed win rates by quoted margin band</h3>
      ${chartNote('Columns compare the recorded quoted gross margin with the project’s minimum and target margin. The main percentage is won projects ÷ all projects in that cell; the value percentage is won quoted dollars ÷ total quoted dollars. Unavailable means the margin band was missing. Click a percentage to inspect the cell’s projects and reasons.')}
      ${matrix(margins, [['Above Target', 'At or above target'], ['Floor to Target', 'Minimum to target'], ['Below Floor', 'Below minimum'], ['Missing', 'Unavailable']])}
    </div>`
  dlg.querySelectorAll('[data-margin-band]').forEach(button=>{
    button.onclick=()=>{
      const {marginTier,marginBand}=button.dataset
      const subset=rows.filter(r=>r.tier===marginTier&&(r.band??'Missing')===marginBand)
      explainGroup(marginTier+' · '+marginBand,subset,rows,'Projects in '+marginTier+' with recorded margin band '+marginBand+'.')
    }
  })
  dlg.showModal()
}

const averageMeasures = [
  ['Quoted amount','amount','Final quoted dollars for each outcome divided by its project count.',money,money],
  ['Quoted margin','margin','Mean of each project’s dollar-weighted quoted gross margin percentage. Each project has equal weight in this comparison.',n=>n.toFixed(1)+'%',n=>n.toFixed(4)],
  ['Points below target','gap','Target margin minus quoted margin, in percentage points. Only projects with a recorded margin gap are included. Positive values indicate a shortfall.',n=>n.toFixed(1)+' pp',n=>n.toFixed(4)],
  ['Scopes per bid','scopeCount','Mean number of distinct work scopes recorded per project.',n=>n.toFixed(1),num]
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
    ${table(['Outcome','Projects included','Missing values','Sum','Mean (sum ÷ included)'],outcomes)}
    <p class="chart-caption">Calculated from the currently selected Alpha tier. The displayed means are rounded. The outcome comparison describes observed projects; it does not isolate the effect of margin or scope on winning.</p>`)
}

function evidence(data, key, rows) {
  const { won, lost, amount, lossReasons, winReasons, averages, missingTargets } = data[key]
  const count = won + lost
  const [size, margin, gap, scopes] = averages
  const wins = winReasons.map(([label, n]) => [label, n, `${n} of ${won}`, pct(n / won, 1)])
  const tiers = tierNames.map(name => [name, rows.filter(r => r.tier === name.slice(0, 2))])
  const largeFiltered = rows.filter(r => key === 'both' ? r.amount >= 50000 : r.tier === key)
  const scatterPts = largeFiltered.filter(r => r.gap != null && r.amount > 0).map(r => ({
    id: r.id, x: r.amount, y: r.gap, won: r.won, label: r.name || 'Project', sub: `${r.line} · ${r.tier}`
  }))
  const lossPalette = ['#dc2626', '#d97706', '#7c3aed', '#2563eb', '#64748b']
  const lossSlices = lossReasons.map(([label, n, value], i) => ({
    label, value, color: lossPalette[i % lossPalette.length], extra: `${num(n)} unique lost bids`
  }))
  const otherValue = amount - lossSlices.reduce((sum,slice)=>sum+slice.value,0)
  if (otherValue > 0) lossSlices.push({label:'Other categories',value:otherValue,color:'#a1a1aa',extra:'All remaining recorded loss categories'})

  return cards([
    ['Projects', num(count), `${won} won · ${lost} lost`,'','Unique closed projects in the selected quote-size tier.','projects'],
    ['Win rate', pct(won / count, 1), 'Share of bids won', 'success',`${won} won ÷ ${count} total bids × 100.`,'percent'],
    ['Lost value', compactMoney(amount), money(amount) + ' missed value', 'risk','Sum of final quoted amounts for lost projects in the selected tier.','loss'],
    ['Avg. winning bid', money(size[0]), money(size[1]) + ' avg. loss','','Won quoted dollars ÷ won projects. Average loss uses lost dollars ÷ lost projects.','gavel']
  ]) +
  pair(
    panel(headingLabel('Top loss reasons','pie'), chartNote('Each slice shows lost scope-level quoted dollars attributed to a recorded reason, as a share of all lost dollars in the selected tier. The five largest reasons are shown individually and remaining categories are combined. One project can have several scope-level reasons.')+donutChart(lossSlices, { centerTop: '$' + (amount / 1e6).toFixed(1) + 'M', centerSub: 'Lost value', size: 198, formatVal: money })+chartNote('Source: normalized Salesforce scope-level loss-reason summary. Project counts in the chart tooltips can overlap.')),
    panel(headingLabel('Top win drivers','bars'), chartNote(`Each bar counts won projects with that recorded win reason, divided by the ${won} total wins in the selected tier. A project may have multiple win reasons, so the percentages can exceed 100% when added.`)+miniBars(wins,'teal',won))
  ) +
  panel(headingLabel('Quote size vs. margin gap','scatter'), chartNote('Each dot is one project. The horizontal axis is final quote value on a logarithmic scale; the vertical axis is quoted margin minus target margin (percentage points). Above zero means margin meets or exceeds target. Green dots are won and red dots are lost. Extreme gaps are clipped at the visible chart limits (at most −45 to +40 pp).')+scatterPlot(scatterPts) + `<small class="chart-caption">${num(scatterPts.length)} of ${num(count)} projects plotted; ${num(count-scatterPts.length)} missing a target gap or positive quote value. Click any point to inspect the project’s full summary. These are observed outcomes.</small>`) +
  actions(...review[key]) +
  pair(
    panel(headingLabel('Won vs. lost averages','compare'), chartNote('Each mean uses the projects with recorded values in the selected tier and outcome. Click a measure name for the formula, included count, missing values and sum.')+table(['Measure', 'Won', 'Lost'], [size,margin,gap.map(n=>-n),scopes].map((values,i)=>[
      `<button class="explain-label" data-average="${i}" aria-label="Explain ${averageMeasures[i][0]}" title="View explanation">${averageMeasures[i][0]}<span class="explain-cue" aria-hidden="true">↗</span></button>`, ...values.map(averageMeasures[i][3])
    ])) + (missingTargets ? `<small class="chart-caption">${num(missingTargets)} bids without a recorded target margin.</small>` : '')),
    panel(headingLabel('Win rate across all deal sizes','trend'), chartNote('The green bar is the percentage of bids won (won count ÷ total count). The blue bar is the percentage of quoted dollars won (won value ÷ total quoted value). Both bars use a 0–100% scale and always show all three deal sizes.')+rateChart(tiers))
  )
}

export function alpha({ alphaData, rows }) {
  $('#page').innerHTML = `<div class="alpha-toolbar">
      <div class="tier-controls has-sliding-pill" id="alpha-tier-pills" role="group" aria-label="Project size filter">
        <button data-tier="both">All $50K+ bids</button>
        <button data-tier="T1">$100K+ (T1)</button>
        <button data-tier="T2">$50K–$100K (T2)</button>
      </div>
      <button type="button" class="method-btn" id="alpha-methodology">View methodology</button>
    </div>
    <div id="evidence"></div>`

  const bar = $('#alpha-tier-pills')
  const buttons = bar.querySelectorAll('[data-tier]')
  const box = $('#evidence')

  function select(key, animate = true) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tier === key)))
    syncSlidingPill(bar, 'button[aria-pressed="true"]', 'x')
    if (animate) box.classList.remove('view-enter')
    box.innerHTML = evidence(alphaData, key, rows)
    const subset = rows.filter(r=>key==='both'?r.amount>=50000:r.tier===key)
    box.querySelectorAll('[data-average]').forEach(button=>{
      button.onclick=()=>explainAverage(Number(button.dataset.average),subset)
    })
    if (animate) {
      void box.offsetWidth
      box.classList.add('view-enter')
    }
  }
  buttons.forEach(button => button.onclick = () => select(button.dataset.tier, true))
  $('#alpha-methodology').onclick = () => openMethodologyModal(alphaData.margins, rows)
  select('both', false)
}
