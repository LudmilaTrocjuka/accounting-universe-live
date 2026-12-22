'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'metricool.js'),'utf8');
test('Every published HTML page loads Vercel and the shared analytics consent script',()=>{
  const pages=fs.readdirSync(root).filter(name=>name.endsWith('.html'));
  assert(pages.length>=15);
  for(const page of pages){
    const body=fs.readFileSync(path.join(root,page),'utf8');
    assert.match(body,/<script\b[^>]*\bsrc=["']\/metricool\.js\?v=[^"']+["']/i,page+' lacks analytics consent');
    assert.match(body,/<script\b[^>]*\bsrc=["']\/_vercel\/insights\/script\.js["']/i,page+' lacks Vercel Web Analytics');
  }
});
function simulate(initial={}) {
  const values=new Map(Object.entries(initial)), scripts=[], callbacks={};
  const button=n=>({addEventListener:(name,cb)=>callbacks[n]=cb,focus(){}});
  const buttons={'#accept-cookies':button('accept'),'#reject-cookies':button('reject')};
  const banner={classList:{add(){},remove(){},toggle(){}},querySelector:name=>buttons[name]};
  const document={readyState:'complete',cookie:'',referrer:'',getElementById:id=>id==='cookie-banner'?banner:null,
    createElement:()=>({remove(){}}),head:{appendChild:script=>scripts.push(script)}};
  const location={href:'https://www.accounting-universe.co.uk/?private=example',hostname:'www.accounting-universe.co.uk',reload(){}};
  const window={addEventListener(){}};
  const localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  vm.runInNewContext(source,{document,location,window,localStorage,URL,Date});
  return {scripts,callbacks,window};
}
test('No requests without fresh consent, including old Metricool acceptance',()=>{
  assert.equal(simulate().scripts.length,0);
  assert.equal(simulate({'cookie-consent':'accepted'}).scripts.length,0);
  assert.equal(simulate({'cookie-consent':'rejected'}).scripts.length,0);
});
test('Reject keeps tag disabled; accept sends only to AU property; withdrawal disables',()=>{
  const a=simulate(); a.callbacks.reject(); assert.equal(a.scripts.length,0);
  a.callbacks.accept(); assert.equal(a.scripts.length,1);
  assert.equal(a.scripts[0].src,'https://www.googletagmanager.com/gtag/js?id=G-KG7PLE6BE6');
  const config=Array.from(a.window.dataLayer).find(e=>e[0]==='config');
  assert.equal(config[1],'G-KG7PLE6BE6');
  assert.equal(config[2].page_location,'https://www.accounting-universe.co.uk/');
  assert.equal(config[2].allow_google_signals,false);
  a.callbacks.reject(); assert.equal(a.window['ga-disable-G-KG7PLE6BE6'],true);
  assert.doesNotMatch(source,/tracker\.metricool\.com/);
});
