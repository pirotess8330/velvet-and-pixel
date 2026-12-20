# Universal VP HTML marketing email infrastructure

Owner-approved Before & After Studio V5 and the canonical VP services footer are integrated. The utility renderer preserves the approved reference; game emails retain their own presentation. Both include the same HTML and plain-text services footer by default. This is body-rendering infrastructure, with no email transport or authorization to send.

## Canonical files

- `templates/utility-product.html` — parameterized V5 utility layout.
- `templates/utility-approved-reference.html` — unchanged approved visual baseline, generic and unpersonalized.
- `templates/game-product.html` — existing game layout with default shared footer.
- `templates/shared-footer.html` — unchanged canonical approved HTML fragment.
- `templates/shared-footer.txt` — corresponding canonical plain-text footer.
- `products/<stable-slug>.json` — public product facts, approved copy and media references; Before & After Studio is the reference implementation.
- `product-manifest.schema.json` — JSON Schema 2020-12, including optional entitlement summary, invitation and output-specific disclosures.
- `lib/render.mjs` — safe `renderEmail` interface.
- `../scripts/render-marketing-email.mjs` — local HTML/plain-text rendering CLI.
- `../scripts/test-marketing-email.mjs` — lightweight validation in normal CI.
- `../scripts/review-marketing-email.mjs` — opt-in rendered browser/parity review, outside normal CI.

This repository is the source of truth. Do not duplicate templates, generated emails or redundant media in Drive. Existing Master Marketing Strategy and app playbooks point here. No recipients, contact lists, personalized outgoing messages, private campaign records or credentials belong in the public repository.

## Domain and media

The domain migration is complete: https://velvetandpixel.com/ is canonical and remains hosted by GitHub Pages. Public media index: https://velvetandpixel.com/email-media/manifest.json . Shared assets live once in `public/email-media/global/`; product assets live in `public/email-media/products/<stable-slug>/`. The existing paths, URLs and bytes remain intact; do not create parallel shared/product copies. Drive originals retain their existing sharing state.

The approved reference/footer intentionally remain byte-for-byte unchanged, including their earlier GitHub image/studio URLs. Those URLs permanently redirect to the verified canonical images/site. Product manifests already use direct velvetandpixel.com URLs. Rendering does not rewrite approved footer artwork or markup. Keep old image paths available indefinitely; publish a replacement under a new versioned filename instead of overwriting an image already used in sent mail.

## Rendering interface

Run from the website repository root:

```sh
npm run marketing:render -- before-after-studio --out .marketing-preview

# Explicit omission for testing
npm run marketing:render -- before-after-studio --out .marketing-preview/no-footer --no-footer

# Independent approved override: HTML and plain text must be supplied together
npm run marketing:render -- before-after-studio --out .marketing-preview/custom \
  --footer /private/path/footer.html --footer-text /private/path/footer.txt
```

Outputs are `<slug>.html` and `<slug>.txt`. `.marketing-preview/` is git-ignored. An output directory inside the repository must be ignored; writing into public/source directories is rejected. Generated messages and screenshots stay private/local, not in Drive or the public website. The CLI has no recipient or sending command. Footer omission conflicts with an override; incomplete pairs and duplicate options are rejected.

Private consumers such as Outreach Manager use:

```js
import { renderEmail } from './marketing/lib/render.mjs';

const { html, plainText } = renderEmail(productManifest, {
  media: publicMediaManifest,
  greeting: 'Hello team,',
  opening: 'A concise recipient-specific introduction.',
  collaboration: 'An optional recipient-specific collaboration request.'
});
```

Load/validate public product JSON and the hosted image index before rendering. `media` validates every image URL, dimensions and MIME against the canonical inventory. Personalized strings are transient plain text, HTML-escaped by the renderer; never add them to the public manifest. Utility greeting defaults to `Hi there,`; `greeting:null` or `''` omits it. For both categories, the personalized opening is additive: opening first, followed by the complete canonical `product.introduction`, exactly once. Blank or omitted openings are allowed for generic previews; Outreach Manager must require a nonblank recipient-specific opening before campaign approval. Blank-line paragraph breaks and single line breaks in the introduction are preserved (CRLF is normalized). `collaboration` is optional transient plain text: a nonblank value replaces only the closing invitation; null, omitted, empty or whitespace-only values fall back to `product.emailCopy.invitation`. The same ordering, full introduction and collaboration fallback apply to plain text. No recipient-specific data belongs in product JSON.

Default options load the canonical HTML and plain-text footer pair automatically for both categories. For tests, use `{footer:false}`. For an independent trusted override, pass `{footer: htmlFragment, footerText: matchingPlainText}`; a partial pair throws. The HTML fragment is inserted once, unchanged, in a full-width cell inside the bounded email container. The plain footer appears once at the end of `plainText`. No unresolved footer placeholder is emitted.

The private sender consumes these strings as UTF-8 multipart/alternative (plain text then HTML), with its own subject, recipients, sender identity and required sender/opt-out details. Delivery, suppression handling and individual campaign approval remain outside this public renderer. Do not send messages merely because the layout is approved.

## Approved utility composition

Sequence: wordmark; app icon/title/tagline; banner; personalized opening followed by the standard product introduction; release-aware Play badge/entitlement; demo thumbnail; optional finished outputs and their disclosures; screenshot-led feature rows; invitation/product CTA; shared footer.

The main table stays fluid at 100% with a 600px maximum. Features preserve the approved 36% image column and 150px image ceiling, alternating pink/teal headings and exact row spacing. Output examples retain their native proportions, with two side-by-side when present. No cropping, recreated typography or re-encoded media is introduced. Branding PNGs preserve the approved lettering; live text uses system Arial/Helvetica and Georgia.

The Before & After manifest carries the approved V5 tagline/introduction, concise `entitlements.summary`, and optional `emailCopy.invitation`. `outputExamples[].disclosure` stays attached to the relevant image; the approved illustrative-AI disclosure accompanies the automotive example only when it is included. Optional banner/title/video/examples/disclosures/press resources are omitted or use honest live-text fallback rather than blank media placeholders. Features still require two or three valid screenshot entries.

A released product needs a verified release date and Play URL. Every pre-launch status omits Play install links/badges, even if a future listing URL exists. Its product CTA may point to its website; without a valid destination it is omitted. The studio footer never claims a product is released.

## Validation and client limits

```sh
npm run marketing:validate
npm run build
npm test
npm run check
npm run test:email-media:live
```

In the managed proxy environment use `NODE_USE_ENV_PROXY=1` for the live Node check. No online calls or browser installations were added to normal CI. Optional browser review uses an already installed Playwright and Chromium:

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
CHROMIUM_PATH=/absolute/path/to/chromium \
node scripts/review-marketing-email.mjs
```

The default screenshot/report directory is ignored `.marketing-preview/browser-review/`; `EMAIL_REVIEW_OUT` may select private external storage. The local-only review server serves only generic render fixtures. No browser or image library was added to production dependencies.

December 3 acceptance: 42 browser cases across **280, 320, 390, 600, 768, 1024 and 1440px**, covering both templates under light/dark preference and image-blocked states. No horizontal overflow, broken loaded images, distorted artwork or content wider than 600px. Utility screenshots match the composed approved reference pixel-for-pixel at every width in both color preferences. Default HTML/plain footer, paired override/omission, safe personalization, optional sections, schema/media metadata and all pre-release gates pass automated checks.

Gmail/Outlook conventions reviewed: presentation tables, inline CSS, system fonts, explicit image dimensions with proportional CSS, HTML background-color fallbacks, meaningful alt/live text and ordinary text CTA links, bounded Outlook/MSO desktop wrapper, no minimum widths, scripts, embedded players or web-font downloads. The final body is well below Gmail's usual clipping size.

**Browser tests are not email-client certification.** Owner approval includes the earlier V5 Gmail-mobile visual reference. This integration was not sent or newly exercised inside Gmail or Outlook. Chrome light/dark preference screenshots are identical because colors are explicit; Gmail/Outlook forced color inversion, transparent-logo treatment, Windows Word rendering, DPI scaling, paragraph spacing, forwarding and client sanitization still need actual client checks. No speculative dark-mode hacks or footer redesign were introduced. The private sending workflow should perform that final client check without treating a browser preview as delivery evidence.

## Per-app media handoff

Reuse approved originals and existing public URLs. Required: official square app icon, transparent title in the exact product typography where available, approved landscape banner, verified release/store/entitlement facts. Recommended: linked demo thumbnail with tasteful play indicator and verified YouTube URL, up to two finished examples, two or three feature screenshots with concise descriptions. Shared assets are the canonical VP wordmark, official full-color Play badge and existing service icons. Include asset IDs, alt text, dimensions, MIME and theme in product JSON. Omit unavailable optional media; do not invent artwork, features, prices, testimonials or links. Preserve original private assets and historical URLs.

## Where’s My Stuff? Inventory — December 4, 2026

Registered as the next approved utility product in `products/wheres-my-stuff.json`. Render with `npm run marketing:render -- wheres-my-stuff --out .marketing-preview`; the unchanged V5 utility template and canonical HTML/plain footer are automatic. There are no finished-output comparisons. The product page and public Play listing are verified; the listing confirms30 free item records, one-time unlimited Pro, offline use, no subscription/ads/required account. The official demo ID is HsG3a7QIZM4.

Seven product-only images live under `public/email-media/products/wheres-my-stuff/`: canonical neon-pink storage-box icon, transparent title, approved website banner, banner-derived play thumbnail, and three approved promotional screenshots. Existing website screenshot bytes match their canonical Drive originals; no Drive sharing was changed. The title uses the approved website Cormorant Garamond500 typography. Shared studio wordmark/badge/service icons are referenced globally, never copied into the product folder. The original banner’s shorter app title is retained intact as requested; the new full product name appears in the title lockup and manifest.

The public index at https://velvetandpixel.com/email-media/manifest.json includes all seven URLs, dimensions, MIME, descriptions and hashes. The canonical full copy/feature/entitlement manifest remains this repository’s product JSON. Browser review accepts an optional product slug: `node scripts/review-marketing-email.mjs wheres-my-stuff` with the existing Playwright/Chromium environment variables above. Omitting the slug still runs the Before & After reference/pixel-parity review. Other products run their own layout checks without comparing their different copy/artwork to the Before & After image baseline.

Where’s My Stuff acceptance:21 browser cases at280/320/390/600/768/1024/1440px cover light/dark preference and image blocking, with no overflow, broken loaded images, distortion or expansion beyond600px. Actual Gmail/Outlook delivery/forced-dark-mode behavior remains untested; no email was sent.

## V6 consumer contract — December 4, 2026

The owner-approved Before & After Studio copy is in the existing product JSON (source `c2ac1d9`); do not replace either canonical paragraph when personalizing. The approved V5 layout, shared footer and existing media remain authoritative. No new copy or redesign is introduced by this renderer change.

Outreach Manager must pass its private recipient-specific introduction as `opening` and its optional collaboration request as `collaboration`, never by mutating the product manifest. A nonblank opening is mandatory in the consumer's send-ready approval workflow; generic CLI fixtures intentionally remain unpersonalized. Refresh/pin the renderer revision, re-render and reapprove any changed draft artifacts. Do not silently change previously approved or scheduled email bytes. Consumer import/runtime acceptance is separate from the website-side regression tests. Sending remains outside this interface and is not authorized.

Regression coverage checks additive opening + full canonical introduction, paragraph/line breaks, collaboration override/fallback, escaping, both categories, optional media, footer and pre-release gates. Browser review freezes only the historical introduction for V5 pixel comparison and separately renders the current product copy with personalization at all seven widths. Actual Gmail/Outlook tests remain separate from browser validation.

December4 V6 acceptance:56 rendered browser cases pass, including14 personalized current-copy layouts. V5 pixel comparison uses frozen historical copy; the canonical product manifest retains approved V6 text. No footer/reference/media changes or emails sent.

## Approved Where’s My Stuff? campaign integration — December 4, 2026

The permanent product pitch is in `products/wheres-my-stuff.json`; personalized text never replaces it. Use the same `renderEmail` entry point, canonical footer and approved V5 templates. Campaign signature addresses stay in private campaign configuration, not product JSON or public generated emails.

```js
const {html, plainText} = renderEmail(product, {
  media,
  signatureEmail: campaign.signatureEmail,
  variables: {
    recipient_name: recipient.name,
    company_name: recipient.company,
    intro_paragraph: draft.intro_paragraph,
    collaboration_paragraph: draft.collaboration_paragraph
  }
});
```

`variables` follows `consumer-variables.schema.json` (optional object, only the existing exact keys, strings or null). Existing `greeting`, `opening`, `collaboration` arguments remain supported and take precedence when non-null. `recipient_name` creates an escaped `Hello …,` greeting unless an explicit greeting is supplied. `company_name` is accepted as consumer context; it is not automatically inserted or used to invent personalized claims. `intro_paragraph` maps to additive `opening`; `collaboration_paragraph` maps to the optional invitation override. Blank paragraphs are omitted; blank collaboration falls back to the canonical invitation. Standard product copy remains intact in HTML and plain text. Generic previews may omit personalization; send-ready recipient-specific opening approval remains the private consumer’s responsibility.

Optional existing link/media variables are consistency assertions against approved product data, not unrestricted URL overrides:

| Variable | Canonical value |
| --- | --- |
| `product_url` | Released: `googlePlayUrl`; pre-launch: `websiteUrl` |
| `website_url` | `websiteUrl` |
| `trailer_url` | `demonstration.url` |
| `logo_url` | `shared.wordmark.url` |
| `artwork_url` | `banner.url` |

Omit unavailable values. Nonblank mismatches are rejected to preserve verified assets and release gates; update approved manifests through their established workflow rather than bypassing it. Unknown/private fields are rejected by the consumer-variable schema. No second template format or renderer is introduced.

`signatureEmail` is an optional transient plain mailbox address, validated before HTML escaping. It changes only the canonical shared footer’s visible email, mailto destination and plain-text counterpart; it does not set transport From/Reply-To or authorize delivery. Undefined/null/empty/whitespace retains the existing default contact. Custom footer pairs remain untouched and cannot be combined with a nonblank signature override; footer omission remains available for tests. Long addresses receive inline wrapping styles without changing footer typography, colors or spacing. The canonical footer source and approved reference are not duplicated or modified.

Outreach Manager must pin this renderer revision, set its campaign signature privately, preserve multipart HTML/plain output and reapprove any changed rendered bytes. Shared contract and campaign-specific configuration are recorded in the existing private Outreach Manager PROJECT_HANDOFF. Actual Outreach runtime adoption and Gmail/Outlook forced-dark-mode/Word-engine behavior remain separate acceptance steps. No email sending is part of this integration.

Acceptance:84browsercases pass (56Before&After/game,28Where’sMyStuff), including long campaign signature bounds at all seven widths; existing V5 pixel baseline and footer source unchanged. Build/schema/regression/release/static checks pass. Browser tests do not establish Gmail/Outlook runtime parity.

## SpinReel media — December 4, 2026

`products/spinreel.json` registers the third utility product, reusing the unchanged V5 renderer and shared footer. Nine versioned public images live under `public/email-media/products/spinreel/`; shared assets remain global. Five authentic screenshots have localized canonical-wordmark corrections; untouched originals and corrected full-resolution PNG masters stay private in their existing Drive folder. Render using `npm run marketing:render -- spinreel --out .marketing-preview`. Copy remains `marketing-review`, not campaign-send approval. See `docs/EMAIL_MEDIA.md` for dimensions, byte counts, provenance summary and video verification limits.

## Tattoo Flash Sheet Maker — December 4, 2026

Product: `products/tattoo-flash-sheet-maker.json`, utility, `marketing-review`. Reuses existing V5 layout, three-row schema, V6 additive personalized opening/full introduction/collaboration fallback and default HTML/plain footer. Existing private `signatureEmail` supports campaign-specific contact without a global change or provisioning claim. Eight versioned public images include three approved promos and one authentic sheet preview (crop of editor capture, explicitly not a raw exported file). All proposed copy awaits marketing preview approval. Public Play description independently verifies current release and entitlement limits.

Render: `npm run marketing:render -- tattoo-flash-sheet-maker --out .marketing-preview`. Filtered inventory: https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/manifest.json . Direct URLs: https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/asset-urls-v1.txt . See `docs/EMAIL_MEDIA.md` for provenance, dimensions, byte counts and limitations. No duplicate template or shared media.

## Cursed Potion Lab — pre-launch game campaign

`products/cursed-potion-lab.json` reuses the existing game template and V6 consumer contract. Main copy stays entertainment-first; family/educator introductions use private `variables.intro_paragraph` and `collaboration_paragraph`, supplementing the full standard pitch. No new schema or template. `signatureEmail` remains private/optional; no campaign address or provision claim added. Copy is `marketing-review`.

Render: `npm run marketing:render -- cursed-potion-lab --out .marketing-preview`. Public assets: https://velvetandpixel.com/email-media/products/cursed-potion-lab/manifest.json . Do not link the gated standalone site or enable its future Play URL. Linked hero opens the verified public studio product preview. Game Codex v147 email pack and source-backed educational audit are integrated. Official current YouTube URL remains pending: no fabricated demonstration object. Usage records source versions and the historical studio video. `docs/EMAIL_MEDIA.md` lists images, bytes and caveats. No questionable-judgment, learning-outcome or all-ages safety claims. No email sending.

Game feature media fit the existing 552px content column when landscape; portrait captures retain the established280px maximum. This is orientation-aware sizing in the existing renderer, with unchanged templates, typography, spacing, footer and V6 semantics.

### Cursed Potion Lab campaign variants — December 4, 2026

One canonical product (`products/cursed-potion-lab.json`) and media library serve two independently reviewed compositions. Select `variant: 'gaming'` or `variant: 'creative-learning'` in `renderEmail(product, options)`. Omitting it retains the existing gaming presentation. CLI:

```sh
npm run marketing:render -- cursed-potion-lab --variant gaming --out .marketing-preview/potion-variants
npm run marketing:render -- cursed-potion-lab --variant creative-learning --out .marketing-preview/potion-variants
```

Explicit variants write `<slug>-<variant>.html` and `.txt`; the legacy CLI filename stays unchanged without `--variant`. Generated outputs remain private and ignored. Both use `templates/game-product.html`, the same renderer, and the canonical shared HTML/plain footer exactly once. Footer override/omission remains available for tests.

`campaignVariants` permits presentation, theme, approved imagery and copy overrides; it cannot override identity, category, release status, store destination or shared services. Creative Learning has a parchment hero, Pip guide board, verified artistic game-color observations, proportions, ingredients and a mystery-preserving companion showcase. The gaming composition remains entertainment-led. No age certification, efficacy, chemistry accuracy or formal curriculum is claimed.

V6 private consumer variables remain unchanged: `recipient_name`, `company_name`, `intro_paragraph`, `collaboration_paragraph`, `product_url`, `website_url`, `trailer_url`, `logo_url`, `artwork_url`. The additional `variant` is an API option, not an interpolated template variable. URL consistency checks apply to the selected presentation's canonical assets. The escaped recipient opening precedes **all paragraphs** of the selected canonical pitch; collaboration overrides only its default invitation. `signatureEmail` remains a private canonical-footer option. Do not commit recipient data or rendered messages.

Optional variant `learningDestination: {url, verifiedAt}` must be an independently verified public HTTPS destination. It is currently absent: the dedicated website is private, so neither email exposes a review URL or a Learning Through Magic CTA. Known package URLs never establish release availability. Both campaigns remain pre-launch without Play badges/download buttons. New official teaser URL and actual Gmail/Outlook acceptance remain outstanding; browser light/dark preference tests do not emulate email-client rewriting.

Public inventory and direct URLs: `https://velvetandpixel.com/email-media/products/cursed-potion-lab/manifest.json` and `asset-urls-v1.txt`. Educational-specific IDs share the same product inventory; source originals/identity mappings remain private. No alternate template system, duplicate product or duplicate global assets.

### Cursed Potion Lab V2 visual review

The owner rejected both V1 compositions in actual Android Gmail dark mode. V2
preserves the existing `variant` API/CLI, product/schema and canonical footer.
It scopes a hero-first composition to `cursed-potion-lab`: compact centered144px
transparent VP wordmark, immediate600px hero, then private greeting/opening and
complete canonical introduction. No standalone icon, duplicate hero title, top bar
or inset branding panel. Gaming uses midnight violet; Creative Learning uses deep
teal and ivory, retaining parchment only inside illustrated assets. No new media
or Outreach Manager alpha requirements. Other product renders remain byte-identical.

Owner confirms no current YouTube video and no planned delivery at this time.
Keep `demonstration` unset and omit trailer sections/buttons/play indicators;
never use historical footage as a fallback. `websiteUrl` is the verified normal
studio product page, without a video anchor. The dedicated domain remains gated.

Render each existing variant into a private V2 directory:
`npm run marketing:render -- cursed-potion-lab --variant gaming --out .marketing-preview/potion-v2`
and the same command with `--variant creative-learning`. HTML and plain text are
paired outputs; preserve V1 review history privately. Review V2 independently in
actual Gmail before acceptance. Browser light/dark preferences are layout checks,
not Gmail/Outlook client emulation. No messages sent or automated sending enabled.

CPL V2 platform refinement: a compact centered “Coming soon to Android” line
and existing shared phone icon appear between the144px wordmark and hero.
Existing released status plus verifiedAt switches this slot to the official linked
Google Play badge. No release status was changed; no new schema/consumer variables,
media or Outreach requirements. Plain text includes the prelaunch platform cue.
All remaining V2 composition/copy/footer and the unset trailer remain unchanged.

## Website-owned private Campaign Asset Manager

Implementation and deployment guide: `admin/marketing/README.md`. It invokes this
canonical renderer at build time and exports the exact existing personalization
variables, permanent messaging and shared footer. It does not implement a second
renderer or live inside Outreach Manager. Product discovery is automatic; private
campaign/folder/signature settings stay in authenticated server storage. Generated
admin artifacts are ignored and never copied into the public Pages deployment.
Current published Outreach v125 supports three-file package import and canonical
mailto links. Its sanitizer still removes wrapping styles and causes narrow-mobile
overflow in the imported WMS email, so production readiness remains false. Review downloads work; production Drive replacement is gated. No sends.

## Product copy/export overrides — December 7, 2026

Optional `emailCopy.subject`, `demoHeading`, `featuresHeading` and `primaryCta`
are plain-text product settings in the existing schema. Only Where’s My Stuff?
sets them. Utility defaults remain “See the difference.”, “Designed around your
workflow.” and the existing Explore/View on Google Play labels. Overrides are
escaped in HTML and mirrored in plain text; release gates remain authoritative.
The subject is an admin default, not a new recipient variable. Existing saved
campaigns receive a newly approved product subject once while retaining private
signature/folder settings; subsequent saved owner subject edits remain supported.

Approved WMS copy from f06b112 is unchanged. Subject: A little less searching,
a lot more organizing. Demo: See how simple it is. Features: Everything in its
place. CTA: Try Where’s My Stuff? for free. Canonical shared footer URLs now use
https://velvetandpixel.com/ with identical design/copy and one footer per output.
No new Outreach variables or template format: recipient_name, company_name,
intro_paragraph, collaboration_paragraph and existing canonical URL bindings remain.
Recipient opening remains before and in addition to the complete product pitch.

Actual published Outreach v125/source15b996df6655a57dc4d46c4d31c52a7d1a557ac7
package picker loads all three generated files and sets subject/HTML/plain text/JSON
correctly. Config readTemplatePackage/readV4Config accepts the sidecar. Mailto is
now accepted. cleanEmailHtml still strips overflow-wrap/word-wrap/word-break and
MSO/document metadata; imported WMS with its actual campaign signature expands
to354px at280/320px widths. Canonical output passes all seven widths. Therefore
productionReady remains false for a reproduced fidelity defect, not a forced flag
or obsolete missing-importer claim. This is browser/importer-source validation;
actual Gmail/Outlook delivery/rendering is not claimed and no email was sent.


## December 9, 2026 — Gothic Gem Windows catalog migration

Approved identity: Gothic Gem Windows / Gothic Gem Windows: Color Sort; Find your light. Stable slug, package, product manifest path and public email-media directory remain cursed-gem-windows. Cursed Potion Lab and Cursed Gem Mosaics are unchanged. Existing card design, ordering, Play badge, chapel art and shared email footer are preserved.

Target website: https://gothicgemwindows.velvetandpixel.com/; press /press/. New hostname DNS is absent, so active links intentionally retain the working cursedgemwindows.velvetandpixel.com origin. Registry migration metadata records the approved target. Complete DNS/Pages/HTTPS before changing active URLs. The existing Cloudflare Worker includes a tested fixed-host, path/query-preserving 301 route for the old hostname, staged disabled until the new site is verified. Proxy the old hostname through Cloudflare only when enabling it.

New publication-ready derivatives: cgw-wordmark-v2 (existing approved vector font, name-only edit) and cgw-chapel-hero-v2 (existing title-free Candlelit Abbey composition). Public paths: /email-media/products/cursed-gem-windows/game-wordmark-v2.png and chapel-hero-v2.jpg. All 106 previous email-media image files retain their bytes and URLs. Newly branded cinematic banner, social composition and press key art await marketing delivery; historical art is clearly identified rather than overwritten.

The canonical marketing product now uses the new name and versioned title/hero, retaining the original package, release gate and trailer destination. formerNames is optional schema metadata; no new Outreach Manager variables or shared template/footer changes. Exact old default campaign names/subjects migrate to the new identity; custom private settings remain intact. Changed game exports require renewed importer/marketing approval; productionReady is not forced.

Checks: Astro check/build, static/media validation, marketing renderer regressions and owner-auth/redirect security tests pass. Search Console migration remains an owner-console step after DNS activation.


## December 9, 2026 — converter identity configuration and current importer audit

The protected /admin/marketing/ exporter uses marketing/products/*.json as its canonical product configuration. marketing/lib/product-config.mjs derives editable displayName, fullTitle (fallback name), developer (fallback Velvet & Pixel), tagline, verified website/press links, unchanged Play URL, optional trailer, logo/artwork, subject defaults and fixed export filenames. Build-time migration state is reused from src/data/product-websites.ts; the approved Gothic target is not treated as live while DNS is absent. No new mandatory product fields or consumer variables. Future renames change name/fullTitle/formerNames and approved media in the manifest; slug, folder, campaign IDs and old URLs stay stable. Existing private custom subjects/signatures/folders are preserved.

Exact export contract remains OUTREACH_TEMPLATE.html (UTF-8 assembled email), OUTREACH_TEMPLATE.txt (UTF-8 matching plain text), CAMPAIGN_CONFIG.json (existing variables + releaseState + vpExport.version=1 metadata). Variables remain recipient_name, company_name, intro_paragraph, collaboration_paragraph, product_url, website_url, trailer_url, logo_url, artwork_url. HTML/text retain the recipient_name, intro_paragraph and collaboration_paragraph slots; other public bindings use canonical data. The permanent product introduction and one shared footer remain included. Transport sender is configured separately in Outreach. No per-brand filename changes or historical package overwrites.

Actual consumer audited: Outreach Manager v135, source f2c81abe54b0f8a202d2d8dc93575d1b6f46395c. readV4Config/readTemplatePackage, real placeholder escaping and cleanEmailHtml tested on all seven presentations. Current importer preserves signature wrapping, accepts package/mailto, and still changes document/MSO metadata. HTML stays below 20,000 characters. productionReady=false reflects remaining fidelity/marketing acceptance, not package rejection. Browser checks do not certify Gmail/Outlook. No manager code, contacts, sending or automation changed. This is the coordination contract for Outreach Manager; no new requirements.

Private complete review package was generated under an ignored .internal/campaign-manager/gothic-export-* directory, without recipient data. UI shows full store title/developer and pending-domain state. Existing Cursed references are intentional historical aliases/captures, old-host redirect handling, compatibility tests or machine identifiers; no current title uses the old name. Renamed cinematic banner/social/key art remain marketing dependencies. New public wordmark/neutral chapel hero were verified during the website rebrand. App package remains com.velvetandpixel.cursedgemwindows.


## December 9, 2026 — Enchanted Potion Lab rebrand preparation (not published)

Approved public name Enchanted Potion Lab; primary tagline Pour. Stir. Discover. Stable key/campaign/directory cursed-potion-lab and com.velvetandpixel.cursedpotionlab unchanged. Exactly one destination record was added for the existing product identity: canonical https://potionlab.velvetandpixel.com/, awaiting-publication; live root and /press/ return404. Active email links therefore retain the verified studio product page until website publication; no private preview links, trailer or premature Play CTA. Generic product configuration exposes canonicalWebsiteUrl and websitePublication for honest owner previews without changing the export JSON contract.

Catalog, app page, accessibility text, central/product media metadata, both V2 email introductions/invitations, display labels and default-name migration now use Enchanted. No changes to Gothic Gem Windows or Cursed Gem Mosaics manifests, artwork, release settings or the shared footer/templates. Stable three filenames and V6 personalization contract are unchanged. Old exact default names/subjects migrate via formerNames; custom subjects, signatures, campaign keys, Drive folder/file identity and historical packages are preserved. No production exports replaced or uploaded.

All historical image bytes and URLs remain unchanged. Replacement wordmark, gaming/banner/social/press artwork await approved Marketing delivery. Existing title-bearing artwork remains explicitly historical in review previews. Four v148 authentic screenshots listed by Game Codex are private candidates, not publication-approved derivatives; none copied into the public asset library. Do not paint over gameplay or promote provisional ASO suffixes. New assets must use versioned filenames/stable IDs in the existing library.

The continuing website launch candidate is the existing .internal/potion-launch-audit/public-repo checkout based on47c828e. It retains prior correct domain/root and drafted policies, with all approval/privacy gates false. 17HTML/589local references; review and production static tests pass; actual Chromium320/390/768/1440 tests pass across20page/viewport combinations, reduced motion, navigation, touch/gallery, color-demo keyboard endpoints/reset and accessibility. Original typography, hero, companions and color experience retained; Caveat remains forbidden. Actual site /press/ is the canonical prepared press route; no duplicate press kit. No obsolete route changes or redirects needed.

Printables remain a queued reusable gallery requirement on /learning-through-magic/: no final resources delivered and no existing implemented download gallery found in this source. Do not add empty PDFs, invented downloads or another template. Future selected assets need stable ID/title/description/verified href/MIME/bytes/version and accessible preview. Preserve website-only encoded-sRGB demonstration versus verified artistic game color behavior; no curriculum, compliance or universal-age claims.

Actual importer v135 source f2c81abe54b0f8a202d2d8dc93575d1b6f46395c accepts all seven assembled presentations, including both renamed variants, through readV4Config/readTemplatePackage, real variable escaping and sanitizer. Signature wrapping retained; document/MSO changes still require fidelity/marketing acceptance. productionReady staysfalse. Browser preference checks are not actual Gmail/Outlook acceptance. Private review packages contain only the existing three filenames, no recipient data; source and artifacts remain local, no pushes/deployments/sending. Shared handoff is the coordination mechanism; no parallel renderer or manager changes.


## December 9 — owner-authorized prelaunch publication

Owner explicitly approved deployment. Game website source b0e7c10 successfully published through existing Pages run48242868603. https://potionlab.velvetandpixel.com/, /press/, /learning-through-magic/ and all16sitemap routes returnHTTPS200 with Enchanted branding and canonical metadata. Website policy/account wording approved for this publication; this does not certify game release, billing/provider erasure or age compliance. Prior publication-pending notes are historical. Prelaunch status, disabled Play CTA, unset YouTube and historical artwork disclosures remain.

Central registry now verified-live. Product manifest uses canonical website and press URLs; creative-learning CTA uses verified learning route. Same renderer/footer/export contract; no production Drive replacements or outreach. Marketing artwork and final printables remain pending and are not publication blockers for this approved prelaunch brochure. Importer fidelity/creative email acceptance is separate; productionReady is not forced.


## December 9 — new Gothic domain activated

Owner added DNS and changed GitHub Pages custom domain to gothicgemwindows.velvetandpixel.com. Certificate approved; direct HTTPS200 verified. New-origin launch48245506501 succeeded from website sourcebec28f2. Canonical origin is now https://gothicgemwindows.velvetandpixel.com/ with existing routes and unchanged Play package. Old GitHub project redirects and old custom hostname require verification after DNS/cache rollout.

Central VP Worker redirect is enabled in prepared configuration: old hostname forwards301 to fixed new origin, preserving path/query. Its old-host DNS records must be proxied through Cloudflare; new-host DNS must remain DNS only. GitHub Enforce HTTPS was false at activation and needs the owner checkbox. These are settings completion items, not missing artwork or game-release gates. Marketing renamed cinematic banner/social/press key art remains pending; historical public image bytes/URLs are retained. No app/package, pricing, email sending or other game identity changes. Submit new /sitemap.xml in Search Console after migration; submission has not been executed here.


## December 11, 2026 — approved Gothic media delivery integrated

Applied Game Codex mechanical media delivery against latest source using original SHA256 guards. Retrieved and verified79selected Drive files:52game-site replacement paths,20studio source references,16unique email image files (17role mappings share one wordmark), approved SVG and press PDF. No new artwork or gameplay was generated; unbranded originals remain unchanged. Historical image URLs/bytes and all other product manifests/footer/templates are preserved. Updated Social01 replaces temporary neutral sharing image; authoritative wordmark replaces interim type-only derivative. Real production-build portfolio captures replace old-title screenshots. Visible split-line studio H1 corrected to Gothic Gem; regression check added.

Email source marketing/products/cursed-gem-windows.json now uses versioned renamed wordmark, multi-chapel feature graphic and trailer thumbnail; other affected role mappings updated in scripts/email-media-catalog.json. New files live under the same /email-media/products/cursed-gem-windows/ directory with -ggw-batch-v2 filenames; stable old IDs and files remain, new version IDs are appended. Canonical media manifest and URL list regenerated. No alternate template, recipient data, email sending or production Drive replacement. Existing three-file contract, shared footer, stable product/package and Play URL unchanged.

Press PDF delivery includes a second page explicitly proposed for owner approval. Only its factual first page is published as /assets/game/press/fact-sheet-ggw-v2.pdf; original private PDF and proposed media guidance remain untouched/private. Existing title-free Emerald key art has no baked-in old name and remains unchanged rather than falsely marked outdated.

OPEN MEDIA TRANSFER: renamed ggw-whole-game-trailer-1080p-v2.mp4 exists on Drive, provider metadata size15472729/SHA256a9ff99e5e4c6200d8c34dc7a7afc949b2989264409c2c9dd1346197c6d5be38e verified. Connector raw and default fetch fail Transport closed; file not acquired locally. No new YouTube replacement URL supplied; handoff expressly says no public video replacement. Existing linked video remains earlier upload, disclosed honestly in website/email. Need owner attachment or another accessible transfer before hosting/pointing to renamed video. Other unused vertical/chapel video masters are not silently published.

Validation: Astro check zero diagnostics; game review/production static tests24HTML/978references/137media records pass; browser suite320/390/768/1440 passes. Studio static/media/release/security regressions and owner-admin browser checks pass. Email images decode and no overflow at280/320/390/600/768/1024/1440. Actual Outreach Manager v139 source43fee93 read-only importer audit passes all7presentations/placeholder escaping; sanitizer document/MSO fidelity still separate, productionReadyfalse unchanged. Browser tests are not actual Gmail/Outlook tests. Private review package and evidence remain outside public source.


## December 12 — renamed official YouTube trailer

Owner supplied VG_yh284hEc. Canonical watch URL https://www.youtube.com/watch?v=VG_yh284hEc ; privacy-enhanced embed https://www.youtube-nocookie.com/embed/VG_yh284hEc. Both websites, VideoObject metadata, marketing product and media catalog/snippets, usage notes and regression checks use the new ID. New versioned fact-sheet-ggw-v3.pdf updates the embedded trailer hyperlink; v2 remains untouched. Existing approved renamed thumbnail/image bytes remain unchanged. Obsolete earlier-upload warnings removed; historical docs/private generated packages preserved.

Anonymous browser embed loads the public title Gothic Gem Windows: Color Sort | Official Gameplay Trailer and Velvet & Pixel channel. Direct CLI watch/oEmbed/thumbnail hosts are restricted by this environment; browser streaming did not start (readyState0), so full playback is not independently certified. No old70-second duration is carried into new metadata; runtime/upload date omitted until verified. Owner's new official upload resolves the prior need to transfer/host the Drive MP4. No new raw video hosting, media generation, game changes or email sending.

Astro/static/media/release checks pass. Updated canonical three-file exports pass actual Outreach Manager v146 sourcebb45564 package/config/escaping/sanitizer tests across7presentations; existing fidelity acceptance and productionReadyfalse are unchanged. Shared footer, layouts, variable contract, release status and all other products preserved.


## December 14, 2026 — optional educational printable showcase

The single canonical renderer/schema accepts optional printableResources at product or campaign-variant scope: heading,description,pageCount,destination,ctaLabel,one to four heading/image previews,and optional attachment metadata. Enchanted Potion Lab(cursed-potion-lab) configures it only for creative-learning, immediately after additive personalization+complete introduction, before existing guide/gameplay features. Cover,Mix&Discover,All That Glitters and Color Pip thumbnails are full approved-page renders. Optional attachment language requires matching supplied attachment metadata at render time; the converter supplies no attachments, so exports use public links only. This does not add a fourth required file or any CSV/consumer variables.

Approved collection public downloads and URL/size/hash index: https://potionlab.velvetandpixel.com/resources/printables/manifest-v1.json and resource-urls-v1.txt . Canonical18new thumbnails/approved-preview derivative are registered in scripts/email-media-catalog.json and public/email-media/manifest.json, with product subset/asset-urls-v1.txt generated through existing conventions. All historical image URLs/bytes retained. Original PDF32970182bytes; lossless web edition28510714bytes;17individual PDFs each match the original booklet pages. Artwork unchanged; rejected editions excluded. No private Drive source links or generated emails in public source.

Schema,release/media/static/admin tests pass;28educational browser scenarios cover seven widths280–1440,blocked images,light/dark preference,600px cap and proportions. Gallery at320/390/768/1440 passes resource-image/PDF-link/accessibility checks. Six unaffected presentations,including gaming,match the baseline byte-for-byte. Actual Outreach Manager v202source60f4dd7 accepts the exact existing three-file packages; document/MSO metadata and -webkit-text-size-adjust remain stripped,so productionReady isfalse. Post-import actual Gmail/Outlook final review remains distinct from browser simulation. Private packages:/workspace/.internal/epl-resources/review-packages/{gaming,creative-learning}/; released-format-fixture subdirectory contains synthetic future-state previews only. No actual availability claim,YouTube destination,production export replacement or sends. Approved renamed banners/title and one old-name embedded screenshot remain missing asset dependencies; source artwork was not fabricated/repainted.


## December14 owner-supplied Enchanted wordmark

Official transparent gold title artwork registered as epl-title-wordmark-v1 at https://velvetandpixel.com/email-media/products/cursed-potion-lab/epl-wordmark-v1.png (2172x724 RGBA PNG,1319672bytes). Original pixels/alpha/proportions retained; no artwork repaint. Studio card/productH1 and dedicated-site header/footer use responsive Astro-generated WebP display sizes. Canonical product titleArtwork/media mapping now points to this asset; old image URL remains intact. Existing V2 email hero compositions,sharedfooter,personalization,prelaunchPlay gate and unsetYouTube remain unchanged. Baked-in old-name banners/gameplay headers remain separate missing replacements. Local websitecheck/build/regression tests pass;12page/viewport browserchecks at320/390/768/1440 decode logos,retain3:1proportions,accessibleheadings and no overflow. Sharedhandoff records source/deployment/publicverification.


## December14 canonical app icon alignment

Owner requested the updated game icon throughout both websites. Reused official ICON.png from the game's canonical Play Store assets folder (512x512PNG,215733bytes,SHA256d9ef854d6b6199549da42666e83b23b28d6727fb36123880179e248ce71f2d23). Studio gamecard/product-heading/structuredimage references now use the potion bottle instead of the older creature asset. Dedicated gameheader/favicon and BRAND-03 mapping use the same source with small Astro-generated display variants. Shared canonical appIcon and public media mapping now point to epl-app-icon-v2 at https://velvetandpixel.com/email-media/products/cursed-potion-lab/epl-app-icon-v2.png . All earlier public iconURLs remain available; originalart/proportions unchanged. Other products/studioidentity,wordmark,hero,banners,printables,releasegates and emailfooter/layouts unchanged. Build/check/schema/static/media/adminsecurity and responsive checks pass; shared handoff records final deployment evidence. No sends or production campaign export replacement.


## December 14, 2026 — premium website refinement, OWNER REVIEW ONLY

Prepared on review/premium-refinement, not deployed. The dedicated game gains a centered two-tier gold-wordmark header, accessible native mobile menu with explicit keyboard focus loop, consistent readable typography/focus/button targets, clearer workbench CTA, environment-led room selector, anonymous bestiary framing, and a more prominent full-cover printable library. The studio retains its black/white/pink editorial design with readable navigation, separated portfolio links and a balanced Potion Lab product introduction. The interactive flask/Pip/environment, seven mystery boundaries, existing color demonstration, legal routes and permanent Caveat prohibition are preserved.

Approved gaming master and corrected educational master (v2, without the rejected chemistry wording) are integrated with responsive derivatives and explicit key-art captions. Canonical email media adds epl-gaming-banner-v2.jpg (1200x600) and epl-education-banner-v2.jpg (1200x675); these URLs are STAGED, not verified public until a later approved deployment. All 144 previously published media files/URLs are byte-preserved. Canonical product/root and creative-learning hero mappings use the approved masters; no renderer/footer redesign, production export replacement or sends.

Validation: both Astro checks/builds/static suites pass; 90 actual browser page/viewport cases at360/390/768/1024/1440 and36 WCAG A/AA automated scans report no violations/overflow/broken images. Additional native mobile touch swipe, actual local clip playback, menu Tab/ShiftTab/Escape/focus return, room selection, companion controls, gallery, sRGB reset, reduced motion and seven back-to-top scroll positions pass. Automated checks do not certify universal accessibility or actual Gmail/Outlook rendering. No new dependency, CI job or public deployment.

All19 approved PDFs are byte-preserved: original32970182bytes; lossless web edition28510714bytes;17individual pages unchanged. Full worksheet previews remain uncropped. The prior72/144dpi identity verification remains applicable because files have not changed. Resource URLs and site routes remain stable.

Remaining dependency: Game Codex's current renamed gameplay capture collection. Actual older captures/footage retain baked-in former-name pixels, are explicitly labeled historical and are not presented as final release media. They were not repainted, fabricated or silently replaced. Approved wordmark, icon and both new key-art masters are available; no approved banner is missing. Play remains unverified/prelaunch and YouTube unset. Keep publication inventory/authorization separate from this owner-review branch; owner review is next, not automatic deployment.

Before/after PNGs, browser evidence and review PDF are retained privately under /workspace/artifacts/premium-refinement/. Before captures are actual current live sites; after captures are the private built refinement. Shared Drive handoffs record exact revisions and review PDF location.


## December 14 — approved final Pip/potion icon (review branch)

Replaced current product icon mappings with owner-approved EPL_Play_Icon_512.png (Drive1Pd3-gLZyyM0yhLyqmH4qh86jSkGSdmFU),512x512 RGB PNG,550252bytes,SHA25629298c4d66bf7624269bdb8752b3daeb4db215a5fb61658cf431f22a84257e52. Approved pixels/composition/colors unchanged. New canonical mediaID epl-app-icon-v3; staged URL https://velvetandpixel.com/email-media/products/cursed-potion-lab/epl-app-icon-v3.png . Previous icon files and URLs retained.

Studio portfolio/product/identity metadata and canonical email product icon use v3. Game header,64px optimized favicon and BRAND-03 use v3; studio's own favicon remains its own identity. Astro generates proportional small display variants. Existing promotional banners remain approved compositions rather than being repainted to substitute inset artwork. No game package/slug/Play URL/release-state or footer changes.

Both website check/build/static suites and central media/schema/renderer/admin/security regressions pass; focused320/390/768/1440 browser checks verify icon/wordmark decode/proportions,favicon and no overflow. Circular/rounded-square visual mask previews preserve central Pip face and potion recognition; edge ears/wings/ornaments can be cropped by platform masks. These previews are not Android adaptive launcher generation/device acceptance. Game Codex must update launcher/adaptive layers in the app project and test actual launcher masks; no Android source/build was modified by Website Codex.

Continues the existing OWNER REVIEW ONLY refinement branch: not deployed,pushed to main or publicly URL-verified. All146 prior staged/published media files remain byte-identical. No source artwork regenerated,no private source permissions changed,no email sent or production campaign package replaced. New icon supersedes the earlier December14 bottle-only choice; original revision/history remains. Private proof/screenshots at /workspace/artifacts/epl-icon-v3/ and /workspace/.internal/epl-icon-v3/ . Shared Drive handoffs record exact source revisions.


## December 14 — supplied renamed gameplay stills integrated (private review)

Supersedes the prior missing-current-stills dependency: the canonical Game Codex media manifest now supplies owner-approved v0.0.149 desktop references with the official wordmark. Nine source PNGs acquired, decoded and verified against exact manifest bytes/SHA256. They are authentic1080x1920Linux desktop renderer captures with native side letterboxing, not Android device captures. Only Pip is revealed; source metadata confirms no secret formulas. New v150raw/video files were noticed but not substituted without completed provenance/usage verification.

Seven dedicated-site logical placements now map to versioned full-frame WebP derivatives: three laboratories,grimoire,color,Pip and shelf customization. Responsive360/600/1080variants preserve all frame content. Four central studio product screenshots use the corresponding new lab/grimoire captures. False pending-capture notices replaced with accurate desktop-development captions; stale historical-art caption under the already-correct new press banner removed. Historical old files/URLs remain intact.

Nine720x1280JPEGs registered through the existing shared media catalog,IDs/filenames epl-desktop-{apothecary,nocturne,sparkworks,grimoire,color,companion,customization,mixing,effects}-v149 under /email-media/products/cursed-potion-lab/. All are under300KB. These are STAGED only,not publicHTTPS-verified. No new media library or email renderer. Approved V2 email feature compositions are not redesigned to force portrait captures into existing landscape artwork; the old embedded-name mixing composite remains a separate email-art replacement dependency. Historical website video/poster remains explicitly labeled; official YouTube stays unset.

Both builds/checks/static suites pass,including centralmedia/schema/renderer/adminsecurity regressions. A new90-case responsive/36-scan automated accessibility review covers changed image proportions and states. Previous147canonical media files match baseline SHA256; no existing public URL overwritten. Original17-page PDFs unchanged. Approved iconv3 retained; GameCodex shared contract now confirms native/adaptive generation complete,physicalAndroidlauncheracceptance still unverified.

No public deployment,main push,Playactivation,production campaign export replacement or sending. Branch remains owner-review-only. Updated paired screenshotPDF and source revisions are recorded in existing shared Drive handoffs. Private sources/provenance retained under /workspace/.internal/premium-refinement/captures-v149/; capture-integrity.json records bytes/hashes. Do not copy private Drive links into public HTML.


## December 14 — owner-approved website refinement and game icons

Owner confirmed the Enchanted Potion Lab website changes look good and are approved. This authorizes the reviewed refinement with approved wordmark,banners,final Pip/potion icon and authentic renamed desktop stills; it does not certify Android launch,Google Play availability,email sending or production campaign export replacement. Prelaunch/YouTubeunset,privacy boundaries,companion secrecy and permanent Caveat prohibition remain.

Owner also requested the updated Gothic Gem Windows icon on studio+dedicated site and Gilded Gem Mosaics icon on the studio site only. Original512PNG artwork is preserved: GGW source531041bytes,SHA256b4dac90242b40036c0b53b9761c6171401cfcbc6b4c723d5bf2f61e2127c1bfa; GGM source483066bytes,SHA25646999811c6d657bcd510fb6b00e01fd8f17e336eaa8a4dd496cf086a4e4ea994. No artwork regenerated or game app modified. Studio product/card/structured identity mappings and canonical GGW email appIcon updated through existing catalog. New permanent media files ggw-app-icon-v3.png and ggm-app-icon-v1.png retain all previous URLs/files. Dedicated GGW BRAND-03 and16/32/180favicon mappings use versioned exact/proportional derivatives. Studio favicon remains studio identity.

Canonical GameCodex handoff explicitly confirms Gilded Gem Mosaics as official name; current studio product/privacy labels align without route/package/identifier changes. No standalone Mosaics website or duplicate email product/renderer created. No release claims or unrelated copy/functionality changes. Existing approved studio/PotionLab refinements and captured90responsive/36accessibility checks remain the accepted design basis. Icon placements receive focused mobile/desktop/imagehash/favicon checks; existing check/build/static/media/schema/adminsecurity suites run before publication. Publication evidence and final source revisions are recorded in existing Drive handoffs,not inferred from local builds.

## Potion Lab launch-ready preparation

Canonical identity remains `cursed-potion-lab`, public name Enchanted Potion Lab and full Play title Enchanted Potion Lab: Alchemy. The existing product manifest owns release state, permanent Play URL, support, approved artwork and copy. `scripts/sync-potion-release.mjs` generates `public/product-config/cursed-potion-lab.json`; the portfolio consumes the same product release state. The dedicated game site syncs that public projection before its CI build. No runtime account or tracking dependency is added.

Release-day procedure: after actual public availability, run `node scripts/release-potion-lab.mjs --verify-and-stage --owner-confirmed-public-release`; it refuses a missing/wrong listing and records the verification date. Run normal checks/build/tests, commit/publish the studio site, then dispatch the existing game-site deploy workflow. Its prebuild sync consumes the published state and updates badges, availability, footer/metadata and press messaging. No additional layout work is needed. Trailer remains null and hidden until an approved verified video and thumbnail are registered in the existing demonstration field.

Owner-requested private released-format drafts: `node scripts/prepare-potion-launch.mjs /private/output /private/current-outreach-source`. This uses the existing renderer and three-file assembler, keeps all supported personalization slots and the canonical services footer, and never changes public release state or sending. Released-format appearance is not release evidence. Config records sending disabled/release verification pending; productionReady stays false while actual importer metadata/MSO fidelity is unresolved. No outgoing messages, recipients or generated drafts belong in this repository.

The legacy mixing panel with embedded former branding is replaced by a JPEG derivative of the previously approved authentic renamed desktop capture. Original framing is retained, not fabricated or represented as a new Android capture. Historical URLs/assets remain. Both approved V2 palettes, hero order, wordmark, printable showcase and footer design are retained. Current importer source was refreshed and actual package/template/config/sanitizer functions exercised; no Outreach code was modified or deployed.

Final launch verification: current consumer source8945881501fd92e9b5c2d94b626258d1a11dfcfb accepts both exact private packages and supported escaped placeholders. Final source/imported browser checks cover48cases plus12focused educational CTA-spacing cases. No overflow/broken loaded images; message containers stay within600px. Sanitizer removes head/dark-mode metadata,MSO comments and -webkit-text-size-adjust; productionReady remains false pending consumer fidelity acceptance. No actual Gmail/Outlook certification. Canonical footer HTML/plain source bytes are unchanged; reply-to-unsubscribe remains present, with app support contact resolved through the existing signature mechanism. Sender postal address must be verified in the existing sender settings; no address was invented.

## Gothic chapel master and current import contract

The private converter now exposes allnine chapels plus general and both message purposes using a single shared `gothic-chapel.html` template. Canonical copy is in the existing `cursed-gem-windows.json` product record; theme artwork/palettes/landing URLs come from existing `media.chapels`. The new gallery-row assets mechanically flatten thumbnail rows, preserving the complete9-world presentation and captions under Outreach's20-destination limit. Historical round-window, hero and email URLs are untouched.

The current published importer has a pre-existing **Template Variant** column and resolver; use the stable chapel IDs there, with blank as campaign fallback. Actual Industry and Audience remain intact. This supersedes earlier Industry-label guidance. Message purpose is a campaign preparation choice, not another CSV dimension. Keep introduction and follow-up template sets separate within existing campaign assignment rules. The exporter preserves the existing three-file contract, optional metadata and personalization. No sending is authorized.

## Batch template updates

The existing Asset Manager can prepare one private `VP_TEMPLATE_BATCH.json` from selected canonical presentations without altering its saved settings. It embeds the unchanged individual three-file packages and personalization placeholders, adds stable source identity/revisions and exact content hashes, and retains all review/release gates. Contract: `template-batch.schema.json`; workflow/consumer handoff: `../admin/marketing/README.md`, “Reviewed batch handoff to Outreach Manager — v1”. This is a full-template snapshot, not a footer-only patch or automatic draft update. Outreach Manager must implement explicit matching/diff/apply and separately protected draft refresh. No header or shared-footer copy changes are part of this feature.
