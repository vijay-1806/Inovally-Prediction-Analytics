import { $, esc, num, money, compactMoney, pct, panel, pair, cards, field, get, table, chartNote, headingLabel } from './ui.js'
import { showExplanation, download } from './workspace.js'

const serviceLevels = new Set(['Service description', 'Service description tags', 'Industry directory service classification'])
const pageSize = 20
const researchStatuses = {
  'Reviewed public source': ['Public source reviewed', 'Business details were reviewed against the linked public source.', true],
  'Web service tags - review advised': ['Website services · review needed', 'Service descriptions were extracted automatically from a public company website or industry profile. Check the linked source to confirm the exact services.', false],
  'Matched public business record': ['License / registration matched', 'A matching public license or registration record supports the business type. Specialization describes the license scope.', true],
  'Matched public industry profile': ['Industry profile matched', 'A matching public industry directory supports the business classification and services.', true],
  'Probable public match - review identity': ['Possible company match', 'A public company profile was found. Confirm that it belongs to this Salesforce account.', false],
  'Account type requires review': ['Account type needs review', 'The recorded name appears to be a person or project account. Confirm the account type before assigning a business classification.', false],
  'Needs identity review': ['Company not identified', 'A reliable public company match has yet to be established.', false]
}
const ratio = (n, total) => total ? n / total : 0
const winRate = account => ratio(account.wins, account.bids)
const lossRate = account => ratio(account.bids-account.wins, account.bids)
const statusLabel = status => researchStatuses[status]?.[0] || status
const statusDescription = status => researchStatuses[status]?.[1] || 'Research evidence requires review.'
const statusBadge = status => `<span class="customer-status ${researchStatuses[status]?.[2] ? 'documented' : 'review'}" title="${esc(statusDescription(status))}">${esc(statusLabel(status))}</span>`

function outcomeValue(account, won) {
  const count = won ? account.wins : account.bids - account.wins
  const value = won ? account.won : account.lost
  const zero = won ? account.zeroWins : account.zeroLosses
  const outcome = won ? 'wins' : 'losses'
  if (!count) return { value: '$0', note: `No ${outcome}` }
  if (zero === count) return { value: '—', note: `${num(zero)} ${zero===1?'bid':'bids'} recorded at $0` }
  return { value: money(value), note: zero ? `${num(zero)} ${zero===1?'bid':'bids'} recorded at $0` : '' }
}

function outcomeCell(account, won) {
  const {value,note} = outcomeValue(account, won)
  return `<span class="${won && value!=='—' && account.won>0?'good':''}">${value}</span>${note?`<small class="customer-cell-note">${note}</small>`:''}`
}
const unique = values => [...new Set(values)].sort((a,b) => a.localeCompare(b))

function summarize(accounts) {
  const summary = { accounts: accounts.length, bids: 0, wins: 0, won: 0, lost: 0, zeroWins: 0, zeroLosses: 0 }
  for (const account of accounts) {
    for (const key of ['bids', 'wins', 'won', 'lost', 'zeroWins', 'zeroLosses']) summary[key] += account[key]
  }
  return summary
}

function segments(accounts, labels) {
  const groups = new Map()
  for (const account of accounts) {
    for (const label of new Set(labels(account))) {
      if (!groups.has(label)) groups.set(label, [])
      groups.get(label).push(account)
    }
  }
  return [...groups].map(([label, members]) => ({label, ...summarize(members)}))
}

function performanceChart(groups, filter, selected) {
  if (!groups.length) return '<p class="customer-empty">No matching customer segments.</p>'
  const max = Math.max(...groups.map(group => group.bids), 1)
  const highestVolume = groups.reduce((top,group)=>group.bids>top.bids?group:top)
  const highestLost = groups.reduce((top,group)=>group.lost>top.lost?group:top)
  const volumeText = `<b>${esc(highestVolume.label)}</b> has the most bids shown (${num(highestVolume.bids)}). ${num(highestVolume.wins)} were won (${pct(winRate(highestVolume),1)}) and ${num(highestVolume.bids-highestVolume.wins)} were lost. The lost quoted total is ${compactMoney(highestVolume.lost)}${highestVolume.zeroLosses?`, including ${num(highestVolume.zeroLosses)} ${highestVolume.zeroLosses===1?'bid':'bids'} recorded at $0`:''}.`
  const lostText = highestLost.label!==highestVolume.label && highestLost.lost>0 ? `<p><b>${esc(highestLost.label)}</b> has the largest lost quoted value among the groups shown (${compactMoney(highestLost.lost)}).</p>` : ''
  return `<div class="customer-chart-insight"><p>${volumeText}</p>${lostText}</div><div class="customer-chart-legend legend"><span><i class="dot teal"></i>Won bids</span><span><i class="dot coral"></i>Lost bids</span></div>
    <div class="customer-chart">${groups.map(group => {
      const tip = `<b>${esc(group.label)}</b><br>${num(group.accounts)} customers · ${num(group.bids)} bids<br>${num(group.wins)} won · ${num(group.bids-group.wins)} lost<br>Win rate ${pct(winRate(group))}<br>Loss rate ${pct(lossRate(group))}<br>Won quote value ${outcomeValue(group,true).value}<br>Lost quote value ${outcomeValue(group,false).value}<br>${num(group.zeroWins+group.zeroLosses)} bids with $0 quote totals`
      return `<button type="button" class="customer-chart-row" data-customer-filter="${filter}" data-label="${esc(group.label)}" aria-pressed="${group.label===selected}" data-tip="${esc(tip)}" aria-label="Filter by ${esc(group.label)}, ${num(group.bids)} bids, ${pct(winRate(group),1)} won">
      <span class="customer-chart-name"><b>${esc(group.label)}</b><small>${num(group.accounts)} customers · ${num(group.bids)} bids</small><small><span class="good">${num(group.wins)} won</span> · ${num(group.bids-group.wins)} lost</small></span>
      <span class="customer-bar" aria-hidden="true"><i class="customer-bar-won" style="width:${100*group.wins/max}%"></i><i class="customer-bar-lost" style="width:${100*(group.bids-group.wins)/max}%"></i></span>
      <span class="customer-chart-value"><b>${pct(winRate(group),1)} win rate</b><small>${group.zeroLosses && group.zeroLosses===group.bids-group.wins?'Quote total $0':compactMoney(group.lost)+' lost'}</small></span></button>`
    }).join('')}</div>`
}

function sourceLink(url, label) {
  if (!url) return ''
  try {
    const parsed = new URL(url)
    if (!['https:', 'http:'].includes(parsed.protocol)) return ''
    return `<li><a href="${esc(parsed.href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a></li>`
  } catch { return '' }
}

function openProfile(account, researchDate) {
  const projects = [...account.projects].sort((a,b) => b.amount-a.amount)
  const links = [sourceLink(account.source, account.sourceTitle || 'Business classification source'), sourceLink(account.directorySource, 'Industry directory'), sourceLink(account.licenseSource, 'Public license reference'), sourceLink(account.candidateSource, 'Possible match for identity review')].filter(Boolean)
  const reasons = new Map()
  for (const project of projects.filter(project => !project.won)) {
    for (const reason of new Set(project.lossReasons?.length ? project.lossReasons : ['No reason recorded'])) {
      const value = reasons.get(reason) || {count: 0, amount: 0}
      value.count++
      value.amount += project.amount
      reasons.set(reason, value)
    }
  }
  const win = outcomeValue(account,true), loss = outcomeValue(account,false)
  showExplanation(account.name, `<div class="customer-profile">
    <div class="customer-profile-heading"><div><p class="customer-business">${esc(account.businessType)}</p>${statusBadge(account.status)}</div><small>Account ID ${esc(account.accountId)}</small></div>
    ${cards([
      ['Total bids',num(account.bids),`${num(account.wins)} won · ${num(account.bids-account.wins)} lost`,'','','projects'],
      ['Win rate',pct(winRate(account)),`${pct(lossRate(account))} loss rate`,'',`${num(account.wins)} won and ${num(account.bids-account.wins)} lost out of ${num(account.bids)} bids.`,'percent'],
      ['Win value',win.value==='—'?'—':compactMoney(account.won),win.note || money(account.won),'success','Sum of recorded final quoted amounts for won bids.','win'],
      ['Lost value',loss.value==='—'?'—':compactMoney(account.lost),loss.note || money(account.lost),'risk','Sum of recorded final quoted amounts for lost bids.','loss']
    ])}
    ${account.zeroWins+account.zeroLosses?chartNote(`${num(account.zeroWins+account.zeroLosses)} ${account.zeroWins+account.zeroLosses===1?'bid has':'bids have'} a final quoted amount recorded as $0. All recorded Won and Lost outcomes count toward the win rate. A dash indicates that the outcome has bids but every quote total is $0.`):''}
    <h3>${headingLabel('Business profile','factors')}</h3>
    <p><b>Specialization</b> · ${esc(account.specialization || 'Service details unavailable')}</p>
    <div class="customer-tags">${account.tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</div>
    <div class="evidence-callout"><b>Research evidence</b><p>${esc(statusDescription(account.status))}</p><p>${esc(account.basis || 'Identity review required')} · ${esc(account.detailLevel)}. ${esc(account.notes || '')}</p>${account.licenseName ? `<p>Public license record · ${esc(account.licenseName)} · ${esc(account.licenseCategory)} · ${esc(account.licenseStatus)} · ${esc([account.licenseCity,account.licenseState].filter(Boolean).join(', '))}</p>` : ''}<p>Research date ${esc(researchDate)}</p>${links.length ? `<ul class="customer-sources">${links.join('')}</ul>` : '<p>Public business source pending review.</p>'}</div>
    <h3>${headingLabel('Recorded loss reasons','reasons')}</h3>
    ${chartNote('Counts and quoted values come from the lost bids linked to this account. A bid can have several recorded reasons.')}
    ${reasons.size ? table(['Reason','Lost bids','Associated value'],[...reasons].sort((a,b)=>b[1].amount-a[1].amount).map(([reason,value])=>[esc(reason),num(value.count),money(value.amount)]),'customer-profile-reasons') : '<p>No lost bids for this account.</p>'}
    <h3>${headingLabel('Project history','projects')}</h3>
    ${chartNote('All closed bids for this Salesforce account. Click a project to open its source evidence.')}
    ${table(['Project','Date','Outcome','Quoted value'],projects.map(project=>[`<button type="button" class="project-link" data-project="${project.id}">${esc(project.name || 'Unnamed project')}</button>`,esc(project.date || '—'),`<span class="outcome-pill ${project.won?'won':'lost'}">${project.won?'Won':'Lost'}</span>`,project.amount===0?'$0 <small class="customer-cell-note">Recorded zero total</small>':money(project.amount)]),'customer-project-history')}
    </div>`)
}

export async function customers(data) {
  const host = $('#page')
  const brief = $('#page-brief')
  host.innerHTML = '<div class="card">Loading customer intelligence…</div>'
  let research
  try { research = await get('./data/customer_intelligence.json') }
  catch { if (host.isConnected) host.textContent = 'Customer intelligence data could not be loaded. Refresh the page to try again.'; return }
  if (!host.isConnected) return
  const accounts = research.accounts.map(account => {
    const projects = account.projectIds.map(id => data.rows[id])
    const wins = projects.filter(project => project.won)
    return {...account, projects, bids: projects.length, wins: wins.length,
      zeroWins: wins.filter(project => project.amount===0).length,
      zeroLosses: projects.filter(project => !project.won && project.amount===0).length,
      won: wins.reduce((total,project) => total+project.amount,0),
      lost: projects.reduce((total,project) => total+(project.won?0:project.amount),0)}
  })
  const byId = new Map(accounts.map(account=>[account.accountId,account]))
  const classes = unique(accounts.map(account=>account.group))
  const tags = unique(accounts.flatMap(account=>account.tags))
  const statuses = unique(accounts.map(account=>account.status))
  let page = 1, sortKey = 'bids', direction = -1, filtered = accounts
  brief.innerHTML = `<section class="decision-hero"><div><span class="studio-eyebrow">CUSTOMER INTELLIGENCE</span><h1>Know your customers and their bid performance</h1><p>Choose a research category to explore its customers, then compare their business types, specializations and bid performance.</p></div><div class="decision-hero-actions"><button id="customer-jump">Explore customers <span aria-hidden="true">↓</span></button></div></section>`
  host.innerHTML = `<div class="customer-intel">
    <div id="customer-coverage"></div>
    <section class="card customer-filter-card"><h3>${headingLabel('Customer filters','factors')}</h3><div class="customer-controls">
      <label>Search customers<input id="customer-query" type="search" placeholder="Company, type or specialization" autocomplete="off"></label>
      ${field('Business type','customer-group',[['','All business types'],...classes])}
      ${field('Specialization','customer-tag',[['','All specializations'],...tags])}
      ${field('Research status','customer-status',[['','All research statuses'],...statuses.map(status=>[status,statusLabel(status)])])}
      <button type="button" id="customer-reset">Reset filters</button></div><p id="customer-match" role="status"></p></section>
    <section class="customer-performance-summary"><h2>${headingLabel('Customer bid performance','bars')}</h2><p class="chart-explanation" id="customer-performance-context"></p><div id="customer-kpis"></div></section>
    <div id="customer-segments"></div>
    <section class="card customer-directory" id="customer-directory"><div class="customer-section-head"><div><h3>${headingLabel('Customer directory','projects')}</h3><p class="chart-explanation">Select a customer name to see its research sources and individual bids. Sort columns to compare performance. Win and loss rates divide won or lost bids by total bids. Values sum final quoted amounts. A note like “3 bids recorded at $0” means three projects have a final quoted amount of $0 in the dataset. They count toward the outcome rates and contribute $0 to quoted value. A dash means all bids for that outcome have $0 quote totals.</p></div><div class="customer-directory-actions"><button type="button" data-customer-clear="all" id="customer-directory-reset" hidden>← All customers</button><button id="customer-export" type="button">Export CSV ↓</button></div></div><div id="customer-table"></div></section>
    </div>`
  const controls = ['query','group','tag','status'].map(name=>$('#customer-'+name))
  const cols = [['name','Customer'],['businessType','Business type'],['specialization','Specialization'],['bids','Total bids'],['rate','Win rate'],['lossRate','Loss rate'],['won','Win value'],['lost','Lost value']]

  function renderTable() {
    const value = account => sortKey==='rate' ? winRate(account) : sortKey==='lossRate' ? lossRate(account) : account[sortKey]
    const sorted = [...filtered].sort((a,b) => direction*(typeof value(a)==='number' ? value(a)-value(b) : String(value(a)).localeCompare(String(value(b)))) || a.name.localeCompare(b.name))
    const totalPages = Math.max(1,Math.ceil(sorted.length/pageSize))
    page = Math.min(page,totalPages)
    const start = (page-1)*pageSize
    const rows = sorted.slice(start,start+pageSize)
    $('#customer-table').innerHTML = rows.length ? `<div class="scroll customer-table-scroll"><table class="customer-table"><thead><tr>${cols.map(([key,label])=>`<th scope="col" aria-sort="${sortKey===key?(direction===1?'ascending':'descending'):'none'}"><button type="button" class="table-sort" data-customer-sort="${key}">${label}${sortKey===key?(direction===1?' ↑':' ↓'):''}</button></th>`).join('')}</tr></thead><tbody>${rows.map(account=>`<tr><td><button type="button" class="project-link" data-customer-id="${esc(account.accountId)}">${esc(account.name)}</button><div class="customer-row-evidence">${statusBadge(account.status)}</div></td><td>${esc(account.businessType)}</td><td>${esc(account.specialization || 'Pending review')}</td><td>${num(account.bids)}<small class="customer-cell-note"><span class="good">${num(account.wins)} won</span> · ${num(account.bids-account.wins)} lost</small></td><td>${pct(winRate(account),2)}</td><td>${pct(lossRate(account),2)}</td><td>${outcomeCell(account,true)}</td><td>${outcomeCell(account,false)}</td></tr>`).join('')}</tbody></table></div><div class="pagination"><span>Showing accounts ${num(start+1)}–${num(start+rows.length)}</span><div><button data-customer-page="${page-1}" ${page===1?'disabled':''}>← Previous</button><span>${page} / ${totalPages}</span><button data-customer-page="${page+1}" ${page===totalPages?'disabled':''}>Next →</button></div></div>` : '<p class="customer-empty">No customers match these filters. Try another search or reset the filters.</p>'
    $('#customer-export').disabled = !rows.length
  }

  function render() {
    const [query, group, tag, status] = controls.map(control=>control.value)
    const needle = query.trim().toLowerCase()
    // Each chart keeps its own filter choices available while using the other active filters.
    const matching = (except = '') => accounts.filter(account =>
      (except==='group' || !group || account.group===group) &&
      (except==='tag' || !tag || account.tags.includes(tag)) &&
      (except==='status' || !status || account.status===status) &&
      (!needle || [account.name,account.businessType,account.specialization,...account.tags].some(value=>String(value).toLowerCase().includes(needle))))
    filtered = matching()
    const summary = summarize(filtered)
    const classified = summarize(filtered.filter(account=>account.group!=='Unverified / review'))
    const detailed = summarize(filtered.filter(account=>serviceLevels.has(account.detailLevel)))
    const hasFilters = Boolean(query || group || tag || status)
    $('#customer-match').textContent = hasFilters ? `${num(summary.accounts)} matching customers · ${num(summary.bids)} matching bids` : ''
    $('#customer-directory-reset').hidden = !hasFilters
    const selectedFilters = [status && statusLabel(status),group,tag,query.trim() && `Search: ${query.trim()}`].filter(Boolean)
    const quoteTotal = summary.won+summary.lost
    const scopeText = hasFilters ? `Selected customers — ${selectedFilters.join(' · ')}.` : 'All customer groups.'
    const outcomeText = summary.bids ? `${num(summary.wins)} bids were won (${pct(winRate(summary),1)}) and ${num(summary.bids-summary.wins)} were lost (${pct(lossRate(summary),1)}).` : 'No closed bids match these filters.'
    const valueText = quoteTotal ? `Won bids represent ${pct(ratio(summary.won,quoteTotal),1)} of total quoted dollars, with ${compactMoney(summary.won)} won and ${compactMoney(summary.lost)} lost.` : summary.bids ? 'All matching bids have a final quoted amount recorded as $0.' : ''
    $('#customer-performance-context').textContent = `${scopeText} ${outcomeText} ${valueText}`
    const descriptions = filtered.filter(account=>account.detailLevel==='Service description').length
    const websiteTags = filtered.filter(account=>account.detailLevel==='Service description tags').length
    const directoryProfiles = filtered.filter(account=>account.detailLevel==='Industry directory service classification').length
    $('#customer-kpis').innerHTML = cards([
      ['Win value',outcomeValue(summary,true).value==='—'?'—':compactMoney(summary.won),`${num(summary.wins)} won bids${summary.zeroWins?` · ${num(summary.zeroWins)} recorded at $0`:''}`,'success',`Sum of final quoted amounts for won bids.${quoteTotal?` ${pct(ratio(summary.won,quoteTotal),1)} of ${compactMoney(quoteTotal)} total quoted value.`:''}${summary.zeroWins?' Bids recorded at $0 add no quoted dollars.':''}`,'win'],
      ['Classified accounts',num(classified.accounts),`${pct(ratio(classified.accounts,summary.accounts),1)} of selected customers`,'',`Customers assigned a business type from public sources. ${num(detailed.accounts)} have detailed service profiles and ${num(classified.accounts-detailed.accounts)} have broad classifications. ${num(summary.accounts-classified.accounts)} require account-type or identity review.`,'factors'],
      ['Service profiles',num(detailed.accounts),`${num(detailed.bids)} linked bids`,'',`Service information comes from ${num(descriptions)} public service descriptions, ${num(websiteTags)} automatically extracted service profiles and ${num(directoryProfiles)} industry directory profiles.`,'target'],
      ['Win rate',summary.bids?pct(winRate(summary),1):'—',`${num(summary.wins)} wins · ${num(summary.bids-summary.wins)} losses`,'success',`Won bids divided by total bids. ${summary.bids?pct(lossRate(summary),1)+' loss rate. ':''}${outcomeValue(summary,false).value==='—'?'Lost bids have $0 quote totals.':compactMoney(summary.lost)+' lost in quoted value.'}`,'percent']
    ])
    const clearSelection = (kind, selected, label) => selected ? `<div class="customer-selection"><span>Selected: ${esc(label || selected)}</span><button type="button" data-customer-clear="${kind}">← All ${kind==='group'?'business types':kind==='tag'?'specializations':'research statuses'}</button></div>` : ''
    const groups = segments(matching('group'),account=>[account.group]).sort((a,b)=>b.bids-a.bids)
    const rankedServices = segments(matching('tag'),account=>account.tags).sort((a,b)=>b.bids-a.bids)
    const selectedService = rankedServices.find(item=>item.label===tag)
    const services = selectedService && rankedServices.indexOf(selectedService)>=8 ? [...rankedServices.slice(0,7),selectedService] : rankedServices.slice(0,8)
    $('#customer-segments').innerHTML = pair(
      panel('Performance by business type',chartNote('Groups customers by their main business activity, such as residential home building or commercial construction. Bar length shows total bids. Green shows wins and red shows losses. Select a group to filter or clear it. Counts use the other active filters.')+clearSelection('group',group)+performanceChart(groups,'group',group),'customer-performance','bars'),
      panel('Performance by specialization',chartNote('Groups bids by customers’ documented services, such as remodeling and additions. Shows the eight largest service groups by bid count. One bid can belong to several service groups. Dashboard totals count each bid once. Counts use the other active filters. Select a service to filter or clear it.')+clearSelection('tag',tag)+performanceChart(services,'tag',tag),'customer-performance','bars'))
    const coverageAccounts = matching('status')
    const coverageByStatus = new Map(segments(coverageAccounts,account=>[account.status]).map(item=>[item.label,item]))
    const coverage = statuses.map(label=>coverageByStatus.get(label) || {label,...summarize([])}).sort((a,b)=>b.accounts-a.accounts || a.label.localeCompare(b.label))
    $('#customer-coverage').innerHTML = panel('Research coverage and evidence',
      chartNote('Each customer has one research status. Customer counts and linked bid counts are shown separately. Counts reflect the other active filters. Select any status to filter the directory, or select it again to clear.')+
      clearSelection('status',status,statusLabel(status))+
      `<div class="customer-coverage-grid">${coverage.map(item=>`<button type="button" data-customer-filter="status" data-label="${esc(item.label)}" aria-pressed="${item.label===status}" class="customer-coverage-item">${statusBadge(item.label)}<small class="customer-evidence-description">${esc(statusDescription(item.label))}</small><span class="customer-coverage-metrics"><span><strong>${num(item.accounts)}</strong><small>Customers</small></span><span><strong>${num(item.bids)}</strong><small>Closed bids</small></span></span><small class="customer-coverage-share">${pct(ratio(item.accounts,coverageAccounts.length),1)} of customers</small></button>`).join('')}</div>`+
      `<p class="chart-caption">Research date ${esc(research.researchDate)} · Bid metrics use final Won or Lost project outcomes.</p>`,'customer-coverage','pie')
    renderTable()
  }
  const update = () => { page = 1; render() }
  controls.forEach(control=>control.addEventListener(control.type==='search'?'input':'change',update))
  $('#customer-reset').addEventListener('click',()=>{controls.forEach(control=>control.value=''); update()})
  brief.querySelector('#customer-jump').addEventListener('click',()=>$('#customer-directory').scrollIntoView({behavior:'smooth',block:'start'}))
  host.addEventListener('click',event=>{
    const target = event.target.closest('button')
    if (!target) return
    if(target.hasAttribute('data-customer-filter')) {
      const kind = target.dataset.customerFilter
      const label = target.dataset.label
      const control = $('#customer-'+kind)
      const top = target.getBoundingClientRect().top
      const chartScroll = target.closest('.customer-chart')?.scrollTop
      control.value = control.value===label ? '' : label
      update()
      const replacement = [...host.querySelectorAll(`[data-customer-filter="${kind}"]`)].find(button=>button.dataset.label===label)
      if (replacement) {
        if (chartScroll!==undefined) replacement.closest('.customer-chart').scrollTop = chartScroll
        window.scrollBy({top:replacement.getBoundingClientRect().top-top,behavior:'instant'})
        replacement.focus({preventScroll:true})
      }
    } else if(target.hasAttribute('data-customer-clear')) {
      const kind = target.dataset.customerClear
      if (kind==='all') controls.forEach(control=>control.value='')
      else $('#customer-'+kind).value=''
      update()
      if (kind==='all') $('#customer-directory').scrollIntoView({block:'start',behavior:'instant'})
      else host.querySelector(`[data-customer-filter="${kind}"]`)?.focus()
    } else if(target.hasAttribute('data-customer-sort')) {
      const key = target.dataset.customerSort
      direction = key===sortKey ? -direction : ['name','businessType','specialization','status'].includes(key)?1:-1
      sortKey = key; page = 1; renderTable()
      host.querySelector(`[data-customer-sort="${key}"]`).focus()
    } else if(target.hasAttribute('data-customer-page')) {
      page = Number(target.dataset.customerPage); renderTable()
    } else if(target.hasAttribute('data-customer-id')) openProfile(byId.get(target.dataset.customerId),research.researchDate)
  })
  $('#customer-export').addEventListener('click',()=>download('customer_intelligence.csv',[
    ['Account ID','Customer','Business type','Business type group','Specialization','Service tags','Total bids','Won bids','Lost bids','Win rate (%)','Loss rate (%)','Won value','Lost value','Won bids with zero quote total','Lost bids with zero quote total','Research status','Detail level','Research basis','Source URL','Industry directory URL','Possible source for review','License reference','Notes','Research date'],
    ...filtered.map(account=>[account.accountId,account.name,account.businessType,account.group,account.specialization,account.tags.join(' | '),account.bids,account.wins,account.bids-account.wins,(100*winRate(account)).toFixed(2),(100*lossRate(account)).toFixed(2),account.won.toFixed(2),account.lost.toFixed(2),account.zeroWins,account.zeroLosses,statusLabel(account.status),account.detailLevel,account.basis,account.source,account.directorySource,account.candidateSource,account.licenseSource,account.notes,research.researchDate])
  ]))
  render()
}
