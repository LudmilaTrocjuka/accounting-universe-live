(()=>{const toggle=document.getElementById('mobile-menu'),menu=document.getElementById('review-menu');if(!toggle||!menu)return; const close=()=>{menu.classList.remove('open');toggle.setAttribute('aria-expanded','false');menu.querySelectorAll('details[open]').forEach(x=>x.open=false)};toggle.addEventListener('click',()=>{const opened=menu.classList.toggle('open');toggle.setAttribute('aria-expanded',String(opened));});menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();toggle.focus();}});document.addEventListener('click',e=>{if(!e.target.closest('.review-nav'))close();});})();

// Reveal the actual service list when a visitor follows a homepage service anchor.
(() => {
  const groups = document.querySelectorAll('details.au-group-disclosure, details#finance-director');
  if (!groups.length) return;
  function reveal(hash) {
    if (!hash || hash === '#') return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch (_) { return; }
    const target = document.getElementById(id);
    if (!target) return;
    for (const group of groups) {
      if (group === target || group.contains(target)) group.open = true;
    }
  }
  reveal(location.hash);
  window.addEventListener('hashchange', () => reveal(location.hash));
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search) reveal(url.hash);
  });
})();
