// Verify frontend metric bindings and all selectable factor combinations without a browser.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {dimensions, groupBy, loadDetails} from '../dist/explorer.js'

const data=JSON.parse(fs.readFileSync('dist/data/dashboard_data.json','utf8'))
data.rows.forEach((r,id)=>{r.id=id;r.scopes??=[]})
globalThis.sessionStorage={getItem:()=>null,removeItem:()=>{}}
loadDetails(data.supplements||{})
const load=async(file,extra)=>{
  const src=fs.readFileSync('dist/'+file,'utf8').replaceAll(/from '\.\/(.*?)'/g,(_,f)=>"from '"+pathToFileURL(process.cwd()+'/dist/'+f).href+"'")+extra
  return import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
}
const alpha=await load('alpha.js','\nexport {evidence, matchingProjects, reasonItems, cohortRows, projectTableRows, projectCsv, filteredProjects, snapshot, alphaScatter, heroContext, spotlightMetrics, spotlight, networkModel, networkMarkup, networkRows}; export function setAuditReasonEvidence(d){projectReasons=d.projects;groupedPriceValues=d.groupedPrice}')
alpha.setAuditReasonEvidence(data.reasonEvidence)
assert(alpha.heroContext(data.rows).includes("21.4%")&&alpha.heroContext(data.rows).includes("76.9%")&&alpha.heroContext(data.rows).includes("$71.78M"))
let reasons=0,points=0
for(const tier of ['both','T1','T2']){
  const subset=alpha.cohortRows(data.rows,tier)
  const html=alpha.evidence(data.alphaData,tier,data.rows)
  assert(!html.includes('NaN')&&!html.includes('undefined'))
  for(const won of [false,true]) for(const item of alpha.reasonItems(subset,won)){
    const selection=alpha.matchingProjects(data.rows,tier,String(item.id),won)
    assert.equal(selection.projects.length,item.count)
    assert.equal(new Set(selection.projects.map(r=>r.id)).size,item.count)
    assert(Math.abs(selection.projects.reduce((s,r)=>s+selection.attributed(r),0)-item.value)<.005)
    assert(html.includes('data-drill-reason="'+item.id+'" data-drill-won="'+Number(won)+'"'))
    assert.equal((alpha.projectTableRows(selection.projects,selection).match(/data-drill-project="/g)||[]).length,item.count)
    assert.equal(alpha.projectCsv(selection.projects,selection).split('\r\n').length,item.count+1)
    assert(alpha.snapshot(selection.projects[0]).includes('Project Snapshot'))
    reasons++
  }
  const large=subset.filter(r=>r.amount>=200000)
  const spotlight=alpha.spotlightMetrics(subset)
  assert.equal(spotlight.count,large.length)
  assert.deepEqual(new Set(spotlight.wins.map(r=>r.id)),new Set(large.filter(r=>r.won).map(r=>r.id)))
  assert.equal(Math.round(spotlight.wonValue*100),Math.round(large.filter(r=>r.won).reduce((sum,r)=>sum+r.amount,0)*100))
  assert.equal(Math.round(spotlight.lostValue*100),Math.round(large.filter(r=>!r.won).reduce((sum,r)=>sum+r.amount,0)*100))
  assert.equal((html.match(/data-alpha-spotlight-project="/g)||[]).length,spotlight.wins.length)
  assert.equal(html.includes('class="alpha-threshold-line"'),tier!=='T2')
  for(const filter of ['all','large','wins','losses']){
    const model=alpha.networkModel(data.rows,tier,filter)
    const expected=subset.filter(r=>filter==='large'?r.amount>=200000:filter==='wins'?Boolean(r.won):filter==='losses'?!r.won:true)
    assert.deepEqual(new Set(model.projects.map(r=>r.id)),new Set(expected.map(r=>r.id)))
    const graph=alpha.networkMarkup(model,filter)
    assert(!graph.includes('NaN')&&!graph.includes('undefined'))
    assert.equal((graph.match(/data-alpha-network-project="/g)||[]).length,expected.length)
    assert.equal((graph.match(/class="alpha-network-link tier-link"/g)||[]).length,expected.length)
    for(const hub of model.hubs){
      const {projects,attributed}=alpha.matchingProjects(expected,tier,hub.key,hub.won)
      assert.deepEqual(new Set(hub.projects.map(r=>r.id)),new Set(projects.map(r=>r.id)))
      assert.equal(Math.round(hub.value*100),Math.round(projects.reduce((s,r)=>s+attributed(r),0)*100))
      const hubId='hub-'+Number(hub.won)+'-'+hub.key
      const connected=[...graph.matchAll(new RegExp('data-network-from="'+hubId+'" data-network-to="project-(\\d+)"','g'))].map(m=>Number(m[1]))
      assert.deepEqual(new Set(connected),new Set(projects.map(r=>r.id)))
      assert(graph.includes('data-drill-reason="'+hub.key+'" data-drill-won="'+Number(hub.won)+'"'))
    }
  }
  const eligible=subset.filter(r=>r.gap!=null&&r.amount>0)
  assert.equal((html.match(/data-alpha-project="/g)||[]).length,eligible.length)
  for(const r of eligible)assert(html.includes('data-alpha-project="'+r.id+'"'))
  points+=eligible.length
}
const {briefing,metrics,gapRecords,insights}=await load('insights.js','\nexport {briefing,metrics,gapRecords}')
const insightsHtml=briefing(data),m=metrics(data)
assert(!insightsHtml.includes('NaN')&&!insightsHtml.includes('undefined'))
assert(!/Honest limitations|LightGBM|model context|prediction accuracy|72\.39%|73\.96%/i.test(insightsHtml))
assert(insightsHtml.includes('Large bid opportunity')&&insightsHtml.includes('Executive discussion & next steps'))
assert(insightsHtml.includes('43.4%')&&insightsHtml.includes('44.5%')&&insightsHtml.includes('36.9%')&&insightsHtml.includes('42.0%')&&insightsHtml.includes('22.8%')&&insightsHtml.includes('445')&&insightsHtml.includes('$50.44M')&&insightsHtml.includes('$36.95M')&&insightsHtml.includes('$10.32M'))
assert(['Field / Data Point','Historical availability','How It Helps','Suggested Next Step','Good to Have','Not in historical export','Partially filled','Needs alignment'].every(label=>insightsHtml.includes(label)))
assert(!/Salesforce Admin|Sales Ops|Sales Operations|Project Operations|insight-action-owner|Admin should|Owner:|Operator/i.test(insightsHtml))
assert(['Capture the primary loss reason when closing each bid.','Include customer pricing level (Green/Yellow/Red) with an effective date.','Log comparable competitor quotes alongside scope differences when available.','Confirm budget, funding status, and timeline before preparing $100K+ estimates.'].every(step=>insightsHtml.includes(step)))
assert(insightsHtml.includes('Note: One project can carry multiple loss reasons, so dollar amounts may count the same project twice.'))
const page={innerHTML:'',querySelectorAll:()=>[]}
const hero={innerHTML:'',querySelectorAll:()=>[]}
globalThis.document={querySelector:selector=>selector==='#page-brief'?hero:page}
insights(data)
assert(hero.innerHTML.includes('From <strong>3,491</strong> bids (<strong>$125.85M</strong> quoted), here is what the historical data shows—and a few helpful details worth capturing next.'))
assert(hero.innerHTML.includes('3,491')&&hero.innerHTML.includes('$125.85M'))
assert(page.innerHTML===insightsHtml)
assert.equal(m.count,data.rows.length)
assert.equal(gapRecords(m,data.auditData).length,14)
assert(insightsHtml.includes('6.3 pp')&&insightsHtml.includes('7.7 pp'))
assert(insightsHtml.includes('445 lost bids · $10.32M'))

// Independent reference grouping from each verified row's explicitly defined label.
// Output hashes can be reproduced by Python against the same label sets and integer cents.
const dimensionsList=Object.keys(dimensions)
const dimLabels=Object.fromEntries(dimensionsList.map(key=>[key,data.rows.map(r=>{
  const value=dimensions[key][1](r)??'Not recorded'
  return Array.isArray(value)?[...new Set(value)]:[value]
})]))
const hash=records=>createHash('sha256').update(records.map(row=>createHash('sha256').update(JSON.stringify(row)).digest('hex')).sort().join('')).digest('hex')
const combinations=[]
for(let i=0;i<dimensionsList.length;i++){
  const first=dimensionsList[i]
  for(const second of [null,...dimensionsList.slice(i+1)]){
    const groups=groupBy(data.rows,first,second)
    const actual=groups.map(g=>[g.a,g.b,g.count,g.wins,Math.round(g.won*100),Math.round(g.lost*100)])
    for(const g of groups){
      assert.equal(g.count,g.rows.length)
      assert.equal(new Set(g.rows.map(r=>r.id)).size,g.rows.length)
      assert.equal(g.wins,g.rows.filter(r=>r.won).length)
      assert(Math.abs(g.rate-g.wins/g.count)<1e-12)
      assert.equal(g.losses,g.count-g.wins)
    }
    combinations.push({first,second,groups:actual.length,hash:hash(actual)})
  }
}
console.log(JSON.stringify({reasons,points,dimensionsList,dimLabels,combinations}))
