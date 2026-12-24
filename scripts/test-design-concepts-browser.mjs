// Read-only built-site QA: no inquiry submission, mail, contact or campaign writes.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {
  concepts,
  categories,
  conceptsFor,
  conceptPath,
  collectionPath,
  inquiryPath,
} from '../src/data/design-concepts/index.mjs';
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    '/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs'
);
const root = path.resolve('dist'),
  output = process.env.CONCEPT_REPORT_DIR || '/workspace/artifacts/food-beverage-concepts';
fs.mkdirSync(output, { recursive: true });
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};
const server = http.createServer((req, res) => {
  try {
    let name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (name.endsWith('/')) name += 'index.html';
    const file = path.resolve(root, '.' + name);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch {
    res.writeHead(400);
    res.end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--no-sandbox'],
});
const errors = [],
  report = [];
const page = await browser.newPage();
page.on('pageerror', (e) => errors.push(e.message));
async function visit(route) {
  const r = await page.goto(base + route, { waitUntil: 'domcontentloaded' });
  assert.equal(r.status(), 200);
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  if (overflow) console.log('Overflow details', route, await page.locator('main *').evaluateAll(xs => xs.filter(x => x.getBoundingClientRect().right > innerWidth).map(x => ({tag:x.tagName,class:x.className,text:x.textContent.slice(0,70),right:x.getBoundingClientRect().right})).slice(-12)));
  assert(!overflow, 'Horizontal overflow: ' + route);
}
async function images() {
  await page.locator('main img[src]').evaluateAll((xs) => xs.forEach((x) => (x.loading = 'eager')));
  await page.waitForFunction(() =>
    [...document.querySelectorAll('main img[src]')].every((x) => x.complete && x.naturalWidth > 0),
  );
}
try {
  for (const width of [320, 390, 768, 1440]) {
    console.log('Gallery viewport', width);
    await page.setViewportSize({ width, height: 900 });
    await visit('/portfolio/design-concepts/');
    assert.equal(await page.locator('[data-collection-id]').count(), 6);
    assert.equal(await page.locator('[data-concept-id]').count(), 18);
    await images();
    for (const category of categories)
      assert.equal(
        await page.locator('[data-collection-id="' + category.id + '"] h3 a').getAttribute('href'),
        collectionPath(category.id),
      );
    const preview = page.locator('[data-concept-preview]').first();
    await preview.click();
    await page.locator('#concept-preview-image').evaluate((img) => img.decode());
    assert(await page.locator('#concept-preview').evaluate((d) => d.open));
    await page.locator('#concept-preview-zoom').click();
    assert.equal(await page.locator('#concept-preview-zoom').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Escape');
    assert(await preview.evaluate((el) => el === document.activeElement));
    if (width === 390 || width === 1440)
      await page.screenshot({ path: output + '/gallery-' + width + '.png', fullPage: true });
    for (const category of categories) {
      await visit(collectionPath(category.id));
      assert.equal(await page.locator('[data-concept-id]').count(), 3);
      for (const concept of conceptsFor(category.id))
        assert.equal(
          await page
            .locator('[data-concept-id="' + concept.id + '"] .concept-actions a')
            .last()
            .getAttribute('href'),
          inquiryPath(concept),
        );
      await images();
      await visit('/services-for/' + category.id + '/');
      assert.equal(await page.locator('[data-concept-id]').count(), 3);
    }
    report.push({
      width,
      collections: 6,
      concepts: 18,
      services: 6,
      imagesDecoded: true,
      preview: true,
      overflow: false,
    });
  }
  for (const concept of concepts) {
    await page.setViewportSize({ width: 390, height: 900 });
    await visit(conceptPath(concept.id));
    await images();
    assert.equal(await page.locator('#related-concepts').count(), 1);
    assert.equal(await page.locator('[data-concept-id]').count(), 2);
    assert.equal(
      await page.locator('.concept-interest .button').getAttribute('href'),
      inquiryPath(concept),
    );
    assert(
      (await page.locator('.concept-disclosure').innerText()).includes(
        'not completed client projects',
      ),
    );
    await visit(inquiryPath(concept));
    await page.waitForFunction(() =>
      document.querySelector('textarea[name="description"]').value.includes('Design reference:'),
    );
    assert(
      (await page.locator('textarea[name="description"]').inputValue()).includes(
        'https://velvetandpixel.com' + conceptPath(concept.id),
      ),
    );
  }
  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto(base + '/portfolio/design-concepts/');
  for (const category of categories)
    assert.equal(
      await plain.locator('[data-collection-id="' + category.id + '"] h3 a').getAttribute('href'),
      collectionPath(category.id),
    );
  await plain.locator('[data-collection-id="photographers"] h3 a').click();
  assert.equal(await plain.locator('[data-concept-id]').count(), 3);
  await context.close();
  assert.deepEqual(errors, []);
  fs.writeFileSync(output + '/gallery-browser.json', JSON.stringify(report, null, 2));
  console.log(
    'PASS 6 collection cards/collections/services at four widths, all18 full images/detail/related/inquiry references, enlargement/zoom/Escape/focus, and no-JS discovery. No submissions.',
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
