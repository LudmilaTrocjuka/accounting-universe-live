'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {hasWithdrawnPublicTopic}=require('../lib/public-content-policy.cjs');
const {SOURCES,parsePublisher,collectNews}=require('../lib/news');
const now=Date.parse('2026-12-14T10:00:00Z');

test('Withdrawn topics are detected in archived copy, image descriptions and thread parts',()=>{
 for(const value of [
  {title:'Investment preparation for a new business'},
  {posts:[{text:'Prepare a lender-ready information pack.'}]},
  {posts:[{assets:[{alt:'Delayed investment shown on a diagram'}]}]},
  {posts:[{thread:[{text:'A bookkeeping update'},{text:'Funding options for expansion'}]}]},
  {summary:'Refinancing an existing business loan'},
  '#FinancialPlanning',
  'https://www.gov.uk/guidance/digital-reporting-for-lifetime-isas'
 ]) assert.equal(hasWithdrawnPublicTopic(value),true,JSON.stringify(value));
});

test('Accounting, employer duties and the existing brand stay within the editorial scope',()=>{
 for(const value of [
  'AU Finance & Advisory',
  'Director’s Loan Account reports',
  "Directors' loan accounts and bank reconciliation",
  'Bookkeeping, credit card and customer funds reconciliation',
  'Credit control and recovery of overdue customer invoices',
  'Universal Credit payroll dates and workplace pension contributions',
  'Business budgets, management accounts and operational cash flow forecasts'
 ]) assert.equal(hasWithdrawnPublicTopic(value),false,value);
});

test('Publisher listings exclude withdrawn topics in both titles and descriptions',()=>{
 const records=[
  ['Business investment preparation','one','A dated update on business reporting and supporting records.'],
  ['Business cash flow update','two','The article discusses funding options for operating businesses.'],
  ['Business VAT records update','three','Businesses should retain their VAT records for accurate return preparation.']
 ];
 const feed='<feed>'+records.map(([title,slug,summary])=>`<entry><title>${title}</title><link rel="alternate" href="https://www.gov.uk/${slug}"/><published>2026-12-13</published><summary>${summary}</summary></entry>`).join('')+'</feed>';
 const result=parsePublisher(feed,SOURCES.find(s=>s.name==='HMRC'),now);
 assert.deepEqual(result.map(a=>a.url),['https://www.gov.uk/three']);
});

test('Article enrichment cannot reintroduce a withdrawn topic behind an ordinary headline',async()=>{
 const source=SOURCES.find(s=>s.name==='HMRC');
 const feed='<feed><entry><title>Business reporting update</title><link rel="alternate" href="https://www.gov.uk/business-reporting-update"/><published>2026-12-13</published></entry><entry><title>Business VAT records update</title><link rel="alternate" href="https://www.gov.uk/vat-records-update"/><published>2026-12-13</published></entry></feed>';
 const fetcher=async url=>{
  if(url===source.url)return {ok:true,url,text:async()=>feed};
  if(url==='https://www.gov.uk/business-reporting-update')return {ok:true,url,text:async()=>'<meta name="description" content="Business investment preparation includes funding forecasts and supporting documents for lenders.">'};
  if(url==='https://www.gov.uk/vat-records-update')return {ok:true,url,text:async()=>'<meta name="description" content="Businesses should keep complete VAT records to support accurate return preparation and reporting.">'};
  return {ok:false,status:503};
 };
 const result=await collectNews({now,fetcher});
 assert.deepEqual(result.articles.map(a=>a.url),['https://www.gov.uk/vat-records-update']);
 assert.equal(result.sourceStatus.find(s=>s.name==='HMRC').count,1);
});

test('A publisher outage cannot restore withdrawn cached articles or change the retained article date',async()=>{
 const retrievedAt='2026-12-13T08:00:00Z';
 const base={date:'2026-12-12',updatedAt:'2026-12-12',retrievedAt,source:'BBPA',category:'pubs'};
 const allowed={...base,title:'Pub VAT records update',url:'https://www.beerandpub.com/news-insights-research/news/pub-vat-records/',summary:'Pub operators should retain accurate VAT records and reconcile their sales before preparing a return.'};
 const withdrawn={...base,title:'Pub borrowing update',url:'https://www.beerandpub.com/news-insights-research/news/pub-borrowing/',summary:'The article discusses business borrowing and funding for pub operators.'};
 const previous={articles:[allowed,withdrawn],sourceStatus:[{name:'BBPA',lastSuccessAt:retrievedAt}]};
 const result=await collectNews({previous,now,fetcher:async()=>({ok:false,status:503})});
 assert.equal(result.articles.length,1);
 assert.equal(result.articles[0].url,allowed.url);
 assert.equal(Date.parse(result.articles[0].retrievedAt),Date.parse(retrievedAt));
 assert.equal(result.articles[0].live,false);
 assert.equal(result.sourceStatus.find(s=>s.name==='BBPA').count,1);
});
