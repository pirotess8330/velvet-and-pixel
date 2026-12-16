// Canonical public identity comes from the product manifest. Stable IDs never derive
// from display names; destination migration state comes from the website registry.
export const EXPORT_FILES = Object.freeze(['OUTREACH_TEMPLATE.html', 'OUTREACH_TEMPLATE.txt', 'CAMPAIGN_CONFIG.json']);
export function productConfiguration(product, destination) {
  return {
    id: product.slug,
    displayName: product.name,
    fullTitle: product.fullTitle || product.name,
    ...(product.supportEmail ? {supportEmail: product.supportEmail} : {}),
    developer: product.developer || 'Velvet & Pixel',
    tagline: product.tagline,
    websiteUrl: product.websiteUrl,
    canonicalWebsiteUrl: destination?.url || product.websiteUrl,
    ...(destination ? {websitePublication: destination.publication} : {}),
    pressKitUrl: product.pressKitUrl,
    googlePlayUrl: product.googlePlayUrl,
    trailerUrl: product.demonstration?.url,
    logo: product.titleArtwork || product.appIcon,
    artwork: product.banner,
    defaults: { subject: product.emailCopy?.subject || product.name + ' — Velvet & Pixel' },
    exportFiles: EXPORT_FILES,
    ...(destination?.migration ? { migration: destination.migration } : {}),
  };
}
