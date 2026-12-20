# Private VP Campaign Asset Manager

Prepared route: `https://velvetandpixel.com/admin/marketing/`.
This is a live, website-owned internal tool, separate from Outreach Manager.
Cloudflare deployment and owner login were completed December7; setup below is a reference. No static administration page
is emitted by Astro or published through GitHub Pages.

## Architecture

The public studio site stays on Astro/GitHub Pages. A narrowly routed Cloudflare
Worker serves the admin UI and APIs. Every request, including JS/CSS, downloads
and Drive operations, verifies a Cloudflare Access RS256 JWT against the configured
team's JWKS, issuer, application audience, expiry and explicit owner email allowlist.
The unauthenticated email header is never trusted. Optional OWNER_SUB pins the
stable Access subject as well. Missing setup fails closed. workers.dev and preview
URLs are disabled. This uses Access plus application-level owner authorization;
a hidden URL or robots rule provides no authorization.

Same-origin JSON mutations require Origin and a custom header, with no CORS grant.
Responses are private/no-store. The preview is a sandboxed, script-free iframe;
inline styles are permitted by CSP because canonical HTML email depends on them.
Private settings and one-use, five-minute Drive confirmation plans live in a
SQLite-backed Durable Object. Folder/subject/signature defaults are a Worker
secret, never public product JSON. Exactly one owner address is required. The chosen administrator is recorded in the
existing private handoff, not hard-coded into a public browser bundle.

### One renderer, not a replacement

`npm run marketing:admin:build` discovers `marketing/products/*.json` and invokes
`marketing/lib/render.mjs` with vetted sentinel slots, exactly the build-time
pattern already used by the audited Outreach native marketing preview. It includes
the existing templates, permanent product text, media and canonical footer. The
Worker only replaces the signature slot with the validated private campaign contact.
The export adapter converts the three canonical personalization slots to the
consumer's existing `{{recipient_name}}`, `{{intro_paragraph}}` and
`{{collaboration_paragraph}}` tokens. It never substitutes sample recipients.
Canonical URL bindings stay fixed; company_name remains optional context-only.
No new consumer variables, footer implementation or runtime renderer is created.

The generated catalog is ignored and served only through protected APIs. It records
product/template/schema/media revisions. Runtime does not fetch GitHub, execute
uploaded HTML, compile schemas or use eval. There are no added runtime dependencies.
A manifest change requires an explicit rebuild/deployment; revision changes are
shown in the UI. Public media-only products are discovered too, but cannot export
until their canonical product manifest exists.

## Functionality

- Product/variant picker, icon, release status and revision details.
- Private campaign name, subject, visible signature and existing Drive folder.
- Optimistic settings revisions prevent stale tab overwrites.
- Canonical responsive preview, mobile/desktop switch and plain-text review.
- Individual `OUTREACH_TEMPLATE.html`, `OUTREACH_TEMPLATE.txt` and
  `CAMPAIGN_CONFIG.json` downloads. All remain owner-private, not public site assets.
- Source approval/import validation is prominent; a download is not send approval.
- Drive plan lists creates/replacements; checkbox plus explicit confirmation needed.
- Existing files are PATCHed in place with If-Match and retain IDs/sharing. Missing
  files are created in the mapped folder. Duplicate names, changed revisions,
  settings, content or expired/reused plans fail rather than overwriting blindly.
- Writes are serialized per owner. Progress is recorded on each file; Google Drive
  cannot make three file writes atomic. After a partial failure, a new plan safely
  discovers already-created files instead of blindly creating another set.
- Downloads work independently of Drive credentials. No media originals are changed.
- No sending, contacts, research, scheduling or Outreach state changes.

## Actual importer audit and acceptance limits

The audit read the current private Outreach Site source, not its empty GitHub repo.
Its custom HTML importer supports the exact simple double-brace variables and a
20,000-character limit. The generated configs validate through its actual readV4Config.
The current published v125 provides a three-file package picker. Its actual
readTemplatePackage validates this config; loading fills subject, HTML, plain text
and JSON together. Transport From/Reply-To is still configured separately.

**December 9 current audit:** Outreach Manager v135 source f2c81abe54b0f8a202d2d8dc93575d1b6f46395c accepts the three-file package, exact placeholders and footer mailto links. Its sanitizer now retains overflow-wrap, word-wrap and word-break. It still changes document/MSO metadata, so package compatibility passes while exact HTML fidelity and campaign creative approval remain separate. productionReady is not forced. This supersedes the earlier v125 wrapping-loss finding; no consumer source or live campaign state was changed.

WMS and Before & After have approved source manifests. SpinReel and Tattoo Flash
copy remain marketing-review. Enchanted Potion Lab has two canonical prelaunch variants (stable key cursed-potion-lab).
Gothic Gem Windows now has a canonical draft manifest using verified live-site copy and existing approved media. It uses the same game renderer, stays marketing-review (Android release independently verified December7), and does not replace the previously approved V4.2 campaign without review.

## Local commands

Run from the website checkout:

```sh
# Private checkout is read only; never copy it into tracked source.
OUTREACH_SOURCE=/private/outreach-checkout npm run marketing:admin:build
npm run marketing:admin:test
OUTREACH_SOURCE=/private/outreach-checkout node admin/marketing/test/compatibility.mjs
npm run marketing:admin:review
npm run build
npm test
```

Without OUTREACH_SOURCE, importer validation is UNVERIFIED and production Drive
replacement stays blocked. Build-time audit imports only the actual parser/engine,
not application delivery code. Generated modules under `.generated/`, private source,
settings and review files are ignored. Never put secrets in a product manifest.

Browser QA uses an ephemeral signed test JWT/JWKS and a loopback server. This is
not a production login bypass; production has no test flag. It checks320/390/768/1440,
placeholder retention, canonical CSS inside the sandbox, three downloads, config,
no overflow/runtime errors and Drive fallback. Node tests cover forged/expired/wrong
issuer/audience/owner JWTs, CSRF, settings conflicts, scope visibility, duplicate/stale
Drive files and conditional replacement. Drive tests use a mock API, not owner files.
The browser320/390 cases use mobile touch emulation. Actual Cloudflare login, real Drive writes, physical Android and Gmail/Outlook need
separate live acceptance. The existing lightweight npm test now builds the catalog and runs these Node security tests; no new CI job was added. CI without private consumer source correctly records importer status UNVERIFIED.

## One-time deployment setup

1. In Cloudflare Zero Trust, create a **self-hosted Access application** for
   `velvetandpixel.com/admin/marketing*`. Allow only the confirmed owner address,
   using verified Google login or Access email OTP. Do not create a bypass/everyone
   policy. Capture the team domain and this application's audience (AUD).
2. Authenticate Wrangler to the existing Cloudflare account. From the website root,
   set Worker secrets using the config below: ACCESS_TEAM_DOMAIN, ACCESS_AUD,
   OWNER_EMAILS (one confirmed owner only), and PRIVATE_CAMPAIGNS_JSON. OWNER_SUB
   is optional additional subject pinning. Do not commit `.dev.vars` or settings.
3. PRIVATE_CAMPAIGNS_JSON is a map keyed by `product-slug:variant` (default variant
   for utility products), with campaignName, subject, signatureEmail and folderId.
   Existing Where's My Stuff? destination and campaign address are prepared in the
   private handoff/bootstrap file. Defaults apply until the owner saves private
   settings; later secret edits do not silently override saved campaign settings.
4. Build/audit/test, then deploy the Worker using pinned Wrangler4.171.0:

   ```sh
   npx wrangler@4.171.0 login
   npx wrangler@4.171.0 secret put ACCESS_TEAM_DOMAIN --config admin/marketing/wrangler.jsonc
   npx wrangler@4.171.0 secret put ACCESS_AUD --config admin/marketing/wrangler.jsonc
   npx wrangler@4.171.0 secret put OWNER_EMAILS --config admin/marketing/wrangler.jsonc
   npx wrangler@4.171.0 secret put PRIVATE_CAMPAIGNS_JSON --config admin/marketing/wrangler.jsonc
   npx wrangler@4.171.0 deploy --config admin/marketing/wrangler.jsonc
   ```

   Secrets are server-only. The SQLite Durable Object migration is declared in
   wrangler.jsonc. Validate Cloudflare plan eligibility/quotas; no paid service is
   selected or provisioned by this implementation. Public website deployment remains
   the existing Pages workflow. The Worker route affects only the admin prefix.
5. The exact apex Worker route requires Cloudflare-proxied apex web records.
   Preserve all four GitHub A record targets and email/MX/TXT records. Keep www's
   existing DNS-only GitHub alias. Use Full (strict) origin TLS, verified GitHub
   certificate and the narrow Worker route; never Flexible TLS. The website workflow now explicitly sets
   `VP_EDGE_MODE=cloudflare-access`; no repository variable setup is needed. The existing DNS checker stays strict by default;
   explicit mode verifies Cloudflare-owned IP ranges, the public site's canonical
   and an anonymous authentication/denial response at the admin route. It does not
   silently accept arbitrary DNS changes. No DNS, TLS or GitHub settings were changed
   by this implementation. Confirm public redirects/media/indexing still work.
6. Verify logged-out access cannot read UI/API/files; wrong account is denied; the
   owner can select WMS, save settings and download all three files. Verify no private
   settings/Access token appears in the public Pages build. Then test real Android.

A Worker custom-domain/subdomain deployment could avoid proxying the studio apex,
but is an alternative owner decision, not something silently substituted here.

### Optional Drive authorization

Downloads need no Google credentials. To enable Drive, supply server-only Worker
secrets GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN from an
owner-authorized offline Google OAuth application. The replacement workflow must
see **all existing files** in the selected campaign folder. It therefore requires
Google's full Drive scope (`https://www.googleapis.com/auth/drive`) and checks the
refreshed scope; drive.file-only visibility is refused because invisible prior
exports could otherwise cause duplicate production files. The owner must consent
to that scope. The code restricts writes to the configured campaign folder and three
fixed filenames, but this does not narrow the underlying token's Google permissions.
If that scope is not approved, use the complete download fallback.

Do not reuse Codex's connector tokens, put tokens in a browser bundle or paste secrets
into public config. Google auth errors return a safe download-fallback message.
Before real replacement, resolve importer/approval blockers and exercise a disposable
folder with create, confirmed replace, concurrent change, duplicate and partial-failure
cases. Only then confirm production replacements in the existing app folder.

### Owner-local download fallback before hosting setup

The same Worker export assembler is available locally; this is not another renderer:

```sh
node admin/marketing/scripts/export.mjs wheres-my-stuff:default /private/settings.json /private/exports
```

Private settings use the same keyed map as PRIVATE_CAMPAIGNS_JSON. Output is the
three exact filenames with restrictive local permissions. Import blockers remain
reported in CAMPAIGN_CONFIG.json; the CLI never sends or writes Drive.

Owner-only next steps are summarized in `OWNER_SETUP.md`; `node admin/marketing/scripts/setup-status.mjs` reports missing deployment inputs without exposing values.

## Phone home-screen shortcut

In Android Chrome, open the authenticated `/admin/marketing/` page, then the
three-dot menu → Add to Home screen (Install or Create shortcut, as offered).
The manifest uses the existing canonical VP192px icon and launches only this
protected workspace. It adds no offline cache or service worker; Access login
still applies and an internet connection is required. Browser installation UI
varies; this does not claim native-app or offline installation.

First use: select Where’s My Stuff?, enter campaign name/subject and optional
footer contact, Save private settings, then Generate canonical files. Toggle
Mobile/Desktop preview and download the three named exports. Keep personalization
placeholders; no recipient details belong here. Importer validation is separate
from successful generation. Do not treat NOT IMPORT-READY as production approval.
Drive requires separate server authorization and compatibility acceptance.

### Plain text and disconnected Drive UI

`OUTREACH_TEMPLATE.txt` is the actual plain-text download. “Preview plain-text
email” expands the same contents on screen; it is not an import or another export.
Android download completion is confirmed by Chrome Downloads, not by link visibility.
When server Google credentials are absent, hide the entire Drive section and folder
field rather than show a disabled replacement button. Drive remains unconfigured
until a separate owner-authorized offline OAuth client/refresh token is installed
as Cloudflare Worker secrets. Existing Codex Drive connector authorization cannot
be transferred to this deployed application. Production save also retains importer
compatibility and source approval gates; credentials alone do not clear them.

### December 7 installation correction

The first manifest was blocked by the admin CSP (`default-src none` without
`manifest-src self`) and omitted the512px icon. Fixed explicit manifest permission
and same-origin images; added512px PNG resized from the exact canonical192px
VP icon (no redesign). The manifest remains authenticated and scoped to admin.
No service worker, offline responses or private browser persistence are added.
Browser tests inspect CDP Page.getInstallabilityErrors in both isolated contexts
and a disposable normal profile. Real Android WebAPK installation behind Cloudflare
Access remains a separate live check; use a bookmark if Chrome still refuses it.

## Current export copy and importer audit

WMS product overrides come from `marketing/products/wheres-my-stuff.json` emailCopy.
A newly approved default subject replaces the previous saved subject once, preserving
private signature and Drive folder. Save after reviewing; future subject edits persist.
The three downloads and exact personalization variables are unchanged.

`importer-audit.json` contains only sanitized source hashes/status and canonical
HTML hashes, not consumer source, credentials or campaign data. Builds without
private source reuse only matching conservative changed/blocked reports; they can
never grant passed/production-ready status from this report. Refresh it via
`OUTREACH_SOURCE=<private checkout> WRITE_IMPORTER_AUDIT=1 npm run marketing:admin:build`.
Run `OUTREACH_SOURCE=<same checkout> node admin/marketing/test/compatibility.mjs`.
The current real package picker accepts all three files; save sanitization changes
HTML and removes signature wrapping. A real280/320px overflow remains unresolved,
so readiness remains false. The prior mailto rejection/no-package-import diagnosis
is historical and superseded. No changes were made to Outreach Manager itself.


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


### Final Potion Lab importer reconciliation — December 16

Owner directed completion of remaining launch preparation. Actual Outreach Manager published version 228, source 51d3e646fb06595855b1667d442aa68d515a27c0, preserves complete safe email documents, metadata, approved balanced Outlook table wrappers, font inheritance, inline styles and decorative alternative text. The minimal follow-up retains the newer upstream importer/draft/MIME implementation rather than replacing it. 123 consumer regressions pass, including both actual exported Potion Lab presentations. Canonical and final private outputs have matching parsed feature models; saved positive evidence is accepted only for the exact input hash and recorded consumer revision. Serialization-only normalization is not a fidelity defect. No blanket productionReady override is used.

Postal sender identification belongs to existing Outreach sender settings and enforced dispatch footer; it is not a missing website template field. Canonical app contact is potionlab@outreach.velvetandpixel.com. Both final release-format private three-file packages retain existing Drive IDs, design, personalization and footer. They remain sending-disabled pending actual game release and owner final review. Terms are finalized and published at https://potionlab.velvetandpixel.com/terms/ in game website eec78cf. Earlier Terms/address/importer blocker notes are superseded. Actual Gmail/Outlook client certification is not asserted.

## Completed Gothic chapel export selection — December 17

Select Gothic Gem Windows, then choose General/default or any of the nine chapels and either General introduction or Release follow-up. These independent dimensions produce20 presentations through one `marketing/templates/gothic-chapel.html` layout in the existing renderer. Source body/purpose copy comes from the existing VP Gmail review drafts; canonical product identity and shared studio footer remain authoritative. No copy is invented to fill the follow-up. The old general renderer/previous package IDs remain compatible. Unrelated product/variant HTML and text were compared byte-for-byte and remain unchanged.

The current published Outreach Manager version237/source94a12dc5740a75263ff9667b3574db42aa9e2c49 already uses **Template Variant** in its CSV importer and saved-template assignment. Nine stable chapel IDs are the variant labels; blank/default inherits the campaign default. Industry and Audience retain actual classifications. This corrects the earlier Industry-as-chapel guidance against actual current code and the existing Marketing playbook update. There is no new CSV field, resolver or database architecture. Select one message purpose per campaign's template set; importing both purposes with the same chapel labels into a single assignment set is deliberately detected as ambiguous by the existing manager.

Every package contains exactly OUTREACH_TEMPLATE.html, OUTREACH_TEMPLATE.txt and CAMPAIGN_CONFIG.json. Existing optional vpExport.variant carries the stable chapel label (general uses default); chapel/purpose metadata is descriptive. Each purpose/chapel uses its own private settings entry. Existing saved values are preserved; new entries inherit the parent's explicit signature only, never its production Drive folder. Shared canonical footer appears once. Sender From/Reply-To/mailbox provisioning and campaign execution remain Outreach Manager responsibilities.

Actual compatibility checks include20k HTML characters,4000 plain-text characters,existing20 unique HTTP destination limit,exact parsed HTML feature parity,three supported personalized variables,actual CSV parsing and resolveTemplateAssignment. To keep all9 round-window thumbnails and live captions within the existing URL cap, three mechanical gallery rows combine the same approved original images without distortion; all original paths remain unchanged. Versioned gallery-row-1/2/3 assets are registered through the existing central catalog and generated manifests. Optional official trailer uses its verified existing URL without adding another image. Final packages use19/20 destinations; no consumer limit was raised.

Run `node scripts/prepare-gothic-packages.mjs <private-output> <actual-outreach-checkout>` after the normal admin catalog build to reproduce all20 test packages in separate purpose/chapel directories. These test files do not replace historical production exports. Actual importer audit evidence is pinned to exact canonical HTML and consumer source hashes. Proven serializer-only normalization no longer creates a false fidelity warning for any current product. Production readiness still requires existing product approval, importer acceptance and size checks; no flag is forced. No Gmail, Outlook-client, mailbox-delivery or send certification is implied by browser tests.

Use the existing Cloudflare-connected GitHub main build for vp-marketing-admin, preserving bindings/secrets/private owner access and storage. No new service, authentication flow or campaign/contact mutation is required.

## Reviewed batch handoff to Outreach Manager — v1

The owner-requested bulk workflow separates producer and consumer responsibilities. Asset Manager prepares a private snapshot; Outreach Manager must inspect, match, diff and explicitly apply it. No direct integration, automatic update, draft replacement or email delivery is implemented by this producer feature.

Owner UI: open **Prepare a batch template update**, select registered presentations (none selected by default), and prepare/download **VP_TEMPLATE_BATCH.json**. This is one ordinary JSON file, not a ZIP or a set of manual per-template downloads. Existing single-template three-file export and reviewed Drive-save workflows are unchanged. New endpoint `POST /admin/marketing/api/template-batch` uses the existing verified owner authentication, exact origin/mutation guards and private Durable Object. Its body is only `{catalogRevision, templateIds}`; 1–100 distinct registered IDs, an unchanged catalog and the existing8KiB request limit are required. Unknown IDs, stale catalog, duplicate selection and recipient/override fields fail the whole request. Saved settings are read under the existing serialization lock without database writes. Unregistered products are excluded. Unsaved UI settings must be saved first. Changing selection or local settings invalidates the download link; the download is an explicit snapshot, not a live subscription.

Contract: `marketing/template-batch.schema.json`, format `vp-template-batch`, schemaVersion1. Each template contains:

- `templateId`: the exact stable catalog entry ID, not a display name. `productId` retains the stable product slug. `presentation.variant` retains the full producer variant; Gothic entries additionally have `chapelId` and `messagePurpose`. General/default, individual chapels and introduction/follow-up must remain distinguishable even where old importer labels coincide.
- `files`: unchanged `OUTREACH_TEMPLATE.html`, `OUTREACH_TEMPLATE.txt`, `CAMPAIGN_CONFIG.json` strings, byte-identical to the existing individual export for the same settings. Existing `{{recipient_name}}`, `{{intro_paragraph}}` and `{{collaboration_paragraph}}` remain unresolved. There are no contact lists or actual recipient-specific messages.
- `fileHashes`: SHA256 of UTF-8 bytes of each raw file string, without newline/HTML normalization. `packageRevision`: SHA256 of compact JSON `[ [filename,hash], ... ]` in this exact order: HTML, TXT, CONFIG (the order of `EXPORT_FILES`).
- `revisions`: the saved-settings snapshot revision, product manifest revision and rendered-template revision. These describe source, not permission to overwrite consumer settings.
- `productionReady` and `validation`: existing readiness results, never forced true for batch export. Review-only templates may be transported but must remain review-only in the consumer.

`producer` identifies `vp-campaign-asset-manager`, its catalog revision and separate raw shared-footer HTML/TXT source hashes. These source hashes are not the effective campaign-themed/signature-substituted footer's bytes. `batchRevision` hashes the rest of the envelope after recursively sorting object keys using JavaScript string ordering and compact JSON encoding; array order is retained. There is no timestamp or random ID, so identical selections/settings/source yield the same revision independent of selection order. `canonicalJson` in `src/batch.mjs` is the reference implementation. Hashes detect change/corruption; they are not authentication, signatures or proof of owner approval.

Consumer requirements: validate the schema, reject duplicate template identities, check all file/package/envelope hashes and size limits, and use the existing HTML sanitation/fidelity and release guards. Match by recorded producer/template identity; require explicit mapping for legacy templates rather than guessing names. Review all changed HTML/text/config: this is a full-template snapshot and does not claim that a changed footer is the only difference. Preserve consumer campaign IDs, subjects, sender/Reply-To, schedules, audiences, suppressions, personalization and template assignments unless the owner explicitly selects a change. Retain history, use expected revisions, handle retries idempotently and report unchanged/conflicted/blocked records. Existing drafts require a separate deliberate refresh with protection for manual edits; sent mail is immutable. No new template variant CSV field is needed. No header restructuring or live endpoint credentials are included.

Privacy/operations: the download contains existing campaign signature addresses and configuration and should be treated as private. Drive folder IDs, credentials and recipient records are not exported. No new server retention, browser storage, trackers, background polling or processor. Runtime is the existing Worker/DO and remains independent of ChatGPT/Codex. The receiving batch importer is not yet implemented or certified. Source implementation and local acceptance are not proof of production Worker deployment.
