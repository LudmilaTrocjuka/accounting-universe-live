// Run with: node --test tests/consultation.test.js
// Nodemailer is replaced before loading the handler. No SMTP connection is possible.
const assert = require('node:assert/strict');
const { test, beforeEach } = require('node:test');
const Module = require('node:module');
const rules = require('../consultation-schedule.js');
const fs = require('node:fs');
const path = require('node:path');
const fixed = new Date('2026-12-19T06:15:00Z');
const slotValues = date => rules.slots(date, fixed).map(s => s.value);

test('Weekday: 18 half-hour slots, 09:00 to 17:30', () => {
  const slots = slotValues('2026-12-21');
  assert.equal(slots.length, 18);
  assert.equal(slots[0], '09:00');
  assert.equal(slots.at(-1), '17:30');
  assert.equal(rules.slots('2026-12-21', fixed).at(-1).label, '17:30–18:00');
});
test('Saturday: 8 half-hour slots, 10:00 to 13:30', () => {
  const slots = slotValues('2026-12-26');
  assert.equal(slots.length, 8);
  assert.equal(slots[0], '10:00');
  assert.equal(slots.at(-1), '13:30');
  assert.equal(rules.slots('2026-12-26', fixed).at(-1).label, '13:30–14:00');
});
test('Sunday is closed', () => assert.deepEqual(slotValues('2026-12-20'), []));
test('Past and impossible calendar dates rejected', () => {
  for (const date of ['2026-12-18','2027-02-29','2027-04-31','2026-13-01','2026-12-1','']) {
    assert.notEqual(rules.dateError(date, fixed), '');
    assert.deepEqual(slotValues(date), []);
  }
});
test('Same-day elapsed start times are not shown', () => {
  const now = new Date('2026-12-19T10:30:00Z');
  assert.equal(rules.slots('2026-12-19', now)[0].value, '11:00');
  assert.equal(rules.appointmentError('2026-12-19','10:30',now).length > 0,true);
});
test('Day with no remaining slots', () => {
  assert.deepEqual(rules.slots('2026-12-19', new Date('2026-12-19T14:00:00Z')), []);
});
test('London DST midnight and local time are independent of visitor location', () => {
  const bst = new Date('2027-06-01T23:30:00Z');
  assert.deepEqual(rules.londonNow(bst), {date:'2027-06-02', minutes:30});
  const noonBst = new Date('2027-06-05T11:00:00Z');
  assert.equal(rules.slots('2027-06-05', noonBst)[0].value,'12:30');
  assert.equal(rules.londonNow(new Date('2026-12-19T06:15:00Z')).minutes,375);
});
test('Valid closing boundaries, reject out-of-hours and non-half-hour starts', () => {
  for (const [d,t] of [['2026-12-21','17:30'],['2026-12-26','13:30']])
    assert.equal(rules.appointmentError(d,t,fixed),'');
  for (const [d,t] of [['2026-12-21','18:00'],['2026-12-26','14:00'],['2026-12-26','09:30'],['2026-12-21','09:15'],['2026-12-20','10:00']])
    assert.notEqual(rules.appointmentError(d,t,fixed),'');
});
test('Every HTML category maps to a server-side category', () => {
  const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const select = html.match(/<select name="enquiry_type"[^>]*>([\s\S]*?)<\/select>/)[1];
  const keys = [...select.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(keys.sort(),Object.keys(rules.categories).sort());
});
let mails = [], failSmtp = false;
const originalLoad = Module._load;
Module._load = function(request,...args) {
  if (request === 'nodemailer') return {
    createTransport: () => ({ sendMail: async mail => {
      if (failSmtp) throw new Error('Simulated SMTP failure');
      mails.push(mail);
    } })
  };
  return originalLoad.call(this, request,...args);
};
const handler = require('../api/contact.js');
Module._load = originalLoad;

beforeEach(() => { mails = []; failSmtp = false; });

async function request(t, overrides = {}, method = 'POST') {
  t.mock.timers.enable({ apis: ['Date'], now: fixed });
  const body = { name:'Test Client', email:'test@example.invalid', company:'Test Co', message:'Test only',
    website:'', ts:Date.now()-5000, ...overrides };
  const response = { code:null, payload:null, status(code){this.code=code;return this;},json(payload){this.payload=payload;return this;} };
  await handler({ method, body },response);
  return response;
}
test('Travel enquiry arrives in both email formats', async t => {
  const res = await request(t,{enquiry_type:'travel-industry-accounting'});
  assert.equal(res.code,200); assert.equal(mails.length,1);
  assert.match(mails[0].subject,/Travel Industry Accounting/);
  assert.match(mails[0].text,/Enquiry category: Travel Industry Accounting/);
  assert.match(mails[0].html,/Travel Industry Accounting/);
});
test('Other ordinary category is preserved, stale date ignored', async t => {
  const res = await request(t,{enquiry_type:'hospitality-finance',preferred_date:'2026-12-20',preferred_time:'18:00'});
  assert.equal(res.code,200); assert.match(mails[0].text,/Hospitality financial management/);
  assert.doesNotMatch(mails[0].text,/Preferred date/);
});
test('Valid consultation email includes date, time, timezone, duration and request status', async t => {
  const res = await request(t,{enquiry_type:'consultation',preferred_date:'2026-12-26',preferred_time:'13:30'});
  assert.equal(res.code,200); assert.equal(mails.length,1);
  for (const term of ['2026-12-26','13:30 Europe/London','30 minutes','not a confirmed booking']) assert.ok(mails[0].text.includes(term));
});
test('Weekday final consultation slot accepted', async t => {
  assert.equal((await request(t,{enquiry_type:'consultation',preferred_date:'2026-12-21',preferred_time:'17:30'})).code,200);
});
for (const [date,time] of [['2026-12-21','18:00'],['2026-12-26','14:00'],['2026-12-26','09:30'],['2026-12-20','10:00'],['2026-12-18','10:00'],['2027-02-29','10:00'],['2026-12-21','09:15'],['2026-12-21','']]) {
  test('API rejects invalid consultation '+date+' '+time, async t => {
    assert.equal((await request(t,{enquiry_type:'consultation',preferred_date:date,preferred_time:time})).code,400);
    assert.equal(mails.length,0);
  });
}
test('API rejects unknown category (including prototype key)', async t => {
  assert.equal((await request(t,{enquiry_type:'__proto__'})).code,400); assert.equal(mails.length,0);
});
test('Legacy no-category payload remains usable', async t => {
  assert.equal((await request(t)).code,200); assert.match(mails[0].text,/General enquiry/);
});
test('HTML special characters escaped in mail', async t => {
  assert.equal((await request(t,{name:'<b>Test</b>',message:'<script>alert(1)</script>\n& test'})).code,200);
  assert.ok(mails[0].html.includes('&lt;b&gt;Test&lt;/b&gt;'));
  assert.ok(mails[0].html.includes('&lt;script&gt;alert(1)&lt;/script&gt;<br>&amp; test'));
});
test('Honeypot never sends mail', async t => {
  assert.equal((await request(t,{website:'spam'})).code,200); assert.equal(mails.length,0);
});
test('Fast or malformed timestamp rejected', async t => {
  assert.equal((await request(t,{ts:'invalid'})).code,429); assert.equal(mails.length,0);
});
test('Missing required message rejected', async t => {
  assert.equal((await request(t,{message:'   '})).code,400); assert.equal(mails.length,0);
});
test('GET rejected', async t => {
  assert.equal((await request(t,{},'GET')).code,405); assert.equal(mails.length,0);
});
test('SMTP failure reports error, no success', async t => {
  failSmtp = true;
  t.mock.method(console,'error',()=>{});
  assert.equal((await request(t,{enquiry_type:'general'})).code,500); assert.equal(mails.length,0);
});
