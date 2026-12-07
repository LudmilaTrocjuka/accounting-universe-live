
// Mobile nav
const toggle = document.querySelector('.nav-toggle');
const menu = document.querySelector('#menu');
if (toggle && menu) {
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    menu.classList.toggle('open');
  });
}

// Cookie banner
const banner = document.getElementById('cookie-banner');
const acceptBtn = document.getElementById('accept-cookies');
const rejectBtn = document.getElementById('reject-cookies');
const COOKIE_KEY = 'cookie-consent';
function hideBanner() { if (banner) banner.classList.add('hidden'); }
try {
  const saved = localStorage.getItem(COOKIE_KEY);
  if (saved) hideBanner();
  if (acceptBtn) acceptBtn.addEventListener('click', () => {
    localStorage.setItem(COOKIE_KEY, 'accepted'); hideBanner();
  });
  if (rejectBtn) rejectBtn.addEventListener('click', () => {
    localStorage.setItem(COOKIE_KEY, 'rejected'); hideBanner();
  });
} catch (e) {}

// Unified general enquiry and free consultation request form.
const form = document.getElementById('contact-form');
const statusEl = document.getElementById('form-status');
const tsField = document.getElementById('ts');
const enquiryType = document.getElementById('enquiry-type');
const appointmentFields = document.getElementById('appointment-fields');
const preferredDate = document.getElementById('preferred-date');
const preferredTime = document.getElementById('preferred-time');
const submitBtn = form?.querySelector('button[type="submit"]');
let sending = false;
if (form && statusEl && tsField && enquiryType && appointmentFields && preferredDate && preferredTime && submitBtn) {
  const ukParts = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const valueFor = key => ukParts.find(p=>p.type===key)?.value;
  preferredDate.min = [valueFor('year'),valueFor('month'),valueFor('day')].join('-');
  tsField.value = String(Date.now());
  function updateEnquiryMode() {
    const isConsult = enquiryType.value === 'consultation';
    appointmentFields.classList.toggle('hidden',!isConsult);
    preferredDate.required = isConsult;
    preferredTime.required = isConsult;
    submitBtn.textContent = isConsult ? 'Request free consultation' : 'Send enquiry';
  }
  enquiryType.addEventListener('change',updateEnquiryMode);
  document.querySelectorAll('a[data-enquiry="consultation"]').forEach(link=>link.addEventListener('click',()=>{
    enquiryType.value='consultation';
    updateEnquiryMode();
  }));
  updateEnquiryMode();
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(sending || !form.reportValidity())return;
    const values=Object.fromEntries(new FormData(form).entries());
    const isConsult=values.enquiry_type==='consultation';
    if(isConsult){
      const date=new Date(values.preferred_date+'T12:00:00');
      if(!Number.isFinite(date.getTime()) || [0,6].includes(date.getDay()) || values.preferred_date<preferredDate.min){
        statusEl.classList.remove('hidden','success');
        statusEl.classList.add('error');
        statusEl.textContent='Please select a future weekday.';
        return;
      }
    }
    const message=(isConsult ? 'FREE INITIAL 30-MINUTE CONSULTATION REQUEST (NOT A CONFIRMED BOOKING)\nPreferred date: '+values.preferred_date+'\nPreferred start time: '+values.preferred_time+' UK time\n\n' : 'GENERAL ENQUIRY\n\n')+values.message;
    sending=true;
    submitBtn.disabled=true;
    submitBtn.textContent='Sending…';
    statusEl.classList.remove('hidden','error','success');
    statusEl.textContent='Sending…';
    try{
      const response=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:values.name,email:values.email,company:values.company,message,website:values.website,ts:values.ts})});
      const json=await response.json();
      if(!response.ok || !json.ok)throw new Error(json.error||'Send failed');
      statusEl.classList.add('success');
      statusEl.textContent=isConsult ? 'Request received. We will confirm the appointment by email; the time is not yet reserved.' : 'Thank you. Your enquiry has been sent.';
      form.reset();
      updateEnquiryMode();
    }catch(err){
      statusEl.classList.add('error');
      statusEl.textContent='Unable to send. Please try again or email us directly.';
    }finally{
      sending=false;
      submitBtn.disabled=false;
      submitBtn.textContent=enquiryType.value==='consultation' ? 'Request free consultation' : 'Send enquiry';
      tsField.value=String(Date.now());
    }
  });
}

// Interactive package finder: gives a non-binding starting-point recommendation.
const finder = document.getElementById('package-finder');
if (finder) {
  const industry = document.getElementById('finder-industry');
  const transactions = document.getElementById('finder-transactions');
  const needs = document.getElementById('finder-needs');
  const check = document.getElementById('finder-check');
  const validation = document.getElementById('finder-validation');
  const result = document.getElementById('finder-result');
  const tierLabel = document.getElementById('finder-tier');
  const reasonLabel = document.getElementById('finder-reason');
  const enquire = document.getElementById('finder-enquire');
  let currentTier = null;
  const options = {
    starter: { title: 'Starter — from £125/month + VAT', reason: 'For straightforward records and up to 50 transactions per month. We will confirm your software, account count and any extra services when we quote.' },
    standard: { title: 'Standard — from £245/month + VAT', reason: 'For growing businesses, 51–200 monthly transactions, or businesses requiring regular VAT and management reporting subject to agreed scope.' },
    premium: { title: 'Premium — from £445/month + VAT', reason: 'For more than 200 transactions or specialist, multi-currency or management-accounting requirements. The volume, services and final monthly fee are agreed individually.' }
  };
  check.addEventListener('click', () => {
    const missing = [industry, transactions, needs].find(field => !field.value);
    if (missing) {
      validation.classList.remove('hidden');
      result.classList.add('hidden');
      missing.focus();
      return;
    }
    validation.classList.add('hidden');
    let choice = transactions.value === 'large' ? 'premium' : transactions.value === 'medium' ? 'standard' : 'starter';
    if (needs.value === 'complex') choice = 'premium';
    else if (needs.value === 'vat' && choice === 'starter') choice = 'standard';
    if (industry.value === 'travel' && choice === 'starter') choice = 'standard';
    currentTier = choice;
    tierLabel.textContent = options[choice].title;
    reasonLabel.textContent = options[choice].reason;
    document.querySelectorAll('.price-card').forEach(card => card.classList.toggle('recommended', card.id === 'tier-' + choice));
    result.classList.remove('hidden');
    result.scrollIntoView({behavior:'smooth', block:'nearest'});
  });
  enquire.addEventListener('click', () => {
    if (!currentTier || !form) return;
    const msg = form.querySelector('textarea[name="message"]');
    if (msg && !msg.value.trim()) {
      const businessType = industry.options[industry.selectedIndex].text;
      const volume = transactions.options[transactions.selectedIndex].text;
      const support = needs.options[needs.selectedIndex].text;
      msg.value = 'I would like to discuss the ' + currentTier[0].toUpperCase() + currentTier.slice(1) + ' package. Business: ' + businessType + '. Monthly transactions: ' + volume + '. Required support: ' + support + '. Please contact me to agree an appropriate service and quotation.';
    }
  });
}

// Package CTAs fill the contact enquiry without changing any client's existing message.
document.querySelectorAll('a[data-package]').forEach(link => {
  link.addEventListener('click', () => {
    if (!form) return;
    const tier = link.getAttribute('data-package');
    const message = form.querySelector('textarea[name="message"]');
    if (enquiryType) {
      enquiryType.value = 'general';
      enquiryType.dispatchEvent(new Event('change'));
    }
    if (message && !message.value.trim()) {
      message.value = 'I would like to discuss the ' + tier + ' package and request a tailored quotation for my business.';
    }
  });
});

// Keep the copyright year current.
const copyrightYear = document.getElementById('copyright-year');
if (copyrightYear) copyrightYear.textContent = String(new Date().getFullYear());



// Official publisher headlines; no generated tax advice is automatically published.
(() => {
  const grid=document.getElementById('insights-grid'),status=document.getElementById('insights-status'),lastChecked=document.getElementById('insights-last-checked');
  const buttons=[...document.querySelectorAll('[data-news-filter]')],more=document.getElementById('insights-more');
  if(!grid||!status||!buttons.length)return;
  let articles=[],filter='all',limit=7,busy=false;
  const labels={hospitality:'Hospitality',pubs:'Pubs & Bars',travel:'Travel',ecommerce:'E-commerce','uk-business':'UK Tax & Business'};
  const day=value=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/London'}).format(new Date(value));
  function show(){
    // Always rank individual articles by their actual publication/update date,
    // regardless of publisher, availability or retrieval time.
    const matching=articles.filter(a=>filter==='all'||a.category===filter)
      .sort((a,b)=>(b.updatedAt||b.date||'').localeCompare(a.updatedAt||a.date||'') ||
        (b.date||'').localeCompare(a.date||'') || a.source.localeCompare(b.source));
    // Keep only the latest matching article from each publisher.
    const seenSources=new Set();
    const latestBySource=matching.filter(item=>{
      if(seenSources.has(item.source))return false;
      seenSources.add(item.source);
      return true;
    });
    const selected=latestBySource.slice(0,limit);
    grid.replaceChildren();
    status.textContent=selected.length?'Latest publisher updates · Publication and update dates are shown on each article.':'No matching articles available. Please see the original publishers below.';
    selected.forEach(item=>{
      let url;try{url=new URL(item.url);if(url.protocol!=='https:')return;}catch{return;}
      if(!item.summary||item.summary.trim().length<35)return;
      const card=document.createElement('article');card.className='insights-card insights-visual-card';
      const sourceKeys={'HMRC':'hmrc','Companies House':'companies-house','ACCA':'acca','ICAEW':'icaew','UKHospitality':'ukhospitality','BBPA':'bbpa','ABTA':'abta'};
      card.dataset.source=sourceKeys[item.source]||'other';
      const source=document.createElement('div');source.className='insights-publisher';source.textContent=item.source;
      const visual=document.createElement('div');visual.className='insights-visual';
      const photo=document.createElement('img');photo.alt='';photo.loading='lazy';photo.decoding='async';photo.width=640;photo.height=240;
      const topic=(item.title||'').toLowerCase();
      // Original topic-specific editorial illustrations; no third-party image rights required.
      const themes=[
        [/identity|verification|passport/,'IDENTITY CHECK','ID'],
        [/self assessment|tax return/,'SELF ASSESSMENT','FORM'],
        [/tax news|tax update|tax complexity/,'TAX NEWS','NEWS'],
        [/adviser|advisor|agent registration|acsp/,'PROFESSIONAL REGISTRATION','ADVICE'],
        [/budget|business rates|relief/,'BUSINESS RATES','CHART'],
        [/airline|airways|flight|travel|tourism/,'TRAVEL INDUSTRY','PLANE'],
        [/payroll|wage|employment|staff/,'PAYROLL','FORM'],
        [/vat|tax|duty/,'TAX GUIDANCE','FORM'],
        [/cash flow|forecast|lease|accounting/,'FINANCIAL MANAGEMENT','CHART'],
        [/pub|beer|hospitality|restaurant/,'HOSPITALITY','HOSP'],
      ];
      const theme=themes.find(t=>t[0].test(topic))||[null,item.source.toUpperCase(),'NEWS'];
      const hash=Array.from(item.url||item.title).reduce((h,c)=>(Math.imul(h,31)+c.charCodeAt(0))>>>0,0);
      const palette=['#173e58','#24594e','#34466b','#45566b','#315c70','#554a65'];
      const bg=palette[hash%palette.length];
      const icons={
        ID:'<rect x="28" y="35" width="160" height="112" rx="12"/><circle cx="70" cy="75" r="18"/><path d="M43 125 Q70 90 97 125 M110 65h57 M110 85h57 M110 105h38"/><path d="m150 137 15 15 30-35"/>',
        FORM:'<rect x="48" y="15" width="120" height="155" rx="8"/><path d="M68 45h80 M68 65h80 M68 85h80 M68 105h45 M68 125h45"/><rect x="125" y="105" width="65" height="70" rx="6"/><path d="M140 123h35 M140 142h35 M140 158h35"/>',
        NEWS:'<rect x="22" y="24" width="170" height="145" rx="6"/><path d="M42 47h130 M42 62h130 M42 130h130 M42 145h130 M110 83h62 M110 99h62 M110 115h62"/><rect x="42" y="80" width="50" height="37"/>',
        ADVICE:'<circle cx="55" cy="48" r="22"/><circle cx="157" cy="48" r="22"/><path d="M15 130v-25q40-50 80 0v25 M117 130v-25q40-50 80 0v25 M25 145h170"/><rect x="78" y="92" width="55" height="42" rx="4"/>',
        CHART:'<path d="M25 20v150h175 M45 145l40-48 38 18 58-75 M160 40h21v21"/><rect x="45" y="120" width="20" height="25"/><rect x="90" y="110" width="20" height="35"/><rect x="135" y="90" width="20" height="55"/>',
        PLANE:'<path d="m15 90 75-15 35-60 18 4-15 58 65 30-4 13-65-13-25 55-14-4 7-56-70 2z"/><path d="M20 175h180"/>',
        HOSP:'<path d="M25 25v55q0 20 25 20t25-20V25 M50 25v145 M155 25q-35 45-35 80h35v65 M155 25v80"/><circle cx="105" cy="95" r="70" opacity=".3"/>'
      };
      const xml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
      const words=String(item.title||'').split(/\s+/);const rows=[];let line='';for(const w of words){if(line.length+w.length>37&&line){rows.push(line);line=w;}else line+=(line?' ':'')+w;}if(line)rows.push(line);
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="240" viewBox="0 0 640 240"><rect width="640" height="240" fill="'+bg+'"/><circle cx="'+(510+hash%80)+'" cy="120" r="150" fill="#ffffff" opacity=".07"/><g transform="translate(420 32) scale(.9)" fill="none" stroke="#e5c58b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'+icons[theme[2]]+'</g><text x="24" y="35" font-family="Arial,sans-serif" font-size="13" letter-spacing="1.5" fill="#e5c58b">'+xml(theme[1])+'</text>'+rows.slice(0,5).map((v,i)=>'<text x="24" y="'+(72+i*29)+'" font-family="Arial,sans-serif" font-size="22" font-weight="600" fill="white">'+xml(v)+'</text>').join('')+'<text x="24" y="222" font-family="Arial,sans-serif" font-size="12" fill="#ffffff">'+xml(item.source)+' · AU Industry Insights</text></svg>';
      photo.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
      photo.alt='Original topic illustration: '+item.title;
      photo.addEventListener('error',()=>{visual.hidden=true;},{once:true});visual.append(photo);
      const illustration=document.createElement('span');illustration.className='insights-illustration-label';illustration.textContent='Topic illustration';visual.append(illustration);
      card.append(source,visual);
      const meta=document.createElement('div');meta.className='insights-meta';
      meta.textContent=(item.dateKind==='updated'?'Updated ':'Published ')+day(item.date+'T12:00:00Z')+' · '+(labels[item.category]||'UK business');
      if(item.updatedAt&&item.updatedAt!==item.date)meta.textContent+=' · Updated '+day(item.updatedAt+'T12:00:00Z');
      const heading = document.createElement('h3');
      heading.dataset.headingStyle = 'h4';
      heading.textContent = item.title;
      const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Read full article ↗';
      card.append(meta,heading);
      if(item.summary){
        const summary=document.createElement('p');summary.className='insights-summary';
        summary.textContent=item.summary;card.append(summary);
      }
      if(item.live===false){const saved=document.createElement('p');saved.className='insights-status';saved.textContent='Saved article · Last retrieved '+(item.retrievedAt?day(item.retrievedAt):'date unavailable');card.append(saved);}
      card.append(link);grid.append(card);
    });
    if(more)more.hidden=latestBySource.length<=limit;
    // Sort official publisher shortcuts by the latest dated article each released.
    // A publisher with no new content naturally moves to the bottom.
    const sourceLinks=document.getElementById('publisher-links');
    if(sourceLinks){
      const latest=new Map();
      articles.forEach(item=>{
        const date=item.updatedAt||item.date||'';
        if(date>(latest.get(item.source)||''))latest.set(item.source,date);
      });
      [...sourceLinks.querySelectorAll('a[data-publisher]')]
        .sort((a,b)=>(latest.get(b.dataset.publisher)||'').localeCompare(latest.get(a.dataset.publisher)||'') ||
            a.dataset.publisher.localeCompare(b.dataset.publisher))
        .forEach((link,i)=>{if(i)sourceLinks.append(document.createTextNode(' · '));sourceLinks.appendChild(link);});
      // Remove old separators from the previous render to keep order stable.
      [...sourceLinks.childNodes].filter(n=>n.nodeType===3 && !n.textContent.trim().startsWith('Sources:') && !n.textContent.trim().startsWith('News is informational')).forEach(n=>n.remove());
      [...sourceLinks.querySelectorAll('a[data-publisher]')].forEach((link,i)=>{if(i)sourceLinks.insertBefore(document.createTextNode(' · '),link);});
    }
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.newsFilter;limit=7;buttons.forEach(b=>{const yes=b===button;b.classList.toggle('active',yes);b.setAttribute('aria-pressed',String(yes));});show();}));
  if(more)more.addEventListener('click',()=>{limit+=6;show();});
  async function refresh(){
    if(busy)return;busy=true;
    try{
      const response=await fetch('/api/news',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(25000)});
      if(!response.ok)throw Error('news unavailable');
      const data=await response.json();articles=Array.isArray(data.articles)?data.articles:[];show();
      if(lastChecked){
        const checked=new Date(data.checkedAt),sources=Array.isArray(data.sourceStatus)?data.sourceStatus:[];
        const clock=Number.isFinite(checked.getTime())?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Europe/London'}).format(checked):'unavailable';
        const ok=sources.filter(s=>s.status==='ok').length;
        const missing=sources.filter(s=>s.status!=='ok').map(s=>s.name+' ('+(s.status==='cached'?'saved articles':'unavailable')+')');
        lastChecked.textContent='Publisher check: '+clock+' (UK time). Updated '+ok+'/'+sources.length+' sources. Scheduled collection every 6 hours; live results cached for up to 1 hour.'+(missing.length?' Needs attention: '+missing.join(', ')+'.':'');
      }
    }catch(_){
      // Static verified publisher links remain available if live API is down.
      if (!articles.length) {
        try {
          const backup=await fetch('/data/news.json',{headers:{Accept:'application/json'},cache:'no-store'});
          if (!backup.ok) throw Error('backup unavailable');
          const saved=await backup.json();
          articles=Array.isArray(saved.articles)?saved.articles:[];
          show();
        } catch (_) {}
      }
      status.textContent=articles.length?'Showing saved original publisher links; live updates are temporarily unavailable.':'News updates are temporarily unavailable. View the official sources below.';
      if(lastChecked)lastChecked.textContent='Latest live publisher check could not be completed; no new verification time is claimed.';
    }
    finally{busy=false;}
  }
  refresh();
  setInterval(()=>{if(!document.hidden)refresh();},15*60*1000);
})();


// Update Ludmila's completed UK accounting experience automatically each 1 November.
(() => {
  const el = document.getElementById('ludmila-uk-experience');
  if (!el) return;
  const today = new Date();
  // UK accounting career began 1 November 2009; on 1 November 2026 it reaches 17 years.
  const completedYears = today.getUTCFullYear() - 2009 - (today.getUTCMonth() < 10 ? 1 : 0);
  el.textContent = completedYears >= 17 ? `${completedYears} years` : 'nearly 17 years';
})();

