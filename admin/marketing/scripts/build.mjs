// Canonical Node renderer runs at build time; Worker only assembles its vetted slots.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { renderEmail, campaignGreeting } from '../../../marketing/lib/render.mjs';
import { validateProduct } from '../../../marketing/lib/validate.mjs';
import { getProductWebsite } from '../../../src/data/product-websites.ts';
import { productConfiguration } from '../../../marketing/lib/product-config.mjs';
const output = 'admin/marketing/.generated';
fs.mkdirSync(output, { recursive: true });
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const inputs = [
  'admin/marketing/scripts/build.mjs',
  'admin/marketing/src/export.mjs',
  'admin/marketing/src/package-zip.mjs',
  'public/email-media/manifest.json',
  'marketing/lib/render.mjs',
  'marketing/lib/product-config.mjs',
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
let packageImporter = null, sourceCommit = null;
let importer = null,
  importerRevision = null;
if (process.env.OUTREACH_SOURCE) {
  const dir = path.resolve(process.env.OUTREACH_SOURCE);
  importer = await import(pathToFileURL(path.join(dir, 'dist/server/custom-email-html.js')).href);
  importerRevision = sha(fs.readFileSync(path.join(dir, 'dist/server/custom-email-html.js')));
  sourceCommit = execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], {encoding:'utf8'}).trim();
  const packagePath = path.join(dir, 'dist/server/template-package.js');
  if (fs.existsSync(packagePath)) packageImporter = await import(pathToFileURL(packagePath).href);
}
const entries = [];
for (const file of fs
  .readdirSync('marketing/products')
  .filter((n) => n.endsWith('.json'))
  .sort()) {
  const product = JSON.parse(fs.readFileSync('marketing/products/' + file));
  validateProduct(product, media);
  const productConfig = productConfiguration(product, getProductWebsite(product.slug));
  const variants = Object.keys(product.campaignVariants || {}).sort((a,b) => Number(b === product.defaultCampaignVariant) - Number(a === product.defaultCampaignVariant));
  if (!variants.length) variants.push('default');
  for (const variant of variants) {
    const selected = variant === 'default' ? undefined : variant;
    const campaign = product.campaignVariants?.[variant];
    const isDefaultVariant = variant === product.defaultCampaignVariant;
    const variantConfig = campaign ? productConfiguration({...product,emailCopy:{...product.emailCopy,...campaign.emailCopy}}, getProductWebsite(product.slug)) : productConfig;
    const result = renderEmail(product, {
      media,
      variant: selected,
      greeting: campaignGreeting(campaign,sentinels.name),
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
    const links = {
      product_url:
        product.release.status === 'released' ? productConfig.googlePlayUrl : productConfig.websiteUrl,
      website_url: productConfig.websiteUrl,
      trailer_url: productConfig.trailerUrl,
      logo_url: product.shared.wordmark.url,
      artwork_url: campaign?.banner?.url || productConfig.artwork?.url,
    };
    const validation = {
      canonical: true,
      importer: {
        status: 'unverified',
        message: 'Supply OUTREACH_SOURCE to audit the actual importer.',
      },
    };
    if (importer) {
      try {
        const cleaned = importer.cleanEmailHtml(html, true);
        validation.importer = {
          status: cleaned === html ? 'passed' : 'changed',
          message:
            cleaned === html
              ? 'Actual importer accepts the exact HTML.'
              : 'Importer accepts the package but removes email styles/metadata; fidelity needs approval.',
          revision: importerRevision,
          removedStyles: ['overflow-wrap','word-wrap','word-break','-webkit-text-size-adjust'].filter(p => html.includes(p + ':') && !cleaned.includes(p + ':')),
        };
      } catch (error) {
        validation.importer = {
          status: 'blocked',
          message: error.message,
          revision: importerRevision,
        };
      }
    }
    if (importer) {
      validation.importer.packageImporter = Boolean(packageImporter?.readTemplatePackage);
      validation.importer.sourceCommit = sourceCommit;
      auditEntries[product.slug + ':' + variant] = { htmlSha256: sha(html), ...validation.importer };
    } else {
      const audited = savedAudit?.entries?.[product.slug + ':' + variant];
      // Persist only conservative blockers; never turn readiness true from a saved report.
      if (audited?.htmlSha256 === sha(html) && ['blocked','changed'].includes(audited.status))
        validation.importer = { ...audited, evidence: 'Pinned audit of published consumer source; matching canonical HTML hash.' };
    }
    entries.push({
      id: product.slug + ':' + (isDefaultVariant ? 'default' : variant),
      variantLabel: campaign?.label,
      isDefaultVariant,
      exportDirectory: product.defaultCampaignVariant ? variant : undefined,
      settingsParentId: product.defaultCampaignVariant && !isDefaultVariant ? product.slug + ':default' : undefined,
      slug: product.slug,
      variant,
      name: productConfig.displayName,
      productConfig: variantConfig,
      formerNames: product.formerNames || [],
      defaultSubject: product.emailCopy?.subject,
      category: product.category,
      icon: product.appIcon,
      reviewStatus: campaign?.reviewStatus === 'marketing-review' ? 'marketing-review' : product.reviewStatus,
      release: product.release,
      manifestRevision: sha(fs.readFileSync('marketing/products/' + file)),
      templateRevision: sha(JSON.stringify(revisions)),
      html,
      plainText,
      signatureSlot: sentinels.signature,
      links,
      invitation: campaign?.emailCopy?.invitation || product.emailCopy?.invitation || '',
      validation,
    });
  }
}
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
  fs.writeFileSync(auditPath, JSON.stringify({version:1, auditedAt:new Date().toISOString().slice(0,10), entries:auditEntries}, null, 2) + '\n');
console.log(
  'Built protected catalog:',
  entries.length,
  'campaign presentations; importer audit',
  importer ? 'executed' : savedAudit ? 'pinned report (matching entries only)' : 'UNVERIFIED',
);
console.log(entries.map((e) => e.id + ': ' + e.validation.importer.status).join('\n'));
