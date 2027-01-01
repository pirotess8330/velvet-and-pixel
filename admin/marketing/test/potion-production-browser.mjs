// Local QA fixture only. Production Worker has no bypass and still verifies signed JWTs.
import fs from 'node:fs';
import http from 'node:http';
import assert from 'node:assert/strict';
import { handle, CampaignState } from '../src/worker.mjs';
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    '/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs'
);
const pair = await crypto.subtle.generateKey(
  {
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  },
  true,
  ['sign', 'verify'],
);
const key = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'browser-test-key' };
const b = (s) => Buffer.from(s).toString('base64url');
const head = b(JSON.stringify({ alg: 'RS256', kid: key.kid })),
  payload = b(
    JSON.stringify({
      iss: 'https://browser-vp.cloudflareaccess.com',
      aud: ['browser-test'],
      sub: 'browser-owner',
      email: 'owner@example.invalid',
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  );
const jwt =
  head +
  '.' +
  payload +
  '.' +
  b(
    await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      pair.privateKey,
      Buffer.from(head + '.' + payload),
    ),
  );
const env = {
  PUBLIC_ORIGIN: 'https://velvetandpixel.com',
  ACCESS_TEAM_DOMAIN: 'browser-vp.cloudflareaccess.com',
  ACCESS_AUD: 'browser-test',
  OWNER_EMAILS: 'owner@example.invalid',
  PRIVATE_CAMPAIGNS_JSON: JSON.stringify({
    'wheres-my-stuff:default': { signatureEmail: 'campaign@outreach.example.invalid' },
  }),
};
const map = new Map(),
  storage = {
    get: async (k) => map.get(k),
    put: async (k, v) => map.set(k, structuredClone(v)),
    delete: async (k) => map.delete(k),
    list: async () => map,
    setAlarm: async () => {},
  };
const state = new CampaignState({ storage }, env);
env.CAMPAIGN_STATE = { idFromName: (id) => id, get: () => state };
let origin;
const server = http.createServer(async (req, res) => {
  try {
    if (['/neon-logo-v2-192.png', '/marketing-icon-512.png', '/logo-icon-180.png'].includes(req.url)) {
      res.writeHead(200, { 'Content-Type': 'image/png' });
      res.end(fs.readFileSync(process.cwd() + '/public' + req.url));
      return;
    }
    let body = '';
    for await (const part of req) body += part;
    const headers = new Headers(req.headers);
    if (headers.get('origin') === origin) headers.set('origin', env.PUBLIC_ORIGIN);
    const request = new Request(env.PUBLIC_ORIGIN + req.url, {
      method: req.method,
      headers,
      ...(req.method === 'GET' ? {} : { body }),
    });
    const result = await handle(request, env, {
      fetcher: async () => Response.json({ keys: [key] }),
    });
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  } catch {
    res.writeHead(500);
    res.end('QA fixture failed');
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
origin = 'http://127.0.0.1:' + server.address().port;
const out='/workspace/artifacts/epl-production/browser';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}:undefined});const report=[];
try{
 const publicContext=await browser.newContext({ignoreHTTPSErrors:true});const play=await publicContext.newPage();const storeUrl='https://play.google.com/store/apps/details?id=com.velvetandpixel.cursedpotionlab';const response=await play.goto(storeUrl,{waitUntil:'domcontentloaded'});const text=await play.locator('body').innerText();assert.equal(response.status(),200);assert(text.includes('Enchanted Potion Lab'));assert(/Install|Get this app|Download/.test(text));fs.writeFileSync('/workspace/artifacts/epl-production/play-verification.json',JSON.stringify({checkedAt:new Date().toISOString(),url:play.url(),status:response.status(),title:await play.title(),installVisible:/Install|Get this app/.test(text)},null,2));await publicContext.close();
 for(const width of [390,1440]){
 const context=await browser.newContext({viewport:{width,height:1000},ignoreHTTPSErrors:true,extraHTTPHeaders:{'Cf-Access-Jwt-Assertion':jwt},acceptDownloads:true});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));const nav=await page.goto(origin+'/admin/marketing/');assert.equal(nav.status(),200,'Fixture page: '+(await page.locator('body').innerText()).slice(0,300));await page.locator('#campaign').waitFor();
 for(const variant of ['gaming','creative-learning']){
 await page.locator('#campaign').selectOption('cursed-potion-lab:'+variant);await page.locator('#name').filter({hasText:'Enchanted Potion Lab'}).waitFor();await page.waitForFunction(()=>!document.querySelector('#controls').disabled);assert.equal(await page.locator('#signatureEmail').inputValue(),'support@velvetandpixel.com');assert.match(await page.locator('#release').innerText(),/Available on Google Play/);
 const editedSubject='Owner subject '+variant+' '+width;await page.locator('#subject').fill(editedSubject);
 const exported=page.waitForResponse(r=>r.url().includes('/api/export/cursed-potion-lab:'+variant)&&r.request().method()==='POST');await page.locator('#generate').click();const files=(await(await exported).json()).files;await page.locator('#downloads a').first().waitFor();assert.equal(await page.locator('#downloads a').count(),3);const frame=page.frameLocator('#preview');await frame.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));assert(await frame.locator('img').evaluateAll(images=>images.every(i=>i.naturalWidth>0)));assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert(await frame.locator('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const config=JSON.parse(files['CAMPAIGN_CONFIG.json']);assert.equal(config.vpExport.subject,editedSubject);assert.equal(await page.evaluate(()=>settings.value.subject),editedSubject);assert.equal(config.vpExport.productionReady,true);assert.equal(config.vpExport.variant,variant);assert.equal(config.vpExport.signatureEmail,'support@velvetandpixel.com');
 const dir=out+'/'+variant+'-'+width;fs.mkdirSync(dir,{recursive:true});for(const name of ['OUTREACH_TEMPLATE.html','OUTREACH_TEMPLATE.txt','CAMPAIGN_CONFIG.json']){const downloaded=page.waitForEvent('download');await page.getByRole('link',{name:'Download '+name,exact:true}).click();const d=await downloaded;await d.saveAs(dir+'/'+name);assert.equal(fs.readFileSync(dir+'/'+name,'utf8'),files[name]);}
 if(width===390 && variant==='gaming'){
 const endpoint='**/api/export/**';
 for(const [status,body,expected] of [[503,{error:'Preview service temporarily unavailable.'},'Preview service temporarily unavailable.'],[401,{error:'Unauthorized'},'Your owner session needs refreshing.']]){
  await page.route(endpoint,route=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)}));
  await page.locator('#generate').dispatchEvent('click');await page.locator('#exportStatus.error').waitFor();assert((await page.locator('#exportStatus').innerText()).includes(expected));assert.equal(await page.locator('#generate').isEnabled(),true);await page.unroute(endpoint);
 }
 await page.locator('#subject').fill('');await page.locator('#generate').dispatchEvent('click');await page.locator('#exportStatus.error').waitFor();assert((await page.locator('#exportStatus').innerText()).includes('Campaign name and subject are required'));assert.equal(await page.evaluate(()=>settings.value.subject),editedSubject);await page.locator('#subject').fill(editedSubject);
 let releaseRequest;const gate=new Promise(resolve=>releaseRequest=resolve);
 await page.route(endpoint,async route=>{await gate;await route.continue();});
 await page.locator('#generate').dispatchEvent('click');assert.equal(await page.locator('#generate').innerText(),'Generating preview…');assert((await page.locator('#exportStatus').innerText()).includes('Generating your preview'));assert.equal(await page.locator('#generate').isDisabled(),true);releaseRequest();await page.locator('#downloads a').first().waitFor();await page.waitForFunction(()=>!document.querySelector('#controls').disabled);await page.unroute(endpoint);
 // Private storage object key order must not manufacture an unsaved-settings error.
 await page.evaluate(()=>{settings.value=Object.fromEntries(Object.entries(settings.value).reverse());});
 await page.locator('#generate').dispatchEvent('click');await page.locator('#downloads a').first().waitFor();await page.waitForFunction(()=>!document.querySelector('#controls').disabled);assert(!(await page.locator('#exportStatus').innerText()).includes('Save your private settings'));
 }
 await page.screenshot({path:out+'/'+variant+'-builder-'+width+'.jpg',type:'jpeg',quality:75,fullPage:true});const email=await context.newPage();await email.setContent(files['OUTREACH_TEMPLATE.html']);await email.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));await email.screenshot({path:out+'/'+variant+'-email-'+width+'.jpg',type:'jpeg',quality:75,fullPage:true});await email.close();report.push({variant,width,threeDownloads:true,hostedImages:true,noOverflow:true,productionReady:true});
 }
 assert.deepEqual(errors,[]);await context.close();
 }
fs.writeFileSync('/workspace/artifacts/epl-production/browser-validation.json',JSON.stringify(report,null,2));console.log(report);
}finally{await browser.close();await new Promise(r=>server.close(r));}
