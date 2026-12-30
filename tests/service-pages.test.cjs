'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {load}=require('cheerio');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const routes=["investment-preparation.html","outsourced-finance-director.html","making-tax-digital-support.html","xero-setup-migration.html","specialist-vat-toms.html","bookkeeping-reconciliation.html","business-refinancing-lender-readiness.html","hospitality-financial-management-control.html","financial-modelling-forecasting.html","business-planning.html","hmrc-companies-house-compliance.html","dormant-company-accounts.html","tips-tronc-advisory.html","hospitality-profitability-review.html","annual-accounts-financial-statements.html","corporation-tax-vat-hmrc.html","companies-house-compliance.html","payroll-employee-reporting.html","management-reporting.html","specialist-business-reporting.html","accounting-starter.html","accounting-standard.html","accounting-premium.html"];
test('All second-level services and packages are linked from the homepage and sitemap',()=>{
 const home=read('index.html'), sitemap=read('sitemap.xml');
 for(const r of routes){const html=read(r);assert.ok(home.includes('href="/'+r+'"'),r+' homepage link');assert.ok(sitemap.includes('https://www.accounting-universe.co.uk/'+r+'</loc>'),r+' sitemap');assert.match(html,/<html lang="en-GB"/);assert.equal((html.match(/<h1[ >]/g)||[]).length,1,r+' H1');assert.ok(html.includes('rel="canonical" href="https://www.accounting-universe.co.uk/'+r+'"'),r+' canonical');assert.match(html,/accountinguniverselimited\.zohobookings\.eu/);assert.doesNotMatch(html,/href=["'][^"']+\.(?:pptx?|pdf|xlsx?)(?:["'?#])/i,r+' no document downloads');}
});
test('Package starting prices match the homepage, detail pages and package finder',()=>{
 const home=read('index.html'), finder=read('script.js');
 for(const [tier,price] of [['Starter','195'],['Standard','395'],['Premium','695']]){
  assert.ok(home.includes('From £'+price+'<span>/mo</span>'),tier+' homepage price');
  assert.ok(read('accounting-'+tier.toLowerCase()+'.html').includes('From £'+price+' per month, excluding VAT.'),tier+' detail price');
  assert.ok(finder.includes(tier+' — from £'+price+'/month + VAT'),tier+' finder price');
 }
 const config=JSON.parse(read('vercel.json'));assert.ok(!(config.redirects||[]).some(r=>r.source==='/hospitality-finance.html'));
});
test('Hospitality industry and financial-management advisory have distinct direct destinations',()=>{
 const $=load(read('index.html'));
 assert.equal($('#industries a[href="/hospitality-finance.html"]').length>=1,true,'Hospitality industry destination');
 assert.equal($('#financial a[href="/hospitality-financial-management-control.html"]').length,1,'Hospitality financial management destination');
 const industry=load(read('hospitality-finance.html')), service=load(read('hospitality-financial-management-control.html'));
 assert.notEqual(industry('h1').text(), service('h1').text());
 assert.equal(service('h1').text(),'Hospitality Financial Management & Control');
 assert.doesNotMatch(service('main h1, main h2, main h3').text(),/Tronc/i);
});

test('Tronc advisory is not embedded in either hospitality finance page',()=>{for(const r of ['hospitality-finance.html','hospitality-financial-management-control.html'])assert.doesNotMatch(read(r),/<h[123][^>]*>[^<]*Tronc/i);assert.match(read('hospitality-finance.html'),/id="service-scope-heading"/);assert.match(read('tips-tronc-advisory.html'),/<h1>Tips, Tronc &amp; Staff Cost Advisory<\/h1>/);});

test('Each service explains its full scope directly and the current three-group catalogue links to it',()=>{
 for(const r of routes){
  const $=load(read(r)),scope=$('section.service-scope');
  assert.equal(scope.length,1,r+' scope');
  assert.equal(scope.find('#service-scope-heading').length,1,r+' scope heading');
  assert.ok(scope.find('.scope-item').length>=3,r+' scope items');
  assert.equal(scope.find('a, details').length,0,r+' scope must not require navigation');
  for(const item of scope.find('.scope-item').toArray()){assert.ok($(item).find('h3').text().trim(),r+' item title');assert.ok($(item).find('p').text().trim().length>=45,r+' substantive item');}
 }
 const $=load(read('index.html'));
 const groups={
  accounting:['bookkeeping-reconciliation.html','corporation-tax-vat-hmrc.html','payroll-employee-reporting.html','annual-accounts-financial-statements.html','companies-house-compliance.html','hmrc-companies-house-compliance.html','dormant-company-accounts.html','making-tax-digital-support.html','specialist-vat-toms.html','xero-setup-migration.html'],
  financial:['management-reporting.html','outsourced-financial-controller.html','hospitality-financial-management-control.html','financial-modelling-forecasting.html','cash-flow-forecasting.html','hospitality-profitability-review.html','tips-tronc-advisory.html','specialist-business-reporting.html','travel-agency-reconciliation.html'],
  advisory:['business-planning.html','investment-preparation.html','financial-modelling-forecasting.html#modelling','business-refinancing-lender-readiness.html','outsourced-finance-director.html']
 };
 for(const [id,destinations] of Object.entries(groups)){
  const group=$('#services details#'+id);
  assert.equal(group.length,1,id+' group');
  assert.ok(group.find('summary h3').text().trim(),id+' group label');
  const actual=group.find('ul a[href]').map((_,el)=>$(el).attr('href')).get();
  for(const dest of destinations)assert.ok(actual.includes(dest.startsWith('#')?dest:'/'+dest),id+' missing '+dest);
  assert.equal(new Set(actual).size,actual.length,id+' duplicate links');
 }
 assert.ok($('#finance-director').text().includes('Finance Director support'));
});

const exactCatalogue={
  "annual-accounts-financial-statements.html": [
    "Annual statutory accounts preparation and filing",
    "Profit &amp; Loss (P&amp;L) Statements",
    "Balance Sheets / Statements of Financial Position",
    "Notes to the Financial Statements",
    "Directors’ Reports, where required",
    "Cash Flow Statements, where applicable",
    "Trial Balance and General Ledger Reports",
    "Fixed Asset Registers and Depreciation Schedules",
    "Accruals, Prepayments and Year-End Adjustments",
    "Micro-Entity and Small Company Accounts, where eligible"
  ],
  "corporation-tax-vat-hmrc.html": [
    "Corporation Tax Returns (CT600)",
    "Corporation Tax Computations and Liability Calculations",
    "Company Tax Return and supporting accounts submission to HMRC",
    "Capital Allowances Calculations, where applicable",
    "VAT Registration, VAT Returns and MTD Compliance",
    "VAT Reconciliations and Transaction Reviews",
    "HMRC Correspondence, Tax Queries and Compliance Support, where authorised",
    "Self Assessment Tax Returns for Directors, where agreed separately"
  ],
  "companies-house-compliance.html": [
    "Annual Confirmation Statements (CS01)",
    "Statutory Accounts Filing",
    "Changes to Directors, Shareholders and Persons with Significant Control (PSC)",
    "Registered Office and Company Information Updates",
    "Share Capital and Relevant Statutory Filings",
    "Monitoring of Filing Deadlines and Compliance Requirements"
  ],
  "payroll-employee-reporting.html": [
    "Weekly and Monthly Payroll Processing and Reports",
    "Payslips and Payroll Summaries",
    "Full Payment Submissions (FPS)",
    "Employer Payment Summaries (EPS), where required",
    "P60 and P45 Preparation",
    "P11D and P11D(b) Reporting, where applicable",
    "PAYE and National Insurance Reconciliations",
    "Workplace Pension Contributions and Auto-Enrolment Reporting"
  ],
  "management-reporting.html": [
    "Monthly and Quarterly Profit &amp; Loss Reports",
    "Balance Sheet Reports and Management Accounts",
    "Cash Flow Statements and Forecasts",
    "Budgeting and Budget-versus-Actual Reports",
    "Accounts Receivable and Accounts Payable Reports",
    "Aged Debtors and Aged Creditors Reports",
    "Bank, Credit Card and Payment Platform Reconciliations",
    "Director’s Loan Account Reports",
    "Revenue, Expense and Profitability Analysis",
    "Financial Performance and KPI Reports"
  ],
  "specialist-business-reporting.html": [
    "Hospitality Revenue, Cost and Margin Analysis",
    "Restaurant and Pub Daily Sales Reconciliations",
    "Travel Agency Commission and Supplier Reconciliations",
    "Multi-Currency Transaction Reporting",
    "E-Commerce Sales and Payment Platform Reconciliations",
    "Inventory, Stock Valuation and Cost of Sales Reports",
    "Construction Industry Scheme (CIS) Returns, where applicable"
  ]
};
const legacyRoutes=["hospitality-finance.html","travel-industry-accounting.html","restaurant-accounting.html","outsourced-financial-controller.html","travel-agency-reconciliation.html","cash-flow-forecasting.html"];
test('All 49 original accounting catalogue positions have separate headings and descriptions in the original order',()=>{let total=0;for(const [r,expected] of Object.entries(exactCatalogue)){const section=read(r).match(/<section class="service-scope"[\s\S]*?<\/section>/)[0];const items=[...section.matchAll(/<div class="scope-item"><h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p><\/div>/g)];assert.deepEqual(items.map(x=>x[1]),expected,r);for(const item of items)assert.ok(item[2].length>100,r+' description');total+=items.length;}assert.equal(total,49);});
test('Industry and specialist pages have self-contained scope and only optional onward reading',()=>{
 const home=load(read('index.html'));
 const catalogueRoutes=new Set([...routes,...legacyRoutes]);
 const sitemap=read('sitemap.xml');
 for(const r of legacyRoutes){
  const $=load(read(r)), scope=$('main section.service-scope');
  assert.equal($('body.au-service-page').length,1,r+' common layout');
  assert.equal(scope.length,1,r+' scope');
  assert.equal(scope.find('.scope-item').length,4,r+' four scope items');
  assert.equal(scope.find('a, details').length,0,r+' no navigation needed within scope');
  for(const item of scope.find('.scope-item').toArray()){assert.ok($(item).find('h3').text().trim(),r+' item title');assert.ok($(item).find('p').text().trim().length>=45,r+' substantive item');}
  assert.ok(home('a[href="/'+r+'"], a[href="'+r+'"]').length,r+' homepage link');
  assert.equal($('link[rel=canonical]').attr('href'),'https://www.accounting-universe.co.uk/'+r);
  // Client presentations, related services and SEO guides are allowed only as
  // supplementary links outside the complete scope; internal HTML targets
  // must be discoverable rather than dead links.
  $('main a[href]').each((_,el)=>{
   const href=$(el).attr('href'),match=href.match(/^\/?([^#?/:]+\.html)(?:[#?].*)?$/);
   if(match)assert.ok(catalogueRoutes.has(match[1])||sitemap.includes('https://www.accounting-universe.co.uk/'+match[1]+'</loc>'),r+' unknown linked destination '+href);
  });
 }
});

test('Pricing comparison and services reflect the approved monthly fees and extra rates',()=>{const h=read('index.html');for(const id of ['compare-packages','additional-accounting-services','specialist-service-fees','engagement-terms'])assert.ok(h.includes('id="'+id+'"'));for(const price of ['From £195','From £395','From £695','£50 per hour','£120 per hour','£60 + Companies House filing fee'])assert.ok(h.includes(price));assert.match(h,/Monthly review meeting/);assert.match(h,/Monthly fees are payable in advance/);assert.doesNotMatch(h,/£45 per hour/);for(const tier of ['starter','standard','premium'])assert.match(read('accounting-'+tier+'.html'),/£50 per hour/);});

test('Owner-approved refinancing and investment preparation remain directly accessible in Business Planning & Advisory',()=>{
 const $=load(read('index.html')), advisory=$('#services #advisory');
 assert.equal(advisory.find('a[href="/business-refinancing-lender-readiness.html"]').length,1);
 assert.equal(advisory.find('a[href="/investment-preparation.html"]').length,1);
 const refinance=load(read('business-refinancing-lender-readiness.html'));
 assert.equal(refinance('h1').text(),'Business Refinancing & Lender Readiness');
 for(const term of [/debt.service/i,/lender.ready/i,/working capital/i,/funding requirements/i])assert.match(refinance('.service-scope').text(),term);
 assert.match(refinance('main').text(),/we do not provide regulated credit broking/i);
 const business=load(read('business-planning.html')), investment=business('#investment-preparation');
 assert.equal(investment.length,1);
 assert.match(investment.text(),/investor presentations/i);
 assert.match(investment.text(),/funding and working capital requirements/i);
 assert.match(investment.text(),/financial model/i);
 assert.ok(!(JSON.parse(read('vercel.json')).redirects||[]).some(r=>['/business-refinancing-lender-readiness.html','/business-planning.html'].includes(r.source)));
});


test('Six approved service pages have distinct searchable landing pages while previous campaign destinations remain valid',()=>{const $=load(read('index.html'));const sm=load(read('sitemap.xml'),{xmlMode:true});const paths=["investment-preparation.html","outsourced-finance-director.html","making-tax-digital-support.html","xero-setup-migration.html","specialist-vat-toms.html","bookkeeping-reconciliation.html"];const titles=new Set(),descs=new Set();for(const p of paths){const page=load(read(p));assert.equal(page('main h1').length,1);const schemas=page('script[type="application/ld+json"]').map((_,e)=>JSON.parse(page(e).text())).get();const services=schemas.filter(s=>s['@type']==='Service');assert.equal(services.length,1);assert.equal(schemas.length,2);const schema=services[0];assert.equal(schema['@type'],'Service');assert.equal(schema.url,'https://www.accounting-universe.co.uk/'+p);assert.equal(schema.name,page('main h1').text());assert.ok(page('.service-scope .scope-item').length>=4);assert.ok($('a[href="/'+p+'"]').length);assert.equal(sm('loc').filter((_,e)=>sm(e).text()===schema.url).length,1);titles.add(page('title').text());descs.add(page('meta[name=description]').attr('content'));for(const href of page('main a[href]').map((_,e)=>page(e).attr('href')).get()){const m=href.match(/^\/([^?#/:]+\.html)(?:[#?].*)?$/);if(m)assert.ok(sm('loc').toArray().some(e=>sm(e).text()==='https://www.accounting-universe.co.uk/'+m[1]),p+' related '+href)}}assert.equal(titles.size,6);assert.equal(descs.size,6);assert.equal(load(read('business-planning.html'))('#investment-preparation').length,1);assert.equal($('#finance-director').length,1);assert.equal($('#additional-accounting-services').length,1);assert.equal(load(read('knowledge-centre.html'))('#making-tax-digital-april-2027-readiness').length,1);});


test('Advisory and accounting breadcrumb structured data agrees with visible links and page heading',()=>{for(const p of ['business-refinancing-lender-readiness.html','financial-modelling-forecasting.html','investment-preparation.html','business-planning.html','bookkeeping-reconciliation.html','xero-setup-migration.html','making-tax-digital-support.html','specialist-vat-toms.html']){const $=load(read(p)),base='https://www.accounting-universe.co.uk',crumb=$('nav[aria-label="Breadcrumb"]'),schemas=$('script[type="application/ld+json"]').map((_,e)=>JSON.parse($(e).text())).get();const b=schemas.filter(s=>s['@type']==='BreadcrumbList');assert.equal(b.length,1,p);assert.equal(crumb.length,1,p);assert.deepEqual(b[0].itemListElement.map(i=>[i.position,i.name,i.item]),[[1,'Home',base+crumb.find('a').eq(0).attr('href')],[2,'Our services',base+crumb.find('a').eq(1).attr('href')],[3,$('main h1').text(),base+'/'+p]]);assert.equal(crumb.text(),'Home / Our services / '+$('main h1').text());assert.equal(schemas.filter(s=>s['@type']==='Service').length,1);}});

 test('Bookkeeping and migration examples distinguish fees, timing and unexplained opening balances',()=>{const book=load(read('bookkeeping-reconciliation.html')),migration=load(read('xero-setup-migration.html'));assert.equal(10000-150-50-100,9700);for(const t of ['£10,000','£150','£50','£100','£9,700','timing difference'])assert.ok(book('main').text().includes(t),t);assert.equal(7100-6500,600);for(const t of ['£14,200','£6,500','£7,100','£600','duplicate or omitted entries','do not send confidential reports'])assert.ok(migration('main').text().includes(t),t);assert.ok(migration('main a[href="/bookkeeping-reconciliation.html"]').length>=1);});


test('Remaining catalogue breadcrumb schemas match actual visible navigation',()=>{for(const p of ["hmrc-companies-house-compliance.html","dormant-company-accounts.html","hospitality-profitability-review.html","annual-accounts-financial-statements.html","corporation-tax-vat-hmrc.html","companies-house-compliance.html","payroll-employee-reporting.html","management-reporting.html","specialist-business-reporting.html","hospitality-financial-management-control.html","outsourced-finance-director.html","restaurant-accounting.html","outsourced-financial-controller.html","cash-flow-forecasting.html"]){const $=load(read(p)),base='https://www.accounting-universe.co.uk',crumb=$('nav[aria-label="Breadcrumb"]'),schemas=$('script[type="application/ld+json"]').map((_,e)=>JSON.parse($(e).text())).get().flatMap(s=>s['@graph']||[s]);const b=schemas.filter(s=>s['@type']==='BreadcrumbList');assert.equal(b.length,1,p);assert.equal(crumb.length,1,p);assert.equal(schemas.filter(s=>s['@type']==='Service').length,1,p);assert.deepEqual(b[0].itemListElement.map(i=>[i.position,i.name,i.item]),[[1,'Home',base+crumb.find('a').eq(0).attr('href')],[2,crumb.find('a').eq(1).text(),base+crumb.find('a').eq(1).attr('href')],[3,$('main h1').text(),base+'/'+p]],p);assert.equal(crumb.text(),'Home / '+crumb.find('a').eq(1).text()+' / '+$('main h1').text(),p);}});

test('Practical examples reconcile the stated figures and tronc preparation preserves privacy',()=>{assert.equal(18000-2400,15600);assert.equal(3250-3050,200);assert.equal(420-405,15);assert.equal((50000-30000)/50000,.4);assert.equal((60000-42000)/60000,.3);assert.equal((50000-30000)-(60000-42000),2000);assert.equal((180-165)*4,60);for(const [p,terms] of Object.entries({'annual-accounts-financial-statements.html':['£2,400','£18,000','£15,600'],'corporation-tax-vat-hmrc.html':['£3,250','£3,050','£200','not automatically reclaimable'],'payroll-employee-reporting.html':['420 hours','405 hours','15-hour','not a reason to withhold pay'],'management-reporting.html':['£50,000','£60,000','£20,000','£18,000','40%','30%'],'specialist-business-reporting.html':['180 units','165 units','£60'],'tips-tronc-advisory.html':['Practical records to prepare for consultation','anonymised summary','Keep individual worker details confidential']})){const $=load(read(p));for(const term of terms)assert.ok($('main').text().includes(term),p+' '+term);}});
