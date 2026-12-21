# Public email marketing media

Canonical manifest: https://velvetandpixel.com/email-media/manifest.json
Usage: https://velvetandpixel.com/email-media/USAGE.txt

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

No runtime dependencies, navigation, visible page components, tracking or backend were added. Existing GitHub Pages workflow builds and deploys once per batched main push. The production origin is https://velvetandpixel.com/ with root base; GitHub Pages remains the host. The December 3 domain migration preserved all 54 old email-image URLs through permanent redirects and verified their image bytes. New campaigns should use the canonical manifest above.


## December 3, 2026 — Cursed Gem Windows email library v1

Added 32 versioned JPEG/PNG product images under public/email-media/products/cursed-gem-windows, referencing the six existing global assets without duplication. Product manifest and complete URL list are generated from scripts/email-media-catalog.json using the existing shared schema.

Product manifest: https://velvetandpixel.com/email-media/products/cursed-gem-windows/manifest.json
Complete URLs: https://velvetandpixel.com/email-media/products/cursed-gem-windows/asset-urls-v1.txt

Includes nine consistent 600×338 chapel thumbnails, three themed cinematic heroes, authentic gameplay and montage, aligned Abbey/Moonlit restoration pairs, Grand Restoration/customization showcases, transparent official wordmark and architectural ornaments, and official trailer poster with play indicator. All 32 product images are under 500 KB; total 7,254,875 bytes. Use selected images per V4 email rather than loading the whole library.

Release status is pre-release: the anonymous Google Play listing returned 404 on December 3. No game Google Play URL or install CTA is emitted. Website and press page are public; official trailer is https://www.youtube.com/watch?v=mCbLhHf5xJU. Do not infer game publication from website publication.

Local validation passed: Astro check (41 files, zero diagnostics), production build (23 pages), static/SEO/policy checks (933 references), all 53 root image records and the filtered 38-reference product manifest. Existing 21 image URLs/bytes/hashes and 25 rendered HTML/CSS/JS files remain unchanged. Publication and anonymous live checks follow the normal single batched main deployment; the private Drive handoff records the actual outcome. No navigation changes, source sharing changes, tracking, email sending or automated delivery. New replacement assets require new versioned filenames; keep existing URLs permanent.

## Universal email source extension — December 3, 2026

Canonical reusable templates and product manifests now live under `marketing/`; see `marketing/README.md` for rendering, schema, independent-footer contract and approval boundaries. `marketing/products/before-after-studio.json` is the source of product facts and destination links. The backward-compatible public media manifest derives those fields from it instead of duplicating the source in the asset catalog.

Added one missing transparent product-title PNG in the existing product folder, using the approved bundled Cormorant Garamond app font. The prior 21 image URLs/bytes remain unchanged; no parallel shared/product directory or duplicate source library was created. Source templates and manifests are versioned; generated/personalized emails remain in ignored local/private output. Shared footer awaits its separate owner's artifact and is not redesigned here. Final marketing design/Gmail review and campaign production approval remain pending; infrastructure publication is not approval to send.

## Custom domain migration preparation — December 3, 2026

The prepared custom-domain branch changes new manifest image URLs to https://velvetandpixel.com/email-media/ . Original image paths and bytes remain immutable. The existing GitHub-hosted URLs must continue resolving through GitHub Pages' permanent domain redirects after cutover; scripts/verify-domain.mjs verifies every old image against its new URL and SHA-256. Do not announce the new manifest URL or update campaign consumers until DNS, certificate and live checks pass. Historical publication entries retain their original URLs.

## Domain migration live-verified — December 3, 2026

The canonical manifest is now live at https://velvetandpixel.com/email-media/manifest.json . All 54 direct new-domain images pass anonymous HTTP200/MIME/signature/byte-length/SHA-256 checks. Every old GitHub email image permanently resolves to its matching new URL with identical bytes. No source-media copies were created. Use the new URLs in future work; old sent emails need no edits. This supersedes the preparation warning above.


## SpinReel email media — December 4, 2026

Nine selected derivatives use the existing approved assets: canonical icon, Photo Video Maker banner, transparent Cormorant Garamond title, linked demo thumbnail and five authentic screenshots. Shared branding/badge/icons remain global. No visible website or email-template redesign. Canonical product: `marketing/products/spinreel.json` (`marketing-review`, not final copy/send approval). Filtered inventory: https://velvetandpixel.com/email-media/products/spinreel/manifest.json . URL list: https://velvetandpixel.com/email-media/products/spinreel/asset-urls-v1.txt .

| Asset | Pixels | Bytes |
| --- | --- | --- |
| [spinreel-app-icon](https://velvetandpixel.com/email-media/products/spinreel/app-icon-v1.png) | 256 × 256 | 37,923 |
| [spinreel-banner](https://velvetandpixel.com/email-media/products/spinreel/banner-v1.jpg) | 1200 × 600 | 149,154 |
| [spinreel-demo-thumbnail](https://velvetandpixel.com/email-media/products/spinreel/demo-thumbnail-v1.jpg) | 1200 × 600 | 152,103 |
| [spinreel-title-lockup](https://velvetandpixel.com/email-media/products/spinreel/title-lockup-v1.png) | 379 × 132 | 6,102 |
| [spinreel-screen-110645](https://velvetandpixel.com/email-media/products/spinreel/screenshots/01-photo-selection-v1.jpg) | 720 × 1410 | 168,898 |
| [spinreel-screen-110821](https://velvetandpixel.com/email-media/products/spinreel/screenshots/02-custom-pacing-v1.jpg) | 720 × 1397 | 127,664 |
| [spinreel-screen-110707](https://velvetandpixel.com/email-media/products/spinreel/screenshots/03-layered-audio-v1.jpg) | 720 × 1406 | 105,308 |
| [spinreel-screen-110845](https://velvetandpixel.com/email-media/products/spinreel/screenshots/04-final-reveal-v1.jpg) | 720 × 1419 | 105,048 |
| [spinreel-screen-110628](https://velvetandpixel.com/email-media/products/spinreel/screenshots/05-export-v1.jpg) | 720 × 1419 | 81,489 |

Seven full-resolution PNG corrections are retained beside the untouched original captures in private Drive. Corrections use the canonical outlined Great Vibes/Silkscreen vector. A pixel-difference check verifies zero changes outside each wordmark rectangle (95,55)–(465,150); original pink/teal dots remain untouched. The eighth screenshot is a dialog without the wordmark and needs no correction. Public JPEG derivatives are proportional resizes of selected corrected masters. Original captures, accent colors, phone proportions and banner composition are preserved. No source atlas or private Drive link is committed.

Existing website demo: https://www.youtube.com/shorts/UWl_eNdgTCM . Public embed title/ID identifies “Turn Your Photos Into a Suspenseful Reveal | SpinReel”; direct full-player verification is blocked by embedder-identity error152, so stream playback remains UNVERIFIED here. The live Play description confirms photo selection, custom pacing, layered audio, reveal effects, local export, three free successful saves and one-time Pro. Text/logo overlays and Pulse remain planned. No new video, artwork or hard-coded prices.


SpinReel publication verified December4: source0d9b13fa6ea4114d84d57428f362df58f37e7ef1; successful run https://github.com/pirotess8330/velvet-and-pixel/actions/runs/47270106875 ; artifact15810227828,85893847bytes,SHA25661f462a41b26cc7dd2efb1a3e5251d08d4f5a42f89d253e31106ede26f390213. All71live image URLs return anonymous directHTTPS200 with matching MIME/signature/bytes/SHA256. Nine new images independently decoded to verify dimensions/integrity; public filtered manifest/URLlist/usage read back. Product originals/corrected masters remain private and existing62records unchanged. Updated and read back existing marketing strategy, SpinReel campaign playbook and website Drive records. No emails sent. Full YouTube stream and actual Gmail/Outlook remain UNVERIFIED as described above.


## Tattoo Flash Sheet Maker marketing registration — December 4, 2026

Canonical source: `marketing/products/tattoo-flash-sheet-maker.json`; selected image inventory and direct URLs: https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/manifest.json and https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/asset-urls-v1.txt . Proposed copy remains `marketing-review`. Existing stable website slug reused.

| Asset | Dimensions | Bytes |
| --- | --- | ---: |
| [tfsm-app-icon](https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/app-icon-v1.png) | 256 × 256 | 33,232 |
| [tfsm-banner](https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/banner-v1.jpg) | 1200 × 600 | 128,762 |
| [tfsm-demo-thumbnail](https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/demo-thumbnail-v1.jpg) | 1200 × 600 | 131,902 |
| [tfsm-title-lockup](https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/title-lockup-v1.png) | 453 × 169 | 12,039 |
| [tfsm-promo-create](https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/promos/01-create-flash-v1.jpg) | 720 × 1280 | 123,322 |
| [tfsm-promo-organize](https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/promos/02-organize-artwork-v1.jpg) | 720 × 1280 | 116,660 |
| [tfsm-promo-labels](https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/promos/03-availability-labels-v1.jpg) | 720 × 1280 | 115,061 |
| [tfsm-sheet-example](https://velvetandpixel.com/email-media/products/tattoo-flash-sheet-maker/sheet-example-v1.jpg) | 720 × 1018 | 77,070 |

Banner and icon reuse approved website originals. Transparent title uses canonical Cormorant Garamond typography. Theme uses approved VP teal accent; utility layout, three-row schema, fixed feature-row styling and pink/teal shared branding remain unchanged. Three selected promos cover sheet composition, library/pricing and availability labels; PNG/JPEG/PDF export is covered in layout copy and entitlement details. No fourth row/schema expansion or template variant. Existing output section contains one authentic sheet preview cropped from an editor capture; it is explicitly not presented as a separate exported file. Sample artwork prices are not app purchase prices. No reconstruction or invented artwork.

Public Play listing verified December4 confirms50active designs/3saved sheets, PNG/JPEG, solid-color removal and backup/restore free; one-time Pro adds unlimited library/sheets and PDF, with50placements per sheet still enforced. No ads/subscription/required account. Website: https://velvetandpixel.com/apps/tattoo-flash-sheet-maker/ . Demo: https://www.youtube.com/shorts/8TwFTnb0Eiw (matches existing official embed/title). Full stream playback and actual Gmail/Outlook rendering remain UNVERIFIED. Physical printer, iOS, AI/cloud features and maintenance candidates are not promoted.

V6 additive opening/complete canonical paragraphs, escaped optional collaboration and canonical footer pair remain unchanged. Campaign contact stays private via existing signatureEmail; no global override or mailbox provision claim. Render: `npm run marketing:render -- tattoo-flash-sheet-maker --out .marketing-preview`. Generated HTML/plain messages and screenshots remain private/ignored. No email sending.


Tattoo Flash Sheet Maker publication verified December4: sourceb070146259c83e570f5273b1a65f55158f07220d; successful Pages run https://github.com/pirotess8330/velvet-and-pixel/actions/runs/47271068114 ; artifact15810538537,86611055bytes,SHA2561ad63c5a88323b2ae6713ea248e139707e836747b1c8abfde247237c29e9a4c6. All79live image URLs pass anonymous directHTTPS200/MIME/signatures/length/SHA256. Eight new images independently decoded with expected dimensions/integrity; product manifest/URLlist/usage read back. Existing71asset records and prior product manifests unchanged. Updated/read back existing master marketing strategy, app campaign playbook, website Drive records, app roadmap and private Outreach handoff. Copy remains marketing-review; raw finished export, full YouTube stream and actual Gmail/Outlook acceptance remain explicit gaps. Local private review captures under /workspace/artifacts/tattoo-flash-marketing-review/ include390px and1440px top/full views. No emails sent.


## Cursed Potion Lab marketing-review campaign — December 4, 2026

Canonical product: `marketing/products/cursed-potion-lab.json`, category game, marketing-review. Uses existing game template/schema/V6renderer/footer unchanged. Main message Mix a little mischief; supporting Pour. Stir. Discover; imagination/curiosity/wonder positioning. Family/educator appeal remains optional through private intro_paragraph/collaboration_paragraph. No questionable-judgment consumer copy, formal curriculum, age-safety/child-compliance/scientific-outcome claims.

Selected limited derivatives reuse approved public studio and standalone promotional media. No secret creature artwork/identity maps/source atlases/full premium library. Current game-specific email pack/educational audit/official YouTube URL remain requested in existing Game Codex shared handoff. No competing asset library or template. Existing public studio preview fallback is https://velvetandpixel.com/apps/cursed-potion-lab/#demo-title (historical128video); current146stills are development imagery. Standalone production URL remains gated and is not linked. No Play download links/badges or price claims; future package URL remains data only. Existing game template links the branded hero to the real studio preview; demonstration field is omitted until verified official YouTube delivery. Current pour thumbnail is registered for that later integration.

Public filtered inventory: https://velvetandpixel.com/email-media/products/cursed-potion-lab/manifest.json . Direct asset list: https://velvetandpixel.com/email-media/products/cursed-potion-lab/asset-urls-v1.txt .

| Asset | Dimensions | Bytes |
| --- | --- | ---: |
| [cpl-app-icon](https://velvetandpixel.com/email-media/products/cursed-potion-lab/app-icon-v1.png) | 256 × 256 | 40,033 |
| [cpl-title-lockup](https://velvetandpixel.com/email-media/products/cursed-potion-lab/title-lockup-v1.png) | 1000 × 133 | 20,836 |
| [cpl-banner](https://velvetandpixel.com/email-media/products/cursed-potion-lab/banner-v1.jpg) | 1200 × 675 | 179,955 |
| [cpl-gameplay-thumbnail](https://velvetandpixel.com/email-media/products/cursed-potion-lab/gameplay-thumbnail-v1.jpg) | 560 × 760 | 107,560 |
| [cpl-mixing](https://velvetandpixel.com/email-media/products/cursed-potion-lab/mixing-v1.jpg) | 600 × 1125 | 253,572 |
| [cpl-companion](https://velvetandpixel.com/email-media/products/cursed-potion-lab/companion-v1.jpg) | 600 × 1125 | 251,191 |
| [cpl-laboratory](https://velvetandpixel.com/email-media/products/cursed-potion-lab/laboratory-v1.jpg) | 600 × 1125 | 252,318 |
| [cpl-grimoire](https://velvetandpixel.com/email-media/products/cursed-potion-lab/grimoire-v1.jpg) | 600 × 1125 | 177,454 |
| [cpl-ingredients](https://velvetandpixel.com/email-media/products/cursed-potion-lab/ingredients-v1.jpg) | 800 × 440 | 65,742 |

Render: `npm run marketing:render -- cursed-potion-lab --out .marketing-preview`. Generic and family/educator examples remain ignored/private. Existing sender/footer API unchanged. No automatic sending or contact research changes. Actual Gmail/Outlook acceptance remains separate.


Cursed Potion Lab media publication verified December4: sourcee8439ce0bf07e3628b52397ffa86401ffea5e443; successful Pages run https://github.com/pirotess8330/velvet-and-pixel/actions/runs/47273928917 ; artifact15812756343,87955454bytes,SHA25680d91f98e1efacb9455aee535ecb94a39bdcb5918751b01fe4299306c0cb549f. All88live library URLs pass directanonymousHTTPS200/MIME/signature/bytes/SHA256; nine new images independently decoded for dimensions/integrity, filtered inventory/URLlist/usage read back.79priorasset records preserved. Standalone sanitizedsource624e6d1e3b6bfb52cffb8fadaf1fa1b209f6e2a9 passes sourceCI47273710689;0GitHubdeployments and launchguard stillblocks. Existing owner-only private review updated natively,not publicly launched. No messages sent. Official current YouTube,newGameCodexemailpack/detailedcolor audit,Marketing copy/Gmail acceptance and existingpolicy/launch gates remain.


### Game Codex delivery integrated during this task — supersedes earlier pending-pack/audit notes

All11purpose-made email/learning files passed source-manifest byte/SHA256/MIME/dimension verification and are copied unchanged under their cpl-*-v1 filenames. Canonical icon/title/hero and three feature screenshots now use the compact landscape delivery; supplied demo thumbnail, curios and three learning panels are registered. Earlier9public URLs/records stay intact. Canonical game template/schema/footer unchanged. Official current YouTube destination remains pending; hero still opens the verified existing studio preview, with historical128footage disclosed. No fake demonstration object/Play CTA.

Learning page now integrates actual v147 color/proportion/sparkle comparison panels and source-backed observations: artistically tuned OKLab mixing, small Moonwater/Sunspun green and teal/yellow-green shifts, no-pigment star-sand/opal particles and Pearl sheen, no reliable black/white paint-tint lesson. Website encoded-sRGB toy remains explicitly separate. No secret discovery formulas, exact internal constants, scientific accuracy/efficacy or tutoring-mode claims. Only Pip/approvedanonymous silhouettes; entire private Game manifest/identity/provenance never published. Final media count99; current product20image records includes11newplus9retained.


Final delivered-pack acceptance: all11files match Game Codex hashes/bytes/dimensions/MIME and public email/website scope;1,510,439bytes total,largest222,664bytes. Active canonical icon/title/hero/mixing/companion/laboratory roles use the delivered landscape art; all88previous image records retained unchanged (99total). Landscape game feature images now fit the existing552px content column; portrait images retain280px maximum. No template/schema/footer or V6 semantic change. Regression checks include orientation fit and pre-launch canonical destinations.28finalemailbrowsercases andtwofamilyprivatepreviews pass. The new landscape images reduce vertical repetition versus portrait UI captures while keeping artwork legible. Marketing copy/real email-client approval and official current teaser destination remain pending; no sends.


Final publication verified: VP108ac5399ffa7dc4764c7094d4e7452da4e732f1, successful Pages run https://github.com/pirotess8330/velvet-and-pixel/actions/runs/47275644136 ; artifact15812284196,89369628bytes,SHA256187c5809367fee3f02cfa0506022f121afe5350b77b5425815746b52e9e88b02. All99live library images and filtered manifests pass anonymous directHTTPS200/MIME/signature/length/SHA256 checks.20retained/current CPL images independently decoded; dimensions/integrity match. Game Codex11file pack has exact source hashes/bytes. Existing88records unchanged. Active product fields use delivered art, with earlier9versions retained.

Source-backed learning site prepared at4a537c6e7d04f592562a5217a6df30ce92d05dbd (CI47275161924success), documentationf20f60d. Zero public standalone deployments and launchguard still blocks. Existing owner-only review successfully updated from exact static-build413703aad6499ac0a158d6fcf498188be58939d0;no sharing change. Existing shared Game Codex handoff, CPL playbook, VP master strategy and project records updated/readback; Outreach private consumer contract updated. Educational audit and11file email delivery are now integrated, superseding prior pending-pack notes. Official current teaser URL, Marketing copy/variant and actual Gmail/Outlook acceptance plus existing site/game policy/launch gates remain. No emails sent or sending activated.

December 4, 2026: Cursed Potion Lab now has gaming and creative-learning variants
in one product manifest/renderer. Six educational derivatives join the existing
CPL media directory; prior URLs and files remain unchanged. See marketing/README.md
for the additive variant API/CLI and private personalization contract. Educational
artwork is for Marketing review; no messages or automation are sent or enabled.

December 4, 2026 — Tattoo Flash Sheet Maker finished output

The current `tfsm-sheet-example` is the owner's actual Goth Woodblock Collection
export at `products/tattoo-flash-sheet-maker/sheet-example-v2.jpg`. The1000x1414
JPEG (230061bytes) preserves the full sheet/title/credit/design prices without
cropping or artwork changes. The original1448x2048PNG remains private/unchanged.
Product output/disclosure,central/filtered manifests and URLlist now selectv2.
The previous editor crop is retained byte-for-byte at sheet-example-v1.jpg and
registered as tfsm-sheet-example-editor-v1. Shown prices are artwork labels,
not the app purchase price. This output does not establish a new app release.
No email-template/footer/layout changes or outreach sending.

### Cursed Potion Lab email V2 — December 4, 2026

Both V1 designs were rejected after actual Android Gmail dark-mode review. V2
is prepared for a fresh Marketing/Gmail review, not approved for sending.
Product-scoped hero-first composition uses the existing renderer/game template:
compact centered transparent144px studio wordmark, immediate600px hero, then
private greeting/opening and complete canonical introduction. No icon/title stack,
top bars or inset branding panel. Gaming uses midnight violet; Creative Learning
uses deep teal/ivory/turquoise, keeping parchment inside illustrations and Pip
prominent. Canonical footer, other product renders and all106image bytes unchanged.

Owner confirms no current YouTube trailer and no planned delivery at this time.
Video destination stays unset; historical preview fallback and demo anchor removed.
Current normal product page is https://velvetandpixel.com/apps/cursed-potion-lab/ .
Legacy thumbnail URLs remain, but have no active trailer/click role in current
emails/catalog. No new consumer variables, schema or Outreach alpha requirements.
Existing variant CLI writes paired HTML/plain text to private V2 outputs.
56browser cases pass280–1440px/light-dark preference/blocked images/proportions/
600px cap/additive personalization. Browser preferences do not emulate Gmail.
Actual V2 Gmail/Outlook rendering and visual acceptance remain UNVERIFIED.

## December 7 — Cursed Gem Windows available on Google Play

Owner confirmation and anonymous en-US/US HTTP200 listing verify Android availability. Canonical product release status now released, verifiedAt2026-12-07, official package URL set. Generated central/product media manifests permit the canonical full-color Play badge. Media artwork/URLs unchanged; copy reviewStatus remains marketing-review (app release does not approve a campaign). Studio home/catalog card and product hero/closing actions now link to Play; official website links use the verified custom domain. No other product release gates or sending behavior changed.


## December 9, 2026 — Gothic Gem Windows catalog migration

Approved identity: Gothic Gem Windows / Gothic Gem Windows: Color Sort; Find your light. Stable slug, package, product manifest path and public email-media directory remain cursed-gem-windows. Cursed Potion Lab and Cursed Gem Mosaics are unchanged. Existing card design, ordering, Play badge, chapel art and shared email footer are preserved.

Target website: https://gothicgemwindows.velvetandpixel.com/; press /press/. New hostname DNS is absent, so active links intentionally retain the working cursedgemwindows.velvetandpixel.com origin. Registry migration metadata records the approved target. Complete DNS/Pages/HTTPS before changing active URLs. The existing Cloudflare Worker includes a tested fixed-host, path/query-preserving 301 route for the old hostname, staged disabled until the new site is verified. Proxy the old hostname through Cloudflare only when enabling it.

New publication-ready derivatives: cgw-wordmark-v2 (existing approved vector font, name-only edit) and cgw-chapel-hero-v2 (existing title-free Candlelit Abbey composition). Public paths: /email-media/products/cursed-gem-windows/game-wordmark-v2.png and chapel-hero-v2.jpg. All 106 previous email-media image files retain their bytes and URLs. Newly branded cinematic banner, social composition and press key art await marketing delivery; historical art is clearly identified rather than overwritten.

The canonical marketing product now uses the new name and versioned title/hero, retaining the original package, release gate and trailer destination. formerNames is optional schema metadata; no new Outreach Manager variables or shared template/footer changes. Exact old default campaign names/subjects migrate to the new identity; custom private settings remain intact. Changed game exports require renewed importer/marketing approval; productionReady is not forced.

Checks: Astro check/build, static/media validation, marketing renderer regressions and owner-auth/redirect security tests pass. Search Console migration remains an owner-console step after DNS activation.


## December 9, 2026 — Enchanted Potion Lab rebrand preparation (not published)

Approved public name Enchanted Potion Lab; primary tagline Pour. Stir. Discover. Stable key/campaign/directory cursed-potion-lab and com.velvetandpixel.cursedpotionlab unchanged. Exactly one destination record was added for the existing product identity: canonical https://potionlab.velvetandpixel.com/, awaiting-publication; live root and /press/ return404. Active email links therefore retain the verified studio product page until website publication; no private preview links, trailer or premature Play CTA. Generic product configuration exposes canonicalWebsiteUrl and websitePublication for honest owner previews without changing the export JSON contract.

Catalog, app page, accessibility text, central/product media metadata, both V2 email introductions/invitations, display labels and default-name migration now use Enchanted. No changes to Gothic Gem Windows or Cursed Gem Mosaics manifests, artwork, release settings or the shared footer/templates. Stable three filenames and V6 personalization contract are unchanged. Old exact default names/subjects migrate via formerNames; custom subjects, signatures, campaign keys, Drive folder/file identity and historical packages are preserved. No production exports replaced or uploaded.

All historical image bytes and URLs remain unchanged. Replacement wordmark, gaming/banner/social/press artwork await approved Marketing delivery. Existing title-bearing artwork remains explicitly historical in review previews. Four v148 authentic screenshots listed by Game Codex are private candidates, not publication-approved derivatives; none copied into the public asset library. Do not paint over gameplay or promote provisional ASO suffixes. New assets must use versioned filenames/stable IDs in the existing library.

The continuing website launch candidate is the existing .internal/potion-launch-audit/public-repo checkout based on47c828e. It retains prior correct domain/root and drafted policies, with all approval/privacy gates false. 17HTML/589local references; review and production static tests pass; actual Chromium320/390/768/1440 tests pass across20page/viewport combinations, reduced motion, navigation, touch/gallery, color-demo keyboard endpoints/reset and accessibility. Original typography, hero, companions and color experience retained; Caveat remains forbidden. Actual site /press/ is the canonical prepared press route; no duplicate press kit. No obsolete route changes or redirects needed.

Printables remain a queued reusable gallery requirement on /learning-through-magic/: no final resources delivered and no existing implemented download gallery found in this source. Do not add empty PDFs, invented downloads or another template. Future selected assets need stable ID/title/description/verified href/MIME/bytes/version and accessible preview. Preserve website-only encoded-sRGB demonstration versus verified artistic game color behavior; no curriculum, compliance or universal-age claims.

Actual importer v135 source f2c81abe54b0f8a202d2d8dc93575d1b6f46395c accepts all seven assembled presentations, including both renamed variants, through readV4Config/readTemplatePackage, real variable escaping and sanitizer. Signature wrapping retained; document/MSO changes still require fidelity/marketing acceptance. productionReady staysfalse. Browser preference checks are not actual Gmail/Outlook acceptance. Private review packages contain only the existing three filenames, no recipient data; source and artifacts remain local, no pushes/deployments/sending. Shared handoff is the coordination mechanism; no parallel renderer or manager changes.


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


## Design Concepts publication verified — December21,2026

Public release merged via PR8 and PR9; final content commit a730b3d41277ccd9ff072d001727635c0466650c. GitHub Actions50720722795 build/deploy succeeded including domain DNS, configured custom domain and HTTPS checks. Live Chromium confirms31 routes HTTPS200, correct canonical/H1/sitemap, all15 thumbnails decoded, mobile layout, full-size dialog and contextual project email inquiry. No email sent. Full review gallery integration source374021a keeps84-page build, existing twenty profession routes and all portal/inquiry gates; full test suite, privacy inventory checks, mobile/desktop/no-JS behavior and all21 gallery/detail/collection layouts at320/390/1440 pass.

Marketing destinations (no tracking parameters required):
- Gallery: https://velvetandpixel.com/portfolio/design-concepts/
- Visual artists: https://velvetandpixel.com/portfolio/design-concepts/professions/visual-artists/
- Beauty professionals: https://velvetandpixel.com/portfolio/design-concepts/professions/beauty-professionals/
- Photography: https://velvetandpixel.com/portfolio/design-concepts/professions/photographers/
- Hair & barbering: https://velvetandpixel.com/portfolio/design-concepts/professions/barbers-hairstylists/
- Jewelry: https://velvetandpixel.com/portfolio/design-concepts/professions/jewelry-makers/
- Local program: https://velvetandpixel.com/spokane-local-business-program/
- Local program: https://velvetandpixel.com/spokane-local-creative-program/
- Local program: https://velvetandpixel.com/spokane-local-small-business-program/
- Project inquiry: https://velvetandpixel.com/start-a-project/

Each concept card links to its own permanent shareable detail URL. Profession collection pages link to relevant services pages. Start a Project remains working email-first composition to projects@velvetandpixel.com, not automatic server delivery. Approved-only inquiry reference prefill adds no cookie, storage or automatic lead collection. Final technical privacy source marks actual public/static vs gated/private behavior. Future full commercial merge must retain these public additions, review functionality and accepted historical prices. Original Drive masters and sharing unchanged; no outreach initiated.
