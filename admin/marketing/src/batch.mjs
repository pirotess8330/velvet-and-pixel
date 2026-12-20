import { assemble, digest, FILES } from './export.mjs';
const fault = (message, status = 400) => Object.assign(Error(message), { status });
export function batchSelection(input, catalog) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(k => !['catalogRevision', 'templateIds'].includes(k))) throw fault('Only a catalog revision and selected template IDs are accepted.');
  if (input.catalogRevision !== catalog.revision) throw fault('The template catalog changed. Reload and review your selection.', 409);
  if (!Array.isArray(input.templateIds) || !input.templateIds.length || input.templateIds.length > 100 || input.templateIds.some(id => typeof id !== 'string' || !catalog.entries.some(e => e.id === id && e.html)) || new Set(input.templateIds).size !== input.templateIds.length) throw fault('Select between 1 and 100 unique registered templates.');
  return [...input.templateIds].sort();
}
// A transport-neutral snapshot. No recipient data, drafts, Drive writes or downstream calls.
export const canonicalJson = value => {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonicalJson(value[key])).join(',') + '}';
  return JSON.stringify(value);
};
export async function assembleBatch(catalog, snapshots) {
  const templates = [];
  for (const { id, settings } of [...snapshots].sort((a,b) => a.id.localeCompare(b.id))) {
    const entry = catalog.entries.find(e => e.id === id);
    const bundle = assemble(entry, settings.value, catalog);
    const hashes = {};
    for (const name of FILES) hashes[name] = await digest(bundle.files[name]);
    templates.push({
      templateId: entry.id,
      productId: entry.slug,
      presentation: { variant: entry.variant, ...(entry.chapel ? { chapelId: entry.chapel, messagePurpose: entry.messagePurpose } : {}) },
      revisions: { settings: settings.revision, manifest: entry.manifestRevision, template: entry.templateRevision },
      packageRevision: await digest(JSON.stringify(FILES.map(name => [name, hashes[name]]))),
      files: bundle.files,
      fileHashes: hashes,
      productionReady: bundle.ready,
      validation: bundle.validation,
    });
  }
  const snapshot = {
    format: 'vp-template-batch',
    schemaVersion: 1,
    producer: { id: 'vp-campaign-asset-manager', catalogRevision: catalog.revision, sharedComponents: { footer: {
      htmlSha256: catalog.revisions['marketing/templates/shared-footer.html'],
      plainTextSha256: catalog.revisions['marketing/templates/shared-footer.txt'],
    } } },
    templates,
  };
  return { ...snapshot, batchRevision: await digest(canonicalJson(snapshot)) };
}
