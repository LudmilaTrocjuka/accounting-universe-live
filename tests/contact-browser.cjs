// Run against a local checkout only: node tests/contact-browser.cjs
// Requires Playwright and Chromium. All external requests and /api/contact are intercepted.
// No live endpoint or SMTP is called.
const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const root = path.resolve(__dirname, '..');
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json' };
const server = http.createServer((req,res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const file = path.resolve(root, rel);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); return res.end();
  }
  res.setHeader('Content-Type',mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const waitStatus = async (page, expected) => {
  await page.waitForFunction(t => document.getElementById('form-status').textContent.includes(t), expected);
};
(async () => {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const executablePath=process.env.CHROMIUM_PATH || (fs.existsSync('/usr/lib/chromium/chromium') ? '/usr/bin/chromium' : undefined);
  const browser=await chromium.launch({...(executablePath?{executablePath}:{}),args:['--no-sandbox']});
  try {
    for (const [name,contextOptions] of [
      ['Desktop 1440×900, New York',{viewport:{width:1440,height:900},timezoneId:'America/New_York'}],
      ['Mobile 390×844, Riga',{...devices['iPhone 13'],defaultBrowserType:'chromium',timezoneId:'Europe/Riga'}]
    ]) {
      const context=await browser.newContext(contextOptions);
      const page=await context.newPage();
      const errors=[], submissions=[];
      let responseStatus=200;
      page.on('pageerror',e=>errors.push(e.message));
      await page.clock.install({time:new Date('2026-12-19T06:15:00Z')});
      await page.route('**/*',async route => {
        const u = new URL(route.request().url());
        if (u.origin!==origin) return route.abort();
        if (u.pathname==='/api/contact') {
          submissions.push(route.request().postDataJSON());
          return route.fulfill({status:responseStatus,json:responseStatus===200?{ok:true}:{ok:false,error:'Simulated send failure'}});
        }
        if (u.pathname==='/api/news' || u.pathname==='/data/news.json') return route.fulfill({json:{articles:[]}});
        return route.continue();
      });
      await page.goto(origin,{waitUntil:'domcontentloaded'});
      const form=page.locator('#contact-form');
      const category=page.locator('#enquiry-type');
      const date=page.locator('#preferred-date');
      const time=page.locator('#preferred-time');
      const options = async () => time.locator('option').evaluateAll(els=>els.map(x=>x.value).filter(Boolean));
      const fill = async () => {
        await form.locator('[name=name]').fill('Test Client');
        await form.locator('[name=email]').fill('test@example.invalid');
        await form.locator('[name=company]').fill('Test Company');
        await form.locator('[name=message]').fill('Automated local test. Never send.');
      };
      await page.locator('#reject-cookies').click();
      assert.equal(await category.inputValue(),'general');
      assert.equal(await date.isVisible(),false);
      assert.equal(await page.locator('a[href*="zohobookings.eu"]').count(),1);
      // A free-consultation CTA automatically opens the correct form mode.
      await page.locator('a[data-enquiry=consultation]').click();
      assert.equal(await category.inputValue(),'consultation');
      assert.equal(await date.isVisible(),true);
      assert.equal(await date.getAttribute('min'),'2026-12-19');
      await date.fill('2026-12-21');
      assert.equal((await options()).length,18);
      assert.equal((await options()).at(-1),'17:30');
      await time.selectOption('17:30');
      await date.fill('2026-12-26');
      assert.equal((await options()).length,8);
      assert.equal((await options())[0],'10:00');
      assert.equal((await options()).at(-1),'13:30');
      assert.equal(await time.inputValue(),''); // previous weekday time cannot persist
      await date.fill('2026-12-20');
      assert.deepEqual(await options(),[]);
      assert.equal(await time.isDisabled(),true);
      assert.match(await page.locator('#appointment-date-status').innerText(),/Monday to Saturday/);
      await date.fill('2026-12-18');
      assert.deepEqual(await options(),[]);
      await date.fill('2026-12-26');
      await time.selectOption('13:30');
      await fill();
      // Ensure actual form has no horizontal clipping at either viewport size.
      await form.scrollIntoViewIfNeeded();
      const bounds=await form.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return {left:r.left,right:r.right,viewport:document.documentElement.clientWidth,scroll:el.scrollWidth,width:el.clientWidth};
      });
      assert.ok(bounds.left>=-1 && bounds.right<=bounds.viewport+1 && bounds.scroll<=bounds.width+1, JSON.stringify(bounds));
      if (process.env.QA_SCREENSHOTS) await form.screenshot({path:path.join(process.env.QA_SCREENSHOTS,name.startsWith('Mobile')?'mobile.png':'desktop.png')});
      await form.locator('button[type=submit]').click();
      await waitStatus(page,'time is not yet reserved');
      assert.equal(submissions.length,1);
      assert.equal(submissions[0].enquiry_type,'consultation');
      assert.equal(submissions[0].preferred_date,'2026-12-26');
      assert.equal(submissions[0].preferred_time,'13:30');
      assert.equal(await category.inputValue(),'general');
      assert.equal(await date.isVisible(),false);
      await category.selectOption('consultation');
      await date.fill('2026-12-21');
      await time.selectOption('17:30');
      await category.selectOption('travel-industry-accounting');
      assert.equal(await date.isVisible(),false);
      assert.equal(await date.inputValue(),'');
      assert.equal(await time.isDisabled(),true);
      await fill();
      await form.locator('button[type=submit]').click();
      await waitStatus(page,'Your enquiry has been sent');
      assert.equal(submissions.length,2);
      assert.equal(submissions[1].enquiry_type,'travel-industry-accounting');
      assert.ok(!Object.hasOwn(submissions[1],'preferred_date'));
      assert.ok(!Object.hasOwn(submissions[1],'preferred_time'));
      await category.selectOption('hospitality-finance');
      await fill();
      responseStatus=500;
      await form.locator('button[type=submit]').click();
      await waitStatus(page,'Unable to send');
      assert.equal(await form.locator('[name=message]').inputValue(),'Automated local test. Never send.');
      assert.equal(await form.locator('button[type=submit]').isEnabled(),true);
      assert.deepEqual(errors,[]);
      console.log('PASS:',name,'— category, schedule, CTA, boundaries, reset, payload, error and responsive form. Intercepted '+submissions.length+' mock submissions.');
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
