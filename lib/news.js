const {load}=require('cheerio');
const SOURCES=[
 {name:'HMRC',category:'uk-business',host:'www.gov.uk',kind:'xml',site:'https://www.gov.uk/government/organisations/hm-revenue-customs',url:'https://www.gov.uk/government/organisations/hm-revenue-customs.atom'},
 {name:'Companies House',category:'uk-business',host:'www.gov.uk',kind:'xml',site:'https://www.gov.uk/government/organisations/companies-house',url:'https://www.gov.uk/government/organisations/companies-house.atom'},
 {name:'ACCA',category:'uk-business',host:'www.accaglobal.com',kind:'acca',site:'https://www.accaglobal.com/gb/en/campaigns/in-practice.html',url:'https://www.accaglobal.com/gb/en/campaigns/in-practice.html'},
 {name:'ICAEW',category:'uk-business',host:'www.icaew.com',kind:'icaew',site:'https://www.icaew.com/insights/tax-news',url:'https://www.icaew.com/insights/tax-news'},
 {name:'UKHospitality',category:'hospitality',host:'www.ukhospitality.org.uk',kind:'xml',site:'https://www.ukhospitality.org.uk/news/',url:'https://www.ukhospitality.org.uk/feed/'},
 {name:'BBPA',category:'pubs',host:'www.beerandpub.com',kind:'bbpa',fallbackUrls:['https://www.beerandpub.com/news-research/'],site:'https://www.beerandpub.com/news-research/news/',url:'https://www.beerandpub.com/news-research/news/'},
 {name:'ABTA',category:'travel',host:'www.abta.com',kind:'xml',site:'https://www.abta.com/news',url:'https://www.abta.com/rss'}
];
const KEYWORDS=/tax|vat|rates|hmrc|mtd|payroll|pay[e]?|national insurance|wage|employment|staff|tips|tipping|duty|duties|regulat|commission|financ|account|bookkeeping|report|tour operator|margin scheme|company|companies|cost|customs|business|budget|digital|marketplace|pension|travel|tourism|holiday|hospitality|pubs|beer|reform/i;
// These evergreen account-access pages are useful reference material, but not
// news. The publisher feed can resurface them with a recent feed timestamp.
const EXCLUDED_TOPICS=/customs declaration service|ncts: software developers|stamp taxes on shares manual|plant-based can.t be a compromise|youth mobility scheme|\bmaldives\b|bringing the industry together|wroxham travel/i;
const NON_NEWS_GUIDANCE_PATHS=new Set([
 '/guidance/sign-in-to-your-hmrc-business-tax-account',
 '/log-in-register-hmrc-online-services'
]);
const INDUSTRY_NEWS_EXCLUSIONS = [
 /^(?:Transparency data|Corporate report|FOI release|Accredited official statistics):/i,
 /^Decision: CIL Appeals\b/i,
 /^(?:Special procedure: outward processing|Tax Credits Manual)$/i,
 /value added tax \(drugs and medicines\)|penalties for making tax digital for income tax volunteers/i,
 /automatic exchange of information|vaping products duty|temporary export goods/i,
 /(?:^|:\s*)compliance handbook$|companies house welsh services/i,
 /youth mobility announcement|enhancing our member engagement programme/i,
 /companies house personal codes for identity verification|^verifying your identity for companies house$/i
];
const MAX_ARTICLE_AGE_DAYS = 45;

function isRelevantArticle(title, url, date, now) {
 // The publisher's duplicate stock-control page contains an unrelated January marketing article.
 if (/^https:\/\/(?:www\.)?ukhospitality\.org\.uk\/the-hidden-cost-of-poor-stock-control-2\/?(?:[?#]|$)/i.test(url)) return false;
 const age = now - Date.parse(date);
 return Number.isFinite(age) && age >= -86400000 && age <= MAX_ARTICLE_AGE_DAYS * 86400000
  && !EXCLUDED_TOPICS.test(title) && !isNonNewsGuidance(url)
  && !INDUSTRY_NEWS_EXCLUSIONS.some(pattern => pattern.test(title));
}

function isNonNewsGuidance(url){
 try{const path=new URL(url).pathname;return NON_NEWS_GUIDANCE_PATHS.has(path.endsWith('/')?path.slice(0,-1):path);}
 catch{return false;}
}
const text=v=>String(v||'').replace(/\s+/g,' ').trim();
// Use a short extract supplied by the publisher, never an invented interpretation.
function shortSummary(value,title=''){
 const $=load(String(value||''));$('script,style,noscript').remove();
 let clean=text($.root().text());
 clean=clean.replace(/^Full Page image\s+\S+@\S+\s+\w+,\s+\d{2}\/\d{2}\/\d{4}\s*-\s*\d{2}:\d{2}\s*/i,'');
 if(title&&clean.toLowerCase().startsWith(title.toLowerCase()))clean=text(clean.slice(title.length));
 // Drupal feed descriptions can contain bylines and image labels rather than an extract.
 if(/^Full Page image\b/i.test(clean))return '';
 clean=clean.replace(/^(?:[·:–—-]\s*)+/,'').replace(/\s*(?:Read more|Learn more|Continue reading|The post .* appeared first on).*$/i,'').trim();
 if(clean.length<35||clean.toLowerCase()===title.toLowerCase())return '';
 const first=clean.match(/^.*?[.!?](?=\s+[A-Z]|$)/)?.[0];
 if(first&&first.length>=35&&first.length<=300&&clean.length>300){const rest=clean.slice(first.length).trim();const second=rest.match(/^.*?[.!?](?=\s+[A-Z]|$)/)?.[0];return second&&first.length+second.length<=420?first+' '+second:first;}
 if(clean.length<=420&&clean.split(/\s+/).length<=65)return clean;
 return clean.slice(0,297).split(/\s+/).slice(0,40).join(' ').replace(/\s+\S*$/,'').replace(/[,:;–—-]+$/,'')+'…';
}
async function addArticleSummaries(articles,previous,fetcher){
 const saved=new Map((previous.articles||[]).map(a=>[a.url,a]));
 // Fetch article descriptions only for cards that can appear in the source/category views.
 const visible=articles;
 await Promise.allSettled(visible.map(async article=>{
  const prior=saved.get(article.url);
  if(article.summary&&article.summary.length>=100)return;
  if(prior?.summary&&prior.updatedAt===article.updatedAt&&prior.summary.length>= (article.summary||'').length){article.summary=prior.summary;return;}
  const source=SOURCES.find(s=>s.name===article.source);
  if(!source||!trusted(article.url,source))return;
  try{
   const response=await fetcher(article.url,{headers:{Accept:'text/html'},signal:AbortSignal.timeout(6000)});
   if(!response.ok||(response.url&&!trusted(response.url,source)))return;
   const body=await response.text();if(body.length>3000000)return;
   const $=load(body);
   const candidates=[$('.field--name-body p, .field-name-body p, article p, main .text-formatted p, main p').filter((_,el)=>text($(el).text()).length>=45).slice(0,3).map((_,el)=>text($(el).text())).get().join(' '),$('meta[name="description"]').attr('content'),$('meta[property="og:description"]').attr('content'),$('.gem-c-lead-paragraph').first().text()];
   article.summary=candidates.map(v=>shortSummary(v,article.title)).filter(Boolean).sort((a,b)=>b.length-a.length)[0]||article.summary||'';
  }catch{/* Missing summaries do not prevent publishing verified headlines. */}
 }));
 return articles;
}
function trusted(value,s){try{const u=new URL(value,s.site);return u.protocol==='https:'&&u.hostname.replace(/^www\./,'')===s.host.replace(/^www\./,'')?u.href:null;}catch{return null;}}
function isBBPAArticle(value,s){
 const url=value&&trusted(value,s);if(!url)return false;
 return /^\/(?:news-insights-research\/news\/|news-research\/(?:news\/)?)[^/]+\/?$/.test(new URL(url).pathname)&&!/^\/news-research\/news\/?$/.test(new URL(url).pathname);
}
function category(v,f){
 if(/\bpubs?\b|beer duty|draught relief/i.test(v))return 'pubs';
 if(/hospitality|restaurants?|\bbars\b|hotels?|service charges|tipping/i.test(v))return 'hospitality';
 if(/tourism|tour operator|holiday habits|maldives|outbound travel/i.test(v))return 'travel';
 if(/e-commerce|ecommerce|marketplace|online sellers|retail|online shops/i.test(v))return 'ecommerce';
 return f;
}
function parsePublisher(body,s,now=Date.now()){
 const $=load(body,{xmlMode:s.kind==='xml'}),raw=[];
 if(s.kind==='xml')$('entry,item').each((_,el)=>{
  const e=$(el);raw.push({title:e.find('title').first().text(),url:e.find('link[rel="alternate"]').first().attr('href')||e.find('link[href]').first().attr('href')||e.find('link').first().text(),dateKind:e.find('published,pubDate').length?'published':'updated',date:e.find('published').first().text()||e.find('pubDate').first().text()||e.find('updated').first().text()||e.find('dc\\:date').first().text(),updated:e.find('updated').first().text(),summary:e.find('summary,description').first().text()});
 });
 else if(s.kind==='icaew')$('.c-content-meta').each((_,el)=>{const e=$(el),a=e.find('.c-content-meta__heading a').first();raw.push({title:a.text(),url:a.attr('href'),date:e.find('.date').first().text(),summary:e.find('.c-content-meta__content').text()});});
 else if(s.kind==='acca'){
  const dated=/\\b(?:[0-3]?\\d)\\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*,?\\s+20\\d{2}(?!\\d)/i;
  $('article, .news-item, .cmp-teaser, .card, li').each((_,el)=>{
   const e=$(el),a=e.find('a[href]').first(),title=text(a.text()),href=a.attr('href');
   if(!href||title.length<18)return;
   const date=e.find('time[datetime]').first().attr('datetime')||text(e.find('time, .date, .published').first().text())||(text(e.text()).match(dated)||[])[0];
   if(date)raw.push({title,url:href,date,summary:text(e.text()).slice(0,400)});
  });
  // The current ACCA In Practice edition uses links inside dated tiles.
  const datedCard=/(?:[0-3]?\d)(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*,?\s+20\d{2}/i;
  $('a[href]').each((_,el)=>{
    const a=$(el),href=a.attr('href'),url=href&&trusted(href,s);
    if(!url||!/(?:\/technical-activities\/uk-tech\/|\/policy-and-insights\/reports\/)/i.test(new URL(url).pathname))return;
    let card=a,headline=text(a.text()),stamp='',description='';
    for(let depth=0;depth<4;depth++){
      card=card.parent();if(!card.length)break;
      const content=text(card.text());if(content.length>1200)break;
      const dt=card.find('time[datetime]').first().attr('datetime'),dateText=(content.match(datedCard)||[])[0];
      if(dt||dateText){stamp=dt||dateText;description=content.slice(0,450);break;}
    }
    if(!stamp)return;
    headline=headline.split(datedCard)[0].replace(/\bLearn more\b.*$/i,'').trim();
    if(headline.length<18||headline.length>210)return;
    raw.push({title:headline,url,date:stamp,summary:description});
  });
 }
 else if(s.kind==='bbpa'){
  // Keep supporting the older WordPress query-list layout.
  $('li.wp-block-post').each((_,el)=>{const e=$(el),a=e.find('.wp-block-post-title a').first();raw.push({title:a.text(),url:a.attr('href'),date:e.find('time').first().attr('datetime'),summary:e.find('.wp-block-post-excerpt').text()});});
  // BBPA also publishes modern article cards without the wp-block-post class.
  // Match only article links, and extract a date from the same compact card.
  const dated=/\b(?:[0-3]?\d)\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*,?\s+20\d{2}(?!\d)/i;
  // Modern BBPA listings place a date beside the headline inside an article card.
  // Read those cards directly; retain the generic scanner for other layouts.
  $('.article-card').each((_,el)=>{
   const card=$(el),link=card.find('h2 a[href], h3 a[href], h4 a[href]').first().length?card.find('h2 a[href], h3 a[href], h4 a[href]').first():card.find('a[href]').filter((_,el)=>isBBPAArticle($(el).attr('href'),s)).first();
   const title=text(link.text()),href=link.attr('href');
   const explicitDate=card.find('span, p, .date, .article-date').map((_,el)=>text($(el).text())).get().find(v=>v.length<=40&&dated.test(v));
   const date=card.find('time[datetime]').first().attr('datetime')||
    text(card.find('.article-date, time').first().text())||
    (explicitDate&&explicitDate.match(dated)?.[0])||
    (text(card.text()).match(dated)||[])[0];
   if(title&&isBBPAArticle(href,s)&&date)raw.push({title,url:href,date,summary:text(card.text()).slice(0,500)});
  });
  $('a[href]').each((_,el)=>{
   const a=$(el),href=a.attr('href')||'',url=trusted(href,s);
   if(!url||!isBBPAArticle(url,s))return;
   const title=text(a.text());
   if(title.length<12||/^(?:read more|learn more|news)$/i.test(title))return;
   let parent=a,stamp=null,summary='';
   for(let depth=0;depth<6;depth++){
    parent=parent.parent();if(!parent.length)break;
    const nearby=text(parent.text());
    if(nearby.length>1800)break;
    const articleLinks=new Set(parent.find('a[href]').map((_,el)=>$(el).attr('href')).get().filter(href=>isBBPAArticle(href,s)).map(href=>trusted(href,s)));
    if(articleLinks.size>1)break; // Never borrow a neighbouring article's date.
    const datetime=parent.find('time[datetime]').first().attr('datetime');
    const explicitDate=parent.find('span, p, .date, .article-date').map((_,el)=>text($(el).text())).get().find(v=>v.length<=40&&dated.test(v));
    const match=(explicitDate||nearby).match(dated);
    if(datetime||match){stamp=datetime||(match&&match[0]);summary=nearby.slice(0,500);break;}
   }
   if(stamp)raw.push({title,url,date:stamp,summary});
  });
 }
 const seen=new Set(),out=[];
 for(const r of raw.slice(0,100)){
  const title=text(r.title),url=r.url&&trusted(r.url,s),stamp=Date.parse(text(r.date).replace(/(\d+)(?:st|nd|rd|th)\b/gi,'$1')),updated=Date.parse(text(r.updated).replace(/(\d+)(?:st|nd|rd|th)\b/gi,'$1'));
  if(!title||!url||!Number.isFinite(stamp)||stamp>now+86400000||seen.has(url)||!KEYWORDS.test(title+' '+r.summary))continue;
  const date=new Date(stamp).toISOString().slice(0,10),updatedAt=Number.isFinite(updated)&&updated<=now+86400000?new Date(updated).toISOString().slice(0,10):date;
  if(!isRelevantArticle(title,url,updatedAt,now))continue;
  seen.add(url);out.push({title:title.slice(0,220),url,date,dateKind:r.dateKind||'published',updatedAt,source:s.name,category:category(title+' '+text(r.summary),s.category),summary:s.kind==='xml'||s.kind==='icaew'?shortSummary(r.summary,title):'',live:true});
 }
 return out.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||b.date.localeCompare(a.date)).slice(0,8);
}
async function readPublisher(s,fetcher,now){
 const urls=[s.url,...(s.fallbackUrls||[])],errors=[];
 for(const url of urls){
  try{
   const r=await fetcher(url,{headers:{Accept:s.kind==='xml'?'application/atom+xml, application/rss+xml, application/xml':'text/html','User-Agent':'AccountingUniverseNews/2.0 (+https://www.accounting-universe.co.uk)'},signal:AbortSignal.timeout(urls.length>1?7000:15000)});
   if(!r.ok)throw Error('HTTP '+r.status);
   if(r.url&&!trusted(r.url,s))throw Error('Unexpected redirect');
   const body=await r.text();if(body.length>3000000)throw Error('Response too large');
   const articles=parsePublisher(body,s,now);
   if(!articles.length)throw Error('No dated relevant articles found');
   return articles;
  }catch(e){errors.push(new URL(url).pathname+': '+e.message);}
 }
 throw Error(errors.join('; '));
}
const hasSummary=a=>typeof a.summary==='string'&&a.summary.trim().length>=35;
function savedForSource(previous,s,now){
 return (previous.articles||[]).filter(a=>{
  const age=now-Date.parse(a.retrievedAt);
  return a.source===s.name&&trusted(a.url,s)&&Number.isFinite(age)&&age>=0&&age<7*86400000&&isRelevantArticle(a.title,a.url,a.updatedAt||a.date,now)&&hasSummary(a);
 }).map(a=>({...a,live:false}));
}
async function collectNews({previous={},manualBBPA=[],fetcher=fetch,now=Date.now()}={}){
 const checkedAt=new Date(now).toISOString(),results=await Promise.allSettled(SOURCES.map(s=>readPublisher(s,fetcher,now))),articles=[],sourceStatus=[];
 const candidates=results.flatMap(r=>r.status==='fulfilled'?r.value:[]);
 await addArticleSummaries(candidates,previous,fetcher);
 SOURCES.forEach((s,i)=>{
  const r=results[i],live=r.status==='fulfilled'?r.value.filter(hasSummary):[];
  if(live.length){
   articles.push(...live.map(a=>({...a,retrievedAt:checkedAt})));
   sourceStatus.push({name:s.name,status:'ok',checkedAt,lastSuccessAt:checkedAt,count:live.length});
  }else{
   const saved=savedForSource(previous,s,now);
   // A separately verified publisher excerpt can be shown when BBPA blocks
   // automatic retrieval. Never advance its original verification date.
   if(s.name==='BBPA'){
    const manual=savedForSource({articles:manualBBPA.filter(a=>a.verificationMethod==='manual'&&isBBPAArticle(a.url,s))},s,now);
    for(const a of manual){
     const idx=saved.findIndex(x=>x.url===a.url);
     if(idx<0)saved.push(a);else if(Date.parse(a.retrievedAt)>Date.parse(saved[idx].retrievedAt))saved[idx]=a;
    }
   }
   articles.push(...saved);
   const lastSuccessAt=(previous.sourceStatus||[]).find(x=>x.name===s.name)?.lastSuccessAt||saved.filter(a=>a.verificationMethod!=='manual').map(a=>a.retrievedAt).sort().at(-1)||null;
   const error=r.status==='rejected'?r.reason.message:'No articles with verified publisher descriptions';
   const manualVerifiedAt=saved.filter(a=>a.verificationMethod==='manual').map(a=>a.retrievedAt).sort().at(-1)||null;
   sourceStatus.push({name:s.name,status:saved.length?'cached':'unavailable',checkedAt,lastSuccessAt,count:saved.length,error,...(manualVerifiedAt?{manualVerifiedAt}:{})});
   console.warn('publisher_update_failed',s.name,error);
  }
 });
 const unique=[...new Map(articles.map(a=>[a.source+'|'+a.url,a])).values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||b.date.localeCompare(a.date));
 return {version:2,articles:unique,checkedAt,sources:SOURCES.map(({name,site})=>({name,url:site})),sourceStatus,liveSources:sourceStatus.filter(s=>s.status==='ok').map(s=>s.name),note:'Official publisher headlines and links. Scheduled collection every six hours; cached articles expire after seven days and retain their actual retrieval date.'};
}
module.exports={SOURCES,parsePublisher,collectNews,shortSummary,addArticleSummaries};
