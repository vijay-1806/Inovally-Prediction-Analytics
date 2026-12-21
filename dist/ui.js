export const $ = selector => document.querySelector(selector)
export const num = n => n.toLocaleString('en-US')
export const money = n => '$' + num(Math.round(n))
export const compactMoney = n => Math.abs(n) >= 1e6 ? (n < 0 ? '-' : '') + '$' + (Math.abs(n) / 1e6).toFixed(2) + 'M' : money(n)
export const pct = (n, digits=2) => (100*n).toFixed(digits) + '%'
export const esc = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const panel = (title, body, extra='') => `<section class="card ${extra}"><h3>${title}</h3>${body}</section>`
export const chartNote = text => `<p class="chart-explanation">${text}</p>`
export const pair = (left,right) => `<div class="pair">${left}${right}</div>`
export const track = (width, color='coral', delayMs=0) => {
  const clamped = Math.max(0, Math.min(100, width)).toFixed(1)
  const delay = delayMs ? `;animation-delay:${delayMs}ms` : ''
  return `<div class="track"><div class="${color} bar-anim" style="width:${clamped}%${delay}"></div></div>`
}
const formatKpi = value => {
  const text = String(value)
  if (!text.includes(' / ')) return text
  const [primary, secondary] = text.split(' / ')
  return `<span class="kpi-split"><span>${primary}</span><span class="kpi-sep">/</span><span class="kpi-secondary">${secondary}</span></span>`
}
export const cards = items => `<div class="cards">${items.map(([name,value,sub,color='',explanation='']) =>
  `<div class="card metric ${color}"><div class="label">${name}</div><strong>${formatKpi(value)}</strong><small>${sub}</small>${explanation?`<p class="metric-explanation">${explanation}</p>`:''}</div>`).join('')}</div>`
export const table = (heads,rows,kind='') => `<div class="scroll ${kind}"><table>
  <thead><tr>${heads.map(head=>`<th scope="col">${head}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
export const actions = (why,next) => pair(panel('What the numbers show',why,'why'),panel('How to win more',next,'next'))
export const bars = (rows,max=Math.max(...rows.map(row=>row[1]))) => {
  return rows.map(([label,amount,detail],i)=>{
    const tip=esc(`<b>${label}</b><br>${money(amount)}${detail?' · '+detail:''}`)
    return `<div class="bar" data-tip="${tip}"><span>${label}</span>${track(max ? 100*amount/max : 0,'coral',i*45)}
    <b>${money(amount)}</b><small>${detail}</small></div>`
  }).join('')
}
export const flags = `<details><summary>Two open questions for the Salesforce team</summary>
  <ol><li>Why does the Salesforce snapshot show $129.2M across 3,490 projects while the locked file shows $125.85M across 3,491?</li>
  <li>Can Salesforce provide Customer Pricing Level (Green / Yellow / Red) and a labor-cost-only field? Both are missing from the locked exports.</li></ol></details>`
export const field = (label,id,options) => `<label>${label}<select id="${id}" name="${id}">${options.map(option=>{
  const [value,name] = Array.isArray(option) ? option : [option,option]
  return `<option value="${esc(value)}">${esc(name)}</option>`
}).join('')}</select></label>`

export async function get(url){
  const response = await fetch(url)
  if(!response.ok) throw new Error('Local data unavailable')
  return response.json()
}
export function totals(rows){
  let wins=0, won=0, lost=0
  for(const r of rows){
    wins += r.won
    if(r.won) won += r.amount
    else lost += r.amount
  }
  return [rows.length, rows.length ? wins / rows.length : 0, won, lost]
}

export function miniBars(items,color='teal',max=Math.max(...items.map(item=>item[1]),1)){
  return items.map(([label,value,display,detail],i)=>{
    const share=max?100*value/max:0
    const tip=esc(`<b>${label}</b><br>${display}${detail?' · '+detail:''}`)
    return `<div class="mini-line" data-tip="${tip}"><span>${label}</span>
    ${track(share,color,i*45)}<strong>${display}</strong>${detail?`<small>${detail}</small>`:''}</div>`
  }).join('')
}

export function rateChart(groups){
  const data=groups.map(([name,rows])=>{
    const [n,rate,won,lost]=totals(rows)
    return [name,n,rate,won+lost?won/(won+lost):null]
  })
  return `<div class="legend"><span><i class="dot teal"></i>Bids won</span><span><i class="dot navy"></i>Dollars won</span></div>`+
    data.map(([label,n,count,dollars],i)=>{
      const delta=dollars==null?'':`<br>Value vs. count gap: ${((dollars-count)*100).toFixed(1)} pp`
      const tip=esc(`<b>${label}</b><br>${num(n)} bids<br>Count win rate: ${pct(count,1)}<br>Dollar win rate: ${dollars==null?'—':pct(dollars,1)}${delta}`)
      return `<div class="rate-row" data-tip="${tip}">
      <div><b>${esc(label)}</b><small>${num(n)} bids</small></div>
      <div>${track(count*100,'teal',i*55)}${track((dollars??0)*100,'navy',i*55+40)}</div>
      <div><b class="good">${pct(count,1)}</b><b>${dollars==null?'—':pct(dollars,1)}</b></div></div>`
    }).join('')
}

let progressTimer
export function triggerProgress(){
  const bar=document.getElementById('route-progress')
  if(!bar) return
  clearTimeout(progressTimer)
  bar.classList.remove('is-done','is-running')
  void bar.offsetWidth
  bar.classList.add('is-running')
  progressTimer=setTimeout(()=>{
    bar.classList.remove('is-running')
    bar.classList.add('is-done')
    progressTimer=setTimeout(()=>bar.classList.remove('is-done'),260)
  },220)
}

const observedPills = new WeakMap()

export function syncSlidingPill(container, activeSelector, axis='x', variant='pill'){
  if(!container) return
  container.classList.add('has-sliding-pill')
  let pill=container.querySelector(':scope > .sliding-pill')
  const active=container.querySelector(activeSelector)
  if(!active){
    if(pill) pill.style.opacity='0'
    return
  }
  if(!pill){
    pill=document.createElement('span')
    pill.className='sliding-pill'
    pill.setAttribute('aria-hidden','true')
    container.prepend(pill)
  }
  const update=(instant=false)=>{
    if(!container.isConnected) return
    const target=container.querySelector(activeSelector)
    if(!target){ pill.style.opacity='0'; return }
    const cr=container.getBoundingClientRect()
    const ar=target.getBoundingClientRect()
    if(!ar.width || !ar.height) return
    if(instant) pill.style.transition='none'
    pill.style.opacity='1'
    const left = ar.left - cr.left + container.scrollLeft
    const top = variant === 'underline'
      ? (ar.bottom - cr.top + container.scrollTop - 3)
      : (ar.top - cr.top + container.scrollTop)
    pill.style.width=`${ar.width}px`
    pill.style.height=variant==='underline'?'3px':`${ar.height}px`
    pill.style.transform=`translate3d(${left}px, ${top}px, 0)`
    if(instant){ void pill.offsetWidth; pill.style.transition='' }
  }
  const isFirst=!pill.dataset.ready
  pill.dataset.ready='1'
  requestAnimationFrame(()=>update(isFirst))
  if(typeof ResizeObserver!=='undefined' && !observedPills.has(container)){
    const ro=new ResizeObserver(()=>requestAnimationFrame(()=>update(true)))
    ro.observe(container)
    observedPills.set(container,ro)
  }
}
