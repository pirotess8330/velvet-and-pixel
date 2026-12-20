# Velvet & Pixel

Velvet & Pixel’s public website uses Astro and TypeScript, locally hosted fonts and the existing GitHub Pages deployment. The protected marketing Worker remains separate from the static publishing site. The commercial studio expansion prepares an isolated inquiry module in that same Worker; it is not activated by a static website build.

See [Release 1 assessment and phased plan](docs/COMMERCIAL_RELEASE_1.md) and [commercial activation runbook](commercial/DEPLOYMENT.md). No payment processor, customer portal or marketing sending is introduced.

## Canonical project records

Current technical stack, release ledger, MVP evidence, limitations and portfolio summary:

- [RELEASE_ROADMAP](https://docs.google.com/document/d/1kEP8syiAECOZimD7oZcysYCVunr3v5K6szLnYIcJrg0/edit)
- [PROJECT_HANDOFF](https://docs.google.com/document/d/1O6TRHD-EAeB1FXB47Ytr2QVgChvULpx6ayP-0PYDK_Y/edit)

Maintain these existing Drive records at each milestone and handoff; see AGENTS.md.
Older app/media notes below describe prior milestones and may be superseded.
Current catalog statuses and links come from `src/data/apps.ts`; verify app release
claims independently before changing public copy.

## Privacy-policy update — November 26, 2026

The stable `/privacy/indexpilot/` route now names Website SEO & Index Checker
(formerly IndexPilot). Its policy covers the active workflow plus up to 20 saved
checks, bounded site crawling, explicit Google PageSpeed processing, and the
separate current-result, history and Google-disconnection controls. The privacy
directory uses the current product name. Disclosures were checked against the
app repository at `0ba42d22ccbde5d3f2a91f4f95e11f917bd344f9`.
This changes website policy content only: no app build, Google verification,
Play publication, billing, new product page or other app policy is implied.

## Local development

Use Node.js 24 (the CI version), or Node.js 22.23.4 or newer.

```sh
npm ci
npm run dev
```

Open the URL printed by Astro, normally `http://localhost:4321/`. Production uses https://velvetandpixel.com/ with base `/`.

```sh
npm run check
npm run build
npm test
npm run preview
```

The test checks generated pages for internal links, assets, anchors, metadata and required content. The build emits static files to `dist/`.

## GitHub Pages setup

The repository owner must select **Settings → Pages → Build and deployment → Source: GitHub Actions**. Ensure Actions is enabled. If the `github-pages` environment requires approval, approve its deployment in GitHub. No personal access token or custom secret is needed: deployment uses the workflow's scoped `GITHUB_TOKEN` and OIDC.

Pushes to `main` validate, build, check links and deploy. Pull requests run validation without deployment. After enabling Pages, rerun the workflow or dispatch it from Actions. Successful builds alone do not mean deployment succeeded; verify the deploy job and public pages.

Verified public URLs (December 3, 2026):

- Home: https://velvetandpixel.com/
- Catalog: https://velvetandpixel.com/apps/
- Product: https://velvetandpixel.com/apps/before-after-studio/
- Privacy: https://velvetandpixel.com/privacy/before-after-studio/
- Support: https://velvetandpixel.com/support/
- Email media: https://velvetandpixel.com/email-media/manifest.json

`astro.config.mjs` sets the canonical origin and root base. Use the shared `url()` helper for internal links and public assets. GitHub Pages remains the host and serves `404.html` for unknown paths. Root robots.txt now applies to the studio domain. www, HTTP and old GitHub project URLs permanently redirect to the matching secure apex paths; all 54 old email images were verified unchanged. Existing Play privacy URLs continue working through those redirects. Domain settings, DNS and deployment evidence: [CUSTOM_DOMAIN](docs/CUSTOM_DOMAIN.md).

## Edit and extend

- `src/data/apps.ts`: typed catalog, status, category, platform and descriptions. Categories are defined in the same file; assign each app a typed `categoryId` to group it under Games, Photo Apps or Tattoo Apps. Empty categories state that no apps are announced. Optional links and screenshots are reserved for verified future content. Add an app here to display it on the homepage and catalog; create a product route when ready.
- `src/pages/`: homepage, catalog/product, support and dedicated privacy policy. Edit substantive copy directly here. Keep the privacy route stable for Play Console.
- `src/components/HireStudio.astro`: homepage commission invitation and email enquiry. The homepage hero, main navigation and footer link to this section.
- `src/components/` and `src/layouts/`: reusable cards and shared metadata/navigation/footer. `src/styles/global.css` defines design tokens, layouts and reduced-motion rules.

The supplied logo lives in `src/assets/velvet-and-pixel.jpg`. Astro generates responsive WebP images. Replace this source to update the hero; update `public/social.jpg` for the social preview. The compact navigation wordmark uses text. The attached artwork was supplied by the owner for this website; no artwork was taken from another repository.

Before & After Studio's owner-supplied screenshots and demo artwork live in `src/assets/before-after-studio/`. The product page imports these through Astro's image tools for responsive WebP delivery, with full-size screenshot links and descriptive alternative text. Update the screenshot list in `src/pages/apps/before-after-studio.astro` as the app changes. `AppVideo.astro` provides a reusable local-poster link to YouTube; it loads no embedded player or third-party scripts. The app title uses the approved store icon from the owner’s app artwork. Screenshots and the demo precede a compact feature list. Store URLs remain absent while the listing is in review; add a verified public listing link when available. Do not render an empty or fake download button.

Fonts are locally bundled DM Sans and Cormorant Garamond under the SIL Open Font License. Copies of both licenses are in `public/licenses/`. Browser tab and Apple touch icons are resized PNG versions of the supplied neon logo. Before & After Studio cards use the supplied artwork and approved app icon; other upcoming app graphics remain original CSS elements. Add optional `artwork` and `icon` imports in the catalog data as real assets become available.

## Privacy and release review

Policy effective date: November 6, 2026. The published policy uses the owner-supplied November 6 draft. Developer/contact are the owner's supplied Velvet & Pixel / velvetandpixel@gmail.com.

The site copy was checked against the private Before & After Studio repository's `docs/privacy-policy.md`, `docs/release.md`, `docs/pro-billing.md`, `docs/pro-release-handoff.md`, and Pro panel UI on November 5, 2026 (main tree `7e3182057d163852aef239f13b43434722b08c3d`). No app source was modified and no private artifacts or credentials are included here.

The app documentation reports code/automated validation complete, while actual Play-track billing acceptance remains outstanding. Before the app's Google Play release, the owner must:

1. Review the final release dependency inventory and current Google Play Billing/Play services/DataTransport data disclosures. Reconcile the public policy and Play Console Data Safety answers with the actual shipping build. Do not infer “no third-party data processing” from local photos or no developer analytics.
2. Configure the real one-time product and verification public key, build the configured release, and complete Play-track purchase/restore/refund testing per the app's release documentation. These are app release tasks, not website code changes.
3. Confirm pricing, support instructions and published policy against that release, then add the verified store URL and real screenshots.

The public policy describes SDK transaction, technical and diagnostic processing rather than falsely claiming that no data is processed. Website publication does not certify Play Console declarations or production billing readiness. The app is marked In Google Play review, based on the owner’s current release status.

## Manual acceptance

Check the homepage, catalog, product, policy, support and unknown-path recovery at mobile and desktop widths. Navigate by keyboard, inspect focus indicators and expanded FAQ content, test reduced motion and 200% zoom, and verify no horizontal overflow. Confirm direct public navigation to the policy after deployment. All primary content works without JavaScript.

## Launch validation

Validated November 5, 2026 with Astro 7.4.5 and Node.js 24:

- Astro/TypeScript: zero errors or warnings; static production build passed.
- Generated-site checks: six HTML pages and 99 local link/asset references passed.
- Chromium: all six pages at 360, 768 and 1440 pixels; no horizontal overflow, failed requests or browser errors; FAQ expansion and keyboard skip link passed.
- axe WCAG 2 A/AA and 2.1 AA checks: no reported violations across the six pages at mobile width. Automated checks do not replace manual accessibility review.
- npm audit: zero known vulnerabilities in the installed dependency tree.

## Branding migration

This site now uses the Velvet & Pixel name, owner-supplied replacement logo, and velvetandpixel@gmail.com for support and commissions. The repository and Pages base path are `pirotess8330/velvet-and-pixel` and `/velvet-and-pixel/`.

After the new deployment is verified, update any Google Play Console privacy, website and support links to the URLs above, including the new contact email. Deleting the previous repository removes its Pages URLs; this repository cannot redirect requests to a deleted repository. The previous repository is intentionally left intact for the owner to retire.

## Tattoo Flash Sheet Maker privacy page

Adds `/privacy/tattoo-flash-organizer/` to the existing privacy directory. Reviewed against Flash Preview 0.7.8 and privately published Photo Utilities 0.6.1 on November 15, 2026: prepared-artwork processing is local, including solid-background removal; original/version retention and explicit existing-sheet update scope are preserved. Covers local library/activity, free user archives, one-time Pro/PDF, private purchase proof and Google SDK operational data. The owner requested completion of the main/signing release gates on November 15; publication uses the existing Pages deployment. No public app availability or Play listing is announced.

Product name: Tattoo Flash Sheet Maker. The `/privacy/tattoo-flash-organizer/` route remains stable. Current website design and single privacy-directory footer link are retained.

## Search indexing

Each page has a unique title/description, canonical URL and Open Graph metadata. The app product page includes factual `SoftwareApplication` JSON-LD and its own sharing image; no invented ratings, release date or download URL. Important content is generated in HTML and works without JavaScript. Upcoming catalog-only projects do not have standalone product pages yet.

In Google Search Console, add the URL-prefix property `https://velvetandpixel.com/` or a DNS-verified domain property. Keep the existing GitHub property/history. Submit `https://velvetandpixel.com/sitemap-index.xml`, then use URL Inspection for the homepage and key product pages. Existing owner verification files are retained, but Search Console property verification/submission must be completed in the owner's account. Indexing and search appearance are determined by Google.

The origin-root robots.txt at `https://velvetandpixel.com/robots.txt` allows crawling and references the current sitemap. It applies to this studio domain; standalone game websites retain their own configuration.


## Client enquiries and portfolio

`HireStudio.astro` contains the focused-project invitation and owner-provided biography. The enquiry buttons use `mailto:velvetandpixel@gmail.com?subject=Project%20enquiry`; no form service or tracking is involved. Mobile browsers hand the link to a configured email app.

`CaseStudies.astro` presents Before & After Studio as an independent app in Google Play review and this website as a live own-business project. The website screenshot is in `src/assets/portfolio/`. No client outcomes, testimonials, or DreamWorks materials are included. Publishing Suite remains off the portfolio until suitable media is approved.

November 10, 2026 verification: current Before & After Studio README and privacy documentation support its name, contact address and published feature list; the owner confirms its Play review status. The snap-spin-reel-app README identifies the current project as SpinReveal, replacing the earlier catalog title Photo Roulette Video Maker. Cursed Gem Mosaics remains In Development; Tattoo Stencil Generator remains Planned and is distinct from Tattoo Flash Organizer. Prices were not changed. No store or download link is rendered while listings are unavailable.


## Privacy directory

The footer links to `/privacy/`, an alphabetical directory of all published app policies. Add each new app’s name and stable route to `src/data/privacy-policies.ts` when its policy is published. Preserve existing policy URLs, including the legacy `/spinreel/privacy/` route. Directory labels match the policy page titles independently of catalog or project naming. No app availability is implied by inclusion in this directory.


## Where’s My Stuff?

The product page is `/apps/wheres-my-stuff/`. Owner-confirmed name: Where’s My Stuff? (the older supplied “Where Is It?” headers are not used). Added November 11, 2026 from the VP Drive project’s Demo pics folder and current `where-is-it` README/HANDOFF. Real preview screenshots and approved icon live in `src/assets/wheres-my-stuff/`. The YouTube demo is linked without an embedded player. The app is In Development; no store URL, release date or final price is asserted. It appears under Everyday Tools and in the homepage’s recent-project cards. The app-specific privacy policy is `/privacy/wheres-my-stuff/`, added at the owner’s request on November 16, 2026 after review of the 1.0.1/code 18 source. It covers local inventory/photos and drafts, photo hiding versus deletion, retained recovery copies, unencrypted exports, disabled OS backup, and Google Play Billing/SDK processing. Policy publication does not certify the separate Console Data safety questionnaire or device/Play acceptance.


## Before & After Studio release

The owner confirmed the public Play release on November 14, 2026. The verified listing is `https://play.google.com/store/apps/details?id=com.velvetandpixel.beforeafterstudio`, configured in `src/data/apps.ts`. Its product page and reusable homepage/catalog cards link directly to Google Play. The case-study label and software structured data reflect availability. Other apps retain their existing development statuses and have no store links. No ratings or download counts are claimed.


Where’s My Stuff? was confirmed released by the owner on November 17, 2026. Its official Play URL is configured in `src/data/apps.ts`; product-page and homepage/catalog download links use that shared value. Earlier development/review notes are historical.


## SpinReel product page

Updated November 17, 2026 from VP Drive → SpinReel → `00 — PLAY STORE — USE THESE` (LISTING.json, ICON.png, FEATURE_GRAPHIC.png and SCREENSHOTS — UPLOAD ORDER), and the current snap-spin-reel-app README. SpinReel replaces the former SpinReveal catalog label. The product route is `/apps/spinreel/`; the existing `/spinreel/privacy/` URL stays unchanged. Status is Coming Soon: the owner confirms development complete, with listing preparation ongoing. No store URL, video link, release date or unconfirmed dollar price is rendered. Text, captions, logos and branding are explicitly future features. Assets live in `src/assets/spinreel/`; add the real video and public store link when supplied. The listing is a release-preparation source, not evidence of Google Play approval.


`src/components/AppIcon.astro` standardizes app-icon presentation without changing source artwork: 64px card frames, 144px desktop/80px mobile product frames, shared rounded clipping and border. It compensates for source padding (including SpinReel’s larger canvas margin) so visible frames align. Use this component for future app icons rather than styling images separately.


## Cursed Gem Windows coming-soon page

The former window-game catalog entry Cursed Gem Mosaics is now Cursed Gem Windows, matching the canonical `cursed-gem-windows` repository. Mosaics is a separate future project and is not added to the public catalog. The product page is `/apps/cursed-gem-windows/`, status In Development. Owner-selected Obsidian Organum artwork from Drive file `1Z-YMP-yPK2rwLGILYPkkFuxoEPs1I28M` is used on cards and the page, labeled as promotional artwork for an optional premium chapel. Current project documentation supports four free chapels, two optional premium chapels, 30 levels per chapel, Peaceful/Challenge paths, collectible windows and cosmetics. No store link, release date or price is asserted. The current privacy URL `/privacy/cursed-gem-windows/` is linked; historical policy URLs remain intact.


Cursed Gem Windows gallery media is curated in `src/data/cursed-gem-media.ts`: six promotional chapel showcases from VP Drive’s “Six World Showcases and New Trailer - 2026-11-17” folder, and four actual captures from Screenshots (Obsidian/Crimson restoration, Moonlit puzzle, Blooming map). Promotional artwork and in-game screens are labeled separately, with free/premium chapel labels, responsive lazy-loaded images and full-size links. The page remains In Development.


The main Cursed Gem Windows banner is the owner-designated “Find Your Light - Mixed Hero - Showcase.webp” (VP Drive file `1hm_GicwIzgLTJfFirTRCAbcM2FbZtheb`), stored as `src/assets/cursed-gem-windows/banner.webp` and shared by homepage/catalog, product hero and social metadata. The individual Obsidian artwork remains in the chapel showcase gallery.


## Social Media Manager privacy policy

Public URL: `/privacy/social-media-manager/`, linked in the privacy directory. Working product name: Social Media Manager (Social HQ private pilot). Published by owner request with effective date November 17, 2026 (owner’s Pacific date). Content comes from the prepared policy document; the internal publication checklist and source-review appendix are not published. It discloses hosted media/workspace processing, optional OpenAI text context, Meta credentials and publishing, necessary cookies, retention/deletion limits and provider processing. No fixed retention/deletion timeline, zero-provider-retention promise, live-integration certification or multi-customer isolation is asserted. Update it when deployed providers, integrations, retention rules or product scope change.

Tattoo Flash Sheet Maker has a product page at `apps/tattoo-flash-sheet-maker/`
with approved Drive artwork and screenshots. Its feature and free/Pro details
were checked against the app repository README and current listing draft. Keep
its existing `privacy/tattoo-flash-organizer/` URL stable. The separate Tattoo
Stencil Generator remains planned. SpinReel is in Google Play review; neither
unreleased app has a download link. Add store/video links only when supplied.

The header and footer text wordmark pairs Great Vibes (Velvet &) with Silkscreen (Pixel). Both are self-hosted through Fontsource under the SIL Open Font License; license files ship in their npm packages. Brand artwork is unchanged.

## November 24 game expansion preview

Cursed Gem Windows now previews nine worlds: the original six plus Emerald Abyss,
Astral Basilica and Cathedral of Cascades. Its page uses three new showcase
banners, six expansion promo cards and six curated expansion captures, including
Candlelit Abbey and Moonlit Cathedral Grand Restorations. The expansion is
explicitly labeled upcoming and the game remains In Development, without a store
button. Existing YouTube URL and policy routes are unchanged. Media comes from
VP Drive’s November 24 expansion launch set; feature/access context comes from
`feature/emerald-abyss` project handoffs. This website preview does not establish
a published Android expansion or successful Play billing verification.

Owner clarification, November 24: retain the original Cursed Gem Windows galleries and add expansion media alongside them. The combined galleries now contain 11 enhanced screenshots and 12 actual game/preview captures; all nine chapel showcases remain.

November 26: SpinReel and Tattoo Flash Sheet Maker are published on Google Play (owner-confirmed public links). Their catalog entries and product pages now show Available on Google Play, real download buttons and SoftwareApplication downloadUrl metadata. Privacy URLs, feature lists and free/Pro limits are unchanged.

## Coming Soon games — November 26

`apps/cursed-gem-mosaics/` and `apps/cursed-potion-lab/` present the distinct upcoming
Android games, using `ComingSoonGame.astro`, existing catalog/icon styling and
owner-supplied Drive media. Each page includes four enhanced screenshots and a
locally hosted MP4 with controls, inline playback, a local poster and no autoplay
or preloading. Videos live under `public/media/`; image sources use Astro assets.
No store URL, release date or unconfirmed price is rendered. Other galleries are
unchanged. Mosaics is jewel placement, separate from Cursed Gem Windows.

Product copy follows the current Drive promotion guides (Mosaics 0.64.0 and
Potion Lab v0.0.128). Optional content is qualified; Android performance, live
billing, native export acceptance and unreleased features are not claimed.
Mosaics uses the supplied Play icon. Potion Lab's icon is the actual
`assets/art/spirit.png` configured by `project.godot` in its Drive source archive.
The legacy Mosaics privacy URL is retained, but is not linked from the new product
page because its window-game wording requires a separate current-app review.

## Tattoo Stencil Maker — November 27

The former planned Tattoo Stencil Generator catalog entry is now Tattoo Stencil
Maker, In Development, matching `pirotess8330/tattoo-stencil-maker`. Its dedicated
page is `/apps/tattoo-stencil-maker/`, with the supplied neon rose icon and
source-verified prototype features (detail presets, comparison, mirroring,
Saved Designs, PNG and A4/Letter PDF preparation). Device/artwork and physical
print acceptance remain open. No store URL, price, release date or simulated
screenshots are shown. The icon uses the same rounded frames as the other apps.

November 28: renamed the public app display name to Where’s My Stuff Inventory (owner direction), including catalog, product heading, SEO/OG/schema/video labels, privacy directory and policy naming. Product/privacy slugs, Android package and Play link remain unchanged. Existing screenshot/video artwork is retained.

November 29: updated the Social HQ (Social Media HQ; formerly Social Media Manager) public privacy policy in place at `/privacy/social-media-manager/`. It covers the hosted private pilot, media/video/workspace processing, optional AI and Meta publishing, Web Push, necessary browser state, provider processing and retention/deletion limits. Existing policy URL stays stable; no Social HQ runtime or provider configuration was modified.

## Social HQ terms and TikTok connection disclosures — November 28, 2026

Owner requested public Terms of Service for Social Media HQ during TikTok setup. Added `/terms/social-media-manager/` and `/terms/`, linked from the shared footer and existing stable privacy route. The terms use the existing operator/contact, describe the current private pilot, rights and approvals, optional AI, third-party processing, publication/retry limits, ending access and mandatory statutory protections. They introduce no billing authorization, invented legal entity, jurisdiction, arbitration or financial liability cap. No attorney review is claimed. The existing Social HQ privacy page additionally discloses the implemented configuration-gated TikTok connection, encrypted credentials, scopes/capability reads and revocation; TikTok publishing remains unavailable. Website content only; no app settings, approved work or provider permissions were changed.

Public URLs after successful main deployment:
- Website: https://pirotess8330.github.io/velvet-and-pixel/
- Terms: https://pirotess8330.github.io/velvet-and-pixel/terms/social-media-manager/
- Privacy: https://pirotess8330.github.io/velvet-and-pixel/privacy/social-media-manager/

TikTok URL ownership verification, app registration, legal review and platform acceptance are separate from publishing these pages. Deployment/check evidence is maintained in the existing canonical project records linked above.

TikTok icon delivery: `/social-hq-tiktok-icon-1024.png` is the actual downloadable PNG, verified1024×1024, RGB,410084bytes. Chat previews may be resized; use the public file URL when uploading. Existing brand master retained unchanged.


## Privacy and legal preparation

The existing application privacy/terms directories remain intact. General website/program legal content is approval-gated in `src/data/legal/policies.json`; no final wording is fabricated. See [the data inventory](docs/PRIVACY_DATA_INVENTORY.md) and [launch checklist](docs/PRIVACY_LAUNCH_CHECKLIST.md). Current commercial inquiry activation is additionally gated by the actual privacy review in `commercial/data/governance.json`. Public calculators remain local, and inquiry selections are attached only by explicit choice.
