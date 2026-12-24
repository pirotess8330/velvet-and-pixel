export { EXPORT_FILES as FILES } from '../../../marketing/lib/product-config.mjs';
import { EXPORT_FILES as FILES } from '../../../marketing/lib/product-config.mjs';
export const escapeHtml = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
export function validSettings(value) {
  const allowed = ['campaignName', 'subject', 'signatureEmail', 'folderId'];
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((k) => !allowed.includes(k))
  )
    throw Error('Unknown campaign setting.');
  for (const k of allowed)
    if (
      typeof value[k] !== 'string' ||
      value[k].length > (k === 'subject' ? 160 : 254) ||
      /[\r\n\x00-\x1f]/.test(value[k])
    )
      throw Error('Invalid ' + k);
  if (!value.campaignName.trim() || !value.subject.trim())
    throw Error('Campaign name and subject are required.');
  if (
    value.signatureEmail &&
    !/^[A-Za-z0-9._+-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$/.test(
      value.signatureEmail,
    )
  )
    throw Error('Use a plain campaign signature address.');
  if (value.folderId && !/^[A-Za-z0-9_-]{10,150}$/.test(value.folderId))
    throw Error('Invalid Drive folder ID.');
  return Object.fromEntries(allowed.map((k) => [k, value[k].trim()]));
}
export async function digest(s) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('');
}
export function assemble(entry, settings, catalog) {
  if (!entry?.html)
    throw Object.assign(Error('Canonical product manifest is required.'), {
      status: 409,
    });
  const contact =
    settings.signatureEmail ||
    entry.productConfig?.supportEmail ||
    (entry.sourceType === 'approved-html' ? '' : 'velvetandpixel@gmail.com');
  const html = entry.signatureSlot
    ? entry.html.replaceAll(entry.signatureSlot, escapeHtml(contact))
    : entry.html;
  const text = entry.signatureSlot
    ? entry.plainText.replaceAll(entry.signatureSlot, contact)
    : entry.plainText;
  const personalization = entry.personalization || [
    'recipient_name',
    'intro_paragraph',
    'collaboration_paragraph',
  ];
  const validation = {
    ...entry.validation,
    exportSize: {
      characters: html.length,
      limit: 20000,
      passed: html.length <= 20000,
    },
  };
  const ready =
    entry.reviewStatus === 'approved' &&
    validation.importer.status === 'passed' &&
    validation.exportSize.passed;
  const config = {
    variables: {
      ...entry.links,
      ...(personalization.includes('collaboration_paragraph')
        ? { collaboration_paragraph: entry.invitation }
        : {}),
    },
    releaseState: entry.release.status === 'released' ? 'released' : 'unreleased',
    vpExport: {
      version: 1,
      product: entry.slug,
      variant: entry.chapel
        ? entry.chapel === 'general'
          ? 'default'
          : entry.chapel
        : entry.variant,
      ...(entry.chapel
        ? {
            chapelId: entry.chapel,
            messagePurpose: entry.messagePurpose,
            creativeStatus: entry.creativeStatus,
          }
        : {}),
      campaignName: settings.campaignName,
      subject: settings.subject,
      signatureEmail: contact,
      catalogRevision: catalog.revision,
      manifestRevision: entry.manifestRevision,
      templateRevision: entry.templateRevision,
      productionReady: ready,
      validation,
      importInstructions:
        (entry.validation.importer.packageImporter
          ? 'Current Outreach supports its three-file package picker. Select HTML, plain-text and CAMPAIGN_CONFIG.json together. The importer sanitizes HTML on save; check the separate fidelity validation before production use. Review before use.'
          : 'Load HTML into Custom HTML, paste text into Message and set subject; V4 config uses variables/releaseState. Package-picker availability is unverified in this build. Review before use.') +
        (entry.slug === 'cursed-gem-windows' && entry.chapel
          ? ' Use the current Outreach Manager Template Variant assignment. ' +
            (entry.chapel === 'general'
              ? 'Blank Template Variant uses the campaign default.'
              : 'Template Variant: ' + entry.chapel + '. Blank uses the campaign default.') +
            ' Preserve real Industry and Audience values. Choose introduction or release follow-up for the campaign; no purpose CSV field is required.'
          : ''),
      personalization,
      ...(personalization.includes('collaboration_paragraph')
        ? { optionalCollaborationDefault: entry.invitation }
        : {}),
    },
  };
  return {
    files: {
      [FILES[0]]: html,
      [FILES[1]]: text,
      [FILES[2]]: JSON.stringify(config, null, 2) + '\n',
    },
    ready,
    validation,
  };
}
