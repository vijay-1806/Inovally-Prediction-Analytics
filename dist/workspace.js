import { $, esc, get, money, compactMoney, num, pct, table, totals, chartNote } from './ui.js'

const routes=[['sigma','Sigma','Portfolio economics'],['alpha','Alpha','Large-bid performance'],['insights','Insights from Inno Valley','Executive takeaways & data gaps'],['customers','Customer Intelligence','Customer profiles & segments']]
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const save=(key,value)=>localStorage.setItem(key,JSON.stringify(value))
const metric=(label,value,sub='')=>`<div class="cohort-metric"><small>${label}</small><strong>${value}</strong><span>${sub}</span></div>`
const csvCell=v=>{let text=String(v??'');if(/^[=+@-]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"'}
export function download(name,rows){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(csvCell).join(',')).join('\n')],{type:'text/csv'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
export function confidence(n,p){if(!n)return [0,1];const z=1.95996398454,d=1+z*z/n,mid=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [Math.max(0,mid-h),Math.min(1,mid+h)]}

export function showExplanation(title, content) {
  let dialog = $('#explanation-dialog')
  if (!dialog) {
    document.body.insertAdjacentHTML('beforeend', `<dialog id="explanation-dialog" class="workspace-dialog explanation-dialog" aria-labelledby="explanation-title">
      <div class="workspace-dialog-head"><h2 id="explanation-title"></h2><button data-close-explanation aria-label="Close explanation">×</button></div>
      <div class="method-dialog-body" id="explanation-body"></div></dialog>`)
    dialog = $('#explanation-dialog')
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('[data-close-explanation]')) dialog.close()
    })
  }
  $('#explanation-title').textContent = title
  $('#explanation-body').innerHTML = content
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}

export function explainGroup(title, rows, portfolio, membership, additionalExplanation = '') {
  const [count, rate, wonValue, lostValue] = totals(rows)
  if (!count) {
    showExplanation(title, '<p>No projects match this group.</p>')
    return
  }
  const won = rows.filter(r => r.won), lost = rows.filter(r => !r.won)
  const [, portfolioRate,, portfolioLost] = totals(portfolio)
  const delta = (rate - portfolioRate) * 100
  const average = (value, n) => n ? money(value / n) : '—'
  const reasons = new Map()
  for (const row of lost) {
    for (const reason of new Set(row.lossReasons?.length ? row.lossReasons : ['No reason recorded'])) {
      const entry = reasons.get(reason) || { count: 0, value: 0 }
      entry.count++
      entry.value += row.amount
      reasons.set(reason, entry)
    }
  }
  const rankedReasons = [...reasons].sort((a,b)=>b[1].value-a[1].value)
  const topReason = rankedReasons[0]
  const tierRows = ['T1', 'T2', 'T3'].map(tier => {
    const subset = rows.filter(r => r.tier === tier)
    const [n, p, , value] = totals(subset)
    return [tier === 'T1' ? '$100K+' : tier === 'T2' ? '$50K–under $100K' : 'Under $50K',
      num(n), n ? pct(p, 1) : '—', money(value)]
  })
  const largest = [...lost].sort((a,b) => b.amount-a.amount).slice(0, 10)
  showExplanation(title, `
    <p><b>Projects included.</b> ${esc(membership)}</p>
    ${additionalExplanation}
    <div class="cohort-metrics">${metric('Total bids', num(count), `${num(won.length)} won · ${num(lost.length)} lost`)}
      ${metric('Win rate', pct(rate), `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} pp vs portfolio`)}
      ${metric('Lost value', money(lostValue), portfolioLost ? pct(lostValue / portfolioLost, 1) + ' of portfolio losses' : '')}
      ${metric('Average lost bid', average(lostValue, lost.length), 'Per lost project')}</div>
    ${topReason ? `<div class="evidence-callout"><b>Largest recorded loss-reason association</b><p>${esc(topReason[0])} appears on ${num(topReason[1].count)} lost projects with ${money(topReason[1].value)} in combined quoted value. Projects may have multiple reasons.</p></div>` : ''}
    <h3>How the row is calculated</h3>
    ${table(['Metric','Calculation','Result'], [
      ['Total bids', `${num(won.length)} won + ${num(lost.length)} lost`, num(count)],
      ['Win rate', `${num(won.length)} ÷ ${num(count)} × 100`, pct(rate)],
      ['Lost rate', `${num(lost.length)} ÷ ${num(count)} × 100`, pct(lost.length/count)],
      ['Win value', `Sum of final quoted amounts for ${num(won.length)} won bids`, money(wonValue)],
      ['Dollar win rate', wonValue+lostValue ? `${money(wonValue)} ÷ ${money(wonValue+lostValue)} × 100` : 'No quoted dollars', wonValue+lostValue ? pct(wonValue/(wonValue+lostValue)) : '—'],
      ['Average win', won.length ? `${money(wonValue)} ÷ ${num(won.length)}` : 'No won bids', average(wonValue, won.length)],
      ['Average loss', lost.length ? `${money(lostValue)} ÷ ${num(lost.length)}` : 'No lost bids', average(lostValue, lost.length)],
      ['Lost value', `Sum of final quoted amounts for ${num(lost.length)} lost bids`, money(lostValue)]
    ], 'explanation-table')}
    <p>Lost value reflects both the number of losses and their size. This group lost ${num(lost.length)} projects out of ${num(count)}. Its observed win rate is ${Math.abs(delta).toFixed(1)} percentage points ${delta >= 0 ? 'above' : 'below'} the portfolio rate of ${pct(portfolioRate, 1)}. ${count < 30 ? 'This is a small group, so its rate may be unstable. ' : ''}Differences in project mix and customer circumstances can influence these results.</p>
    <h3>Deal-size breakdown</h3>
    ${chartNote('The breakdown shows how much of this group’s lost value comes from each quote-size tier.')}
    ${table(['Deal size','Bids','Win rate','Lost value'], tierRows)}
    <h3>Recorded loss reasons</h3>
    ${chartNote('Reasons come from the Salesforce loss-reason tags on these lost projects. Each reason counts a project once and uses its full quoted value. A project can have multiple reasons, so dollar totals and counts can overlap. These historical associations cannot establish causation.')}
    ${lost.length ? table(['Recorded reason','Lost bids','% of lost bids','Associated quote value'], rankedReasons.map(([label,r])=>[esc(label),num(r.count),pct(r.count/lost.length,1),money(r.value)]), 'explanation-table') : '<p>There are no lost bids in this group.</p>'}
    ${largest.length ? `<h3>Largest lost projects in this group</h3>
      ${table(['Project','Quoted value','Recorded reasons'], largest.map(r=>[`<button class="project-link" data-project="${r.id}">${esc(r.name || 'Unnamed project')}</button>`,money(r.amount),esc(r.lossReasons?.join(' · ') || 'No reason recorded')]), 'explanation-table')}` : ''}
    <p class="chart-caption">Source: locked project-level dataset, final Won or Lost outcomes. Quoted amounts may include changes and revisions.</p>`)
}

export function installWorkspace(data) {
  document.body.insertAdjacentHTML('beforeend',`<dialog id="workspace-dialog" class="workspace-dialog" aria-labelledby="workspace-dialog-title"><div class="workspace-dialog-head"><div><span class="studio-eyebrow">SOLID INTELLIGENCE</span><h2 id="workspace-dialog-title">Project evidence</h2></div><button data-close-workspace aria-label="Close evidence workspace">×</button></div><div id="workspace-dialog-body"></div></dialog><dialog id="command-dialog" class="command-dialog" aria-label="Search the workspace"><div class="command-input"><span>⌕</span><input id="command-query" placeholder="Jump to a dashboard, metric, cohort, or project…" autocomplete="off"><kbd>Esc</kbd></div><div id="command-results"></div><div class="command-hint">↑ ↓ navigate <span>↵ open</span><span>esc close</span></div></dialog>`)
  const kbd = $('#workspace-search kbd')
  if (kbd) kbd.textContent = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K'
  const dialog=$('#workspace-dialog'),body=$('#workspace-dialog-body'),command=$('#command-dialog'),cq=$('#command-query')
  let filters={query:'',line:'',tier:'',outcome:''},sort='amount',direction=-1,pins=read('solidReviewPins',[]),notes=read('solidReviewNotes',{}),selectedCommand=0,commands=[],currentPage=1,request=0,evidenceMetaPromise=null,evidenceChunks=new Map()
  async function loadEvidence(id){
    evidenceMetaPromise ??= get('./data/evidence/meta.json')
    const meta=await evidenceMetaPromise
    const chunkIndex=Math.floor(id/meta.chunkSize), offset=id%meta.chunkSize
    if(!Number.isInteger(id)||id<0||id>=meta.count) throw new Error('Unknown project')
    if(!evidenceChunks.has(chunkIndex)) evidenceChunks.set(chunkIndex,get('./data/evidence/'+chunkIndex+'.json'))
    const chunk=await evidenceChunks.get(chunkIndex)
    const item=chunk[offset]
    return {...item,fields:item.fields.map(([name,value])=>({name,value,description:meta.descriptions[name]}))}
  }
  const setTitle=title=>$('#workspace-dialog-title').textContent=title
  const open=()=>{if(!dialog.open)dialog.showModal()}
  function rows(){return data.rows.filter(r=>(!filters.query||[r.name,r.customer,r.sales,r.line].some(v=>String(v??'').toLowerCase().includes(filters.query.toLowerCase())))&&(!filters.line||r.line===filters.line)&&(!filters.tier||r.tier===filters.tier)&&(!filters.outcome||String(r.won)===filters.outcome))}
  function explorer() {
    ++request;setTitle('Explore the project evidence');open()
    body.innerHTML=`<div class="evidence-explorer-intro"><p>Build a cohort, compare it with the portfolio, and open any project to see its original fields. These filters apply to this explorer.</p><button class="text-button" data-notebook>Review notebook (${pins.length}) ↗</button></div><div class="cohort-filters"><label>Find a project or customer<input id="cohort-query" type="search" placeholder="Name, customer, salesperson…" value="${esc(filters.query)}"></label><label>Business line<select id="cohort-line"><option value="">All business lines</option>${[...new Set(data.rows.map(r=>r.line))].sort().map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select></label><label>Project size<select id="cohort-tier"><option value="">All sizes</option><option value="T1">T1 · $100K+</option><option value="T2">T2 · $50K–under $100K</option><option value="T3">T3 · Under $50K</option></select></label><label>Outcome<select id="cohort-outcome"><option value="">All outcomes</option><option value="1">Won</option><option value="0">Lost</option></select></label><button data-reset-cohort>Reset</button></div><div id="cohort-summary"></div><div id="cohort-matrix"></div><div class="cohort-table-head"><h3>Projects behind the numbers</h3><button data-export-cohort>Export filtered CSV ↓</button></div><div id="cohort-projects"></div>`
    for(const key of ['line','tier','outcome']){const el=$('#cohort-'+key);el.value=filters[key];el.onchange=()=>{filters[key]=el.value;currentPage=1;renderCohort()}}
    $('#cohort-query').oninput=e=>{filters.query=e.target.value;currentPage=1;renderCohort()}
    renderCohort()
  }
  function renderCohort(){
    const subset=rows(),[n,rate,won,lost]=totals(subset),base=totals(data.rows)[1],limits=confidence(n,rate||0),delta=rate-base
    $('#cohort-summary').innerHTML=`<div class="cohort-metrics">${metric('Projects',num(n),`${subset.filter(r=>r.won).length} won · ${subset.filter(r=>!r.won).length} lost`)}${metric('Win rate',n?pct(rate,1):'—',n?`${delta>=0?'+':''}${(delta*100).toFixed(1)} pp vs portfolio`:'No matching projects')}${metric('Lost quote value',money(lost),'Sum of final lost quotes')}${metric('95% win-rate interval',n?limits.map(v=>pct(v,1)).join('–'):'—',n<30?'Small cohort · interpret cautiously':'Wilson interval · descriptive comparison')}</div><p class="chart-explanation">All metrics use the current filters. Win rate = won projects ÷ matching projects. Lost quote value = sum of final quotes for lost projects. The 95% Wilson interval estimates uncertainty around the observed win rate; small samples produce wider intervals.</p>`
    const lines=[...new Set(subset.map(r=>r.line))].sort()
    $('#cohort-matrix').innerHTML=lines.length?`<details class="cohort-matrix"><summary>Compare business line × bid size</summary><p>Each cell counts projects matching both the business line and quote-size tier. The percentage is won projects divided by that count; darker cells indicate higher observed win rates. Select a cell to narrow the cohort.</p>${table(['Business line','Under $50K','$50K–under $100K','$100K+'],lines.map(line=>[esc(line),...['T3','T2','T1'].map(tier=>{const rs=subset.filter(r=>r.line===line&&r.tier===tier),[c,p]=totals(rs);return c?`<button class="heat-cell" style="--heat:${.06+.3*p}" data-cohort-line="${esc(line)}" data-cohort-tier="${tier}"><b>${pct(p,1)}</b><small>${c} projects</small></button>`:'—'})]))}</details>`:''
    const sorted=[...subset].sort((a,b)=>direction*(sort==='name'?String(a.name).localeCompare(String(b.name)):Number(a[sort])-Number(b[sort]))),totalPages=Math.max(1,Math.ceil(n/30));currentPage=Math.min(currentPage,totalPages)
    const shown=sorted.slice((currentPage-1)*30,currentPage*30)
    $('#cohort-projects').innerHTML=n?table([`<button class="table-sort" data-sort="name">Project ↕</button>`,'Business line','Outcome',`<button class="table-sort" data-sort="amount">Quoted value ↕</button>`,'Partition','Review'],shown.map(r=>[`<button class="project-link" data-project="${r.id}">${esc(r.name||'Unnamed project')}</button><small class="project-customer">${esc(r.customer||'Customer not recorded')}</small>`,esc(r.line),`<span class="outcome-pill ${r.won?'won':'lost'}">${r.won?'Won':'Lost'}</span>`,money(r.amount),r.test?'Evaluation':'Training',`<button class="pin-button ${pins.includes(r.id)?'pinned':''}" data-pin="${r.id}" aria-label="${pins.includes(r.id)?'Unpin':'Pin'} ${esc(r.name)}" aria-pressed="${pins.includes(r.id)}">${pins.includes(r.id)?'★':'☆'}</button>`]))+`<div class="pagination"><span>Showing ${(currentPage-1)*30+1}–${Math.min(currentPage*30,n)} of ${num(n)}</span><div><button data-page="${currentPage-1}" ${currentPage===1?'disabled':''}>← Previous</button><span>${currentPage} / ${totalPages}</span><button data-page="${currentPage+1}" ${currentPage===totalPages?'disabled':''}>Next →</button></div></div>`:'<div class="evidence-empty"><h3>No matching projects</h3><p>Widen the filters to explore more records.</p></div>'
  }
  async function project(id) {
    const version=++request,r=data.rows.find(r=>r.id===id);setTitle(r?.name||'Project evidence');open();body.innerHTML='<div class="workspace-loading"><span></span><p>Loading the saved project and its source fields…</p></div>'
    try{const p=await loadEvidence(id);if(version!==request||!dialog.open)return
      body.innerHTML=`<div class="project-evidence-toolbar"><button class="text-button" data-explore>← Back to projects</button><button class="pin-button" data-pin="${id}">${pins.includes(id)?'★ Saved':'☆ Save'}</button></div><div class="project-identity"><div><span class="studio-eyebrow">PROJECT SUMMARY</span><p><b>${esc(p.customer||'Customer not recorded')}</b></p></div><span class="outcome-pill ${p.recorded_outcome==='Won'?'won':'lost'}">${esc(p.recorded_outcome)}</span></div><div class="cohort-metrics">${metric('Base bid (excluding change orders)',money(p.base_amount),'Non-change-order quote value')}${metric('Final quoted',money(p.total_amount),'Includes revisions')}${metric('Dataset split',p.partition,'Historical record')}${metric('Quote date',p.quote_date||'Not recorded','First quote')}</div>${!r.won?`<div class="evidence-callout"><b>Recorded loss reasons</b><p>${esc(r.lossReasons?.join(' · ') || 'No reason recorded')}</p><small>Salesforce reason tags associated with this lost project.</small></div>`:''}${p.flags.length?`<div class="evidence-callout"><b>Notes to review</b><p>${p.flags.map(esc).join(' · ')}</p></div>`:''}<section class="studio-card"><div class="studio-section-head"><div><h3>Historical outlook</h3><p>Saved historical prediction bundled with the dataset. This site displays the original saved result; the result is not recalculated.</p></div><span class="outcome-pill ${p.prediction.outlook==='Win'?'won':'lost'}">${esc(p.prediction.outlook)}</span></div></section><details open><summary>Project inputs (${p.fields.length})</summary>${table(['Field','Value','Description'],p.fields.map(f=>[esc(f.name.replaceAll('_',' ')),f.value==null?'<span class="missing-cell">—</span>':esc(f.value),esc(f.description)]))}</details><details><summary>Work scopes &amp; quotes (${p.scope_rows})</summary><p class="chart-explanation">Historical scope rows, including revisions, behind this project. Amounts in these rows may overlap and should not be summed as the final quote. ${p.scope_rows>p.scopes.length?`Showing the first ${p.scopes.length} of ${p.scope_rows} scope rows.`:'Showing all available scope rows.'}</p>${p.scopes.length?table(Object.keys(p.scopes[0]).map(k=>k.replaceAll('_',' ')),p.scopes.map(s=>Object.values(s).map(v=>v==null?'<span class="missing-cell">—</span>':esc(v)))):'<p>No scope rows found.</p>'}</details><section class="studio-card"><h3>Notes</h3><label><textarea id="project-review-note" rows="3" placeholder="Add a personal note about this project…">${esc(notes[id]||'')}</textarea></label><small id="note-status"></small></section>`
      $('#project-review-note').oninput=e=>{notes[id]=e.target.value;save('solidReviewNotes',notes);$('#note-status').textContent='Saved locally'}
    }catch{if(version===request)body.innerHTML='<div class="card"><h3>Project evidence unavailable</h3><p>Refresh the dashboard or choose another project.</p><button data-explore>Back to projects</button></div>'}
  }
  function notebook(){++request;setTitle('Your review notebook');open();const items=data.rows.filter(r=>pins.includes(r.id));body.innerHTML=`<div class="evidence-explorer-intro"><p>Pinned projects and review notes, saved only in this browser. No source records are modified.</p><button data-export-notes ${items.length?'':'disabled'}>Export notebook ↓</button></div>${items.length?items.map(r=>`<article class="notebook-project"><div><span class="studio-eyebrow">${esc(r.line)} · ${money(r.amount)}</span><h3><button class="project-link" data-project="${r.id}">${esc(r.name)}</button></h3><p>${esc(notes[r.id]||'No review note yet. Open the project to add one.')}</p></div><button class="pin-button pinned" data-pin="${r.id}" data-in-notebook="true" aria-label="Remove from notebook">★</button></article>`).join(''):'<div class="evidence-empty"><h3>Build a focused review list.</h3><p>Pin projects from the explorer, then keep your source questions here.</p><button data-explore>Explore projects →</button></div>'}`}
  const [portfolioCount,portfolioRate,portfolioWon,portfolioLost] = totals(data.rows)
  const portfolioWins = data.rows.filter(r=>r.won).length
  const portfolioLosses = portfolioCount-portfolioWins
  const [largeCount,largeRate,,largeLost] = totals(data.rows.filter(r=>r.amount>=50000))
  const largeWins = data.rows.filter(r=>r.won&&r.amount>=50000).length
  const quickMetrics=[
    {type:'Metric',name:'Total Lost Value — '+compactMoney(portfolioLost),detail:`${num(portfolioLosses)} lost bids · ${((portfolioLost/portfolioLosses)/(portfolioWon/portfolioWins)).toFixed(2)}× average won bid`,action:()=>location.hash='#sigma'},
    {type:'Metric',name:'Large-Bid Win Rate ($50K+) — '+pct(largeRate,1),detail:`${num(largeWins)} won of ${num(largeCount)} bids · ${compactMoney(largeLost)} lost quote value`,action:()=>location.hash='#alpha'},
    {type:'Metric',name:`Portfolio Win Rate — ${pct(portfolioRate,1)} count / ${pct(portfolioWon/(portfolioWon+portfolioLost),1)} value`,detail:`${num(portfolioCount)} closed bids totaling ${compactMoney(portfolioWon+portfolioLost)}`,action:()=>location.hash='#sigma'}
  ]
  const quickCohorts=[
    {type:'Cohort',name:'Large Lost Bids ($100K+)',detail:'Filter all T1 lost projects in Project Explorer',action:()=>{filters={query:'',line:'',tier:'T1',outcome:'0'};currentPage=1;explorer()}},
    {type:'Cohort',name:'Single-Family Remodeling Wins',detail:'Filter winning SF Remodeling bids',action:()=>{filters={query:'',line:'SF Remodeling',tier:'',outcome:'1'};currentPage=1;explorer()}},
    {type:'Cohort',name:'Mid-Size Bids ($50K–under $100K)',detail:'Inspect all T2 opportunities',action:()=>{filters={query:'',line:'',tier:'T2',outcome:''};currentPage=1;explorer()}}
  ]
  function commandsFor(q){
    const text=q.trim().toLowerCase()
    const nav=routes.filter(r=>!text||r.join(' ').toLowerCase().includes(text)).map(([id,name,detail])=>({type:'Dashboard',name,detail,action:()=>location.hash='#'+id}))
    const metrics=quickMetrics.filter(m=>text&&(m.name+' '+m.detail).toLowerCase().includes(text))
    const cohorts=quickCohorts.filter(c=>!text||(c.name+' '+c.detail).toLowerCase().includes(text)).slice(0,text?4:2)
    const projects=data.rows.filter(r=>text&&[r.name,r.customer].some(v=>String(v||'').toLowerCase().includes(text))).slice(0,6).map(r=>({type:'Project',name:r.name,detail:r.line+' · '+money(r.amount),action:()=>project(r.id)}))
    return [...nav,...metrics,...cohorts,...projects].slice(0,14)
  }
  function commandResults(){commands=commandsFor(cq.value);selectedCommand=0;drawCommands()}
  function drawCommands(){
    const sym={Dashboard:'↗',Metric:'◉',Cohort:'▦',Project:'▤'}
    $('#command-results').innerHTML=commands.length?commands.map((c,i)=>`<button data-command="${i}" class="command-item ${i===selectedCommand?'selected':''}"><span class="command-type">${sym[c.type]||'↗'}</span><span><b>${esc(c.name)}</b><small>${esc(c.detail)}</small></span><em>${c.type}</em></button>`).join(''):'<p class="command-no-results">No match. Try “Alpha”, “Sigma”, “Insights”, “margin”, or a project name.</p>'
  }
  function openCommands(){cq.value='';commandResults();command.showModal();cq.focus()}
  $('#workspace-search').onclick=openCommands
  cq.oninput=commandResults
  command.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();selectedCommand=(selectedCommand+(e.key==='ArrowDown'?1:-1)+commands.length)%commands.length;drawCommands();$('#command-results .selected')?.scrollIntoView({block:'nearest'})}if(e.key==='Enter'&&commands[selectedCommand]){e.preventDefault();command.close();commands[selectedCommand].action()}})
  command.onclick=e=>{const b=e.target.closest('[data-command]');if(b){command.close();commands[Number(b.dataset.command)].action()}if(e.target===command)command.close()}
  document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();command.open?command.close():openCommands()}})
  document.addEventListener('click',e=>{const target=e.target.closest('[data-explore],[data-project],[data-notebook]');if(!target)return;if(target.hasAttribute('data-project')){project(Number(target.dataset.project));return}if(target.hasAttribute('data-notebook')){notebook();return}explorer()})
  document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const target=e.target.closest?.('circle[data-project]');if(target){e.preventDefault();project(Number(target.dataset.project))}})
  dialog.addEventListener('close',()=>++request)
  dialog.onclick=e=>{if(e.target===dialog||e.target.closest('[data-close-workspace]'))dialog.close();const pin=e.target.closest('[data-pin]');if(pin){const id=Number(pin.dataset.pin);pins=pins.includes(id)?pins.filter(v=>v!==id):[...pins,id];save('solidReviewPins',pins);pin.innerHTML=pins.includes(id)?'★ Saved':'☆ Save';pin.classList.toggle('pinned',pins.includes(id));pin.setAttribute('aria-pressed',String(pins.includes(id)));if(pin.dataset.inNotebook)notebook()}
    const sortButton=e.target.closest('[data-sort]');if(sortButton){direction=sort===sortButton.dataset.sort?-direction:-1;sort=sortButton.dataset.sort;renderCohort()}
    if(e.target.closest('[data-reset-cohort]')){filters={query:'',line:'',tier:'',outcome:''};currentPage=1;explorer()}
    const cell=e.target.closest('[data-cohort-line]');if(cell){filters.line=cell.dataset.cohortLine;filters.tier=cell.dataset.cohortTier;currentPage=1;explorer()}
    const paging=e.target.closest('[data-page]');if(paging){currentPage=Number(paging.dataset.page);renderCohort()}
    if(e.target.closest('[data-export-cohort]'))download('solid-filtered-projects.csv',[['project','customer','business_line','outcome','quoted_amount','base_amount','quote_date','partition'],...rows().map(r=>[r.name,r.customer,r.line,r.won?'Won':'Lost',r.amount,r.base,r.date,r.test?'Evaluation':'Training'])])
    if(e.target.closest('[data-export-notes]'))download('solid-review-notebook.csv',[['project','customer','recorded_outcome','review_note'],...data.rows.filter(r=>pins.includes(r.id)).map(r=>[r.name,r.customer,r.won?'Won':'Lost',notes[r.id]||''])])
  }
  return {explorer,project,notebook}
}

export function decoratePage(key,data){
  const host=$('#page-brief')
  const large=data.rows.filter(r=>r.amount>=50000),won=large.filter(r=>r.won),lost=large.filter(r=>!r.won)
  const [n,,winValue,lossValue]=totals(data.rows),winCount=data.rows.filter(r=>r.won).length
  const quotedValue=value=>value.toLocaleString('en-US',{style:'currency',currency:'USD'})
  const briefs={
    sigma:['PORTFOLIO PERFORMANCE','Win/loss performance and bid conversion',`Of ${num(n)} closed bids, ${num(winCount)} were won and ${num(n-winCount)} were lost. Won bids totaled ${quotedValue(winValue)} and lost bids totaled ${quotedValue(lossValue)} in quoted value.`,'Explore projects'],
    alpha:['LARGE-BID PERFORMANCE',`${won.length} wins from ${large.length} bids of $50K+.`,`${lost.length} lost bids total ${money(lost.reduce((s,r)=>s+r.amount,0))} in lost quoted value.`,'Filter large bids']
  }
  const [eyebrow,title,desc,action]=briefs[key]
  host.innerHTML=`<section class="decision-hero"><div><span class="studio-eyebrow">${eyebrow}</span><h1>${title}</h1><p>${desc}</p></div><div class="decision-hero-actions"><button data-explore>${action} <span aria-hidden="true">↗</span></button></div></section>`
}
