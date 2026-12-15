'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const routes=["business-refinancing-lender-readiness.html","hospitality-financial-management-control.html","financial-modelling-forecasting.html","business-planning.html","hmrc-companies-house-compliance.html","dormant-company-accounts.html","tips-tronc-advisory.html","hospitality-profitability-review.html","annual-accounts-financial-statements.html","corporation-tax-vat-hmrc.html","companies-house-compliance.html","payroll-employee-reporting.html","management-reporting.html","specialist-business-reporting.html","accounting-starter.html","accounting-standard.html","accounting-premium.html"];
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
test('Hospitality industry navigation and advisory card lead to different pages',()=>{const h=read('index.html');const card=h.match(/<article class="advisory-card">\s*<span class="advisory-index">01 · HOSPITALITY<\/span>[\s\S]*?<\/article>/)[0];assert.ok(card.includes('href="/hospitality-financial-management-control.html"'));assert.ok(h.includes('<li><a href="hospitality-finance.html">Hospitality</a>'));const service=read('hospitality-financial-management-control.html');assert.ok(service.includes('<h1>Hospitality Financial Management &amp; Control</h1>'));assert.doesNotMatch(service,/<h[123][^>]*>[^<]*Tronc/i);});

test('Tronc advisory is not embedded in either hospitality finance page',()=>{for(const r of ['hospitality-finance.html','hospitality-financial-management-control.html'])assert.doesNotMatch(read(r),/<h[123][^>]*>[^<]*Tronc/i);assert.match(read('hospitality-finance.html'),/id="service-scope-heading"/);assert.match(read('tips-tronc-advisory.html'),/<h1>Tips, Tronc &amp; Staff Cost Advisory<\/h1>/);});

test('Each service explains its full scope directly on the destination page',()=>{for(const r of routes){const html=read(r);assert.match(html,/id="service-scope-heading"/,r);assert.ok((html.match(/class="scope-item"/g)||[]).length>=3,r);assert.doesNotMatch(html.match(/<section class="service-scope"[\s\S]*?<\/section>/)[0],/<a\b/i,r+' scope should not require navigation');}const h=read('index.html');assert.equal((h.match(/class="services-detail service-direct-link"/g)||[]).length,6);});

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
test('Existing industry and specialist pages use the common service format and require no further navigation to understand their scope',()=>{const home=read('index.html');for(const r of legacyRoutes){const h=read(r),s=h.match(/<section class="service-scope"[\s\S]*?<\/section>/)[0];assert.match(h,/<body class="au-service-page">/);assert.equal((s.match(/class="scope-item"/g)||[]).length,4,r);assert.doesNotMatch(s,/<a\b|<details\b/i,r);assert.ok(home.includes('href="/'+r+'"')||home.includes('href="'+r+'"'),r);assert.ok(h.includes('rel="canonical" href="https://www.accounting-universe.co.uk/'+r+'"'));assert.doesNotMatch(h.match(/<main id="main">[\s\S]*?<\/main>/)[0],/href=["']\/?[^"'#:\/]+\.html["']/i,r+' no third-level page');}});

test('Pricing comparison and services reflect the approved monthly fees and extra rates',()=>{const h=read('index.html');for(const id of ['compare-packages','additional-accounting-services','specialist-service-fees','engagement-terms'])assert.ok(h.includes('id="'+id+'"'));for(const price of ['From £195','From £395','From £695','£50 per hour','£120 per hour','£60 + Companies House filing fee'])assert.ok(h.includes(price));assert.match(h,/Monthly review meeting/);assert.match(h,/Monthly fees are payable in advance/);assert.doesNotMatch(h,/£45 per hour/);for(const tier of ['starter','standard','premium'])assert.match(read('accounting-'+tier+'.html'),/£50 per hour/);});

test('Owner-approved refinancing support is restored as the fourth of eight core service cards without a redirect',()=>{const h=read('index.html');const grid=h.match(/<div class="advisory-grid"[\s\S]*?<\/div>/)[0];assert.equal((grid.match(/class="advisory-card"/g)||[]).length,8);assert.match(grid,/04 · REFINANCING SUPPORT/);assert.match(grid,/08 · HOSPITALITY PERFORMANCE/);assert.match(grid,/href="\/business-refinancing-lender-readiness.html"/);assert.match(read('business-refinancing-lender-readiness.html'),/we do not provide regulated credit broking/i);assert.ok(!(JSON.parse(read('vercel.json')).redirects||[]).some(r=>r.source==='/business-refinancing-lender-readiness.html'));});
