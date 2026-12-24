import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import catalog from '../.generated/catalog.mjs';
import { assemble, FILES, escapeHtml } from '../src/export.mjs';
import { CampaignState } from '../src/worker.mjs';
import { validateConsumerVariables } from '../../../marketing/lib/validate.mjs';
const slug = 'velvet-and-pixel-commercial-development';
const project = JSON.parse(
  fs.readFileSync('marketing/projects/commercial-development/project.json'),
);
const entries = catalog.entries.filter((e) => e.slug === slug);
const expectedVariants = [
  'spokane-visual-artists',
  'nationwide-visual-artists',
  'spokane-beauty',
  'nationwide-beauty',
  'spokane-photography',
  'nationwide-photography',
  'spokane-hair-barbering',
  'nationwide-hair-barbering',
  'spokane-jewelry',
  'nationwide-jewelry',
  'spokane-pottery-ceramics',
  'nationwide-pottery-ceramics',
];
assert.deepEqual(
  entries.map((e) => e.variant),
  expectedVariants,
);
const map = new Map(),
  storage = {
    get: async (k) => map.get(k),
    put: async (k, v) => map.set(k, structuredClone(v)),
  };
const state = new CampaignState({ storage }, {}),
  sha = (s) => createHash('sha256').update(s).digest('hex');
const report = [];
let consumer;
if (process.env.OUTREACH_SOURCE) {
  const root = path.resolve(process.env.OUTREACH_SOURCE, 'dist/server');
  const load = (name) => import(pathToFileURL(path.join(root, name)).href);
  consumer = {
    ...(await load('custom-email-html.js')),
    ...(await load('template-package.js')),
    ...(await load('email-v4.js')),
    ...(await load('draft-template.js')),
    ...(await load('contact-file.js')),
  };
  assert(
    fs
      .readFileSync(path.join(root, 'drafts.js'), 'utf8')
      .includes('recipient_name:contact.name || contact.company || "there"'),
    'Current consumer recipient fallback changed; reconcile before claiming compatibility.',
  );
}
for (const entry of entries) {
  const spec = project.variants.find((v) => v.id === entry.variant),
    initial = await state.settings(entry.id);
  assert.equal(initial.value.campaignName, entry.variant);
  assert.equal(initial.value.signatureEmail, '');
  const bundle = assemble(entry, initial.value, catalog),
    files = bundle.files;
  assert.deepEqual(Object.keys(files), FILES);
  const html = files[FILES[0]],
    text = files[FILES[1]],
    config = JSON.parse(files[FILES[2]]);
  assert.equal(sha(html), spec.htmlSha256);
  assert.equal(sha(text), spec.textSha256);
  assert.equal(
    html,
    fs.readFileSync('marketing/projects/commercial-development/' + spec.html, 'utf8'),
  );
  assert.deepEqual(config.vpExport.personalization, ['recipient_name', 'intro_paragraph']);
  assert(!Object.hasOwn(config.variables, 'collaboration_paragraph'));
  for (const body of [html, text]) {
    assert(!body.includes('{{collaboration_paragraph}}'));
    assert(body.includes('{{intro_paragraph}}') && body.includes('{{recipient_name}}'));
    assert(body.includes('Ilia Standish'));
    assert(body.includes('601 W Maxwell Ave'));
    assert(body.includes('unsubscribe'));
  }
  assert.equal(config.vpExport.variant, entry.variant);
  assert.equal(config.vpExport.campaignName, entry.variant);
  validateConsumerVariables(config.variables);
  assert(html.length < 20000 && text.trim().length < 4000);
  if (entry.variant.startsWith('nationwide-')) {
    assert(html.includes('$300') && html.includes('$500'));
    assert(!html.includes('$250') && !html.includes('$400'));
    assert(
      !html.includes('spokane-local-creative-program') &&
        !text.includes('SPOKANE LOCAL CREATIVE PROGRAM'),
    );
  } else {
    assert(html.includes('$250') && html.includes('$400'));
    assert(html.includes('spokane-local-creative-program'));
  }
  assert(html.includes(spec.websiteUrl));
  assert(text.includes(spec.websiteUrl));
  assert(html.includes('/start-a-project/?profession=' + spec.professionId));
  assert(html.includes('/portfolio/design-concepts/professions/' + spec.professionId + '/'));
  for (const concept of spec.conceptIds) {
    const url = 'https://velvetandpixel.com/portfolio/design-concepts/' + concept + '/';
    assert(html.includes(url) && text.includes(url));
  }
  assert(spec.conceptIds.length > 0);
  if (entry.variant.endsWith('pottery-ceramics')) assert.deepEqual(spec.conceptIds, ['ceramics']);
  if (entry.variant.endsWith('hair-barbering'))
    assert.deepEqual(spec.conceptIds, ['hair-stylist', 'barbershop']);

  const customized = {
    ...initial.value,
    campaignName: 'My independent ' + entry.variant,
    subject: 'Private chosen subject',
    signatureEmail: 'sender@example.invalid',
  };
  await state.update(entry.id, {
    revision: initial.revision,
    value: customized,
  });
  assert.deepEqual((await state.settings(entry.id)).value, customized);
  assert.equal(
    assemble(entry, customized, catalog).files[FILES[0]],
    html,
    'A private sender/footer setting must never rewrite the approved signature or HTML.',
  );
  if (consumer) {
    consumer.readTemplatePackage(files[FILES[2]]);
    consumer.readV4Config(files[FILES[2]]);
    assert.deepEqual(
      consumer.emailMarkupModel(html),
      consumer.emailMarkupModel(consumer.cleanEmailHtml(html, true)),
    );
    assert.equal(text, consumer.plainTextFromEmailHtml(html) + '\n');
    assert(consumer.emailDestinations(html).length <= 20);
    const contacts = consumer.readContactFile(
      'fixture.csv',
      'Name,Email,Intro Paragraph\nArtist,artist@example.invalid,"I loved the contrast in your river study <script>alert(1)</script> & its quiet blue palette."\n,empty@example.invalid,"The small ink drawing you shared caught my eye."',
    );
    assert(!Object.hasOwn(contacts[0], 'collaboration_paragraph'));
    for (const contact of contacts) {
      const values = {
        recipient_name: contact.name || contact.company || 'there',
        intro_paragraph: contact.intro_paragraph,
      };
      const rendered = consumer.renderTemplateText(
        html,
        new Map(Object.entries(values).map(([k, v]) => [k, escapeHtml(v)])),
      );
      assert(!consumer.templateVariables(rendered).length);
      assert(!rendered.includes('<script>'));
      assert(!rendered.includes('collaboration_paragraph'));
      assert(rendered.includes('Hi ' + values.recipient_name + ','));
      if (contact.name) assert(rendered.includes('&lt;script&gt;') && rendered.includes('&amp;'));
    }
  }
  report.push({
    variant: entry.variant,
    htmlCharacters: html.length,
    textCharacters: text.length,
    sourceHash: sha(html),
    profession: spec.professionId,
    conceptIds: spec.conceptIds,
    prices: entry.variant.startsWith('spokane-') ? [250, 400] : [300, 500],
    threeFiles: true,
    collaborationOmitted: true,
    consumer: consumer ? 'passed' : 'pinned audit: ' + entry.validation.importer.status,
  });
}
// The twelve settings keys remain independent, including after one variant is edited.
assert.equal(new Set(entries.map((e) => e.id)).size, 12);
for (const entry of entries)
  assert.equal(
    (await state.settings(entry.id)).value.campaignName,
    'My independent ' + entry.variant,
  );
const existing = catalog.entries.find((e) => e.slug === 'wheres-my-stuff');
const old = await state.settings(existing.id);
await state.update(existing.id, {
  revision: old.revision,
  value: {
    ...old.value,
    campaignName: 'Preserve old custom campaign',
    subject: 'Preserve old custom subject',
    signatureEmail: 'old@example.invalid',
  },
});
await state.settings(entries[0].id);
assert.equal((await state.settings(existing.id)).value.subject, 'Preserve old custom subject');
const reportDir = process.env.COMMERCIAL_REPORT_DIR || '.internal/commercial-template-validation';
fs.mkdirSync(reportDir, { recursive: true });
fs.writeFileSync(path.join(reportDir, 'export-validation.json'), JSON.stringify(report, null, 2));
console.log(
  'PASS all twelve approved commercial sources, independent settings/defaults, exact HTML bytes, text/prices/links, two-slot contract, fixed signature and unchanged existing saved settings. ' +
    (consumer
      ? 'Current consumer package/render/CSV/fallback/escaping/fidelity checks passed.'
      : 'Current consumer audit pinned; run with OUTREACH_SOURCE for direct validation.'),
);
