import { $, num, money, compactMoney, pct, panel, pair, table, actions, cards, miniBars, rateChart, syncSlidingPill } from './ui.js'
import { donutChart, scatterPlot } from './charts.js'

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
      return `<b>${pct(item.wins / item.count, 1)}</b><small class="cell-sub">${num(item.wins)} of ${num(item.count)} won · ${item.dollarRate == null ? '—' : pct(item.dollarRate, 1)} value</small>`
    })]
  })
  return table(['Deal size', ...columns.map(([, title]) => title)], rows, 'matrix')
}

function openMethodologyModal(margins) {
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
      ${matrix(margins, [['Above Target', 'At or above target'], ['Floor to Target', 'Minimum to target'], ['Below Floor', 'Below minimum'], ['Missing', 'Unavailable']])}
    </div>`
  dlg.showModal()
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

  return cards([
    ['Projects', num(count), `${won} won · ${lost} lost`],
    ['Win rate', pct(won / count, 1), 'Share of bids won', 'success'],
    ['Lost value', compactMoney(amount), money(amount) + ' missed value', 'risk'],
    ['Avg. winning bid', money(size[0]), money(size[1]) + ' avg. loss']
  ]) +
  pair(
    panel('Top loss reasons', donutChart(lossSlices, { centerTop: '$' + (amount / 1e6).toFixed(1) + 'M', centerSub: 'Lost value', size: 198, formatVal: money })),
    panel('Top win drivers', miniBars(wins))
  ) +
  panel('Quote size vs. margin gap', scatterPlot(scatterPts) + '<small class="chart-caption">Click any point to inspect that project’s full summary.</small>') +
  actions(...review[key]) +
  pair(
    panel('Won vs. lost averages', table(['Measure', 'Won', 'Lost'], [
      ['Quoted margin', ...margin.map(n => n.toFixed(1) + '%')],
      ['Points below target', ...gap.map(n => (-n).toFixed(1) + ' pp')],
      ['Scopes per bid', ...scopes.map(n => n.toFixed(1))]
    ]) + (missingTargets ? `<small class="chart-caption">${num(missingTargets)} bids without a recorded target margin.</small>` : '')),
    panel('Win rate across all deal sizes', rateChart(tiers))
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
    if (animate) {
      void box.offsetWidth
      box.classList.add('view-enter')
    }
  }
  buttons.forEach(button => button.onclick = () => select(button.dataset.tier, true))
  $('#alpha-methodology').onclick = () => openMethodologyModal(alphaData.margins)
  select('both', false)
}
