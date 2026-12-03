# Public email marketing media

Canonical manifest: https://pirotess8330.github.io/velvet-and-pixel/email-media/manifest.json
Usage: https://pirotess8330.github.io/velvet-and-pixel/email-media/USAGE.txt

## Organization

`public/email-media/global/` stores the approved transparent studio wordmark, unmodified official full-color Google Play badge, and four transparent studio-pink service symbols. Product folders reference these IDs rather than copying files. The service symbols reuse MIT-licensed Lucide vectors; attribution accompanies the PNGs.

`public/email-media/products/before-after-studio/` contains the official transparent icon, approved typography banner, linked-demo thumbnail, finished tattoo and automotive comparisons, six actual UI screenshots and four clearly identified promotional screenshots. Tattoo export uses the approved original; automotive export and current UI captures reuse the published Play gallery. Drive source permissions remain unchanged. Private provenance and original downloads are not included in the deployment.

## Use in campaigns

The manifest contains direct HTTPS URLs, native and recommended display dimensions, descriptions, alt text, transparency, byte sizes, checksums, product links and media role mappings. Its product `emailHtml` provides linked demonstration-thumbnail and Google Play badge snippets. An image alone is not clickable: wrap it in a normal link. The demo points to https://www.youtube.com/shorts/ou8AF8JMvaw and the badge to https://play.google.com/store/apps/details?id=com.velvetandpixel.beforeafterstudio .

Use a dark solid background behind the light transparent wordmark and pink service icons. Preserve the official badge artwork and clear space; visible badge height must be at least 28px. Follow the Google Play brand guidance linked in USAGE.txt. Choose a few relevant images per email, with descriptive alt text, explicit dimensions, responsive inline styling and ordinary text-link fallbacks. Remote image blocking is controlled by email clients. This task does not send campaigns or imply delivery guarantees.

## Maintenance and future products

Add approved PNG/JPEG derivatives under `products/<stable-product-id>/`; add IDs, roles and links to `scripts/email-media-catalog.json`. Reuse global IDs for wordmark, badge and services. Keep private Drive links and provenance out of public files. Do not synchronize entire source libraries.

Never delete, rename or repurpose image URLs already used in sent emails. Publish changed artwork under a new versioned filename, update the same canonical manifest and retain old files. Do not redesign the approved wordmark or app artwork. Transparency is retained for PNG assets; photographic/promotional JPEGs have no EXIF metadata.

`npm run build` regenerates the public manifest from the catalog, image bytes and actual Astro deployment configuration. `npm test` includes local manifest validation. After the normal main-branch Pages deployment, run `npm run test:email-media:live`; it requires anonymous direct HTTP 200, correct MIME, image signatures, byte sizes and SHA-256 for every image, rejecting redirects and login HTML.

No runtime dependencies, navigation, visible page components, tracking or backend were added. Existing GitHub Pages workflow builds and deploys once per batched main push. The current production base is still GitHub Pages; the purchased custom domain is not configured by this change. A future domain migration must preserve old sent-email URLs and regenerate the manifest using the new site/base configuration.
