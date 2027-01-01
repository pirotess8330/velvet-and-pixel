// Canonical Node renderer runs at build time; Worker only assembles its vetted slots.
import fs from 'node:fs';
import { resolveChapel, CHAPEL_PURPOSES } from '../../../marketing/lib/chapel.mjs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { renderEmail } from '../../../marketing/lib/render.mjs';
import { validateProduct } from '../../../marketing/lib/validate.mjs';
import { getProductWebsite } from '../../../src/data/product-websites.ts';
import { productConfiguration } from '../../../marketing/lib/product-config.mjs';
import { commercialProjectEntries, commercialProjectInputs } from '../src/commercial-project.mjs';
const output = 'admin/marketing/.generated';
fs.mkdirSync(output, { recursive: true });
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const inputs = [
  'admin/marketing/scripts/build.mjs',
  'admin/marketing/src/export.mjs',
  'admin/marketing/src/commercial-project.mjs',
  ...commercialProjectInputs(),
  'public/email-media/manifest.json',
  'marketing/lib/render.mjs',
  'marketing/lib/product-config.mjs',
  'marketing/lib/chapel.mjs',
  'src/data/product-websites.ts',
  'marketing/lib/validate.mjs',
  'marketing/product-manifest.schema.json',
  'marketing/consumer-variables.schema.json',
  ...fs
    .readdirSync('marketing/templates')
    .sort()
    .map((n) => 'marketing/templates/' + n),
];
const revisions = Object.fromEntries(inputs.map((p) => [p, sha(fs.readFileSync(p))]));
const media = JSON.parse(fs.readFileSync('public/email-media/manifest.json'));
const sentinels = {
  name: 'VP_EXPORT_NAME_992',
  intro: 'VP_EXPORT_INTRO_992',
  collaboration: 'VP_EXPORT_COLLAB_992',
  signature: 'vp-export-signature@example.invalid',
};
const auditPath = 'admin/marketing/importer-audit.json';
const savedAudit = fs.existsSync(auditPath) ? JSON.parse(fs.readFileSync(auditPath)) : null;
const auditEntries = {};
let packageImporter = null,
  sourceCommit = null;
let importer = null,
  importerRevision = null;
if (process.env.OUTREACH_SOURCE) {
  const dir = path.resolve(process.env.OUTREACH_SOURCE);
  importer = await import(pathToFileURL(path.join(dir, 'dist/server/custom-email-html.js')).href);
  importerRevision = sha(fs.readFileSync(path.join(dir, 'dist/server/custom-email-html.js')));
  sourceCommit = execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim();
  const packagePath = path.join(dir, 'dist/server/template-package.js');
  if (fs.existsSync(packagePath)) packageImporter = await import(pathToFileURL(packagePath).href);
}
function auditHtml(html, id) {
  let result = {
    status: 'unverified',
    message: 'Supply OUTREACH_SOURCE to audit the actual importer.',
  };
  if (importer) {
    try {
      const cleaned = importer.cleanEmailHtml(html, true);
      const fidelity = importer.emailMarkupModel
        ? {
            source: sha(JSON.stringify(importer.emailMarkupModel(html))),
            imported: sha(JSON.stringify(importer.emailMarkupModel(cleaned))),
          }
        : null;
      const preserved =
        cleaned === html || Boolean(fidelity && fidelity.source === fidelity.imported);
      result = {
        ...(fidelity ? { fidelity: { ...fidelity, passed: preserved } } : {}),
        status: preserved ? 'passed' : 'changed',
        message: preserved
          ? 'Actual importer preserves audited structure, text, images, styles, document metadata and Outlook wrappers.'
          : 'Importer accepts the package but removes email styles/metadata; fidelity needs approval.',
        revision: importerRevision,
        removedStyles: [
          'overflow-wrap',
          'word-wrap',
          'word-break',
          '-webkit-text-size-adjust',
        ].filter((p) => html.includes(p + ':') && !cleaned.includes(p + ':')),
      };
    } catch (error) {
      result = {
        status: 'blocked',
        message: error.message,
        revision: importerRevision,
      };
    }
  }
  if (importer) {
    result.packageImporter = Boolean(packageImporter?.readTemplatePackage);
    result.sourceCommit = sourceCommit;
    auditEntries[id] = { htmlSha256: sha(html), ...result };
  } else {
    const audited = savedAudit?.entries?.[id];
    // A passed report needs actual consumer proof plus the exact canonical input hash.
    const proven =
      audited?.status === 'passed' &&
      audited.fidelity?.passed === true &&
      audited.fidelity.source === audited.fidelity.imported &&
      /^[a-f0-9]{40}$/.test(audited.sourceCommit || '') &&
      /^[a-f0-9]{64}$/.test(audited.revision || '');
    if (
      audited?.htmlSha256 === sha(html) &&
      (['blocked', 'changed'].includes(audited.status) || proven)
    )
      result = {
        ...audited,
        evidence: 'Pinned audit of published consumer source; matching canonical HTML hash.',
      };
  }

  return result;
}
const entries = [];
for (const file of fs
  .readdirSync('marketing/products')
  .filter((n) => n.endsWith('.json'))
  .sort()) {
  const baseProduct = JSON.parse(fs.readFileSync('marketing/products/' + file));
  const dimensions =
    baseProduct.slug === 'cursed-gem-windows'
      ? [
          ...['general', ...Object.keys(media.products[baseProduct.slug].media.chapels)].flatMap(
            (chapel) =>
              CHAPEL_PURPOSES.map((messagePurpose) => ({
                chapel,
                messagePurpose,
              })),
          ),
        ]
      : [null];
  for (const dimension of dimensions) {
    const resolved = dimension
      ? resolveChapel(baseProduct, media, dimension)
      : { product: baseProduct, metadata: null };
    const product = resolved.product;
    validateProduct(product, media);
    const productConfig = productConfiguration(product, getProductWebsite(product.slug));
    const variants = Object.keys(product.campaignVariants || {});
    if (!variants.length) variants.push('default');
    for (const variant of variants) {
      const selected = variant === 'default' ? undefined : variant;
      const exportVariant = dimension
        ? dimension.chapel === 'general' && dimension.messagePurpose === 'general-introduction'
          ? 'default'
          : dimension.chapel + '--' + dimension.messagePurpose
        : variant;
      const result = renderEmail(product, {
        media,
        variant: selected,
        ...(dimension || {}),
        greeting: 'Hello ' + sentinels.name + ',',
        opening: sentinels.intro,
        collaboration: sentinels.collaboration,
        signatureEmail: sentinels.signature,
      });
      const tokens = {
        [sentinels.name]: '{{recipient_name}}',
        [sentinels.intro]: '{{intro_paragraph}}',
        [sentinels.collaboration]: '{{collaboration_paragraph}}',
      };
      const convert = (s) => {
        for (const [from, to] of Object.entries(tokens)) {
          assert.equal(s.split(from).length, 2, 'Canonical slot must occur exactly once');
          s = s.replaceAll(from, to);
        }
        return s;
      };
      const html = convert(result.html),
        plainText = convert(result.plainText);
      const campaign = product.campaignVariants?.[variant];
      const links = {
        product_url:
          product.release.status === 'released'
            ? productConfig.googlePlayUrl
            : productConfig.websiteUrl,
        website_url: productConfig.websiteUrl,
        trailer_url: productConfig.trailerUrl,
        logo_url: product.shared.wordmark.url,
        artwork_url: campaign?.banner?.url || productConfig.artwork?.url,
      };
      const validation = {
        ...(dimension
          ? {
              creative: {
                status: 'pending',
                message:
                  'Approved chapel master HTML and purpose copy are not delivered; review fixture uses the existing canonical general pitch.',
              },
            }
          : {}),
        canonical: true,
        importer: {
          status: 'unverified',
          message: 'Supply OUTREACH_SOURCE to audit the actual importer.',
        },
      };
      validation.importer = auditHtml(html, product.slug + ':' + exportVariant);
      entries.push({
        id: product.slug + ':' + exportVariant,
        ...(dimension && exportVariant !== 'default'
          ? { settingsParentId: product.slug + ':default' }
          : {}),
        ...(dimension
          ? {
              chapel: dimension.chapel,
              messagePurpose: dimension.messagePurpose,
              chapelChoices: Object.values(media.products[product.slug].media.chapels).map((c) => ({
                id: c.id,
                name: c.displayName,
                enabled: true,
                palette: c.palette,
              })),
              themePreview:
                dimension.chapel === 'general'
                  ? null
                  : media.assets.find(
                      (a) =>
                        a.id ===
                        media.products[product.slug].media.chapels[dimension.chapel].roundWindow,
                    ),
              creativeStatus: resolved.metadata?.creativeStatus,
            }
          : {}),
        slug: product.slug,
        variant: exportVariant,
        name: productConfig.displayName,
        productConfig,
        formerNames: product.formerNames || [],
        defaultSubject: campaign?.emailCopy?.subject || product.emailCopy?.subject,
        category: product.category,
        icon: product.appIcon,
        reviewStatus: dimension ? 'marketing-review' : product.reviewStatus,
        release: product.release,
        manifestRevision: sha(fs.readFileSync('marketing/products/' + file)),
        templateRevision: sha(JSON.stringify(revisions)),
        html,
        plainText,
        signatureSlot: sentinels.signature,
        links,
        invitation: campaign?.emailCopy?.invitationPrefix ? '' : campaign?.emailCopy?.invitation || product.emailCopy?.invitation || '',
        validation,
      });
    }
  }
}
entries.push(
  ...commercialProjectEntries({
    templateRevision: sha(JSON.stringify(revisions)),
    auditHtml,
  }),
);
for (const [slug, p] of Object.entries(media.products))
  if (!entries.some((e) => e.slug === slug))
    entries.push({
      id: slug + ':default',
      slug,
      variant: 'default',
      name: p.name || slug,
      icon: media.assets.find((a) => a.id === p.media?.appIcon),
      manifestRevision: 'media-only:' + sha(JSON.stringify(p)),
      release: {
        label: p.releaseStatus?.marketingLabel || 'Canonical product registration required',
      },
      reviewStatus: 'unregistered',
      validation: {
        canonical: false,
        importer: {
          status: 'blocked',
          message:
            'Public media exists, but there is no canonical product manifest. Register/approve it before export.',
        },
      },
    });
const catalog = {
  schemaVersion: 1,
  revision: sha(JSON.stringify(entries) + JSON.stringify(revisions)),
  revisions,
  entries,
};
fs.writeFileSync(
  output + '/catalog.mjs',
  '// Generated by the canonical marketing renderer. Do not hand-edit or commit.\nexport default ' +
    JSON.stringify(catalog) +
    ';\n',
);
for (const name of ['ui.html', 'ui.js', 'ui.css'])
  fs.writeFileSync(
    output + '/' + name.replace('.', '-') + '.mjs',
    'export default ' +
      JSON.stringify(fs.readFileSync('admin/marketing/src/' + name, 'utf8')) +
      ';\n',
  );
if (importer && process.env.WRITE_IMPORTER_AUDIT === '1')
  fs.writeFileSync(
    auditPath,
    JSON.stringify(
      {
        version: 1,
        auditedAt: new Date().toISOString().slice(0, 10),
        entries: auditEntries,
      },
      null,
      2,
    ) + '\n',
  );
console.log(
  'Built protected catalog:',
  entries.length,
  'campaign presentations; importer audit',
  importer ? 'executed' : savedAudit ? 'pinned report (matching entries only)' : 'UNVERIFIED',
);
console.log(entries.map((e) => e.id + ': ' + e.validation.importer.status).join('\n'));
