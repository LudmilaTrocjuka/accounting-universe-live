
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
const appointmentStatus = document.getElementById('appointment-date-status');
const submitBtn = form?.querySelector('button[type="submit"]');
const consultationRules = window.AUConsultation;
let sending = false;
if (form && statusEl && tsField && enquiryType && appointmentFields && preferredDate && preferredTime && appointmentStatus && submitBtn && consultationRules) {
  tsField.value = String(Date.now());
  function refreshSlots() {
    const now = new Date();
    const oldTime = preferredTime.value;
    preferredDate.min = consultationRules.londonNow(now).date;
    const error = preferredDate.value ? consultationRules.dateError(preferredDate.value, now) : '';
    const slots = consultationRules.slots(preferredDate.value, now);
    const isConsult = enquiryType.value === 'consultation';
    preferredDate.setCustomValidity(isConsult ? error : '');
    preferredTime.replaceChildren(new Option(
      !preferredDate.value ? 'Choose a date first' : slots.length ? 'Choose a start time' : 'No request times for this date', ''
    ));
    slots.forEach(slot => preferredTime.add(new Option(slot.label, slot.value)));
    if (slots.some(slot => slot.value === oldTime)) preferredTime.value = oldTime;
    preferredTime.disabled = !isConsult || slots.length === 0;
    appointmentStatus.textContent = isConsult
      ? error || (preferredDate.value && !slots.length ? 'No remaining consultation times for this date. Please select another date.' : '')
      : '';
  }
  function updateEnquiryMode() {
    const isConsult = enquiryType.value === 'consultation';
    appointmentFields.classList.toggle('hidden', !isConsult);
    preferredDate.required = isConsult;
    preferredTime.required = isConsult;
    preferredDate.disabled = !isConsult;
    if (!isConsult) {
      preferredDate.value = '';
      preferredTime.value = '';
    }
    refreshSlots();
    submitBtn.textContent = isConsult ? 'Request free consultation' : 'Send enquiry';
  }
  function showError(message) {
    statusEl.classList.remove('hidden', 'success');
    statusEl.classList.add('error');
    statusEl.textContent = message;
  }
  enquiryType.addEventListener('change', updateEnquiryMode);
  preferredDate.addEventListener('input', refreshSlots);
  preferredDate.addEventListener('change', refreshSlots);
  document.querySelectorAll('a[data-enquiry="consultation"]').forEach(link => link.addEventListener('click', () => {
    enquiryType.value = 'consultation';
    updateEnquiryMode();
  }));
  updateEnquiryMode();
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    const isConsult = enquiryType.value === 'consultation';
    if (isConsult) {
      const error = consultationRules.appointmentError(preferredDate.value, preferredTime.value);
      refreshSlots();
      if (error) { showError(error); return; }
    }
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form).entries());
    const payload = {
      name: values.name, email: values.email, company: values.company,
      message: values.message, enquiry_type: values.enquiry_type,
      website: values.website, ts: values.ts
    };
    if (isConsult) {
      payload.preferred_date = values.preferred_date;
      payload.preferred_time = values.preferred_time;
    }
    sending = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    statusEl.classList.remove('hidden', 'error', 'success');
    statusEl.textContent = 'Sending…';
    try {
      const response = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        showError(response.status === 400 || response.status === 429
          ? json.error || 'Please check your details and try again.'
          : 'Unable to send. Please try again or email us directly.');
        return;
      }
      statusEl.classList.add('success');
      statusEl.textContent = isConsult
        ? 'Request received. We will confirm the appointment by email; the time is not yet reserved.'
        : 'Thank you. Your enquiry has been sent.';
      form.reset();
      updateEnquiryMode();
    } catch (err) {
      showError('Unable to send. Please try again or email us directly.');
    } finally {
      sending = false;
      submitBtn.disabled = false;
      submitBtn.textContent = enquiryType.value === 'consultation' ? 'Request free consultation' : 'Send enquiry';
      tsField.value = String(Date.now());
    }
  });
}
else if (form && statusEl && submitBtn) {
  // Do not fall back to a browser GET or lose enquiry data if the rules fail to load.
  form.addEventListener('submit', e => {
    e.preventDefault();
    statusEl.classList.remove('hidden');
    statusEl.classList.add('error');
    statusEl.textContent = 'The form could not load. Please reload or email us directly.';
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
    starter: { title: 'Starter — from £195/month + VAT', reason: 'For straightforward records and up to 50 transactions per month. We will confirm your software, account count and any extra services when we quote.' },
    standard: { title: 'Standard — from £395/month + VAT', reason: 'For growing businesses, 51–200 monthly transactions, or businesses requiring regular VAT and management reporting subject to agreed scope.' },
    premium: { title: 'Premium — from £695/month + VAT', reason: 'For more than 200 transactions or specialist, multi-currency or management-accounting requirements. The volume, services and final monthly fee are agreed individually.' }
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
  // Reviewed stories stay visible even when a publisher feed is unavailable.
  const highlights = [
  {
    "source": "BBPA",
    "category": "pubs",
    "date": "2026-12-18",
    "title": "BBPA forecasts nearly £100m in Christmas Eve beer sales",
    "summary": "UK pubs could serve nearly 19 million pints on Christmas Eve. The BBPA estimates that the average pub makes just 12p profit on a £5 pint.",
    "url": "https://www.beerandpub.com/news-insights-research/news/pubs-are-set-to-make-almost-100-million-in-beer-sales-as-customers-gather-at-their-local-this-christmas-eve/",
    "dateKind": "checked",
    "pinned": true
  },
  {
    "source": "ICAEW",
    "category": "uk-business",
    "date": "2026-12-16",
    "title": "Tax news in brief: Christmas helpline hours",
    "summary": "ICAEW sets out when businesses can reach HMRC over Christmas and New Year so they can plan calls ahead of filing deadlines.",
    "url": "https://www.icaew.com/insights/tax-news/2026/dec-2026/tax-news-in-brief-16-december-2026"
  },
  {
    "source": "UKHospitality",
    "category": "hospitality",
    "date": "2026-12-15",
    "title": "Scottish hospitality venues face a £12m business rates rise",
    "summary": "UKHospitality Scotland estimates that more than 1,400 venues face higher bills as the £100,000 rateable value cap on relief stays in place.",
    "url": "https://www.ukhospitality.org.uk/1400-scottish-hospitality-businesses-hit-with-12m-rates-hike/"
  },
  {
    "source": "HMRC",
    "category": "uk-business",
    "date": "2026-12-15",
    "title": "VAT reverse charge on services bought from abroad",
    "summary": "HMRC outlines proposed changes to the VAT reverse charge for businesses buying overseas services, due from 1 April 2027 subject to parliamentary approval.",
    "url": "https://www.gov.uk/government/publications/revenue-and-customs-brief-17-2026-vat-reverse-charge-on-services-received-from-abroad"
  },
  {
    "source": "ABTA",
    "category": "travel",
    "date": "2026-12-18",
    "title": "ABTA expects 5.5 million people to travel abroad over Christmas and New Year",
    "summary": "ABTA expects departures to peak on 18 and 21 December during the holiday period running from 18 December to 4 January.",
    "url": "https://www.abta.com/news/abta-estimates-five-and-half-million-head-abroad-great-christmas-and-new-year-getaway"
  },
  {
    "source": "Companies House",
    "category": "uk-business",
    "date": "2026-12-10",
    "title": "Filing your company accounts",
    "summary": "Companies House explains how to prepare and file annual accounts and what directors need to check before submission.",
    "url": "https://www.gov.uk/government/publications/filing-your-companies-house-accounts",
    "dateKind": "updated"
  },
  {
    "source": "ACCA",
    "category": "uk-business",
    "date": "2026-11-26",
    "title": "Preparing payroll for mandatory reporting of benefits in kind",
    "summary": "ACCA explains what employers and payroll teams should review before real-time reporting of benefits in kind begins in April 2027.",
    "url": "https://www.accaglobal.com/gb/en/technical-activities/uk-tech/in-practice-ezine-archive/In-Practice-archive-2026/November-December/Preparation-mandatory-reporting-benefits-in-kind.html"
  },
  {
    "source": "HMRC",
    "date": "2026-12-17",
    "dateKind": "updated",
    "category": "hospitality",
    "url": "https://www.gov.uk/guidance/hotels-holiday-accommodation-and-vat-notice-7093",
    "title": "Hotel VAT: new examples for long stays",
    "summary": "HMRC has added worked examples to section 8 of VAT Notice 709/3. Hotels can use them to check how they calculate the reduced taxable value for qualifying long stays."
  }
];
  function withHighlights(feed) {
    const today = new Date().toISOString().slice(0, 10);
    const picks = highlights.filter(item => {
      if (item.source === 'BBPA') return today <= '2026-12-24';
      return Date.parse(today) - Date.parse(item.date) < 45 * 86400000;
    });
    const selected = new Map(picks.map(item=>[item.url,item]));
    for (const item of feed) {
      const date = item.updatedAt || item.date;
      if (!date || date > today || Date.parse(today)-Date.parse(date)>=45*86400000 || !item.summary || item.summary.trim().length<35) continue;
      const prior=selected.get(item.url);
      if(!prior || date>(prior.updatedAt||prior.date))selected.set(item.url,item);
    }
    return [...selected.values()];
  }
  function show(){
    const matching=articles.filter(a=>filter==='all'||a.category===filter||
      (filter==='hospitality' && a.source==='BBPA'))
      .sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned)) ||
        (b.updatedAt||b.date||'').localeCompare(a.updatedAt||a.date||'') ||
        (b.date||'').localeCompare(a.date||'') || a.source.localeCompare(b.source));
    // Keep only the latest matching article from each publisher.
    const seenSources=new Set();
    const latestBySource=matching.filter(item=>{
      if(seenSources.has(item.source))return false;
      seenSources.add(item.source);
      return true;
    });
    const ordered=[...latestBySource,...matching.filter(item=>!latestBySource.includes(item)&&item.live!==false)];
    const selected=ordered.slice(0,limit===7?latestBySource.length:latestBySource.length+limit-7);
    grid.replaceChildren();
    status.textContent=selected.length?'Latest publisher updates · Publication and update dates are shown on each article.':'No matching articles available. Please see the original publishers below.';
    selected.forEach(item=>{
      let url;try{url=new URL(item.url);if(url.protocol!=='https:')return;}catch{return;}
      if(!item.summary||item.summary.trim().length<35)return;
      const card=document.createElement('article');card.className='insights-card insights-visual-card';
      const sourceKeys={'HMRC':'hmrc','Companies House':'companies-house','ACCA':'acca','ICAEW':'icaew','UKHospitality':'ukhospitality','BBPA':'bbpa','ABTA':'abta'};
      card.dataset.source=sourceKeys[item.source]||'other';
      const source=document.createElement('div');source.className='insights-publisher';source.textContent=item.via ? item.source+' via '+item.via : item.source;
      const visual=document.createElement('div');visual.className='insights-visual';
      const photo=document.createElement('img');photo.alt='';photo.loading='lazy';photo.decoding='async';photo.width=640;photo.height=240;
      const topic=(item.title||'').toLowerCase();
      // Licensed stock photographs, selected by article subject, not publisher category.
      const stock=id=>'https://images.pexels.com/photos/'+id+'/pexels-photo-'+id+'.jpeg?auto=compress&cs=tinysrgb&w=800';
      const themes=[
        [/identity|verification|passport/,[20805604]],
        [/self assessment|tax return/,[6694492,8962449]],
        [/tax news|tax update|tax complexity/,[33175669,8296948]],
        [/adviser|advisor|agent registration|acsp/,[7433848,6964119,7734579]],
        [/budget|business rates|hospitality|restaurant/,['/images/restaurant-bright.jpg']],
        [/airline|airways|flight|travel|tourism/,['/images/travel-bright.jpg']],
        [/pub|beer/,['/images/pub-bar-taps.jpg']],
        [/payroll|wage|employment|staff/,[8297220,4476378]],
        [/vat|tax|duty/,[8962448,8297030,33175651]],
        [/cash flow|forecast|lease|accounting/,['/images/cashflow-forecast.jpg',6962993]]
      ];
      const pool=(themes.find(t=>t[0].test(topic))||[null,[7734579,8439657,33175651]])[1];
      const used=new Set([...grid.querySelectorAll('.insights-visual img')].map(img=>img.getAttribute('src')));
      const chosen=pool.map(p=>typeof p==='number'?stock(p):p).find(p=>!used.has(p));
      if(chosen)photo.src=chosen;else visual.hidden=true;
      photo.alt='Thematic stock photograph illustrating '+item.title;
      photo.addEventListener('error',()=>{visual.hidden=true;},{once:true});visual.append(photo);
      const illustration=document.createElement('span');illustration.className='insights-illustration-label';illustration.textContent='Topic illustration';visual.append(illustration);
      card.append(source,visual);
      const meta=document.createElement('div');meta.className='insights-meta';
      meta.textContent=(item.dateKind==='checked'?'Checked ':item.dateKind==='updated'?'Updated ':'Published ')+day(item.date+'T12:00:00Z')+' · '+(labels[item.category]||'UK business');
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
    if(more)more.hidden=ordered.length<=selected.length;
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
      const data=await response.json();articles=withHighlights(Array.isArray(data.articles)?data.articles:[]);show();
      if(lastChecked){
        const checked=new Date(data.checkedAt),sources=Array.isArray(data.sourceStatus)?data.sourceStatus:[];
        const clock=Number.isFinite(checked.getTime())?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Europe/London'}).format(checked):'unavailable';
        const ok=sources.filter(s=>s.status==='ok').length;
        const missing=sources.filter(s=>s.status!=='ok').map(s=>s.name+' ('+(s.name==='BBPA'&&articles.some(a=>a.pinned)?'manually verified article':s.status==='cached'?'saved articles':s.status==='empty'?'no eligible articles':'unavailable')+')');
        lastChecked.textContent='Automatic feed check: '+clock+' (UK time). Live feeds: '+ok+'/'+sources.length+'. Live results cached for up to 1 hour.'+(missing.length?' Feed fallback: '+missing.join(', ')+'.':'');
      }
    }catch(_){
      // Static verified publisher links remain available if live API is down.
      if (!articles.length || articles.every(item=>highlights.includes(item))) {
        try {
          const backup=await fetch('/data/news.json',{headers:{Accept:'application/json'},cache:'no-store'});
          if (!backup.ok) throw Error('backup unavailable');
          const saved=await backup.json();
          articles=withHighlights(Array.isArray(saved.articles)?saved.articles:[]);
          show();
        } catch (_) {}
      }
      status.textContent=articles.length?'Showing saved articles; live updates are temporarily unavailable.':'News updates are temporarily unavailable. View the official sources below.';
      if(lastChecked)lastChecked.textContent='Latest live publisher check could not be completed; no new verification time is claimed.';
    }
    finally{busy=false;}
  }
  articles = withHighlights([]);
  if (articles.length) show();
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

