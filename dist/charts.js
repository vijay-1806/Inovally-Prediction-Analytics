import { esc, num, money, pct } from './ui.js'

/* Shared theme-aware SVG chart & tooltip toolkit matching Solid LLC palette. */
const shortMoney = v => {
  const a = Math.abs(v)
  if (a >= 1e6) return (v < 0 ? '-' : '') + '$' + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M'
  if (a >= 1e3) return (v < 0 ? '-' : '') + '$' + Math.round(a / 1e3) + 'K'
  return money(v)
}

export function installTooltips() {
  if (document.getElementById('solid-tip')) return
  const tip = document.createElement('div')
  tip.id = 'solid-tip'
  tip.className = 'solid-tip'
  tip.setAttribute('role', 'tooltip')
  tip.hidden = true
  document.body.append(tip)

  const place = e => {
    const pad = 14
    const w = tip.offsetWidth || 180
    const h = tip.offsetHeight || 48
    let x = e.clientX + pad
    let y = e.clientY + pad
    if (x + w > window.innerWidth - 10) x = e.clientX - w - pad
    if (y + h > window.innerHeight - 10) y = e.clientY - h - pad
    tip.style.left = Math.max(8, x) + 'px'
    tip.style.top = Math.max(8, y) + 'px'
  }

  document.addEventListener('pointerover', e => {
    const target = e.target.closest?.('[data-tip]')
    if (!target) return
    tip.innerHTML = target.dataset.tip
    tip.hidden = false
    place(e)
  })
  document.addEventListener('pointermove', e => {
    if (!tip.hidden) place(e)
  })
  document.addEventListener('pointerout', e => {
    const target = e.target.closest?.('[data-tip]')
    if (target && !target.contains(e.relatedTarget)) tip.hidden = true
  })
  window.addEventListener('scroll', () => { tip.hidden = true }, true)
}

const tipAttr = html => `data-tip="${esc(html)}"`

export function radialGauge(valuePct, label, sub = '', color = 'var(--teal)') {
  const clamped = Math.max(0, Math.min(100, Number(valuePct) || 0))
  const r = 36, c = 2 * Math.PI * r, dash = (clamped / 100) * c
  return `<div class="svg-gauge">
    <svg viewBox="0 0 92 92" aria-hidden="true">
      <circle cx="46" cy="46" r="${r}" class="gauge-track"/>
      <circle cx="46" cy="46" r="${r}" class="gauge-arc" style="stroke:${color};stroke-dasharray:${dash.toFixed(1)} ${c.toFixed(1)}"/>
      <text x="46" y="50" text-anchor="middle" class="gauge-val">${clamped.toFixed(0)}%</text>
    </svg>
    <div class="gauge-copy"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>
  </div>`
}

export function donutChart(slices, { centerTop = '', centerSub = '', size = 196, formatVal = v => num(v) } = {}) {
  const valid = slices.filter(s => s.value > 0)
  const total = valid.reduce((a, b) => a + b.value, 0) || 1
  const r = 68, sw = 24, c = 2 * Math.PI * r
  let offset = 0
  const arcs = valid.map(s => {
    const len = (s.value / total) * c
    const share = (100 * s.value / total).toFixed(1)
    const tip = `<b>${esc(s.label)}</b><br>${esc(formatVal(s.value))} · ${share}%${s.extra ? '<br>' + esc(s.extra) : ''}`
    const el = `<circle cx="96" cy="96" r="${r}" fill="none" stroke="${s.color}" stroke-width="${sw}"
      stroke-dasharray="${Math.max(1.5, len - 2).toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"
      transform="rotate(-90 96 96)" class="donut-seg" tabindex="0" aria-label="${esc(s.label + ', ' + formatVal(s.value) + ', ' + share + '%')}" ${tipAttr(tip)}/>`
    offset += len
    return el
  }).join('')
  const legend = valid.map(s => `<div class="svg-legend-row" ${tipAttr(`<b>${esc(s.label)}</b><br>${esc(formatVal(s.value))} · ${(100 * s.value / total).toFixed(1)}%`)}>
    <i style="background:${s.color}"></i><span>${esc(s.label)}</span><b>${esc(formatVal(s.value))}</b></div>`).join('')
  return `<div class="donut-wrap">
    <svg viewBox="0 0 192 192" width="${size}" height="${size}" class="donut-svg" role="img" aria-label="${esc(centerSub || 'Distribution chart')}">
      ${arcs}
      <text x="96" y="92" text-anchor="middle" class="donut-top">${esc(centerTop)}</text>
      <text x="96" y="110" text-anchor="middle" class="donut-sub">${esc(centerSub)}</text>
    </svg>
    <div class="svg-legend">${legend}</div>
  </div>`
}

export function dualBarLineChart(buckets, { height = 225, barColor = 'var(--navy)', lineColor = 'var(--teal)', barLabel = 'Records', lineLabel = 'Win rate %' } = {}) {
  if (!buckets?.length) return '<p class="chart-empty">No data available for chart.</p>'
  const W = Math.max(460, buckets.length * 72), H = height
  const padL = 54, padR = 54, padT = 22, padB = 64
  const pw = W - padL - padR, ph = H - padT - padB
  const maxC = Math.max(...buckets.map(b => b.count), 1)
  const step = pw / buckets.length
  const bw = Math.min(40, step * 0.62)
  const xAt = i => padL + i * step + step / 2
  const yBar = v => padT + ph - (v / maxC) * ph
  const yLine = v => padT + ph - (Math.max(0, Math.min(100, v)) / 100) * ph

  const grid = [0, 0.25, 0.5, 0.75, 1].map(t => {
    const y = padT + ph * (1 - t)
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="chart-grid"/>
      <text x="${padL - 7}" y="${y + 3}" text-anchor="end" class="chart-axis">${num(Math.round(maxC * t))}</text>
      <text x="${W - padR + 7}" y="${y + 3}" text-anchor="start" class="chart-axis">${Math.round(100 * t)}%</text>`
  }).join('')
  const bars = buckets.map((b, i) => {
    const cx = xAt(i), y = yBar(b.count), h = padT + ph - y
    const lbl = b.label.length > 13 ? b.label.slice(0, 12) + '…' : b.label
    const tip = `<b>${esc(b.label)}</b><br>${esc(barLabel)}: ${num(b.count)}<br>${esc(lineLabel)}: ${b.win_rate.toFixed(1)}%`
    return `<rect x="${(cx - bw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, h).toFixed(1)}" rx="3" fill="${barColor}" class="chart-bar" ${tipAttr(tip)}/>
      <text x="${cx.toFixed(1)}" y="${H - 22}" text-anchor="middle" class="chart-x" transform="rotate(-18 ${cx.toFixed(1)} ${H - 22})">${esc(lbl)}</text>`
  }).join('')
  const pts = buckets.map((b, i) => `${xAt(i).toFixed(1)},${yLine(b.win_rate).toFixed(1)}`).join(' ')
  const dots = buckets.map((b, i) => {
    const cx = xAt(i), cy = yLine(b.win_rate)
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4" fill="${lineColor}" class="chart-dot" ${tipAttr(`<b>${esc(b.label)}</b><br>${esc(lineLabel)}: ${b.win_rate.toFixed(1)}%`)}/>`
  }).join('')
  return `<div class="svg-chart-scroll">
    <div class="svg-mini-legend"><span><i style="background:${barColor}"></i>${esc(barLabel)}</span><span><i style="background:${lineColor}"></i>${esc(lineLabel)}</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="${esc(barLabel)} and ${esc(lineLabel)} chart">
      ${grid}${bars}
      <polyline points="${pts}" fill="none" stroke="${lineColor}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}
    </svg>
  </div>`
}

export function trendChart(series, mode = 'dollars') {
  if (!series?.length) return '<p class="chart-empty">No dated bids available.</p>'
  const W = 780, H = 264, padL = 68, padR = 32, padT = 24, padB = 46
  const pw = W - padL - padR, ph = H - padT - padB
  const step = pw / series.length
  const xAt = i => padL + i * step + step / 2
  const maxY = mode === 'rate'
    ? 100
    : Math.max(...series.map(d => mode === 'count' ? d.count : d.wonVal + d.lostVal), 1)
  const yAt = v => padT + ph - (v / maxY) * ph
  const grid = [0, 0.25, 0.5, 0.75, 1].map(t => {
    const y = padT + ph * (1 - t)
    const lbl = mode === 'rate' ? Math.round(100 * t) + '%' : mode === 'count' ? num(Math.round(maxY * t)) : shortMoney(maxY * t)
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="chart-grid"/>
      <text x="${padL - 8}" y="${y + 3}" text-anchor="end" class="chart-axis">${lbl}</text>`
  }).join('')
  const labelEvery = Math.max(1, Math.ceil(series.length / 8))
  const xLabels = series.map((d, i) => i % labelEvery === 0 || (i === series.length - 1 && (i % labelEvery) >= Math.ceil(labelEvery * 0.6))
    ? `<text x="${xAt(i).toFixed(1)}" y="${H - 16}" text-anchor="middle" class="chart-axis">${esc(d.label)}</text>` : '').join('')

  if (mode === 'rate') {
    const pts = series.map((d, i) => `${xAt(i).toFixed(1)},${yAt(d.rate * 100).toFixed(1)}`).join(' ')
    const dPts = series.map((d, i) => `${xAt(i).toFixed(1)},${yAt(d.dollarRate * 100).toFixed(1)}`).join(' ')
    const dots = series.map((d, i) => {
      const tip = `<b>${esc(d.label)}</b><br>Bids: ${num(d.count)} (${num(d.wins)} won)<br>Count win rate: ${pct(d.rate, 1)}<br>Dollar win rate: ${pct(d.dollarRate, 1)}`
      return `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(d.rate * 100).toFixed(1)}" r="4.5" fill="var(--teal)" class="chart-dot" ${tipAttr(tip)}/>
        <circle cx="${xAt(i).toFixed(1)}" cy="${yAt(d.dollarRate * 100).toFixed(1)}" r="4" fill="var(--solid)" class="chart-dot" ${tipAttr(tip)}/>`
    }).join('')
    const area = `${padL + step / 2},${padT + ph} ${pts} ${xAt(series.length - 1).toFixed(1)},${padT + ph}`
    return `<div class="svg-mini-legend"><span><i style="background:var(--teal)"></i>Count win rate</span><span><i style="background:var(--solid)"></i>Dollar win rate</span></div>
      <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Win rate trend">
        ${grid}${xLabels}
        <polygon points="${area}" fill="var(--teal)" opacity="0.1"/>
        <polyline points="${pts}" fill="none" stroke="var(--teal)" stroke-width="2.5" stroke-linejoin="round"/>
        <polyline points="${dPts}" fill="none" stroke="var(--solid)" stroke-width="2.2" stroke-dasharray="5 3" stroke-linejoin="round"/>
        ${dots}
      </svg>`
  }

  const bw = Math.max(6, Math.min(34, step * 0.68))
  const bars = series.map((d, i) => {
    const cx = xAt(i)
    const wv = mode === 'count' ? d.wins : d.wonVal
    const lv = mode === 'count' ? d.count - d.wins : d.lostVal
    const wy = yAt(wv), wh = padT + ph - wy
    const ly = yAt(wv + lv), lh = wy - ly
    const tip = `<b>${esc(d.label)}</b><br>Won: ${mode === 'count' ? num(wv) : shortMoney(wv)}<br>Lost: ${mode === 'count' ? num(lv) : shortMoney(lv)}<br>Win rate: ${pct(d.rate, 1)}`
    const label = `${d.label}, won ${mode === 'count' ? num(wv) : money(wv)}, lost ${mode === 'count' ? num(lv) : money(lv)}`
    const hitHeight = Math.max(8, wh + lh)
    return `<g class="chart-bar-group" tabindex="0" aria-label="${esc(label)}" ${tipAttr(tip)}>
      <rect x="${(cx - bw / 2).toFixed(1)}" y="${(padT+ph-hitHeight).toFixed(1)}" width="${bw.toFixed(1)}" height="${hitHeight.toFixed(1)}" fill="transparent"/>
      <g class="chart-bar-art" pointer-events="none">
        <rect x="${(cx - bw / 2).toFixed(1)}" y="${wy.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, wh).toFixed(1)}" fill="var(--teal)" class="chart-bar"/>
        <rect x="${(cx - bw / 2).toFixed(1)}" y="${ly.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, lh).toFixed(1)}" rx="2" fill="var(--solid)" opacity="0.82" class="chart-bar"/>
      </g>
    </g>`
  }).join('')
  return `<div class="svg-mini-legend"><span><i style="background:var(--teal)"></i>Won ${mode === 'count' ? 'bids' : 'quoted $'}</span><span><i style="background:var(--solid)"></i>Lost ${mode === 'count' ? 'bids' : 'quoted $'}</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Quarterly bid outcomes trend">
      ${grid}${xLabels}${bars}
    </svg>`
}

export function scatterPlot(points, { height = 320, onClickAttr = 'data-project' } = {}) {
  if (!points.length) return '<p class="chart-empty">No matching bids with margin data.</p>'
  const W = 780, H = height, padL = 74, padR = 26, padT = 22, padB = 54
  const pw = W - padL - padR, ph = H - padT - padB
  const maxX = Math.max(...points.map(p => p.x), 150000)
  const minX = Math.min(...points.map(p => p.x), 50000)
  const logMin = Math.log10(Math.max(1000, minX)), logMax = Math.log10(Math.max(maxX, minX + 10000))
  const ys = points.map(p => p.y)
  const minY = Math.max(-45, Math.min(-25, Math.floor(Math.min(...ys) / 5) * 5))
  const maxY = Math.min(40, Math.max(15, Math.ceil(Math.max(...ys) / 5) * 5))
  const xAt = v => padL + ((Math.log10(Math.max(1000, v)) - logMin) / Math.max(0.01, logMax - logMin)) * pw
  const yAt = v => padT + ph - ((Math.max(minY, Math.min(maxY, v)) - minY) / Math.max(1, maxY - minY)) * ph

  const xTicks = [50000, 100000, 200000, 400000, 800000, 1500000].filter(v => v >= minX * 0.9 && v <= maxX * 1.1)
  const yTicks = [minY, Math.round(minY / 10) * 5, 0, maxY].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b)
  const grid = yTicks.map(v => `<line x1="${padL}" y1="${yAt(v).toFixed(1)}" x2="${W - padR}" y2="${yAt(v).toFixed(1)}" class="${v === 0 ? 'chart-ref' : 'chart-grid'}"/>
    <text x="${padL - 8}" y="${(yAt(v) + 3).toFixed(1)}" text-anchor="end" class="chart-axis">${v > 0 ? '+' : ''}${v} pp</text>`).join('') +
    xTicks.map(v => `<line x1="${xAt(v).toFixed(1)}" y1="${padT}" x2="${xAt(v).toFixed(1)}" y2="${padT + ph}" class="chart-grid"/>
      <text x="${xAt(v).toFixed(1)}" y="${H - 22}" text-anchor="middle" class="chart-axis">${shortMoney(v)}</text>`).join('')

  const dots = points.map(p => {
    const cx = xAt(p.x), cy = yAt(p.y)
    const tip = `<b>${esc(p.label)}</b><br>${esc(p.sub || '')}<br>Quote: ${money(p.x)} · Gap vs target: ${p.y >= 0 ? '+' : ''}${p.y.toFixed(1)} pp<br>Outcome: <b>${p.won ? 'Won' : 'Lost'}</b> · Click to inspect`
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${p.won ? 5.2 : 4.2}"
      fill="${p.won ? 'var(--teal)' : 'var(--solid)'}" opacity="${p.won ? 0.85 : 0.56}"
      class="scatter-dot" tabindex="0" role="button" ${onClickAttr}="${p.id}" ${tipAttr(tip)}/>`
  }).join('')
  return `<div class="svg-mini-legend"><span><i style="background:var(--teal)"></i>Won bid</span><span><i style="background:var(--solid)"></i>Lost bid</span><span>Dashed line = at target margin (0 pp)</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Large bids quote size vs margin gap scatter plot">
      ${grid}${dots}
      <text x="${padL + pw / 2}" y="${H - 4}" text-anchor="middle" class="chart-axis-title">Total quoted amount (log scale)</text>
      <text x="14" y="${padT + ph / 2}" text-anchor="middle" class="chart-axis-title" transform="rotate(-90 14 ${padT + ph / 2})">Margin vs target (pp)</text>
    </svg>`
}

export function forestPlot(items, baseline = 0.4228) {
  if (!items.length) return '<p class="chart-empty">No matching loss drivers.</p>'
  const rowH = 38, padL = 280, padR = 76, padT = 32, padB = 38
  const W = 820, H = padT + items.length * rowH + padB
  const pw = W - padL - padR
  const xAt = v => padL + Math.max(0, Math.min(1, v)) * pw
  const grid = [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => `<line x1="${xAt(t)}" y1="${padT}" x2="${xAt(t)}" y2="${H - padB}" class="chart-grid"/>
    <text x="${xAt(t)}" y="${H - 12}" text-anchor="middle" class="chart-axis">${Math.round(t * 100)}%</text>`).join('')
  const bx = xAt(baseline)
  const rows = items.map((d, i) => {
    const y = padT + i * rowH + rowH / 2
    const [lo, hi] = d.limits?.length === 2 ? d.limits : [d.rate, d.rate]
    const lbl = d.label.length > 34 ? d.label.slice(0, 33) + '…' : d.label
    const color = hi < baseline ? 'var(--solid)' : lo > baseline ? 'var(--teal)' : 'var(--navy)'
    const tip = `<b>${esc(d.label)}</b><br>Win rate: ${pct(d.rate, 1)} (${num(d.n)} bids)<br>95% CI: ${pct(lo, 1)} to ${pct(hi, 1)}<br>Lost exposure: ${money(d.lost)}`
    return `<g class="forest-row" ${tipAttr(tip)}>
      <text x="${padL - 10}" y="${y + 4}" text-anchor="end" class="forest-lbl">${esc(lbl)}</text>
      <line x1="${xAt(lo).toFixed(1)}" y1="${y}" x2="${xAt(hi).toFixed(1)}" y2="${y}" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="${xAt(lo).toFixed(1)}" y1="${y - 4.5}" x2="${xAt(lo).toFixed(1)}" y2="${y + 4.5}" stroke="${color}" stroke-width="2"/>
      <line x1="${xAt(hi).toFixed(1)}" y1="${y - 4.5}" x2="${xAt(hi).toFixed(1)}" y2="${y + 4.5}" stroke="${color}" stroke-width="2"/>
      <circle cx="${xAt(d.rate).toFixed(1)}" cy="${y}" r="5.2" fill="${color}"/>
      <text x="${W - padR + 8}" y="${y + 4}" class="chart-axis">${pct(d.rate, 1)}</text>
    </g>`
  }).join('')
  return `<div class="svg-mini-legend"><span><i style="background:var(--solid)"></i>Below baseline CI</span><span><i style="background:var(--teal)"></i>Above baseline CI</span><span><i style="background:var(--navy)"></i>Overlaps baseline (${pct(baseline, 1)})</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="95% confidence interval forest plot">
      ${grid}
      <line x1="${bx.toFixed(1)}" y1="${padT - 6}" x2="${bx.toFixed(1)}" y2="${H - padB}" class="chart-ref"/>
      <text x="${bx.toFixed(1)}" y="${padT - 10}" text-anchor="middle" class="forest-base">Portfolio ${pct(baseline, 1)}</text>
      ${rows}
    </svg>`
}

export function quadrantPlot(items) {
  const W = 720, H = 326, padL = 74, padR = 28, padT = 30, padB = 56
  const pw = W - padL - padR, ph = H - padT - padB
  const maxLoss = Math.ceil(Math.max(...items.map(i => i.loss), 30e6) * 1.24 / 5e6) * 5e6
  const maxDay = 90
  const xAt = d => padL + (d / maxDay) * pw
  const yAt = l => padT + ph - (l / maxLoss) * ph
  const midX = xAt(45), midY = yAt(maxLoss / 2)
  const dots = items.map(i => {
    const cx = xAt(i.day), cy = yAt(i.loss)
    const tip = `<b>${esc(i.title)}</b><br>Owner: ${esc(i.owner)}<br>Past losses at stake: ${shortMoney(i.loss)}<br>Proposed due: Day ${i.day}<br>Target: ${esc(i.target)}`
    const nearTop = cy < padT + 46
    const lx = nearTop ? cx + 18 : cx
    const ly = nearTop ? cy + 4 : cy - 16
    const anchor = nearTop ? 'start' : 'middle'
    return `<g class="quad-item" ${tipAttr(tip)}>
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${Math.max(10, Math.min(22, 8 + i.loss / 2.2e6)).toFixed(1)}" fill="${i.color}" opacity="0.2"/>
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7" fill="${i.color}"/>
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" class="quad-lbl">${esc(i.short)}</text>
    </g>`
  }).join('')
  return `<svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Commercial action prioritization matrix">
    <rect x="${padL}" y="${padT}" width="${midX - padL}" height="${midY - padT}" fill="var(--teal)" opacity="0.08"/>
    <rect x="${midX}" y="${padT}" width="${W - padR - midX}" height="${midY - padT}" fill="var(--solid)" opacity="0.05"/>
    <line x1="${midX}" y1="${padT}" x2="${midX}" y2="${padT + ph}" class="chart-ref"/>
    <line x1="${padL}" y1="${midY}" x2="${W - padR}" y2="${midY}" class="chart-ref"/>
    <rect x="${padL}" y="${padT}" width="${pw}" height="${ph}" fill="none" stroke="var(--line)" stroke-width="1"/>
    <text x="${padL + 10}" y="${padT + 16}" class="quad-tag good">QUICK HIGH-VALUE WINS</text>
    <text x="${W - padR - 10}" y="${padT + 16}" text-anchor="end" class="quad-tag">STRATEGIC BETS</text>
    <text x="${padL + 10}" y="${padT + ph - 10}" class="quad-tag">FOUNDATION HYGIENE</text>
    <text x="${padL + pw / 2}" y="${H - 8}" text-anchor="middle" class="chart-axis-title">Proposed launch timeline (days) — faster on left</text>
    <text x="15" y="${padT + ph / 2}" text-anchor="middle" class="chart-axis-title" transform="rotate(-90 15 ${padT + ph / 2})">Past losses at stake ($M)</text>
    <text x="${padL - 8}" y="${padT + 4}" text-anchor="end" class="chart-axis">${shortMoney(maxLoss)}</text>
    <text x="${padL - 8}" y="${padT + ph}" text-anchor="end" class="chart-axis">$0</text>
    <text x="${xAt(15)}" y="${H - 28}" text-anchor="middle" class="chart-axis">Day 15</text>
    <text x="${xAt(45)}" y="${H - 28}" text-anchor="middle" class="chart-axis">Day 45</text>
    <text x="${xAt(75)}" y="${H - 28}" text-anchor="middle" class="chart-axis">Day 75</text>
    ${dots}
  </svg>`
}

export function funnelChart(stages) {
  if (!stages?.length) return ''
  const max = Math.max(...stages.map(s => s.value), 1)
  return `<div class="funnel-flow">${stages.map((s, i) => {
    const w = Math.max(14, Math.round(100 * s.value / max))
    const tip = `<b>${esc(s.label)}</b><br>${num(s.value)} records${s.removed ? `<br>Removed: ${num(s.removed)} (${esc(s.note || '')})` : s.note ? `<br>${esc(s.note)}` : ''}`
    return `<div class="funnel-row" ${tipAttr(tip)}>
      <div class="funnel-meta"><span>0${i + 1}</span><b>${esc(s.label)}</b><small>${esc(s.note || '')}</small></div>
      <div class="funnel-bar-cell"><div class="funnel-bar bar-anim" style="width:${w}%;background:${s.color || 'var(--teal)'};animation-delay:${i * 55}ms"></div></div>
      <div class="funnel-num"><strong>${num(s.value)}</strong>${s.removed ? `<small class="bad">−${num(s.removed)}</small>` : `<small>${(100 * s.value / max).toFixed(1)}%</small>`}</div>
    </div>`
  }).join('')}</div>`
}
