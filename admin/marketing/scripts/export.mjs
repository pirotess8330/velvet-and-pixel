// Owner-local download fallback, using the same built artifact/assembler as the Worker.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import catalog from '../.generated/catalog.mjs';
import { assemble, validSettings } from '../src/export.mjs';
const [id, privateFile, outPath] = process.argv.slice(2);
assert(
  id && privateFile && outPath,
  'Usage: node admin/marketing/scripts/export.mjs <slug:variant> <private-settings.json> <private-output-directory>',
);
const entry = catalog.entries.find((e) => e.id === id);
assert(entry, 'Unknown canonical product');
const raw = JSON.parse(fs.readFileSync(privateFile));
const settings = validSettings(raw[id]);
const out = path.resolve(outPath);
if (out === process.cwd() || out.startsWith(process.cwd() + path.sep))
  assert.equal(
    spawnSync('git', [
      'check-ignore',
      '-q',
      '--no-index',
      '--',
      path.join(out, 'OUTREACH_TEMPLATE.html'),
    ]).status,
    0,
    'Generated files must stay private/ignored, never in public source',
  );
const bundle = assemble(entry, settings, catalog);
fs.mkdirSync(out, { recursive: true, mode: 0o700 });
for (const [name, body] of Object.entries(bundle.files))
  fs.writeFileSync(path.join(out, name), body, { mode: 0o600 });
console.log(
  'Exported three private canonical files. Import status:',
  bundle.validation.importer.status,
  'Production ready:',
  bundle.ready,
  '. No email sent.',
);
