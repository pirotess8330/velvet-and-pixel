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
  const html = bundle.files['OUTREACH_TEMPLATE.html'];
  assert(html.length < 20000, 'Current custom HTML limit');
  assert.deepEqual(
    new Set(templateVariables(html)),
    new Set(['recipient_name', 'intro_paragraph', 'collaboration_paragraph']),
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
  assert.throws(
    () => cleanEmailHtml(html, true),
    /HTTPS addresses/,
    'Audited importer rejects canonical mailto, not silently accepted',
  );
  assert.equal(entry.validation.importer.status, 'blocked');
  tested++;
}
const sourceConfig = fs.readFileSync(root + '/templates.js', 'utf8');
assert(
  !sourceConfig.includes('CAMPAIGN_CONFIG.json'),
  'Re-audit new JSON importer if consumer adds it',
);
console.log(
  'PASS:',
  tested,
  'canonical exports retain exact supported placeholders, fit importer size limit, escape through real engine and validate V4 config. BLOCKER CONFIRMED: actual sanitizer rejects canonical mailto footer; no automatic JSON campaign import.',
);
