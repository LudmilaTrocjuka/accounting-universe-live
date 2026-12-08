const test = require('node:test');
const assert = require('node:assert/strict');
const { collectNews } = require('../lib/news');
const now=Date.parse('2026-12-08T12:00:00Z');
const last='2026-11-20T09:27:24.129Z';
const makeArticle=(overrides={})=>({title:'Pub business rates update',url:'https://www.beerandpub.com/news-insights-research/news/pub-business-rates/',date:'2026-11-17',updatedAt:'2026-11-17',source:'BBPA',category:'pubs',summary:'Publican business rates remain a substantial cost for hospitality businesses and this release discusses the relevant policy.',retrievedAt:'2026-12-01T06:53:13.096Z',live:false,...overrides});
const previous=(articles=[makeArticle()],success=last)=>({articles,sourceStatus:[{name:'BBPA',lastSuccessAt:success}]});
const forbidden=async()=>({ok:false,status:403});
const run=(p,n=now)=>collectNews({previous:p,fetcher:forbidden,now:n});
const bbpa=r=>r.sourceStatus.find(s=>s.name==='BBPA');
test('403 preserves BBPA articles at 18 days and corrects stale retrieval date',async()=>{
 const r=await run(previous());
 assert.equal(bbpa(r).status,'cached');
 assert.equal(bbpa(r).lastSuccessAt,last);
 assert.equal(r.articles.length,1);
 assert.equal(r.articles[0].live,false);
 assert.equal(r.articles[0].retrievedAt,last);
});
test('30 day expiry uses original success, not snapshot timestamp',async()=>{
 const r=await run(previous(),Date.parse(last)+30*86400000);
 assert.equal(bbpa(r).status,'unavailable');
 assert.equal(r.articles.length,0);
});
test('45 day article age still applies',async()=>{
 const r=await run(previous([makeArticle({date:'2026-10-23',updatedAt:'2026-10-23'})]));
 assert.equal(bbpa(r).status,'unavailable');
});
test('other sources retain the seven day policy',async()=>{
 const r=await run({articles:[makeArticle({source:'HMRC',url:'https://www.gov.uk/guidance/pub-business-rates',retrievedAt:'2026-11-30T00:00:00Z'})],sourceStatus:[{name:'HMRC',lastSuccessAt:'2026-11-30T00:00:00Z'}]});
 assert.equal(r.sourceStatus.find(s=>s.name==='HMRC').status,'unavailable');
});
test('wrong host is rejected even within the cache window',async()=>{
 const r=await run(previous([makeArticle({url:'https://example.com/pub-business-rates'})]));
 assert.equal(bbpa(r).status,'unavailable');
});
test('a later successful response replaces cached data and advances lastSuccessAt',async()=>{
 const html='<div class="article-card"><a href="/news-insights-research/news/pub-business-rates/">Pub business rates update</a><time datetime="2026-12-07">7 Dec 2026</time></div>';
 const fetcher=async url=>{
  if(url==='https://www.beerandpub.com/news-research/news/')return {ok:true,url,text:async()=>html};
  if(url.includes('beerandpub.com'))return {ok:true,url,text:async()=>'<article><p>Publican business rates remain a substantial cost for hospitality businesses and this release discusses the relevant policy.</p></article>'};
  return {ok:false,status:403};
 };
 const r=await collectNews({previous:previous(),now,fetcher});
 assert.equal(bbpa(r).status,'ok');
 assert.equal(bbpa(r).lastSuccessAt,new Date(now).toISOString());
 assert.equal(r.articles[0].live,true);
});
