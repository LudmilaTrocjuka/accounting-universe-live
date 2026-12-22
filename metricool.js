// Analytics consent for Accounting Universe. Legacy filename retained for existing HTML URLs.
// No Metricool code or requests. Google Analytics loads only after fresh, explicit consent.
(() => {
  'use strict';
  const id = 'G-KG7PLE6BE6';
  const key = 'au-analytics-consent-v2';
  const trackerId = 'au-ga4-tracker';
  let started = false;
  window['ga-disable-' + id] = true;

  function choice() {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }
  function cleanUrl(value) {
    try { const u = new URL(value); return u.origin + u.pathname; } catch (_) { return ''; }
  }
  function track() {
    if (choice() !== 'accepted') return;
    window['ga-disable-' + id] = false;
    if (started || document.getElementById(trackerId)) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: cleanUrl(location.href),
      page_referrer: cleanUrl(document.referrer)
    });
    const script = document.createElement('script');
    script.id = trackerId;
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    script.onerror = () => { started = false; script.remove(); };
    document.head.appendChild(script);
  }
  function stop() {
    window['ga-disable-' + id] = true;
    if (started && typeof window.gtag === 'function') window.gtag('consent', 'update', {
      analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    for (const item of document.cookie.split(';')) {
      const name = item.split('=')[0].trim();
      if (name === '_ga' || name.startsWith('_ga_')) {
        for (const domain of ['', '; domain=' + location.hostname, '; domain=.accounting-universe.co.uk']) {
          document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax' + domain;
        }
      }
    }
  }
  function setChoice(value) {
    try { localStorage.setItem(key, value); } catch (_) { return; }
    const banner = document.getElementById('cookie-banner');
    if (banner) banner.classList.add('hidden');
    if (value === 'accepted') {
      if (started) location.reload();
      else track();
    } else stop();
  }
  function setupBanner() {
    let banner = document.getElementById('cookie-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'cookie-banner';
      banner.className = 'cookie-banner';
      banner.setAttribute('role', 'dialog');
      banner.setAttribute('aria-label', 'Cookie consent');
      document.body.appendChild(banner);
    }
    banner.innerHTML = '<p>We use essential storage and optional Google Analytics cookies to understand how visitors use this website. Analytics starts only if you accept. <a href="/cookies.html">Learn more or change your choice</a>.</p>' +
      '<div class="cta-group"><button type="button" id="accept-cookies" class="btn small">Accept all</button>' +
      '<button type="button" id="reject-cookies" class="btn small">Reject non-essential</button></div>';
    // Respect a prior rejection; a prior acceptance for a different provider is not GA consent.
    try {
      if (!choice() && localStorage.getItem('cookie-consent') === 'rejected') localStorage.setItem(key, 'rejected');
    } catch (_) {}
    banner.classList.toggle('hidden', choice() === 'accepted' || choice() === 'rejected');
    const accept = banner.querySelector('#accept-cookies');
    const reject = banner.querySelector('#reject-cookies');
    accept.addEventListener('click', () => setChoice('accepted'));
    reject.addEventListener('click', () => setChoice('rejected'));
    const review = document.getElementById('review-cookie-choice');
    if (review) review.addEventListener('click', () => {
      try { localStorage.removeItem(key); localStorage.removeItem('cookie-consent'); } catch (_) { return; }
      stop();
      banner.classList.remove('hidden');
      accept.focus();
    });
  }
  function init() { setupBanner(); track(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    if (event.newValue === 'accepted') {
      if (started) location.reload(); else track();
    } else stop();
    const banner = document.getElementById('cookie-banner');
    if (banner) banner.classList.toggle('hidden', event.newValue === 'accepted' || event.newValue === 'rejected');
  });
})();
