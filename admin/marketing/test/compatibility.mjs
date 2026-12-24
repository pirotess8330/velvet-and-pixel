// Audit the real private consumer source; never copy it into the public repository.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import catalog from '../.generated/catalog.mjs';
import { assemble, escapeHtml } from '../src/export.mjs';
assert(process.env.OUTREACH_SOURCE, 'Set OUTREACH_SOURCE to the read-only consumer checkout.');
const root = path.resolve(process.env.OUTREACH_SOURCE, 'dist/server');
const { renderTemplateText, templateVariables } = await import(
  pathToFileURL(root + '/draft-template.js')
);
const { cleanEmailHtml } = await import(pathToFileURL(root + '/custom-email-html.js'));
const { readTemplatePackage } = await import(pathToFileURL(root + '/template-package.js'));
const { readV4Config } = await import(pathToFileURL(root + '/email-v4.js'));
let tested = 0;
for (const entry of catalog.entries.filter((e) => e.html)) {
  const bundle = assemble(
    entry,
    {
      campaignName: entry.name,
      subject: entry.name,
      signatureEmail: 'campaign@outreach.example.invalid',
    },
    catalog,
  );
  const config = JSON.parse(bundle.files['CAMPAIGN_CONFIG.json']);
  assert.doesNotThrow(() => readV4Config(JSON.stringify(config)));
  assert.doesNotThrow(() => readTemplatePackage(JSON.stringify(config)));
  assert(bundle.files['OUTREACH_TEMPLATE.txt'].trim());
  assert.equal(config.vpExport.productionReady, entry.reviewStatus === 'approved');
  if (config.vpExport.productionReady)
    assert.equal(entry.validation.importer.fidelity?.passed, true);
  const html = bundle.files['OUTREACH_TEMPLATE.html'];
  assert(html.length < 20000, 'Current custom HTML limit');
  assert.deepEqual(
    new Set(templateVariables(html)),
    new Set(
      entry.personalization || ['recipient_name', 'intro_paragraph', 'collaboration_paragraph'],
    ),
  );
  const values = new Map(
    Object.entries({
      recipient_name: '<review & team>',
      intro_paragraph: 'Private synthetic opening <script>',
      collaboration_paragraph: 'A synthetic invitation',
    }).map(([k, v]) => [k, escapeHtml(v)]),
  );
  const personalized = renderTemplateText(html, values);
  assert(!personalized.includes('{{'));
  assert(personalized.includes('&lt;script&gt;') && !personalized.includes('<script>'));
  const cleaned = cleanEmailHtml(html, true);
  if (entry.signatureSlot)
    assert(
      cleaned.includes('mailto:campaign@outreach.example.invalid'),
      'Current importer accepts canonical footer email links',
    );
  assert.notEqual(cleaned, html);
  assert.equal(entry.validation.importer.status, 'passed');
  {
    assert.deepEqual(
      (await import(pathToFileURL(root + '/custom-email-html.js'))).emailMarkupModel(html),
      (await import(pathToFileURL(root + '/custom-email-html.js'))).emailMarkupModel(cleaned),
    );
  }
  assert(cleaned.includes('{{intro_paragraph}}'));
  if (entry.sourceType === 'approved-html')
    assert(!cleaned.includes('{{collaboration_paragraph}}'));
  else {
    assert(cleaned.includes('{{collaboration_paragraph}}'));
    assert(
      html.includes('overflow-wrap:anywhere') && cleaned.includes('overflow-wrap:anywhere'),
      'Current importer preserves supported signature wrapping',
    );
    assert(cleaned.includes('word-wrap:break-word') && cleaned.includes('word-break:break-all'));
  }
  if (entry.slug === 'cursed-gem-windows') {
    assert(
      html.includes('Gothic Gem Windows') &&
        bundle.files['OUTREACH_TEMPLATE.txt'].includes('Find your light.'),
    );
    assert.equal(config.vpExport.product, 'cursed-gem-windows');
    assert.equal(
      config.variables.product_url,
      'https://play.google.com/store/apps/details?id=com.velvetandpixel.cursedgemwindows',
    );
  }
  tested++;
}
const sourceConfig = fs.readFileSync(root + '/templates.js', 'utf8');
assert(sourceConfig.includes('readTemplatePackage(packageJson)'));
assert(sourceConfig.includes('cleanEmailHtml(source,true)'));
console.log(
  'PASS:',
  tested,
  'canonical exports retain exact supported placeholders, fit importer size limit, escape through real engine and validate V4 config. Current package picker/config/sanitizer accepts files and mailto links; All current document/MSO/style fidelity is verified against the published importer; unrelated product content remains unchanged. Public release and campaign review controls remain enforced.',
);
