const {load}=require('cheerio');
const {isEligibleOrganicNews}=require('./public-content-policy.cjs');
const SOURCES=[
 {name:'HMRC',category:'uk-business',host:'www.gov.uk',kind:'xml',site:'https://www.gov.uk/government/organisations/hm-revenue-customs',url:'https://www.gov.uk/government/organisations/hm-revenue-customs.atom'},
 {name:'Companies House',category:'uk-business',host:'www.gov.uk',kind:'xml',site:'https://www.gov.uk/government/organisations/companies-house',url:'https://www.gov.uk/government/organisations/companies-house.atom'},
 {name:'ACCA',category:'uk-business',host:'www.accaglobal.com',kind:'acca',site:'https://www.accaglobal.com/gb/en/campaigns/in-practice.html',url:'https://www.accaglobal.com/gb/en/campaigns/in-practice.html'},
 {name:'ICAEW',category:'uk-business',host:'www.icaew.com',kind:'icaew',site:'https://www.icaew.com/insights/tax-news',url:'https://www.icaew.com/insights/tax-news'},
 {name:'UKHospitality',category:'hospitality',host:'www.ukhospitality.org.uk',kind:'xml',site:'https://www.ukhospitality.org.uk/news/',url:'https://www.ukhospitality.org.uk/feed/'},
 {name:'BBPA',category:'pubs',host:'www.beerandpub.com',kind:'bbpa',site:'https://www.beerandpub.com/news-research/news/',url:'https://www.beerandpub.com/news-research/news/'},
 {name:'ABTA',category:'travel',host:'www.abta.com',kind:'xml',site:'https://www.abta.com/news',url:'https://www.abta.com/rss'}
];
const KEYWORDS=/tax|vat|rates|hmrc|mtd|payroll|pay[e]?|national insurance|wage|employment|staff|tips|tipping|duty|duties|regulat|commission|financ|account|bookkeeping|report|tour operator|margin scheme|company|companies|cost|customs|business|budget|digital|marketplace|pension|travel|tourism|holiday|hospitality|pubs|beer|reform|investment|refinanc|lender|funding|borrow/i;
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

function isRelevantArticle(article, now, rawSummary='') {
 const {title,url,date,updatedAt}=article;
 if (!isEligibleOrganicNews(article,rawSummary)) return false;
 // The publisher's duplicate stock-control page contains an unrelated January marketing article.
 if (/^https:\/\/(?:www\.)?ukhospitality\.org\.uk\/the-hidden-cost-of-poor-stock-control-2\/?(?:[?#]|$)/i.test(url)) return false;
 const age = now - Date.parse(updatedAt||date);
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
 const paragraphs=$('.field--name-field-para-text p, .field--name-body p').map((_,p)=>text($(p).text())).get();
 let clean=text(paragraphs.length?paragraphs.join(' '):$.root().text());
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
async function addArticleSummaries(articles,previous,fetcher,rejected=new Set()){
 const saved=new Map((previous.articles||[]).map(a=>[a.url,a]));
 // Fetch article descriptions only for cards that can appear in the source/category views.
 const visible=articles;
 await Promise.allSettled(visible.map(async article=>{
  const prior=saved.get(article.url);
  if(article.summary&&(article.summary.length>=100||article.source==='ABTA'))return;
  if(prior?.summary&&prior.updatedAt===article.updatedAt&&prior.summary.length>= (article.summary||'').length){article.summary=prior.summary;return;}
  const source=SOURCES.find(s=>s.name===article.source);
  if(!source||!trusted(article.url,source))return;
  try{
   const response=await fetcher(article.url,{headers:{Accept:'text/html'},signal:AbortSignal.timeout(6000)});
   if(!response.ok||(response.url&&!trusted(response.url,source)))return;
   const body=await response.text();if(body.length>3000000)return;
   const $=load(body);
   const candidates=[$('.field--name-body p, .field-name-body p, article p, main .text-formatted p').filter((_,el)=>text($(el).text()).length>=45).slice(0,3).map((_,el)=>text($(el).text())).get().join(' '),$('meta[name="description"]').attr('content'),$('meta[property="og:description"]').attr('content'),$('.gem-c-lead-paragraph').first().text()];
   // Review the publisher extracts before shortening them; truncation must not
   // hide an explicit offer outside catalogue or a historical exclusion.
   if(!isEligibleOrganicNews(article,candidates)){rejected.add(article.url);return;}
   article.summary=candidates.map(v=>shortSummary(v,article.title)).filter(Boolean).sort((a,b)=>b.length-a.length)[0]||article.summary||'';
  }catch{/* Missing summaries do not prevent publishing verified headlines. */}
 }));
 return articles;
}
function trusted(value,s){try{const u=new URL(value,s.site);return u.protocol==='https:'&&u.hostname.replace(/^www\./,'')===s.host.replace(/^www\./,'')?u.href:null;}catch{return null;}}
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
   const card=$(el),link=card.find('a[href]').first();
   const title=text(link.text()),href=link.attr('href');
   const date=card.find('time[datetime]').first().attr('datetime')||
    text(card.find('.article-date, time').first().text())||
    (text(card.text()).match(dated)||[])[0];
   if(title&&href&&date)raw.push({title,url:href,date,summary:text(card.text()).slice(0,500)});
  });
  $('a[href]').each((_,el)=>{
   const a=$(el),href=a.attr('href')||'',url=trusted(href,s);
   if(!url||!/(?:\/news-insights-research\/news\/|\/news-research\/)[^/?#]+\/?(?:[?#].*)?$/.test(url))return;
   const title=text(a.text());
   if(title.length<12||/^(?:read more|learn more|news)$/i.test(title))return;
   let parent=a,stamp=null,summary='';
   for(let depth=0;depth<6;depth++){
    parent=parent.parent();if(!parent.length)break;
    const nearby=text(parent.text());
    if(nearby.length>1800)break;
    const datetime=parent.find('time[datetime]').first().attr('datetime');
    const match=nearby.match(dated);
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
  const article={title,url,date,dateKind:r.dateKind||'published',updatedAt,source:s.name,category:s.name==='ABTA'?'travel':category(title+' '+text(r.summary),s.category),summary:s.kind==='xml'||s.kind==='icaew'?shortSummary(r.summary,title):'',live:true};
  if(!isRelevantArticle(article,now,r.summary))continue;
  seen.add(url);out.push({...article,title:title.slice(0,220)});
 }
 return out.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||b.date.localeCompare(a.date)).slice(0,8);
}
async function readPublisher(s,fetcher,now){
 const r=await fetcher(s.url,{headers:{Accept:s.kind==='xml'?'application/atom+xml, application/rss+xml, application/xml':'text/html','User-Agent':'AccountingUniverseNews/2.0 (+https://www.accounting-universe.co.uk)'},signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 if(r.url&&!trusted(r.url,s))throw Error('Unexpected redirect');
 const body=await r.text();if(body.length>3000000)throw Error('Response too large');
 const articles=parsePublisher(body,s,now);if(!articles.length)throw Error('No dated relevant articles found');return articles;
}
// A restored publisher article may no longer fit in the eight-card listing.
// Keep its original publication/update date and recheck the original URL;
// normal maximum age and cache-retention rules still apply. The registry is
// explicit and is preserved on refresh, not a way to pin arbitrary old news.
function articleIdentity(value){
 try{const u=new URL(value);return u.hostname.replace(/^www\./,'').toLowerCase()+u.pathname.replace(/\/+$/,'').toLowerCase();}catch{return '';}
}
async function recheckRestoredArticles(previous,articles,fetcher,now,checkedAt){
 const identities=new Set((previous.restoredArticleUrls||[]).map(articleIdentity).filter(Boolean));
 const present=new Set(articles.map(a=>articleIdentity(a.url)));
 const candidates=(previous.articles||[]).filter(a=>identities.has(articleIdentity(a.url))&&!present.has(articleIdentity(a.url)));
 const results=await Promise.allSettled(candidates.map(async a=>{
  const source=SOURCES.find(s=>s.name===a.source);
  if(!source||!trusted(a.url,source)||!isRelevantArticle(a,now))return null;
  try{
   const r=await fetcher(a.url,{headers:{Accept:'text/html'},signal:AbortSignal.timeout(6000)});
   if(!r.ok||!r.url||!trusted(r.url,source)||articleIdentity(r.url)!==articleIdentity(a.url))throw Error('Publisher article unavailable');
   const body=await r.text();if(body.length>3000000)throw Error('Response too large');
   const $=load(body);
   if(!$('h1').first().text().trim()&&!$('title').text().trim())throw Error('Article title missing');
   if(!isEligibleOrganicNews(a,[$('h1').first().text(),$('meta[name="description"]').attr('content')]))return null;
   return {...a,live:true,retrievedAt:checkedAt};
  }catch{
   const age=now-Date.parse(a.retrievedAt);
   return Number.isFinite(age)&&age>=0&&age<(source.name==='BBPA'?30:7)*86400000?{...a,live:false}:null;
  }
 }));
 return results.filter(r=>r.status==='fulfilled'&&r.value).map(r=>r.value);
}
async function collectNews({previous={},fetcher=fetch,now=Date.now()}={}){
 const restored=new Set((previous.restoredArticleUrls||[]).map(articleIdentity).filter(Boolean));
 const checkedAt=new Date(now).toISOString(),restoredPromise=recheckRestoredArticles(previous,[],fetcher,now,checkedAt),results=await Promise.allSettled(SOURCES.map(s=>readPublisher(s,fetcher,now))),articles=[],sourceStatus=[];
 SOURCES.forEach((s,i)=>{
  const r=results[i];
  if(r.status==='fulfilled'){
   articles.push(...r.value.map(a=>({...a,retrievedAt:checkedAt})));
   sourceStatus.push({name:s.name,status:'ok',checkedAt,lastSuccessAt:checkedAt,count:r.value.length});
  }else{
   const priorSuccess=(previous.sourceStatus||[]).find(x=>x.name===s.name)?.lastSuccessAt;
   const retentionDays=s.name==='BBPA'?30:7;
   const saved=(previous.articles||[]).filter(a=>a.source===s.name&&trusted(a.url,s)&&a.retrievedAt&&!restored.has(articleIdentity(a.url))).map(a=>{
    const retrieved=Date.parse(a.retrievedAt), success=Date.parse(priorSuccess);
    // Older snapshots sometimes reset retrievedAt for cached articles. Never extend the cache clock.
    // Individually verified, dated BBPA articles may be saved manually when the automated publisher route is unavailable.
    // Never treat editorial verification as an automated feed success or refresh its timestamp on a failed fetch.
    const manual=Date.parse(a.manualVerifiedAt);
    const verifiedManual=s.name==='BBPA'&&a.dateKind==='published'&&Number.isFinite(manual)&&manual<=now&&retrieved===manual;
    const effective=verifiedManual||a.dateKind==="checked"?retrieved:Number.isFinite(success)?Math.min(retrieved,success):retrieved;
    return {...a,live:false,retrievedAt:Number.isFinite(effective)?new Date(effective).toISOString():null};
   }).filter(a=>(a.dateKind!=='checked'||now<Date.parse('2026-12-25'))&&a.retrievedAt&&now-Date.parse(a.retrievedAt)>=0&&now-Date.parse(a.retrievedAt)<retentionDays*86400000&&isRelevantArticle(a,now));articles.push(...saved);
   const lastSuccessAt=priorSuccess||saved[0]?.retrievedAt||null;
   const manualVerifiedAt=saved.filter(a=>a.manualVerifiedAt).map(a=>a.manualVerifiedAt).sort().at(-1);
   sourceStatus.push({name:s.name,status:saved.length?'cached':'unavailable',checkedAt,lastSuccessAt,count:saved.length,...(manualVerifiedAt?{manualVerifiedAt}: {})});
   console.warn('publisher_update_failed',s.name,r.reason.message);
  }
 });
 const present=new Set(articles.map(a=>articleIdentity(a.url)));
 articles.push(...(await restoredPromise).filter(a=>!present.has(articleIdentity(a.url))));
 const unique=[...new Map(articles.map(a=>[articleIdentity(a.url),a])).values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||b.date.localeCompare(a.date));
 const rejected=new Set();
 await addArticleSummaries(unique,previous,fetcher,rejected);
 // Do not display a headline without a substantive publisher description.
 const described=unique.filter(a=>typeof a.summary==='string'&&a.summary.trim().length>=35&&!rejected.has(a.url)&&isEligibleOrganicNews(a)).map(a=>restored.has(articleIdentity(a.url))?{...a,restored:true}:a);
 for(const source of sourceStatus){
  source.count=described.filter(a=>a.source===source.name).length;
  if(!source.count&&source.status==='ok')source.status='empty';
  if(!source.count&&source.status==='cached')source.status='unavailable';
  if(source.count&&source.status==='unavailable')source.status='cached';
 }
 return {version:2,articles:described,...(restored.size?{restoredArticleUrls:previous.restoredArticleUrls}:{}),checkedAt,sources:SOURCES.map(({name,site})=>({name,url:site})),sourceStatus,liveSources:sourceStatus.filter(s=>s.status==='ok').map(s=>s.name),note:'Official publisher headlines and links. Hourly request cache; scheduled collection every six hours. Cached articles expire after seven days (BBPA: 30 days), subject to the 45-day article age limit; saved articles retain their actual retrieval date. Individually verified BBPA articles may be shown as cached during an automated outage; manual verification is not an automated feed success.'};
}
module.exports={SOURCES,parsePublisher,collectNews,shortSummary,addArticleSummaries};

