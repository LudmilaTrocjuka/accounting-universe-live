'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {hasExplicitOutsideCatalogueOffer,isEligibleOrganicNews,isEligibleKnowledgeEntry}=require('../lib/public-content-policy.cjs');
const {SOURCES,parsePublisher,collectNews}=require('../lib/news');
const now=Date.parse('2026-12-23T10:00:00Z');
const source=SOURCES.find(s=>s.name==='HMRC');
const summary='Businesses can prepare accurate management accounts and supporting cash flow forecasts for their records.';
const newDate='2026-12-22';
const oldDate='2026-12-13';
const article=(overrides={})=>({title:'Business investment preparation',url:'https://www.gov.uk/business-investment-preparation',summary,date:newDate,updatedAt:newDate,dateKind:'published',source:'HMRC',category:'uk-business',...overrides});
const feed=records=>'<feed>'+records.map(a=>'<entry><title>'+a.title+'</title><link rel="alternate" href="'+a.url.replace(/&/g,'&amp;')+'"/>'+ (a.dateKind==='published'?'<published>'+a.date+'</published>':'')+'<updated>'+a.updatedAt+'</updated><summary>'+a.summary+'</summary></entry>').join('')+'</feed>';
const response=(url,body)=>({ok:true,url,text:async()=>body});
const offline=async()=>({ok:false,status:503});

test('Approved organic services and factual accounting terminology are not a blanket exclusion',()=>{
 for(const value of [
  'Investment pitch preparation and business investment analysis',
  'Business refinancing analysis, financing scenarios and lender readiness',
  'Prepare investment documentation and a lender-ready information pack.',
  'Management accounts, financial planning, funding forecasts and business plans',
  'Business loan affordability modelling, borrowing costs and cash flow forecasts',
  'Capital raising preparation and sensitivity analysis for investors',
  'AU Finance & Advisory',
  'Director’s Loan Account reports',
  "Directors' loan accounts and bank reconciliation",
  'Bookkeeping, credit card and customer funds reconciliation',
  'Credit control and recovery of overdue customer invoices',
  'Universal Credit payroll dates and workplace pension contributions',
  'We do not provide regulated credit broking.',
  'Do you arrange loans? No. We prepare financial information; we do not provide regulated credit broking, investment advice or guarantees of funding.',
  'Financial analysis and information preparation do not guarantee funding or investment. We do not provide regulated investment advice, investment brokerage or regulated credit broking.',
  'This is not regulated investment advice. We prepare financial forecasts.',
  'FCA authorised investment advisers',
  'FCA authorised — an example of a factual status description.',
  'Confirmed credentials and professional certificates',
  '#CreditBroking',
  'https://example.com/regulated-investment-advice',
  'https://example.com/credit%2Dbroking',
  'Credit broking requirements for UK businesses: an official publisher update.',
  'We arrange financing documentation and prepare lender information.',
  'We provide commercial loan affordability modelling.',
  'We provide investment advice documentation for the authorised adviser.',
  'We help businesses secure funding through financial planning and pitch preparation.',
  'We recommend modelling cash flow for investment funds.',
  'Accounting & Compliance: annual accounts, Corporation Tax, VAT, PAYE and Companies House.',
  'Financial Management & Control: management accounts, bookkeeping, reconciliation, financial controller and FD support.',
  'Hospitality profitability and operational efficiency, tips and tronc, specialist business reporting.',
  'Travel industry accounting and travel agency commission reconciliation.',
  'Business Planning & Advisory: feasibility studies, funding preparation, financial models, business investment pitch and refinancing analysis.'
 ]) assert.equal(hasExplicitOutsideCatalogueOffer(value),false,value);
});

// Keep every currently approved catalogue page in the regression suite. This
// is not an allowlist limiting future additions: it protects this baseline.
test('All 29 approved catalogue destinations are linked and their actual service copy passes the organic policy',()=>{
 const {load}=require('cheerio');
 const root=path.join(__dirname,'..');
 const pages=[
  'investment-preparation.html','outsourced-finance-director.html','making-tax-digital-support.html','xero-setup-migration.html','specialist-vat-toms.html','bookkeeping-reconciliation.html',
  'accounting-premium.html','accounting-standard.html','accounting-starter.html',
  'annual-accounts-financial-statements.html','business-planning.html','business-refinancing-lender-readiness.html',
  'cash-flow-forecasting.html','companies-house-compliance.html','corporation-tax-vat-hmrc.html',
  'dormant-company-accounts.html','financial-modelling-forecasting.html','hmrc-companies-house-compliance.html',
  'hospitality-finance.html','hospitality-financial-management-control.html','hospitality-profitability-review.html',
  'management-reporting.html','outsourced-financial-controller.html','payroll-employee-reporting.html',
  'restaurant-accounting.html','specialist-business-reporting.html','tips-tronc-advisory.html',
  'travel-agency-reconciliation.html','travel-industry-accounting.html'
 ];
 const home=load(fs.readFileSync(path.join(root,'index.html'),'utf8'));
 const links=new Set(home('a[href]').map((_,el)=>home(el).attr('href').replace(/^\//,'').split('#')[0]).get());
 for(const page of pages){
  assert(links.has(page),'Missing approved homepage destination: '+page);
  const $=load(fs.readFileSync(path.join(root,page),'utf8'));
  const material=$('main h1, main h2, main h3, main p, main li, main img').toArray().map(el=>$(el).is('img')?$(el).attr('alt'):$(el).text().trim());
  assert(material.some(Boolean),'Missing approved service copy: '+page);
  assert.equal(hasExplicitOutsideCatalogueOffer(material),false,'Approved service must not be obstructed: '+page);
 }
});

test('Only explicit offers beyond the approved catalogue or guarantees are held for review in copy and media',()=>{
 for(const value of [
  {title:'We offer personalised investment advice'},
  {posts:[{text:'We arrange commercial loans for clients.'}]},
  {posts:[{assets:[{alt:'Guaranteed funding approval for customers'}]}]},
  {posts:[{thread:[{text:'Bookkeeping services'},{text:'We introduce businesses to lenders'}]}]},
  {summary:'We will arrange investments for you'},
  'We recommend specific shares to buy.',
  'We provide business loans.',
  'We negotiate business refinancing with lenders on your behalf.',
  'We offer mortgage advice.',
  'We offer loan brokerage.',
  'This is not investment advice. We recommend buying shares.',
  'We do not provide regulated investment advice. We offer credit broking.',
  'We do not provide regulated credit broking or investment advice; we guarantee funding approval.',
  'We offer <strong>investment</strong> advice.'
 ]) assert.equal(hasExplicitOutsideCatalogueOffer(value),true,JSON.stringify(value));
});

test('Historical financial topics and the two owner-restored URLs are no longer blocked by terms or original date',()=>{
 for(const a of [
  article(),article({date:oldDate}),article({date:'2026-12-21'}),article({dateKind:'updated'}),
  article({url:'https://www.gov.uk/guidance/digital-reporting-for-lifetime-isas?utm_source=feed#details'}),
  article({url:'https://www.accaglobal.com/gb/en/technical-activities/uk-tech/in-practice-ezine-archive/In-Practice-archive-2026/November-December/Budget-2026-large-scale-disappointment.html?cq_ck=123'})
 ]) assert.equal(isEligibleOrganicNews(a),true,a.url);
});

test('Publisher listing admits eligible finance news regardless of original date and rejects explicit out-of-catalogue offers',()=>{
 const records=[
  article(),
  article({url:'https://www.gov.uk/old-business-funding',date:oldDate}),
  article({url:'https://www.gov.uk/updated-business-funding',dateKind:'updated'}),
  article({url:'https://www.gov.uk/business-reporting',title:'Business cash flow update',summary:'We offer credit broking alongside cash flow support.'}),
  article({url:'https://www.gov.uk/vat-records',title:'Business VAT records update',date:oldDate}),
  article({url:'https://www.gov.uk/business-credit-broking-guidance',title:'Business credit broking guidance',summary:'FCA authorised investment advisers can read the publisher update on new business reporting requirements.'})
 ];
 const result=parsePublisher(feed(records),source,now);
 assert.deepEqual(result.map(a=>a.url),[records[0].url,records[2].url,records[5].url,records[1].url,records[4].url]);
});

test('Enrichment permits current and historical analytical funding content but rejects explicit out-of-catalogue offers',async()=>{
 const records=[
  article({title:'Business reporting update',url:'https://www.gov.uk/reporting',summary:''}),
  article({title:'Business VAT records update',url:'https://www.gov.uk/vat',summary:''}),
  article({title:'Business accounting update',url:'https://www.gov.uk/accounting',summary:'',date:oldDate}),
  article({title:'Business tax reminder',url:'https://www.gov.uk/tax-reminder',summary:''})
 ];
 const fetcher=async url=>{
  if(url===source.url)return response(url,feed(records));
  if(url===records[0].url)return response(url,'<meta name="description" content="Business investment preparation includes funding forecasts and supporting documents for lenders.">');
  if(url===records[1].url)return response(url,'<meta name="description" content="'+summary+'">');
  if(url===records[2].url)return response(url,'<meta name="description" content="Business refinancing analysis and supporting financial records for lenders.">');
  if(url===records[3].url)return response(url,'<article><p>'+summary.repeat(8)+' We arrange commercial loans for businesses.</p></article>');
  return offline();
 };
 const result=await collectNews({now,fetcher});
 assert.deepEqual(result.articles.map(a=>a.url).sort(),[records[0].url,records[1].url,records[2].url].sort());
 assert.equal(result.sourceStatus.find(s=>s.name==='HMRC').count,3);
});

test('Publisher outage preserves all eligible topics but not explicit out-of-catalogue offers',async()=>{
 const retrievedAt='2026-12-22T08:00:00Z';
 const b={retrievedAt,source:'BBPA',category:'pubs'};
 const allowed=article({...b,title:'Pub funding forecast',url:'https://www.beerandpub.com/news/forecast'});
 const historical=article({...b,url:'https://www.beerandpub.com/news/borrowing',date:oldDate});
 const restricted=article({...b,url:'https://www.beerandpub.com/news/credit-brokers',summary:'We arrange commercial loans and guarantee funding approval.'});
 const previous={articles:[allowed,historical,restricted],sourceStatus:[{name:'BBPA',lastSuccessAt:retrievedAt}]};
 const result=await collectNews({previous,now,fetcher:offline});
 assert.deepEqual(result.articles.map(a=>a.url),[allowed.url,historical.url]);
 assert.equal(result.articles[0].retrievedAt,new Date(retrievedAt).toISOString());
 assert.equal(result.articles[0].live,false);
 assert.equal(result.sourceStatus.find(s=>s.name==='BBPA').count,2);
});

test('Restored publisher articles survive listing reshuffles, keep originals and expire normally',async()=>{
 const restored=article({date:'2026-11-30',updatedAt:'2026-11-30',url:'https://www.gov.uk/guidance/digital-reporting-for-lifetime-isas',retrievedAt:'2026-12-22T08:00:00Z'});
 const ordinary=article({title:'Business VAT reporting update',url:'https://www.gov.uk/business-vat'});
 const previous={articles:[restored],restoredArticleUrls:[restored.url],sourceStatus:[]};
 const fetcher=async url=>{
  if(url===source.url)return response(url,feed([ordinary]));
  if(url===restored.url)return response(url,'<html><title>Digital reporting for Lifetime ISAs</title><h1>Digital reporting for Lifetime ISAs</h1></html>');
  return offline();
 };
 const result=await collectNews({previous,now,fetcher});
 const item=result.articles.find(a=>a.url===restored.url);
 assert(item);assert.equal(item.date,restored.date);assert.equal(item.retrievedAt,new Date(now).toISOString());assert.equal(item.live,true);
 assert.deepEqual(result.restoredArticleUrls,[restored.url]);
 const cache=await collectNews({previous,now,fetcher:offline});
 assert.equal(cache.articles.find(a=>a.url===restored.url).live,false);
 const expired=await collectNews({previous,now:Date.parse('2027-01-20T10:00:00Z'),fetcher});
 assert(!expired.articles.some(a=>a.url===restored.url));
});

function entry(id,overrides={}){
 const sentAt='2026-12-22T10:00:00Z';
 return {id,title:'Business investment preparation',summary,publishedAt:sentAt,guideUrl:null,posts:[{id:'post-'+id,status:'sent',service:'linkedin',sentAt,text:'We prepare financing forecasts and lender documentation.',url:'https://www.linkedin.com/posts/'+id,thread:[],assets:[]}],...overrides};
}
test('Knowledge Centre reinstates authorised former topics while preserving still-excluded IDs and withdrawn guides',()=>{
 const excluded=new Set(['post-excluded']);
 assert.equal(isEligibleKnowledgeEntry(entry('new'),excluded),true);
 const confirmed=entry('confirmed-scope');
 confirmed.posts[0].text='Our approved services include business refinancing analysis, financing documentation and investment pitch preparation. Our confirmed professional credentials are described in the company profile.';
 confirmed.posts[0].assets.push({alt:'Professional credentials and business funding preparation'});
 assert.equal(isEligibleKnowledgeEntry(confirmed,excluded),true);
 assert.equal(isEligibleKnowledgeEntry(entry('excluded'),excluded),false);
 assert.equal(isEligibleKnowledgeEntry(entry('second-restaurant'),excluded),true);
 assert.equal(isEligibleKnowledgeEntry(entry('withdrawn-guide',{guideUrl:'/christmas-cash-flow.html'}),excluded),false);
 assert.equal(isEligibleKnowledgeEntry(entry('historical',{publishedAt:'2026-12-12T10:00:00Z'}),excluded),true);
 const mixed=entry('mixed'); mixed.posts.push({...mixed.posts[0],id:'old-post',sentAt:'2026-12-12T10:00:00Z'});
 assert.equal(isEligibleKnowledgeEntry(mixed,excluded),true);
 const regulated=entry('regulated');regulated.posts[0].thread.push({text:'We arrange commercial credit.'});
 assert.equal(isEligibleKnowledgeEntry(regulated,excluded),false);
 const visual=entry('visual');visual.posts[0].assets.push({alt:'We provide regulated investment advice.'});
 assert.equal(isEligibleKnowledgeEntry(visual,excluded),false);
});

test('Knowledge Centre build produces both views from eligible entries and does not mutate the registry',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'au-kc-policy-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 for(const dir of ['scripts','lib','data'])fs.mkdirSync(path.join(root,dir));
 for(const file of ['scripts/build-knowledge-centre.cjs','lib/public-content-policy.cjs'])fs.copyFileSync(path.join(__dirname,'..',file),path.join(root,file));
 fs.writeFileSync(path.join(root,'index.html'),'<html><head></head><body><header></header><section aria-labelledby="au-guides-title">Old</section><footer></footer></body></html>');
 fs.writeFileSync(path.join(root,'sitemap.xml'),'<urlset></urlset>');
 const bad=entry('regulated');bad.posts[0].assets.push({alt:'We offer credit broking.'});
 const registry=JSON.stringify({lastCheckedAt:'2026-12-23T10:00:00Z',excludedPostIds:['post-excluded'],processedPostIds:['post-new'],entries:[entry('new'),entry('excluded'),entry('second-restaurant'),entry('old',{publishedAt:'2026-12-12T10:00:00Z'}),bad]});
 fs.writeFileSync(path.join(root,'data/knowledge-centre.json'),registry);
 let result=spawnSync(process.execPath,[path.join(root,'scripts/build-knowledge-centre.cjs')],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 for(const file of ['index.html','knowledge-centre.html']){
  const html=fs.readFileSync(path.join(root,file),'utf8');
  assert.match(html,/#new/);
  for(const id of ['excluded','regulated'])assert(!html.includes('#'+id),id);
  for(const id of ['second-restaurant','old'])assert(html.includes('#'+id),id);
 }
 assert.equal(fs.readFileSync(path.join(root,'data/knowledge-centre.json'),'utf8'),registry);
 // No relaxation of existing verified-SENT gate.
 const unsent=entry('unsent');unsent.posts[0].status='draft';
 fs.writeFileSync(path.join(root,'data/knowledge-centre.json'),JSON.stringify({lastCheckedAt:'2026-12-23T10:00:00Z',excludedPostIds:[],processedPostIds:[],entries:[unsent]}));
 result=spawnSync(process.execPath,[path.join(root,'scripts/build-knowledge-centre.cjs')],{encoding:'utf8'});
 assert.notEqual(result.status,0);
 assert.match(result.stderr,/Only verified sent social posts are allowed/);
});
