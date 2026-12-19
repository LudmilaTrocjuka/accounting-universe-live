// Execute the actual form-controller source in a small DOM harness.
// This checks event handling and POST payloads, not browser rendering.
const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const rules = require('../consultation-schedule');
const source = fs.readFileSync(path.join(__dirname,'../script.js'),'utf8');
const block = source.slice(source.indexOf('// Unified general enquiry'),source.indexOf('// Interactive package finder'));
class Element {
  constructor(value=''){this.value=value;this.options=[];this.listeners={};this.disabled=false;this.required=false;this.textContent='';this.classes=new Set();this.classList={
    toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k),
    add:(...keys)=>keys.forEach(k=>this.classes.add(k)),
    remove:(...keys)=>keys.forEach(k=>this.classes.delete(k))
  };}
  addEventListener(k,fn){this.listeners[k]=fn;}
  fire(k){return this.listeners[k]?.({preventDefault(){}});}
  setCustomValidity(v){this.validation=v;}
  replaceChildren(...opts){this.options=opts;this.value=opts[0]?.value||'';}
  add(option){this.options.push(option);}
}
function harness() {
  const nodes={
    'contact-form':new Element(),'form-status':new Element(),ts:new Element(),'enquiry-type':new Element('general'),
    'appointment-fields':new Element(),'preferred-date':new Element(),'preferred-time':new Element(),
    'appointment-date-status':new Element()
  };
  const form=nodes['contact-form'],date=nodes['preferred-date'],time=nodes['preferred-time'],category=nodes['enquiry-type'];
  const button=new Element(),cta=new Element(),posts=[];
  let status=200;
  form.querySelector=()=>button;
  form.reportValidity=()=>true;
  form.reset=()=>{category.value='general';date.value='';time.value='';};
  class FixedDate extends Date {constructor(...args){super(...(args.length?args:['2026-12-19T06:15:00Z']));}static now(){return Date.parse('2026-12-19T06:15:00Z');}}
  class FormData {entries(){return Object.entries({name:'Local test',email:'test@example.invalid',company:'',message:'Test only',website:'',ts:nodes.ts.value,enquiry_type:category.value,...(!date.disabled&&{preferred_date:date.value}),...(!time.disabled&&{preferred_time:time.value})});}}
  const sandbox={document:{getElementById:id=>nodes[id],querySelectorAll:()=>[cta]},window:{AUConsultation:{
    ...rules,londonNow:()=>rules.londonNow(new FixedDate()),
    dateError:d=>rules.dateError(d,new FixedDate()),
    slots:d=>rules.slots(d,new FixedDate()),
    appointmentError:(d,t)=>rules.appointmentError(d,t,new FixedDate())
  }},Date:FixedDate,FormData,Option:class {constructor(label,value){this.label=label;this.value=value;}},
  fetch:async(url,opts)=>{assert.equal(url,'/api/contact');posts.push(JSON.parse(opts.body));return {ok:status===200,status,json:async()=>status===200?{ok:true}:{ok:false,error:'Simulated failure'}};}};
  vm.runInNewContext(block,sandbox);
  return {nodes,button,cta,form,date,time,category,posts,setStatus:s=>status=s};
}
test('CTA selects consultation, dynamic weekday/Saturday choices and stale time cleared',()=>{
  const h=harness();
  assert.equal(h.date.disabled,true);
  h.cta.fire('click');
  assert.equal(h.category.value,'consultation');
  assert.equal(h.date.disabled,false);
  h.date.value='2026-12-21';h.date.fire('change');
  assert.equal(h.time.options.length-1,18);
  assert.equal(h.time.options.at(-1).value,'17:30');
  h.time.value='17:30';h.date.value='2026-12-26';h.date.fire('input');
  assert.equal(h.time.options.length-1,8);
  assert.equal(h.time.options.at(-1).value,'13:30');
  assert.equal(h.time.value,'');
  h.date.value='2026-12-20';h.date.fire('change');
  assert.equal(h.time.disabled,true);
  assert.match(h.date.validation,/Monday to Saturday/);
});
test('Frontend sends consultation details, resets on successful simulated response',async()=>{
  const h=harness();h.cta.fire('click');h.date.value='2026-12-26';h.date.fire('change');h.time.value='13:30';
  await h.form.fire('submit');
  assert.equal(h.posts.length,1);assert.equal(h.posts[0].enquiry_type,'consultation');
  assert.equal(h.posts[0].preferred_date,'2026-12-26');assert.equal(h.posts[0].preferred_time,'13:30');
  assert.match(h.nodes['form-status'].textContent,/not yet reserved/);
  assert.equal(h.date.disabled,true);
});
test('Switching to travel category removes appointment values from the simulated request',async()=>{
  const h=harness();h.cta.fire('click');h.date.value='2026-12-21';h.date.fire('change');h.time.value='17:30';
  h.category.value='travel-industry-accounting';h.category.fire('change');
  assert.equal(h.date.value,'');assert.equal(h.date.disabled,true);assert.equal(h.time.disabled,true);
  await h.form.fire('submit');
  assert.equal(h.posts[0].enquiry_type,'travel-industry-accounting');
  assert.ok(!('preferred_date' in h.posts[0])&&!('preferred_time' in h.posts[0]));
});
test('Invalid appointment never makes even a simulated request',async()=>{
  const h=harness();h.cta.fire('click');h.date.value='2026-12-26';h.date.fire('change');h.time.value='14:00';
  await h.form.fire('submit');
  assert.equal(h.posts.length,0);assert.match(h.nodes['form-status'].textContent,/future 30-minute/);
});
test('Failed send leaves the form active and does not show false success',async()=>{
  const h=harness();h.category.value='hospitality-finance';h.category.fire('change');h.setStatus(500);
  await h.form.fire('submit');
  assert.match(h.nodes['form-status'].textContent,/Unable to send/);
  assert.equal(h.button.disabled,false);assert.equal(h.category.value,'hospitality-finance');
});
