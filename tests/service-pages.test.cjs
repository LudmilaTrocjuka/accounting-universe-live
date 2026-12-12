'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const routes=["hospitality-financial-management-control.html","financial-modelling-forecasting.html","business-plans-investment-preparation.html","business-refinancing-lender-readiness.html","hmrc-companies-house-compliance.html","dormant-company-accounts.html","tips-tronc-advisory.html","hospitality-profitability-review.html","annual-accounts-financial-statements.html","corporation-tax-vat-hmrc.html","companies-house-compliance.html","payroll-employee-reporting.html","management-reporting.html","specialist-business-reporting.html","accounting-starter.html","accounting-standard.html","accounting-premium.html"];
test('All second-level services and packages are linked from the homepage and sitemap',()=>{
 const home=read('index.html'), sitemap=read('sitemap.xml');
 for(const r of routes){const html=read(r);assert.ok(home.includes('href="/'+r+'"'),r+' homepage link');assert.ok(sitemap.includes('https://www.accounting-universe.co.uk/'+r+'</loc>'),r+' sitemap');assert.match(html,/<html lang="en-GB"/);assert.equal((html.match(/<h1[ >]/g)||[]).length,1,r+' H1');assert.ok(html.includes('rel="canonical" href="https://www.accounting-universe.co.uk/'+r+'"'),r+' canonical');assert.match(html,/accountinguniverselimited\.zohobookings\.eu/);assert.doesNotMatch(html,/href=["'][^"']+\.(?:pptx?|pdf|xlsx?)(?:["'?#])/i,r+' no document downloads');}
});
test('Existing package starting prices are preserved and hospitality route is accessible',()=>{
 const home=read('index.html');
 for(const price of ['125','245','445'])assert.ok(home.includes('From £'+price+'<span>/mo</span>'));
 const config=JSON.parse(read('vercel.json'));assert.ok(!(config.redirects||[]).some(r=>r.source==='/hospitality-finance.html'));
});
test('Hospitality industry navigation and advisory card lead to different pages',()=>{const h=read('index.html');const card=h.match(/<article class="advisory-card">\s*<span class="advisory-index">01 · HOSPITALITY<\/span>[\s\S]*?<\/article>/)[0];assert.ok(card.includes('href="/hospitality-financial-management-control.html"'));assert.ok(h.includes('<li><a href="hospitality-finance.html">Hospitality</a>'));const service=read('hospitality-financial-management-control.html');assert.ok(service.includes('<h1>Hospitality Financial Management &amp; Control</h1>'));assert.doesNotMatch(service,/<h[123][^>]*>[^<]*Tronc/i);});

test('Tronc advisory is not embedded in either hospitality finance page',()=>{for(const r of ['hospitality-finance.html','hospitality-financial-management-control.html'])assert.doesNotMatch(read(r),/<h[123][^>]*>[^<]*Tronc/i);assert.match(read('hospitality-finance.html'),/href="\/hospitality-financial-management-control\.html"/);assert.match(read('tips-tronc-advisory.html'),/<h1>Tips, Tronc &amp; Staff Cost Advisory<\/h1>/);});

test('Each service explains its full scope directly on the destination page',()=>{for(const r of routes){const html=read(r);assert.match(html,/id="service-scope-heading"/,r);assert.ok((html.match(/class="scope-item"/g)||[]).length>=3,r);assert.doesNotMatch(html.match(/<section class="service-scope"[\s\S]*?<\/section>/)[0],/<a\b/i,r+' scope should not require navigation');}const h=read('index.html');assert.equal((h.match(/class="services-detail service-direct-link"/g)||[]).length,6);});
