import { sigma } from './sigma.js'
import { alpha, setPricing } from './alpha.js'
import { insights } from './insights.js'
import { customers } from './customers.js'
import { installWorkspace, decoratePage } from './workspace.js'
import { $, get, syncSlidingPill, triggerProgress } from './ui.js'
import { installTooltips } from './charts.js'

const pages = [
  ['sigma','Sigma Dashboard','Why are lost bids bigger?',sigma],
  ['alpha','Alpha Dashboard','Why do we lose large projects, and what wins them?',alpha],
  ['insights','Insights from Inno Valley','Executive takeaways & data gaps',insights],
  ['customers','Customer Intelligence','Customer profiles & segments',customers]
]

const themeToggle = $('#theme-toggle')
function setTheme(theme) {
  const dark = theme === 'dark'
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  themeToggle.textContent = dark ? '☀' : '☾'
  themeToggle.title = dark ? 'Switch to light theme' : 'Switch to dark theme'
  themeToggle.setAttribute('aria-label', themeToggle.title)
  themeToggle.setAttribute('aria-pressed', String(dark))
  localStorage.setItem('solidTheme', theme)
}
setTheme(localStorage.getItem('solidTheme') || 'light')
themeToggle.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'))

const logoutDialog = $('#logout-dialog')
$('#logout').addEventListener('click', () => {
  sessionStorage.removeItem('solidPricing')
  sessionStorage.setItem('solidDashboardClosed', 'true')
  logoutDialog.showModal()
})
logoutDialog.addEventListener('cancel', event => event.preventDefault())
$('#resume-dashboard').addEventListener('click', () => {
  sessionStorage.removeItem('solidDashboardClosed')
  location.reload()
})
if (sessionStorage.getItem('solidDashboardClosed') === 'true') logoutDialog.showModal()

async function start(){
  const [data, supplements] = await Promise.all([get('./data/dashboard_data.json'),get('./data/supplements.json')])
  data.supplements = supplements
  setPricing(supplements.pricingError ? null : supplements.pricing ?? JSON.parse(sessionStorage.getItem('solidPricing') || 'null'))
  data.rows.forEach((r,id)=>{r.id=id; r.scopes ??= []})
  installTooltips()
  installWorkspace(data)

  const footer = $('footer').innerHTML
  const icons = {sigma:'▥',alpha:'◈',insights:'✦',customers:'▤'}
  const descriptions={sigma:'Portfolio economics',alpha:'Large-bid insights',insights:'Executive takeaways & data gaps',customers:'Customer profiles & segments'}
  const navEl = $('nav')
  navEl.classList.add('has-sliding-pill')
  navEl.innerHTML = pages.map(([id,label],i)=>`<a href="#${id}" data-nav-id="${id}" title="${label} (Alt+${i+1})"><span class="nav-icon" aria-hidden="true">${icons[id]}</span><span class="nav-copy"><b>${label}</b><small>${descriptions[id]}</small></span><span class="nav-arrow" aria-hidden="true">›</span></a>`).join('')

  const scrollMemory = new Map()
  let currentKey = null
  let isTransitioning = false

  window.addEventListener('scroll', () => {
    if (currentKey && !isTransitioning) scrollMemory.set(currentKey, window.scrollY)
  }, { passive: true })

  function render(){
    const route=location.hash.split('?')[0]
    const [key,label,,view] = pages.find(([id])=>route==='#'+id) || pages[0]
    const isRouteChange = currentKey !== null && currentKey !== key
    currentKey = key
    isTransitioning = true

    document.body.dataset.route = key
    document.title = `${label} · Solid. Win/Loss Analytics`
    navEl.querySelectorAll('a').forEach(a=>{
      if(a.dataset.navId===key) a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    })
    syncSlidingPill(navEl, 'a[aria-current="page"]', 'y')
    if(isRouteChange) triggerProgress()

    const screen = $('#screen')
    screen.classList.remove('view-enter')
    screen.innerHTML = '<div id="page-brief"></div><div id="page"></div>'
    $('footer').hidden = false
    $('footer').innerHTML = footer
    const content = view(data)
    if(typeof content === 'string') $('#page').innerHTML = content
    if(key==='sigma'||key==='alpha') decoratePage(key,data)
    void screen.offsetWidth
    screen.classList.add('view-enter')

    const savedY = scrollMemory.get(key) ?? 0
    requestAnimationFrame(()=>{
      window.scrollTo({top:savedY,behavior:'instant'})
      requestAnimationFrame(()=>{ isTransitioning = false })
    })
  }

  navEl.addEventListener('keydown', e => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const links = [...navEl.querySelectorAll('a')]
    const i = links.indexOf(document.activeElement)
    if (i < 0) return
    e.preventDefault()
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length
    links[next].focus()
    location.hash = links[next].getAttribute('href')
  })

  window.addEventListener('resize', ()=>syncSlidingPill(navEl, 'a[aria-current="page"]', 'y'))
  document.fonts?.ready.then(()=>syncSlidingPill(navEl, 'a[aria-current="page"]', 'y'))
  document.addEventListener('keydown', e=>{
    if(!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const idx = Number(e.key) - 1
    if(idx >= 0 && idx < pages.length){
      e.preventDefault()
      location.hash = '#' + pages[idx][0]
    }
  })
  window.addEventListener('hashchange',render)
  render()
  $('#live-status').textContent = 'Live'
  $('#live-status').classList.add('connected')
}
if (!sessionStorage.getItem('solidDashboardClosed')) {
  start().catch(() => {
    $('#live-status').textContent = 'Offline'
    $('#screen').textContent = 'Unable to load project data. Check the local dashboard server and refresh.'
  })
}
