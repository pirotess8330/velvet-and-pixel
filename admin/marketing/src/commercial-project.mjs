// Approved source records enter the existing catalog/export path without re-rendering HTML.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const directory = 'marketing/projects/commercial-development';
const sha = (value) => createHash('sha256').update(value).digest('hex');
export function commercialProjectInputs(root = process.cwd()) {
  return fs
    .readdirSync(path.join(root, directory))
    .sort()
    .map((name) => directory + '/' + name);
}
export function commercialProjectEntries({ root = process.cwd(), templateRevision, auditHtml }) {
  const projectBytes = fs.readFileSync(path.join(root, directory, 'project.json'));
  const project = JSON.parse(projectBytes);
  assert.equal(project.schemaVersion, 1);
  assert.equal(project.reviewStatus, 'approved');
  return project.variants.map((variant) => {
    const htmlBytes = fs.readFileSync(path.join(root, directory, variant.html));
    const textBytes = fs.readFileSync(path.join(root, directory, variant.text));
    assert.equal(
      sha(htmlBytes),
      variant.htmlSha256,
      'Approved HTML changed; obtain the revised master, do not silently normalize it.',
    );
    assert.equal(
      sha(textBytes),
      variant.textSha256,
      'Plain-text derivative changed without its source record.',
    );
    const html = htmlBytes.toString('utf8'),
      plainText = textBytes.toString('utf8');
    for (const body of [html, plainText])
      assert.deepEqual([...new Set(body.match(/\{\{[^}]+\}\}/g))].sort(), [
        '{{intro_paragraph}}',
        '{{recipient_name}}',
      ]);
    assert(html.length <= 20000);
    assert(plainText.trim().length <= 4000);
    const id = project.slug + ':' + variant.id;
    return {
      id,
      slug: project.slug,
      variant: variant.id,
      variantLabel: variant.label,
      name: project.name,
      sourceType: 'approved-html',
      signatureEditable: false,
      signatureSlot: null,
      personalization: ['recipient_name', 'intro_paragraph'],
      defaultCampaignName: variant.id,
      defaultSubject: variant.subject,
      category: 'commercial-development',
      reviewStatus: project.reviewStatus,
      release: {
        status: 'released',
        label: 'Approved commercial development outreach',
      },
      productConfig: {
        id: project.slug,
        displayName: project.name,
        fullTitle: project.name,
        developer: 'Velvet & Pixel',
        websiteUrl: variant.websiteUrl,
        canonicalWebsiteUrl: 'https://velvetandpixel.com/',
        defaults: { subject: variant.subject },
      },
      icon: {
        url: 'https://velvetandpixel.com/neon-logo-v2-192.png',
        alt: 'Velvet & Pixel',
      },
      manifestRevision: sha(projectBytes),
      templateRevision,
      html,
      plainText,
      links: {
        product_url: variant.websiteUrl,
        website_url: variant.websiteUrl,
      },
      validation: {
        canonical: true,
        approvedSource: {
          htmlSha256: variant.htmlSha256,
          textSha256: variant.textSha256,
        },
        importer: auditHtml(html, id),
      },
    };
  });
}
