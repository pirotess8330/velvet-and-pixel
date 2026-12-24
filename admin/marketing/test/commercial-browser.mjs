// Loopback-only tool workflow; synthetic owner/settings, actual approved hosted images.
import fs from 'node:fs';
import http from 'node:http';
import assert from 'node:assert/strict';
import { ownerFixture } from '../../../commercial/test/fixtures/portal.mjs';
import { handle, CampaignState } from '../src/worker.mjs';
import catalog from '../.generated/catalog.mjs';
import { escapeHtml } from '../src/export.mjs';
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    '/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs'
);
const env = { PUBLIC_ORIGIN: 'https://velvetandpixel.com' },
  owner = await ownerFixture(env),
  map = new Map();
const storage = {
  get: async (k) => map.get(k),
  put: async (k, v) => map.set(k, structuredClone(v)),
  delete: async (k) => map.delete(k),
  list: async () => map,
  setAlarm: async () => {},
};
const state = new CampaignState({ storage }, env);
env.CAMPAIGN_STATE = { idFromName: (id) => id, get: () => state };
const entries = catalog.entries.filter((e) => e.sourceType === 'approved-html'),
  output = process.env.COMMERCIAL_REPORT_DIR || '/workspace/artifacts/commercial-collections';
fs.mkdirSync(output, { recursive: true });
let origin;
const errors = [];
const server = http.createServer(async (req, res) => {
  try {
    let body = '';
    for await (const part of req) body += part;
    const headers = new Headers(req.headers);
    headers.set('Cf-Access-Jwt-Assertion', owner.jwt);
    if (headers.get('Origin') === origin) headers.set('Origin', env.PUBLIC_ORIGIN);
    const request = new Request(env.PUBLIC_ORIGIN + req.url, {
      method: req.method,
      headers,
      ...(req.method === 'GET' ? {} : { body }),
    });
    const r = await handle(request, env, { fetcher: owner.fetcher });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    errors.push(e.message);
    res.writeHead(500);
    res.end('Synthetic test failed');
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
origin = 'http://127.0.0.1:' + server.address().port;
const b = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const report = [];
try {
  for (const width of [320, 390, 768, 1440]) {
    const p = await b.newPage({
      viewport: { width, height: 1000 },
      acceptDownloads: true,
    });
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(origin + '/admin/marketing/', {
      waitUntil: 'domcontentloaded',
    });
    await p.waitForFunction(() => !document.getElementById('workspace').hidden);
    for (const entry of entries) {
      console.log('Review', width, entry.variant);
      await p.selectOption('#campaign', entry.id);
      await p.waitForFunction(
        (name) => document.getElementById('campaignName').value === name,
        entry.variant,
      );
      assert.equal(await p.locator('#signatureEmail').isDisabled(), true);
      assert(
        (await p.locator('#personalizationContract').textContent()).includes(
          'intentionally omitted',
        ),
      );
      const response = p.waitForResponse(
        (r) => r.url().includes('/api/export/' + entry.id) && r.request().method() === 'POST',
      );
      await p.locator('#generate').click();
      const bundle = await (await response).json();
      console.log('Export received', entry.variant);
      assert.equal(bundle.files['OUTREACH_TEMPLATE.html'], entry.html);
      await p.waitForFunction(() => document.querySelectorAll('#downloads a').length === 3);
      if (width >= 768) await p.locator('#wide').click();
      const frame = p.frameLocator('#preview');
      await frame.locator('img').first().waitFor();
      for (let attempt = 0; attempt < 80; attempt++) {
        if (await frame.locator('img').evaluateAll((xs) => xs.every((x) => x.complete))) break;
        await p.waitForTimeout(250);
      }
      const expectedImages = [...entry.html.matchAll(/<img\b/g)].length;
      assert.equal(await frame.locator('img').count(), expectedImages);
      assert(
        await frame
          .locator('img')
          .evaluateAll((images) => images.every((img) => img.complete && img.naturalWidth > 0)),
        'Hosted approved images must decode',
      );
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const previewSize = await frame
        .locator('html')
        .evaluate((el) => ({ viewport: innerWidth, content: el.scrollWidth }));
      console.log('Preview width', previewSize);
      assert(
        previewSize.content <= Math.max(297, previewSize.viewport),
        'Approved master may retain its 297px minimum table width; wider previews must fit.',
      );
      if (width === 390 || width === 1440)
        await p.screenshot({
          path: output + '/' + entry.variant + '-' + width + '.png',
          fullPage: true,
        });
      if (width === 390) {
        for (const name of [
          'OUTREACH_TEMPLATE.html',
          'OUTREACH_TEMPLATE.txt',
          'CAMPAIGN_CONFIG.json',
        ]) {
          const download = p.waitForEvent('download');
          await p.getByRole('link', { name: 'Download ' + name, exact: true }).click();
          const d = await download;
          assert.equal(d.suggestedFilename(), name);
          const target = output + '/browser-exports/' + entry.variant;
          fs.mkdirSync(target, { recursive: true });
          await d.saveAs(target + '/' + name);
          assert.equal(fs.readFileSync(target + '/' + name, 'utf8'), bundle.files[name]);
        }
      }
      report.push({
        width,
        variant: entry.variant,
        realImages: expectedImages,
        threeFiles: true,
        previewSize,
        overflow: previewSize.content > previewSize.viewport,
      });
    }
    // Verify selection cannot carry another variant's private configuration.
    const first = entries[0];
    await p.selectOption('#campaign', first.id);
    await p.waitForFunction(
      (name) => document.getElementById('campaignName').value === name,
      first.variant,
    );
    await p.locator('#campaignName').fill('Private customized artist campaign');
    await p.locator('#saveSettings').click();
    await p.waitForFunction(() => document.getElementById('notice').textContent.includes('saved'));
    await p.selectOption('#campaign', entries[1].id);
    await p.waitForFunction(
      (name) => document.getElementById('campaignName').value === name,
      entries[1].variant,
    );
    await p.selectOption('#campaign', first.id);
    await p.waitForFunction(
      () => document.getElementById('campaignName').value === 'Private customized artist campaign',
    );
    await p.locator('#campaignName').fill(first.variant);
    await p.locator('#saveSettings').click();
    await p.waitForFunction(() => document.getElementById('notice').textContent.includes('saved'));
    await p.close();
  }
  // Preview personalization separately; exported master slots always stay unresolved.
  const { renderTemplateText } = await import(
    process.env.OUTREACH_SOURCE + '/dist/server/draft-template.js'
  );
  for (const entry of entries) {
    const p = await b.newPage({ viewport: { width: 390, height: 900 } });
    const intro =
      'I loved the blue-and-gold river study you shared <script>window.injected=1</script> & its fine details.';
    const html = renderTemplateText(
      entry.html,
      new Map([
        ['recipient_name', 'there'],
        ['intro_paragraph', escapeHtml(intro)],
      ]),
    );
    await p.setContent(html, { waitUntil: 'domcontentloaded' });
    assert((await p.locator('body').innerText()).includes('Hi there,'));
    assert.equal(await p.evaluate(() => window.injected), undefined);
    assert(!html.includes('{{'));
    await p.close();
  }
  assert.equal(errors.length, 0, errors.join('\n'));
  fs.writeFileSync(output + '/browser-validation.json', JSON.stringify(report, null, 2));
  console.log(
    'PASS all twelve tool selections/settings/complete downloads, all actual hosted images per variant and four viewport widths, plus consumer-rendered fallback/conversational intro escaping. No campaigns, contacts or emails created.',
  );
} finally {
  await b.close();
  await new Promise((resolve) => server.close(resolve));
}
