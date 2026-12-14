// Local QA fixture only. Production Worker has no bypass and still verifies signed JWTs.
import fs from 'node:fs';
import http from 'node:http';
import assert from 'node:assert/strict';
import { handle, CampaignState } from '../src/worker.mjs';
import catalog from '../.generated/catalog.mjs';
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
const out = '/workspace/artifacts/marketing-campaign-manager';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox'],
});
const report = [];
try {
  const unauth = await fetch(origin + '/admin/marketing/');
  assert.equal(unauth.status, 401);
  for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      isMobile: width <= 390,
      hasTouch: width <= 390,
      extraHTTPHeaders: { 'Cf-Access-Jwt-Assertion': jwt },
      acceptDownloads: true,
    });
    await context.route('**/email-media/**', async (route) => {
      const suffix = new URL(route.request().url()).pathname.split('/email-media/')[1];
      if (!suffix || suffix.includes('..')) return route.abort();
      await route.fulfill({ path: process.cwd() + '/public/email-media/' + suffix });
    });
    await context.route(/\/(neon-logo-v2-192|marketing-icon-512|logo-icon-180)\.png$/, async route => {
      await route.fulfill({ path: process.cwd() + '/public/' + new URL(route.request().url()).pathname.split('/').pop() });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(origin + '/admin/marketing/');
    await page.getByRole('heading', { name: 'Where’s My Stuff? Inventory', exact: true }).waitFor();
    const cdp = await context.newCDPSession(page);
    const installability = await cdp.send('Page.getInstallabilityErrors');
    console.log('INSTALLABILITY', width, JSON.stringify(installability));
    assert(installability.installabilityErrors.every(e => e.errorId === 'in-incognito'), 'Manifest/icon installation requirements must pass; isolated browser contexts cannot install.');
    assert.equal(await page.locator('#campaign option').count(), catalog.entries.length);
    assert.equal(await page.locator('[id=identity]').count(),1);
    assert((await page.locator('#validation').innerText()).includes('HTML fidelity review required'));
    assert(await page.locator('#plan').isDisabled());
    assert(await page.locator('#driveSection').isHidden());
    assert(await page.locator('#driveFolder').isHidden());
    if (width <= 390) await page.getByRole('button', { name: 'Generate canonical files' }).tap();
    else await page.getByRole('button', { name: 'Generate canonical files' }).click();
    await page.locator('#downloads a').first().waitFor();
    assert.equal(await page.locator('#downloads a').count(), 3);
    const frame = page.frameLocator('#preview');
    await frame.locator('img').evaluateAll((imgs) => Promise.all(imgs.map((i) => i.decode())));
    assert(
      await frame
        .locator('body')
        .evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Email preview CSS/width must work inside sandbox',
    );
    assert((await frame.locator('body').innerText()).includes('{{intro_paragraph}}'));
    assert((await frame.locator('body').innerText()).includes('Remembering where everything went six months later'));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const downloading = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download OUTREACH_TEMPLATE.html', exact: true }).click();
    const download = await downloading;
    assert.equal(download.suggestedFilename(), 'OUTREACH_TEMPLATE.html');
    assert(fs.readFileSync(await download.path(), 'utf8').includes('{{recipient_name}}'));
    await page.getByText('Preview plain-text email', { exact: true }).click();
    assert(await page.locator('#plain').isVisible());
    const textDownloading = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download OUTREACH_TEMPLATE.txt', exact: true }).click();
    const textDownload = await textDownloading;
    assert.equal(textDownload.suggestedFilename(), 'OUTREACH_TEMPLATE.txt');
    assert.equal(fs.readFileSync(await textDownload.path(), 'utf8'), await page.locator('#plain').textContent());
    await page.getByText('Preview plain-text email', { exact: true }).click();
    await page.getByLabel('Email subject', { exact: true }).fill('Reviewed private subject');
    await page.getByRole('button', { name: 'Save private settings' }).click();
    await page.getByText('Private campaign settings saved. Generate fresh files.').waitFor();
    await page.getByRole('button', { name: 'Generate canonical files' }).click();
    await page.locator('#downloads a').first().waitFor();
    await page.getByRole('button', { name: 'Desktop preview', exact: true }).click();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByRole('button', { name: 'Mobile preview', exact: true }).click();
    await page.screenshot({ path: out + '/admin-' + width + '.png', fullPage: true });
    await page
      .locator('.preview-scroll')
      .screenshot({ path: out + '/email-preview-' + width + '.png' });
    await page.locator('#campaign').selectOption('cursed-gem-windows:default');
    await page.getByRole('heading', {name:'Gothic Gem Windows',exact:true}).waitFor();
    assert(!(await page.locator('#generate').isDisabled()));
    await page.getByRole('button',{name:'Generate canonical files'}).click();
    await page.locator('#downloads a').first().waitFor();
    assert((await page.locator('#validation').innerText()).includes('HTML fidelity review required'));
    for(const [id,variant,label] of [['tattoo-flash-sheet-maker:default','artist-to-artist','Artist to Artist'],['tattoo-flash-sheet-maker:industry-media','industry-media','Industry & Media']]){
      const loaded=page.waitForResponse(r=>r.url().includes('/settings/'+id));
      await page.locator('#campaign').selectOption(id);await loaded;
      await page.waitForFunction(()=>!document.querySelector('#controls').disabled);
      assert((await page.locator('#campaign option:checked').innerText()).includes(label));
      if(variant==='artist-to-artist')assert((await page.locator('#campaign option:checked').innerText()).includes('default'));
      await page.getByRole('button',{name:'Generate canonical files'}).click();await page.locator('#downloads a').first().waitFor();
      assert.equal(await page.locator('#downloads a').count(),4);
      assert((await frame.locator('body').innerText()).includes(variant==='artist-to-artist'?"Let's talk about owning your own shit.":'Building better technology for the tattoo industry.'));
      await page.waitForFunction(()=>!document.querySelector('#controls').disabled);
      const zipLink=page.getByRole('link',{name:'Download variant folder (.zip) — '+label,exact:true});
      const zipResponse=await context.request.get(new URL(await zipLink.getAttribute('href'),origin).href);assert.equal(zipResponse.status(),200);assert(zipResponse.headers()['content-disposition'].includes('tattoo-flash-sheet-maker-'+variant+'.zip'));fs.writeFileSync(out+'/'+variant+'-'+width+'.zip',await zipResponse.body());
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if([390,1440].includes(width))await page.screenshot({path:out+'/tfsm-'+variant+'-'+width+'.png',fullPage:true});
    }
    assert.deepEqual(errors, []);
    report.push({
      width,
      overflow: false,
      ownerAuthenticated: true,
      placeholdersPreserved: true,
      downloads: 3,
      privateSettings: true,
      driveFallback: true,
      cgwCanonicalDraftAvailable: true,
    });
    await context.close();
  }
  const profile = fs.mkdtempSync('/tmp/vp-install-check-');
  const normal = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true,
    viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true,
    args: ['--no-sandbox'], extraHTTPHeaders: { 'Cf-Access-Jwt-Assertion': jwt },
  });
  try {
    const page = await normal.newPage();
    await page.goto(origin + '/admin/marketing/');
    const cdp = await normal.newCDPSession(page);
    const diagnostic = await cdp.send('Page.getInstallabilityErrors');
    assert.deepEqual(diagnostic.installabilityErrors, []);
    console.log('PASS: normal-profile Chromium reports no installability errors.');
    for(const [id,variant,label] of [['tattoo-flash-sheet-maker:default','artist-to-artist','Artist to Artist'],['tattoo-flash-sheet-maker:industry-media','industry-media','Industry & Media']]){
      const loaded=page.waitForResponse(r=>r.url().includes('/settings/'+id));await page.locator('#campaign').selectOption(id);await loaded;await page.waitForFunction(()=>!document.querySelector('#controls').disabled);
      await page.getByRole('button',{name:'Generate canonical files'}).tap();await page.getByRole('link',{name:'Download variant folder (.zip) — '+label,exact:true}).waitFor();await page.waitForFunction(()=>!document.querySelector('#controls').disabled);
      const ready=page.waitForEvent('download');await page.getByRole('link',{name:'Download variant folder (.zip) — '+label,exact:true}).tap();const d=await ready;assert.equal(d.suggestedFilename(),'tattoo-flash-sheet-maker-'+variant+'.zip');await d.saveAs(out+'/'+variant+'-mobile-download.zip');
    }
    console.log('PASS: normal Android-size browser downloads both separate variant ZIP packages.');
  } finally {
    await normal.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
  fs.writeFileSync(out + '/report.json', JSON.stringify(report, null, 2));
  console.log(
    'PASS: Android-size320/390,tablet768,desktop1440 owner UI; private settings,3downloads,real canonical preview,placeholder retention,Drive fallback,no overflow/runtime errors. Screenshots:',
    out,
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
