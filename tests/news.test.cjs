const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {SOURCES,parsePublisher,collectNews}=require('../lib/news');
const now=Date.parse('2026-10-26T19:00:00Z');
test('Publisher extracts strip markup, omit repeated headlines and stay concise',()=>{
 const {shortSummary}=require('../lib/news');
 assert.equal(shortSummary('<p>New VAT rules</p>','New VAT rules'),'');
 assert.equal(shortSummary('ABTA update Full Page image author@example.com Thu, 11/19/2026 - 09:13 Article body starts here.','ABTA update'),'');
 assert.equal(shortSummary('<p>Businesses must keep digital VAT records. A second sentence explains the details.</p>'),'Businesses must keep digital VAT records. A second sentence explains the details.');
 assert(!shortSummary('<script>alert(1)</script><p>Businesses must keep digital VAT records.</p>').includes('alert'));
 assert(shortSummary('A useful account of the changes affecting businesses. '.repeat(20)).length<=300);
});
test('Missing extract uses original article metadata and survives publisher failure',async()=>{
 const {addArticleSummaries}=require('../lib/news');
 const article={source:'HMRC',category:'uk-business',title:'Tax update',url:'https://www.gov.uk/tax-update',updatedAt:'2026-11-20'};
 const summary='Businesses can check how the revised reporting requirements apply to their tax records.';
 await addArticleSummaries([article],{},async()=>({ok:true,url:article.url,text:async()=>'<meta name="description" content="'+summary+'">'}));
 assert.equal(article.summary,summary);
 const cached={...article,summary:''};
 await addArticleSummaries([cached],{articles:[article]},async()=>{throw Error('offline');});
 assert.equal(cached.summary,summary);
});
for(const [name,file] of [['ICAEW','icaew.html'],['BBPA','bbpa.html'],['ABTA','abta.xml']])test('Official '+name+' listing yields dated original links',()=>{
 const source=SOURCES.find(s=>s.name===name),body=fs.readFileSync(__dirname+'/fixtures/'+file,'utf8'),a=parsePublisher(body,source,now);
 assert(a.length>=2);assert(a.every(x=>x.date&&x.url.includes(source.host.replace(/^www\./,''))));
 if(name==='ICAEW')assert(a.some(x=>x.date==='2026-10-26'));
 if(name==='ABTA')assert(a.every(x=>!x.title.includes('Maldives')));
});
test('Atom rejects external links, invalid dates, future entries and duplicate URLs',()=>{
 const source=SOURCES[0],body='<feed>'+[
 ['Tax update','https://www.gov.uk/a','2026-10-25'],['Tax duplicate','https://www.gov.uk/a','2026-10-25'],['Tax bad','https://evil.example/a','2026-10-25'],['Tax future','https://www.gov.uk/b','2030-01-01'],['Tax invalid','https://www.gov.uk/c','invalid']
 ].map(([title,url,date])=>`<entry><title>${title}</title><link rel="alternate" href="${url}"/><published>${date}</published></entry>`).join('')+'</feed>';
 assert.equal(parsePublisher(body,source,now).length,1);
});
test('Source failure preserves actual retrieval date and is never called live',async()=>{
 const retrievedAt='2026-10-25T08:00:00Z',previous={articles:[{title:'Tax news',url:'https://www.gov.uk/a',date:'2026-10-25',updatedAt:'2026-10-25',retrievedAt,source:'HMRC',summary:'Businesses can check the updated tax reporting requirements for this period.'}],sourceStatus:[{name:'HMRC',lastSuccessAt:retrievedAt}]};
 const result=await collectNews({previous,now,fetcher:async()=>{throw Error('offline');}});
 assert.equal(result.articles[0].live,false);assert.equal(result.articles[0].retrievedAt,retrievedAt);assert.equal(result.sourceStatus[0].status,'cached');assert.equal(result.sourceStatus[0].lastSuccessAt,retrievedAt);assert.equal(result.sourceStatus[1].status,'unavailable');assert.equal(result.liveSources.length,0);
});


test('BBPA current article cards with dates are recognised',()=>{
 const source=SOURCES.find(s=>s.name==='BBPA');
 const body='<section class="latest-news"><div class="article-card">'+
 '<span class="article-date">2 Nov, 2026</span>'+
 '<h3><a href="https://www.beerandpub.com/news-insights-research/news/now-is-the-time-to-back-welsh-pubs/">'+
 'Now is the time to back Welsh pubs to kick start the Welsh economy</a></h3>'+
 '</div><div class="article-card"><span>28 Oct, 2026</span>'+
 '<h3><a href="https://www.beerandpub.com/news-insights-research/news/budget-2026-reaction/">'+
 'Budget 2026 Reaction for the pub sector</a></h3></div></section>';
 const a=parsePublisher(body,source,Date.parse('2026-11-03T12:00:00Z'));
 assert.equal(a.length,2);
 assert.equal(a[0].date,'2026-11-02');
 assert(a.every(x=>x.url.startsWith('https://www.beerandpub.com/')));
});

test('Evergreen HMRC account sign-in guidance is not listed as current news',()=>{
 const source=SOURCES.find(s=>s.name==='HMRC');
 const body='<feed><entry><title>Sign in to your HMRC business tax account</title>'+ 
 '<link rel="alternate" href="https://www.gov.uk/guidance/sign-in-to-your-hmrc-business-tax-account"/>'+ 
 '<updated>2026-11-03T12:00:00Z</updated></entry>'+ 
 '<entry><title>New VAT reporting requirements for business</title>'+ 
 '<link rel="alternate" href="https://www.gov.uk/guidance/new-vat-reporting-requirements"/>'+ 
 '<updated>2026-11-03T12:00:00Z</updated></entry></feed>';
 const items=parsePublisher(body,source,Date.parse('2026-11-03T14:00:00Z'));
 assert.equal(items.length,1);
 assert.equal(items[0].title,'New VAT reporting requirements for business');
});

test('ACCA listing recognises dated professional updates',()=>{
 const source=SOURCES.find(s=>s.name==='ACCA');
 assert(source,'ACCA must be monitored');
 const body='<article><time datetime="2026-11-08">8 Nov 2026</time><h2><a href="https://www.accaglobal.com/gb/en/news/2026/november/accounting-tax-update.html">Accounting tax update for practitioners</a></h2></article>';
 const items=parsePublisher(body,source,Date.parse('2026-11-09T12:00:00Z'));
 assert.equal(items.length,1);
 assert.equal(items[0].source,'ACCA');
});
test('Cached publisher news older than seven days is removed',async()=>{
 const previous={articles:[{title:'Tax news',url:'https://www.gov.uk/a',date:'2026-10-01',updatedAt:'2026-10-01',retrievedAt:'2026-10-01T00:00:00Z',source:'HMRC'}]};
 const result=await collectNews({previous,now:Date.parse('2026-11-09T12:00:00Z'),fetcher:async()=>{throw Error('offline');}});
 assert.equal(result.articles.length,0);
});

test('ACCA In Practice cards with ordinal dates yield original links',()=>{
 const source=SOURCES.find(s=>s.name==='ACCA');
 const body='<div class="content-card"><a href="/gb/en/technical-activities/uk-tech/in-practice-ezine-archive/In-Practice-archive-2026/October/Multi-factor-authentication-now-live-on-all-agent-accounts.html">Multi-factor authentication now live on all agent accounts</a><span>28th Oct 2026</span><p>HMRC updates tax agents on accounts</p></div>';
 const a=parsePublisher(body,source,Date.parse('2026-11-16T07:00:00Z'));
 assert.equal(a.length,1);assert.equal(a[0].date,'2026-10-28');
});
test('Seven official sources use HTTPS publisher links',()=>{
 assert.equal(SOURCES.length,7);
 for(const s of SOURCES)assert(s.site.startsWith('https://')&&s.url.startsWith('https://'));
});


test('BBPA article card ignores leading category link and uses its own date',()=>{
 const source=SOURCES.find(s=>s.name==='BBPA');
 const body='<div class="article-card"><a href="/news-research/news/">News</a><span>2 Dec 2026</span><h2><a href="/news-insights-research/news/2026-set-to-be-record-year-for-no-and-low-beer/">2026 set to be record year for no and low beer</a></h2></div>';
 const items=parsePublisher(body,source,Date.parse('2026-12-07T12:00:00Z'));
 assert.equal(items.length,1);assert.equal(items[0].date,'2026-12-02');
});
test('BBPA falls back to official News and Research listing if primary fails',async()=>{
 const source=SOURCES.find(s=>s.name==='BBPA'),url='https://www.beerandpub.com/news-insights-research/news/2026-set-to-be-record-year-for-no-and-low-beer/';
 const seen=[],clock=Date.parse('2026-12-07T12:00:00Z');
 const result=await collectNews({now:clock,fetcher:async u=>{
  seen.push(u);
  if(u===source.url)return {ok:false,status:503};
  if(u===source.fallbackUrls[0])return {ok:true,url:u,text:async()=>'<div class="article-card"><span>2 Dec 2026</span><h2><a href="'+url+'">2026 set to be record year for no and low beer</a></h2></div>'};
  if(u===url)return {ok:true,url:u,text:async()=>'<main><p>Publisher supplied information about growth in alcohol-free beer sales.</p></main>'};
  throw Error('offline');
 }});
 assert(seen.includes(source.fallbackUrls[0]));assert.deepEqual(result.liveSources,['BBPA']);assert.equal(result.articles[0].date,'2026-12-02');assert.equal(result.sourceStatus.find(s=>s.name==='BBPA').count,1);
});
test('A parsed headline without a description cannot replace a verified saved article',async()=>{
 const clock=Date.parse('2026-12-07T12:00:00Z'),retrievedAt='2026-12-06T09:00:00Z';
 const previous={articles:[{title:'Tax news',url:'https://www.gov.uk/a',date:'2026-12-06',updatedAt:'2026-12-06',retrievedAt,source:'HMRC',summary:'Businesses can check the updated tax reporting requirements for this period.'}],sourceStatus:[{name:'HMRC',lastSuccessAt:retrievedAt}]};
 const result=await collectNews({previous,now:clock,fetcher:async u=>{
  if(u===SOURCES[0].url)return {ok:true,url:u,text:async()=>'<feed><entry><title>New tax rules</title><link href="https://www.gov.uk/b"/><published>2026-12-07</published></entry></feed>'};
  throw Error('offline');
 }});
 assert.equal(result.articles.length,1);assert.equal(result.articles[0].live,false);assert.equal(result.articles[0].retrievedAt,retrievedAt);assert.equal(result.sourceStatus[0].status,'cached');assert.equal(result.sourceStatus[0].lastSuccessAt,retrievedAt);assert.equal(result.liveSources.length,0);
});
test('Fallback discards expired described articles and undated or future retrievals',async()=>{
 const clock=Date.parse('2026-12-07T12:00:00Z');
 const previous={articles:['2026-11-30T12:00:00Z','2026-12-08T00:00:00Z','invalid'].map((retrievedAt,i)=>({title:'Tax news',url:'https://www.gov.uk/'+i,date:'2026-11-29',updatedAt:'2026-11-29',retrievedAt,source:'HMRC',summary:'Businesses can check the updated tax reporting requirements for this period.'}))};
 const result=await collectNews({previous,now:clock,fetcher:async()=>{throw Error('offline');}});
 assert.equal(result.articles.length,0);assert.equal(result.sourceStatus[0].status,'unavailable');
});

test('API returns short cache for partial collection, no-store on total failure, and 503 without fallback',async()=>{
 const {createHandler}=require('../api/news');
 async function request(data,method='GET'){
  const res={headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(v){this.body=v;return this;}};
  await createHandler(async()=>data,{} )({method},res);return res;
 }
 const sources=SOURCES.map(s=>({name:s.name}));
 let res=await request({sources,liveSources:['BBPA'],articles:[{}]});
 assert.equal(res.code,200);assert.equal(res.headers['Cache-Control'],'public, s-maxage=300');
 res=await request({sources,liveSources:[],articles:[{live:false}]});assert.equal(res.code,200);assert.equal(res.headers['Cache-Control'],'no-store');
 res=await request({sources,liveSources:[],articles:[]});assert.equal(res.code,503);assert.equal(res.headers['Cache-Control'],'no-store');
 res=await request({sources,liveSources:SOURCES.map(s=>s.name),articles:[{}]});assert.equal(res.code,200);assert.match(res.headers['Cache-Control'],/s-maxage=3600/);
 res=await request({},'POST');assert.equal(res.code,405);
});

test('Manually verified BBPA article is an expiring fallback, never an automatic success',async()=>{
 const manualBBPA=require('../data/bbpa-verified.json').articles;
 const sourceStatus=[{name:'BBPA',lastSuccessAt:'2026-11-20T09:27:24.129Z'}];
 const fetcher=async()=>{throw Error('HTTP 403');};
 let result=await collectNews({previous:{sourceStatus},manualBBPA,fetcher,now:Date.parse('2026-12-07T13:40:00Z')});
 assert.equal(result.articles.length,1);assert.equal(result.articles[0].date,'2026-12-02');assert.equal(result.articles[0].live,false);
 assert.equal(result.articles[0].verificationMethod,'manual');
 const bbpa=result.sourceStatus.find(s=>s.name==='BBPA');
 assert.equal(bbpa.status,'cached');assert.equal(bbpa.lastSuccessAt,sourceStatus[0].lastSuccessAt);
 assert.equal(bbpa.manualVerifiedAt,'2026-12-07');assert(!result.liveSources.includes('BBPA'));
 result=await collectNews({previous:result,manualBBPA,fetcher,now:Date.parse('2026-12-14T00:00:00Z')});
 assert.equal(result.articles.length,0);assert.equal(result.sourceStatus.find(s=>s.name==='BBPA').status,'unavailable');
});
