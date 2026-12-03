# Universal VP HTML marketing email infrastructure

Status: infrastructure and Before & After Studio reference implemented for marketing review. Final utility layout, independent shared services footer, Gmail review and production campaign approval remain with the marketing workflow. Nothing here sends email.

## Canonical locations

This website repository is the source of truth for reusable email source, public product facts and hosted email media:

- `marketing/templates/utility-product.html` — utility product template.
- `marketing/templates/game-product.html` — game product template, tested without inventing a game campaign.
- `marketing/templates/shared-footer.html` — comment-only integration slot pending the separate footer owner's approved fragment; no duplicated footer design/copy.
- `marketing/products/<stable-product-slug>.json` — canonical public product manifests; Before & After Studio is the reference.
- `marketing/product-manifest.schema.json` — JSON Schema 2020-12, validated with pinned development-only Ajv.
- `marketing/lib/render.mjs` — safe interpolation, independent footer insertion and plain-text output.
- `public/email-media/global/` — one shared studio wordmark, official full-color Play badge and service-icon set.
- `public/email-media/products/<stable-product-slug>/` — selected product-specific PNG/JPEG files.
- `scripts/email-media-catalog.json` — asset inventory/role references; product name and destination links are derived from the canonical product manifest for the backward-compatible media manifest.

The previously published `global/` and `products/` paths implement the proposed shared/product areas. They are intentionally preserved instead of copied to new `shared/` or root-slug paths. Never break image URLs already used in sent email.

Public asset directory: https://velvetandpixel.com/email-media/manifest.json

Do not store duplicate templates, rendered emails or media in Drive. Existing Marketing Strategy and playbooks link to these canonical repository locations. Drive originals retain their sharing state and are not automatically synchronized into this public repository.

## Before & After Studio reference

The manifest includes name/category/release status, accent/background tokens, approved icon/banner, transparent product-title PNG, tagline/introduction, Play link, free/Pro entitlement summary, verified YouTube demonstration with landscape thumbnail, finished tattoo/automotive examples, three features with layout/branding/export screenshots, six actual UI screenshots, disclosures and shared image references. Images carry meaningful alt text, native dimensions and MIME type.

The new transparent title uses the app's actual bundled Cormorant Garamond display face, including its existing two-line title; no generic imitation or background rectangle. Approved banner/icon/comparisons/screenshots are reused unchanged from the prior library. The existing play-marked thumbnail remains landscape; no video file is hosted. The service icons remain the existing lightweight MIT Lucide derivatives in VP pink. Do not create another shared play asset unless a consuming template needs it.

The app compares user-provided photos; it does not generate an after image. One finished comparison is free; Pro is a one-time purchase unlocking unlimited exports. No price is hard-coded into the email. Website publication is not proof of an app release: a released product requires an explicitly verified date and Play URL. All other statuses omit download links/badges even if a future Play URL is recorded.

## Render for review

```sh
npm run build
npm run marketing:validate
npm run marketing:render -- before-after-studio --out .marketing-preview
npm run marketing:render -- before-after-studio --out .marketing-preview --footer /private/path/to/approved-footer.html
npm run test:email-media:live
```

`.marketing-preview/` is ignored and must remain private/local. In a proxy-based Node 24 execution environment use `NODE_USE_ENV_PROXY=1 npm run test:email-media:live`. Generated HTML and plain text are not public website pages and are not committed. Rendered previews are review-only, not approval to send.

Personalized greetings/openings can be passed transiently to `renderEmail(product, {greeting, opening, footer})` by a private consumer. These strings are HTML escaped and never belong in a public product manifest. No contact lists, recipient records, credentials, postal addresses specific to a sender, personalized messages or private campaign tracking belong here. The renderer CLI deliberately accepts no recipient list or send operation.

## Template and footer contract

Fluid table layout, inline CSS, 600px maximum width and no fixed minimum width. Content remains single-column at narrow sizes without relying on media queries. HTML images use explicit dimensions plus `width:100%;max-width:...;height:auto`. Backgrounds have solid-color fallbacks; text uses Arial/Helvetica and Georgia system fonts. Exact branded lettering is supplied by PNGs, never a remote font. No scripts, embedded players, tracking pixels or hosted video.

Optional artwork, demonstration, output examples, entitlements and resource links are omitted entirely when absent. Features contain two or three concise entries. Meaningful alt text, live introduction/feature text and ordinary destination links remain useful when images are blocked. The plain-text alternative accompanies every render.

The independently developed footer should be supplied as one complete, fully rendered, email-safe table fragment. It is inserted unchanged inside a single full-width cell after product content. It must fit the available content width (552px maximum, fluid on mobile), use inline CSS/system fonts, descriptive alt text and no minimum width/scripts/forms/remote fonts. A comment-only default produces no empty section. Footer copy, logo treatment, service design and approval remain with its separate owner; this assignment does not recreate them. Its owner may replace the slot file with the canonical approved fragment or a private consumer may pass it at render time. Supply the corresponding final plain-text footer in the private sending workflow; the generator explicitly flags it when an external HTML footer was supplied.

Before sending, the marketing workflow must finalize the design and footer, provide applicable sender identity/postal-address/opt-out content privately, verify suppression rules, inspect HTML and plain text, and conduct actual Gmail/client review. Browser screenshots validate layout, not Gmail/Outlook delivery or dark-mode parity. No sending or Gmail approval is claimed.

## Validation and maintenance

`npm test` validates existing pages, public media and marketing manifests/templates. JSON Schema rejects unknown private fields, malformed URLs, unsupported MIME types, missing alt/dimensions, incomplete released states and invalid feature counts. Product image dimensions/MIME/URLs must exactly match the generated hosted-media inventory. Renderer tests cover both categories, absence of optional sections, escaping, independent footer insertion and every pre-launch status. No online requests are added to routine CI.

After one batched normal Pages deployment, run anonymous live image checks (direct 200, MIME, bytes/signatures and SHA-256). Product Play/YouTube destinations are checked during the reference handoff; recheck release/entitlement evidence at each new campaign approval. Add no speculative release dates, prices or features.

Change approved images by adding a versioned filename, updating the asset inventory and canonical product references, then retain the old image URL indefinitely for old emails. Do not duplicate media just to make a new campaign. A future domain migration must update product absolute URLs together with deployment configuration, regenerate the media manifest and keep previously emailed GitHub Pages URLs working.

No visible website routes, navigation or unrelated functionality are changed by this infrastructure.

## Approved visual standard — 2026-12-03
Owner approved the Before & After Studio V5 Gmail mobile composition and shared services footer. See `templates/utility-approved-reference.html` for the visual reference (generic greeting, no recipient data), and `templates/shared-footer.html` for the canonical reusable footer. The existing parameterized renderer/template must be aligned to the approved reference before automated production use; do not treat the reference as a personalized send template. Supply the footer explicitly to the renderer until default integration is implemented. Preserve game-specific presentation.

### Media handoff checklist for every utility app
Store optimized public copies under `public/email-media/products/<stable-slug>/`; reuse shared assets under `public/email-media/global/`. Reference existing assets rather than duplicating them. Use the existing catalog and product JSON schema. Required: app icon (square PNG, 256px reference), transparent title lockup in actual product typography (PNG, approximately 688px wide), approved landscape banner (1200×600 reference), store URL and verified release/entitlement copy. Recommended: demo thumbnail with play indicator (1200×600 reference) and YouTube URL, up to two finished output examples (1080px square reference), two or three feature promotional screenshots (720×1280 reference) with short descriptions, optional feature icons. Shared: transparent VP wordmark, official Play badge, four service icons. Include alt text, dimensions, MIME, asset IDs, theme and verified destinations in manifest. Omit unavailable optional sections; never invent media or links. Keep original Drive files private; do not commit videos, recipient data or rendered personalized emails. Preserve old URLs; verify anonymous image responses and mobile Gmail before approval. Use currently verified GitHub Pages URLs until custom-domain migration is confirmed.

Approved sequence: wordmark, app icon/title/tagline, banner, short personalized intro, Play badge and entitlement, video thumbnail, optional output examples, screenshot-led feature rows, product CTA, shared footer. Fluid width 100%, max 600px, inline CSS and no minimum widths. Footer is studio-wide, not a product-specific redesign. Final private sender must supply applicable postal address, suppression/opt-out handling and matching plain text.
