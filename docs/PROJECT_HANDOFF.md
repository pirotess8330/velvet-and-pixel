# Studio website project handoff

## Direct website inquiries — delivery and failure handling implemented, not activated

Owner authorized direct website submission, private inquiry persistence and notifications to projects@velvetandpixel.com. Existing Worker/D1/Turnstile/owner Access architecture is reused. Added optional native Cloudflare Email Service binding with fixed recipient and verified-domain sender requirement; legacy reference-only adapter remains compatible. No new paid provider, SDK, scheduled polling, real customer invitation or production mutation. The live public email-first inquiry page remains intact pending scoped activation.

Implementation: additive migration0005 records provider acceptance ID and bounded failure code; acceptance is distinguished from inbox receipt. Native sends carry only private record reference/HQ link, not visitor identity/project content. Notification failure cannot discard durable inquiry acceptance. Native ambiguous/interrupted sends require explicit owner acknowledgment before a possibly duplicate retry; three attempts remain the cap. Attempt/lease fencing prevents old results overwriting newer evidence. Same request/content replays return one stored inquiry; changed content with the same ID conflicts, and simultaneous unique-key races resolve to the existing durable record. In-flight form edits/double submissions are locked, timeouts retain inputs and request ID, and malformed confirmation references are rejected.

Private HQ shows readable request/contact details and notification states, with technical evidence secondary. Canonical projects@ fallback is used in review; general/app-specific contacts remain separate. Native binding eligibility, sender onboarding, verified destination/free-plan limits and actual projects@ receipt require account verification. Cloudflare API token/account ID are absent in the current environment; owner says they will configure secure secrets. Do not paste tokens in chat. The latest located general privacy document remains “12 — Website Privacy Policy — v0.1 Working Draft” (Drive1bRN2iXr5qr8wAsAcOeJkC_Cn9UoY-I5f-2T55Gu-944). No legal draft or operational approval was invented. Processor/retention/export/deletion/backup/contact review remains pending.

Validation:146-file Astro check/zero diagnostics;63-page review build; full repository regression including native transport, approval/origin/private-record checks, idempotency/races, provider failures, explicit uncertain retry and stale leases. Isolated Chromium320/390/768/1440 submits through real handlers/SQLite/outbox, drops a real fixture response then retries safely, verifies one record/notification, tests provider failure and authenticated private HQ mobile presentation. No real email or live inquiry was sent. Evidence under /workspace/artifacts/inquiry-direct-* and inquiry-direct-review/. Existing private hosted preview/database are not reset or replaced. Preview packager now includes migration0005 for the next approved additive update.

Technical privacy source remains24features, updated for actual native notification fields/processing and form behavior. Previously manual companion history was retained in source implementationHistory so reproducible inventory checks pass; no history was discarded. Read-only launch assessment: node commercial/scripts/inquiry-preflight.mjs. commercial/DEPLOYMENT.md records exact activation steps and current Cloudflare API references checked20December2026. Next: credentials/account reconciliation, isolated D1/Turnstile/native sender setup, Planning-approved effective policy/operational references, scoped Worker/public-form activation and authorized live receipt check. Do not merge the entire commercial platform or disable the working public email route to bypass these dependencies.


## Asset Manager batch handoff — producer implemented

Scoped producer PR7 https://github.com/pirotess8330/velvet-and-pixel/pull/7, source3b66bfe0db1c5ff02fe8ef8cb66cea292699f414, extends current production without merging unfinished commercial functionality. Review source receives the same changes while retaining handleStudio/portal integration. The owner can select registered presentations and download one private VP_TEMPLATE_BATCH.json. It contains the unchanged legacy three-file packages, stable catalog template/product/presentation IDs, separate Gothic chapel/purpose, settings/source/footer revisions, exact file hashes, deterministic package/batch fingerprints and existing readiness results. No footer/header copy changes. Contract: marketing/template-batch.schema.json; consumer handoff is maintained in existing admin/marketing/README.md.

Owner Access/exact origin/private DO are reused. Bounded1–100unique selection, current catalog, unknown/recipient override rejection and lock-protected read snapshot; no settings writes. No selection by default; local selection/settings edits invalidate the download. Private folder IDs/credentials/recipient content are not exported. Existing individual exports and confirmed Drive workflow remain unchanged. Complete-template snapshots may contain body changes; the receiver must diff all content, never assume footer-only.

Main-source validation:84-file Astro check zero diagnostics,28-page build/full regression; exact legacy files, schema/hash/all26identity/determinism/immutable-settings/auth/origin/stale/unknown/duplicate tests. Browser320/390/768/1440 verifies single JSON download, saved subject/placeholders, selection/reset and no overflow; isolated synthetic fixtures only. New plain-language labels preserve technical identifiers in the file. Receiving Outreach batch matching/diff/approved apply, history/conflicts/idempotency and separately protected draft refresh remain pending. No new endpoint is invented on Outreach, no live campaign/draft/Drive mutation or sends, and no production Worker deployment is claimed. Authoritative records note an unpublished footer source75e2277 outside this checkout; do not overwrite or claim its adoption. Heartbreaker mobile capture replacement remains authorized and next after workflow coordination.


## Public/review navigation alignment

Owner expected the previously reviewed mobile menu on the published site. Scoped PR6 source25e130de4e7f00f2b70a8e963c8b981c3c36c265 merged as baccb6b9ae724bf5c9636aae354cb1dddbcbb779 after successful CI50616662341. The production menu links only to available Home, Apps, current #hire services section, Portfolio, Creative Network, Support and Start a Project. The commercial review keeps its fuller destination list. Both Layouts now use the same reusable SiteNavigation behavior, preventing independent menu implementations drifting apart.

Mobile/tablet below1100px has compact logo/Menu header, expanded state, keyboard-native button, Escape/focus return, outside click, close on selected link and visible links without JavaScript. Desktop navigation stays directly visible and marks the current page. Branding, stable app/policy URLs, private portal and live email-first inquiry preserved; no new storage, processor, privacy category, tracking or backend activation.

Public validation:83-file Astro check/zero diagnostics,28-page build,1281localreferences,7browserwidths320–1440, no-JS and inspected mobile/desktop screenshots. Review validation:141-file check/zero diagnostics,63-page build, mobile keyboard/no-JS and no-overflow checks. Production deployment50616781446 succeeded. Live Chromium verifies mobile Menu, Escape/focus, navigation to Start a Project, all7menu destinations HTTP200 and intact projects@ draft preparation; no email sent. Proposal expense editing remains the next nonbinding Stage B item; no expense functionality was falsely marked complete while addressing this owner correction.


## Heartbreaker direct www link correction

Owner mobile screenshots report a certificate warning for the bare Heartbreaker domain. Production PR #5 changes the shared business/project links to https://www.heartbreakerspokane.com/ directly; review source receives the same URL correction and browser expectation update to prevent regression. Production source881c5474eb6af2f6c825da0576287a0d0504bc61 merged as bc26d52bb1eba0da277bb180bc87145e06f4fe6c. CI run50614803197 passes. Build28pages, community permission tests and link/metadata/policy checks1169references pass; all4 generated external Heartbreaker links across4pages use www.

Chromium opens the www homepage HTTP200 without ignoring certificate errors. Origin certificate health remains UNVERIFIED: raw TLS connections were unavailable and Chromium observes the environment's TLS proxy certificate. This is a Velvet & Pixel link correction, not a bare-domain certificate repair. No DNS, Heartbreaker hosting, assets, policy URLs, inquiry backend, payment or invitation changes. Production deployment run50614914588 succeeded. Live Chromium confirms HTTPS200 for all4 portfolio/network pages, each links directly to www, and an actual Visit the live website click opens the Heartbreaker www homepage. No certificate-error bypass. Origin TLS remains independently UNVERIFIED as above.


## Limited Start a Project production release — integration boundary

The owner confirmed that projects@velvetandpixel.com and support@velvetandpixel.com are created and authorized publishing working project inquiries. PR #4 (https://github.com/pirotess8330/velvet-and-pixel/pull/4) isolates an email-first page from production main; source 23c368d249f520a93db26f59240132f2c141814d merged as bdddd677e069a2272e8a5f0b0df76aba587137c0. Deployment run 50614415957 completed successfully. Live https://velvetandpixel.com/start-a-project/ returns HTTPS 200; Chromium verifies its canonical URL, active draft preparation, projects@ recipient, honest unsent status and no HTTP form submission. Homepage entry links, sitemap and sampled existing application/support/privacy routes return the expected content. No email was sent; actual inbox receipt remains UNVERIFIED.

The production /start-a-project/ prepares an email draft entirely in the browser, addressed to projects@velvetandpixel.com. Visitors review and send in their own email application. No automatic site submission, backend email service, customer record, invitation, payment or marketing enrollment is activated. support@ is used for development support; app-specific policy/contact URLs and general studio Gmail remain unchanged. Full commercial review source and private portal remain separate.

Actual processing: name and project description, optional business/location/website/budget/timing, remain in browser page memory. No new cookies/local/session storage or trackers. Explicit Copy writes the prepared message to clipboard. Opening the draft passes the message to the visitor's email application; sending uses their mail provider and the configured domain routing/recipient mailbox. Domain MX is Cloudflare Email Routing; individual forwarding destination, receiving provider, delegated access, retention/backups/export/deletion and reply identity remain UNVERIFIED. Alias creation is owner-confirmed, not delivery proof. No test email was sent.

Astro check passes (82 files, zero diagnostics; this supersedes an earlier provisional 81-file count), production build 28 pages, full tests and dedicated message-composition tests pass. Browser verification covers 360/390/430/768/1440px, no overflow, recipient/draft encoding, honest unsent status, edit invalidation, full long-message fallback, no-JS direct contact and homepage links. PR CI run 50614279065 passes. No legal draft has been published. Automatic HTTP submission remains pending configured runtime/transactional transport and reviewed privacy/legal readiness.

Future merge requirement: preserve this working production inquiry entry point until automatic submission is production-ready. Do not overwrite it with the commercial review's disabled backend form or revert owner-created aliases to proposed status. Reconcile the two routes explicitly; retain the review's deliberate calculator handoff and other approved UI work. The wider commercial platform has not been authorized for wholesale production deployment.


## Official CGW V4.2 feature graphic published — December 4, 2026

Added owner-selected cgw-feature-graphic at https://velvetandpixel.com/email-media/products/cursed-gem-windows/feature-graphic-v1.jpg . The official1024×500PNG was converted to a291888byte progressive JPEG at quality91/4:4:4, with no crop, resize, recolor or composition edit. Sourcea431f63784689db40012942aa8773e3621287207 deployed successfully in run47243650631; artifact15792151630,85063467bytes,SHA25651579a14fdb51dfbb003bb8f694e71ca6adc4f5f79079d208ca2a45a3f8f53b5.

Direct anonymous HTTPS200,image/jpeg, actual1024×500 dimensions, exact deployed bytes and SHA256 were verified. Both live manifests register the stable ID and select it as the primary V4.2 email banner; live URL list and usage instructions contain the new URL. The prior Astral Basilica banner and all61 prior asset records/URLs/bytes remain unchanged. Build/static/media/schema/domain checks pass for23pages,933references,62images. No visible website, game release status or unrelated functionality changed; no email was sent and Drive sharing is unchanged.


## Where’s My Stuff? Inventory media live-verified — December 4, 2026

Source d0c6b0ac729b1e841fb8887a54e683f140a5e997 published successfully in Pages run47240367834. Artifact15791790597,84769046bytes,SHA256d7f08c40190b88ba5b40d7cb1ef213727081dd445f389cb99312421e386929a4. The initial hosted runner did not execute build steps and was cancelled; only the successful same-source full replacement is publication evidence.

All61 root image records pass live anonymous directHTTPS200/MIME/signature/byte-length/SHA256 checks. Each of the seven new WMS images was independently downloaded and decoded to verify actual dimensions and MIME; total599582bytes. Product manifest is marketing/products/wheres-my-stuff.json; public canonical image index is https://velvetandpixel.com/email-media/manifest.json . Existing54 records/image bytes, all approved V5 templates/reference/footers and website HTML/CSS/JS remain unchanged.

The exact requested CLI renders a10476byte HTML body plus matching plain text/default shared footer.21 browser cases at seven280–1440px widths pass light/dark preference, image blocking, proportional artwork and600px cap; no finished-output comparisons appear. Actual Gmail/Outlook rendering remains UNVERIFIED; no emails sent or personalized/contact data committed. Existing Master Marketing Strategy,WMS playbook and website Drive records were updated/read back in place with links, facts, public verification, source and client limitations. Originals/Drive sharing are unchanged; no duplicate source/HTML/media library was created.


## Where’s My Stuff? Inventory email registration — December 4, 2026

Added canonical marketing/products/wheres-my-stuff.json with the owner-specified name, copy, three features,30-free-record/one-time-unlimited-Pro entitlement and current website/Play/demo links. Current product page and public Play listing returnHTTP200; listing confirms offline/no-account/no-ads/no-subscription facts and contains official demo ID HsG3a7QIZM4. YouTube public embedded response reports200/playabilityOK with the website referrer. Full stream progress is not independently claimed. No finished-output examples are registered or rendered.

Added seven optimized product-only images under public/email-media/products/wheres-my-stuff and the existing canonical media catalog/index: actual Drive neon-pink storage-box icon, transparent title in approved website typography, reused website banner, play-marked landscape thumbnail, and three promos. The three website screenshots are byte-identical to canonical Drive files byMD5; originals and sharing remain unchanged. No global asset duplicates. All prior54 media records/URLs/bytes, approved template/reference/footer files and visible website HTML/CSS/JS remain unchanged.

Unchanged V5 renderer/default HTML/plain footer works through npm run marketing:render -- wheres-my-stuff --out .marketing-preview. Generic tests no longer assume every product has comparison outputs; opt-in browser reviewer accepts a product slug while retaining Before & After’s baseline mode. Local build/check/static/media/schema/CLI/release checks pass for23pages/933references/61images/two utility manifests; Astro48files has zero diagnostics.21 browser cases across seven280–1440px widths cover light/dark preference and blocked images with no overflow, broken loaded images, distortion or desktop width above600px. Actual Gmail/Outlook rendering remainsUNVERIFIED; no messages sent or personalized/contact data committed. Publication and live image evidence will be recorded after the existing batched deployment.


## V5 email integration published and verified — December 3, 2026

Source066fe64f1672a3bff1d0aa5a448ce43b8f246523 passed the existing single build/deploy workflow, run47229073315. Artifact15785663224,84235598bytes,SHA256da6b6209e60d74a43becd7a11d9ce68812d3d0cc8f843f665b7bad5758e6fecb. Existing website HTML/CSS/JS and all54 public asset records/URLs/bytes remain unchanged; live homepage/product bytes match the build. All54 direct hosted images and five canonical-footer legacy images pass anonymous image/MIME/hash checks. Approved reference/footer file hashes are unchanged.

Both email categories now include canonical HTML/plain-text footer pairs by default; paired override and explicit omission are documented in marketing/README.md for marketing chats/Outreach Manager. Utility V5 pixels match the approved composition at all seven requested widths and both browser color preferences. Forty-two browser cases plus unit/CLI/schema/release-gate checks pass; full HTML is11625bytes before transport encoding. Actual final Gmail/Outlook/forced-dark-mode/Word-DPI behavior remains UNVERIFIED; no email was sent and no new design approval is requested. Existing VP Master Marketing Strategy, app playbook and website Drive records were updated/read back in place. Browser screenshots/reports and generated emails remain private/ignored; no duplicate Drive HTML or media library was created.


## Approved V5 email production integration — December 3, 2026

Aligned the parameterized utility template/renderer with the owner's approved V5 reference: centered branding/title, banner, personalized introduction, release-gated Play/entitlement line, demo/finished outputs, screenshot-led feature rows, product CTA and full-width shared footer. Canonical approved reference and shared-footer.html remain byte-for-byte unchanged. The Before & After product JSON now carries the approved copy/summary/invitation and output-specific automotive AI disclosure, with reviewStatus approved. No app facts, prices or publication status were invented.

Both utility and game API/CLI renders automatically include the canonical HTML and new corresponding shared-footer.txt. Explicit footer:false / --no-footer is available for tests; custom overrides require matching HTML/plain text. Existing game presentation, escaping, schema/media checks, optional sections and all pre-release gates are retained. Generated HTML/plain text and screenshots remain ignored/private. No emails sent. Final interface and opt-in browser commands are in marketing/README.md.

Validation: 42 browser cases across280/320/390/600/768/1024/1440px, both templates, light/dark preference and image blocking, pass no overflow, broken loaded images, distortion or width beyond600px. Utility pixels match the composed approved V5 reference at every width/color preference. Static Gmail/Outlook conventions include inline presentation tables, system fonts, image dimensions/proportional CSS, background fallbacks and a600px MSO wrapper. Actual new Gmail/Outlook delivery/rendering, forced color inversion and Word/DPI behavior are UNVERIFIED; owner approval covers the prior V5 Gmail-mobile visual reference. No client certification or sending is claimed.

Existing23-page website/933-reference checks,54-image records, marketing unit/CLI/schema/release tests and domain checks pass; Astro check has48files and zero diagnostics. All hosted media records/URLs/bytes and existing website HTML/CSS/JS remain unchanged. Domain migration is complete at https://velvetandpixel.com/; approved footer/reference legacy URLs still resolve through retained permanent redirects. Publication/source verification follows the normal single batched workflow and will be recorded after deployment.


## New-domain Google verification file live — December 3, 2026

Owner-supplied google3fb560a468f24d7f.html is published unchanged at https://velvetandpixel.com/google3fb560a468f24d7f.html . Direct anonymous HTTPS200/no redirects and exact bytes verified; SHA256 7bac3e83363f4fe418eb267b4a8957297ad8b869c6bc972535a9e171bba5bea4. Source dd82be678cd969de33100f04e3b35bc94ed106c3 deployed successfully in run 47226071450 (artifact15784497564,84234642bytes,digest2c4ae97ca6990951baa2ebedbc96bfd7edb30b654ce326bba487fb8e9c6258f5). Build/static/media/schema/domain checks pass; older verification files and concurrent approved marketing/footer changes are retained. No visible site change. Owner must click Verify in Search Console and submit sitemap-index.xml; property ownership/indexing success is not yet confirmed. Existing Drive records updated in place.


## velvetandpixel.com live — December 3, 2026

Canonical production is https://velvetandpixel.com/ . Owner-saved domain settings resolve the earlier API403 blocker; certificate is approved for apex/www and HTTPS enforcement is true. Source 29bb0d04a0f6e15f89f801b13c0ad59c932b5ad0 deployed successfully in run 47223197915. Pages artifact 15781048699, 84,234,657 bytes, SHA256 269da7742838599c4a9632948110f4e2967c1204a3a41cb05ae00838c179c1ea. Earlier preparation/blocker records below are historical.

All 23 live pages have the correct apex canonical; live sitemap, robots and retained verification HTML match the build. HTTP/www/old GitHub home/catalog permanently redirect with HTTP301 to matching HTTPS apex paths. All 54 new image URLs pass anonymous HTTP200, MIME/signature/bytes/SHA256 checks; all 54 old emailed URLs resolve to their exact new image paths with identical bytes. Six live 390/1440px home/catalog/product checks pass fonts/images/overflow. Cursed Gem Windows' standalone GitHub URL and canonical remain unchanged and HTTP200. No design, app status, policy content or source-media bytes changed.

Node's proxy transport blocked its plain-HTTP probe; an independent trusted Python HTTP client verified the redirects and complete legacy image set. No certificate validation was bypassed. Read-only GitHub settings confirm secure canonical URL and enforced HTTPS. Existing VP Marketing Strategy and Drive records are updated in place; no duplicate records, media libraries or outgoing emails were created. Remaining owner action: verify new Search Console property and submit https://velvetandpixel.com/sitemap-index.xml . Google indexing is not guaranteed or immediate. See docs/CUSTOM_DOMAIN.md.


## Domain cutover blocked on GitHub account setting — December 3, 2026

Owner completed Cloudflare DNS; all five records pass independent verification. Source dde5904497cf173224a47b04acb852e0f9609850 built successfully in run 47221664064, including 23 pages/933 references, 54 images and domain/marketing validation. Deploy stopped before replacing the live site when GitHub rejected Pages custom-domain settings writes with HTTP403, including the scoped Actions token. Pages cname remains null; original production remains https://pirotess8330.github.io/velvet-and-pixel/ .

Correction 3e16e4c changes the pipeline to read-only verification of owner-saved custom-domain settings; unsupported automatic HTTPS/settings writes were removed. That workflow/doc-only correction skips CI while the prerequisite is pending. Owner must save velvetandpixel.com at Repository Settings → Pages → Custom domain, then enable Enforce HTTPS when the certificate is ready. No new publication approval is needed. Resume with one normal workflow deployment from corrected source; verify trusted HTTPS, www/legacy redirects, all page/indexing paths and all 54 old email image checksums before reporting complete.

Updated and read back existing website Drive records and central Marketing Strategy with this blocker and canonical URL still pending; no change to source sharing or campaign sending. Local mobile/desktop checks on ten route/viewports pass loading, overflow and accessibility after existing entrance animations complete. Full live migration checks remain UNVERIFIED until the owner setting is saved. See docs/CUSTOM_DOMAIN.md.


## Custom-domain migration prepared — December 3, 2026

Owner authorizes moving the studio website to https://velvetandpixel.com/ while retaining GitHub Pages hosting. Prepared on custom-domain/velvetandpixel-com, not activated. Changed Astro origin/base, root CNAME, robots/sitemap paths, canonical/social metadata validation and new marketing asset/manifests URLs; all image bytes and route slugs remain. Existing game website domains, app availability, features, policy text and visible design are unchanged.

Initial verified state: Cloudflare authoritative nameservers; no apex A records or www CNAME; GitHub Pages custom domain null. No Cloudflare connection/credential is available. Owner was given four GitHub Pages A records and www CNAME with DNS-only/Auto settings; MX/TXT email records must be preserved. DNS setup is pending, so main remains deployed at the original address. Prepared deployment verifies DNS before idempotently setting Pages cname with the existing pages:write job and deploying. HTTPS enforcement and live legacy-email redirects remain UNVERIFIED until activation. See docs/CUSTOM_DOMAIN.md for the concrete cutover, checks, Search Console and recovery instructions.

Local domain build/check/tests pass for 23 pages, 933 local references, 54 image records, product schema, root canonical/social paths, sitemap/robots and CNAME. No DNS change or production deployment is claimed by this preparation record.


## Universal email source published and live-verified — December 3, 2026

Source 29314937ccc9036b9c1110fbbbf96c8bb5d2a1cb deployed successfully in run 47218024098. All 54 direct public images pass anonymous HTTP200, MIME/signature, byte-length and SHA-256 checks; the CGW filtered media manifest passes too. All 53 previously published image records and the CGW media manifest are preserved exactly. Only new image: transparent Before & After Studio title, 688×253 PNG, 24,732 bytes. Canonical source/manifest/schema/templates are under marketing/; the hosted image index remains /email-media/manifest.json.

Final local validation: 23-page/933-reference static checks, 54-image validation, product schema and renderer tests pass; Astro check has 45 files and zero diagnostics. Ten 280–1024px utility/optional-game browser layouts have no overflow, broken images or detected WCAG A/AA violations. Image-blocked reading/text links pass. Existing site HTML/CSS/JS hashes remain unchanged. Google Play is public and references the verified demo ID; YouTube embedded response reports OK with required referrer. Full stream playback and actual Gmail/Outlook rendering remain UNVERIFIED.

Updated and read back existing VP Master Marketing Strategy, Before & After campaign playbook and website Drive records with canonical repository paths, live image index and footer/approval contract. Generated HTML/plain text and screenshots remain ignored/private, with no Drive duplicates. Independent shared footer, final utility email design and Gmail review/production approval remain marketing handoff items; no campaign sending or recipient-data work was performed. Concurrent CGW media and documentation commits are preserved.


## Universal HTML email infrastructure — December 3, 2026

Implemented versioned utility/game templates, JSON Schema, Before & After Studio product manifest, escaped renderer with plain-text output, and an independent comment-only shared-footer slot under marketing/. The separate footer owner retains its design; no replacement footer or campaign was invented. Added one transparent product-title PNG using approved app typography; all prior 21 asset URLs/bytes remain intact. Product name/destination facts now derive from the canonical product manifest into the backward-compatible public media index. No recipient lists, generated/personalized emails, private assets or credentials are committed.

Local acceptance: 23-page/933-reference build tests, 22-image metadata/hash checks and schema/escaping/optional-content/footer/release-gate tests pass. Browser review covers utility and optional/pre-launch game variants at 280/320/390/640/1024px: no overflow, broken images or axe WCAG A/AA violations. Image-blocked copy/text links remain readable. Public Play listing HTTP200; YouTube privacy-enhanced player returns HTTP200/playabilityOK with required website referrer. Actual Gmail/Outlook rendering and full video stream remain UNVERIFIED in this environment. Existing rendered site HTML/CSS/JS hashes match baseline exactly. No visible website change.

This is implemented/tested infrastructure for marketing review, not approved campaign design or sending. Final independent footer, utility email design and Gmail approval remain marketing handoff items. Current shared/product asset paths are retained for permanence; deployment and live verification are recorded separately after publication. See marketing/README.md and docs/EMAIL_MEDIA.md.


## Email media published and live-verified — December 3, 2026

Source 99b13898e773e2b77b9a26fa9131f0db1b4819b9 deployed successfully in GitHub Pages run 47215451704. All 21 public image URLs return anonymous direct HTTP 200 with correct MIME/signatures and matching bytes/SHA-256; canonical manifest is https://pirotess8330.github.io/velvet-and-pixel/email-media/manifest.json . Total image payload: 1,792,431 bytes. Existing rendered HTML/CSS/JS output hashes are unchanged. Astro check: 41 files, zero diagnostics; 23-page/933-reference static checks pass. No visible page changes or new dependencies.

Updated and read back the existing central VP Marketing Strategy, Before & After campaign playbook, and website Drive roadmap/handoff with manifest location, global/product reuse, permanence and publication evidence. No Drive sharing changes or emails sent. In this proxy-based execution environment use NODE_USE_ENV_PROXY=1 npm run test:email-media:live; ordinary environments can use the documented command directly.


## Public email-media library — December 3, 2026

Implemented 21 optimized PNG/JPEG marketing images under public/email-media: one shared global collection and a Before & After Studio collection. Canonical public manifest includes direct URLs, dimensions, descriptions, product/demo links, checksums and linked HTML examples. Approved artwork is reused; MIT Lucide service icons use the existing pink accent. Drive sharing is unchanged; private originals/provenance are excluded. See EMAIL_MEDIA.md for permanence, reuse and validation instructions. No visible site or navigation changes. Local build and 23-page/933-reference validation pass; deployment/live verification will be recorded after publication.


## Final live trailer-card accessibility verification — December 2, 2026

Final studio source44d040cb804ad1d6c7332e82214c418678edb7a8 deployed successfully in run46840192840. Artifact15584056032,75318792bytes,SHA256158fbb78d64966985eaf78956796b4469631c34f54cfb1834d274551afea4cab. Removed the redundant video-card ARIA override so all visible text supplies its accessible name,with no visual change. All four live desktop/mobile trailer link/a11y checks reran successfully. New watch/embed metadata is verified across22 public pages; old ID absent. YouTube reports playabilityOK/embedding allowed; full stream progress remains unverified because this test network blocks the media CDN. Previous deployment entries below are historical/intermediate checkpoints.


## Official trailer update published — December 2, 2026

Studio source31372f99b44d8b7093aa931df72d521fe14b3a28 deployed successfully in run46839609255. Artifact15583736091,75318835bytes,SHA25664ea7885cc5479d6885a61a755dbf40ba01317d92dfad35cb992875d3ffa3d30. Current watch URL is https://www.youtube.com/watch?v=mCbLhHf5xJU . Live product/VideoGame trailer metadata and official-trailer wording verified; old ID removed. Four public desktop/mobile checks across studio/game trailer sections pass with no overflow or axe violations. Other apps retain demo labels; no runtime player/tracking added. Game still in Google Play review.

YouTube confirms anonymous playability/embedding permission and70-second duration; actual stream progress is UNVERIFIED in the execution environment because its proxy blocks googlevideo/ytimg CDN tunnels. No upload date or rich-result eligibility is invented. Previous trailer records are historical.


## New official game trailer — December 2, 2026

Updated the Cursed Gem Windows product to owner-supplied official whole-game trailer mCbLhHf5xJU. Central trailer metadata holds the current watch and privacy-enhanced embed URLs, YouTube-confirmed title and70-second duration. VideoGame.trailer structured data and accessible/visible trailer wording match. Other apps retain demo wording. No iframe,tracking or autoplay was added; existing approved banner poster remains. App release status remains In Google Play review.

39-file Astro check,23-page build and933-reference static tests pass, including new trailer URL/schema and absence of the old ID. YouTube's embedded player reports playabilityStatusOK and playableInEmbed=true; this environment blocks googlevideo/ytimg CDN tunnels, so actual stream progress is UNVERIFIED. No upload date or rich-result eligibility is invented. Owner explicitly authorizes deploying this link/metadata update; no new design approval required. Source/actual successful deployment are tracked in GitHub and canonical VP records. Earlier trailer entries are historical.


## Studio update published and live-verified — December 2, 2026

Main studio site: https://pirotess8330.github.io/velvet-and-pixel/ . PR #2 merged at 9fa9917; final accessible-label correction deployed from 19964a1fcb7046982a88c6f43a3af63929b18b2e by successful run 46817213792. Pages artifact 15572873399, 75,322,668 bytes, SHA-256 dbfcbf78e236748ef6a36d07a89f517c6f22d03b6af51c91bb2b10b10e7a6268. Public home/catalog/game product links point to the verified official game website. Real portfolio captures load, Live website status is accurate, and the Android app still says In Google Play review with no download CTA.

Twelve public browser route/viewport checks at 320/390/768/1440px pass for active links, screenshot decoding, no horizontal overflow and scoped portfolio accessibility. A label-in-name mismatch found during live QA was fixed and the full live check rerun successfully. Home/catalog/product/policy, robots, sitemap index and child sitemap return HTTP200. Current game policy includes source-verified optional Firebase Authentication/Firestore and deletion-request disclosures (policy commit 6f3f98d). No app functionality changed. No further design/media/publication approval or Pages setup remains. Future Android publication will require a separate verified listing/download CTA update.

This is a documentation-only post-release record; deployed source/artifact IDs above identify the actual live release. Earlier preparation/in-progress entries below are historical.


## December 2, 2026 — Verified public game website; studio links activated

The official game website is verified at https://pirotess8330.github.io/cursed-gem-windows-website/ after successful production deployment 46816472884 from source 5253b4f. Live checks pass for all 21 sitemap routes and 298 media/script references, robots/sitemap and public browser navigation/interactions. Registry now records verified-live / HTTP200 / matching final URL. Catalog, product and portfolio links are active; portfolio copy now accurately says Live. Android app status remains In Google Play review, with no download CTA. Three authentic production-build captures remain accurate. Policy correction 6f3f98d is included in this candidate and already live. Main studio publication is authorized; release outcome is recorded by the GitHub deployment run and canonical VP Drive records. Earlier preparation notes below are historical.


## December 2, 2026 — Standalone website portfolio preparation

Phase: implemented/tested review candidate, not merged, not deployed, not newly accepted as a public release. Baseline is the current studio main 50e7c7d. See branch Git history for this candidate's exact commit. Public game website check is HTTP404; no active external website link and no Android publication claim. Owner confirms Google Play review. Public website activation and hosted verification remain pending.

Stack: Astro 7.4.5 static generation, @astrojs/sitemap 3.7.4, TypeScript 5.9.3, @astrojs/check 0.9.12, Node 24.22.1, existing self-hosted Fontsource typography. Reuses existing Image pipeline, semantic case-study layout, catalog/product templates and design tokens. No backend, tracking or new dependency. Current package 1.0.0 retained; this is a website content/component milestone, not an app release.

Portfolio-ready summary: Expanded Velvet & Pixel's own studio website with a factual commercial in-house game-website case study using authentic responsive and interactive website captures. Built a reusable publication-verified link registry for future apps and professional suites, preserving the studio identity while demonstrating the standalone site's distinct design and engineering. No client testimonials, conversion metrics or published-game claim.

The existing Drive roadmap and handoff remain canonical historical release records; this local handoff describes the prepared branch. Screenshot provenance and activation procedure are in STANDALONE_WEBSITES.md. Game policy and standalone deployment gates are owned by their respective projects and are not changed here. Publication cannot be inferred from a successful local build.

Validation evidence: Astro check passes for 39 files with zero diagnostics; build/site tests pass for 23 pages and 933 local references, including unique metadata, schema, sitemap, policy directory and publication-gated links. Twelve browser route/viewport checks at 320/390/768/1440px pass without horizontal overflow; new portfolio accessibility checks pass; three real screenshot assets decode. No game-site or game-store anchor is emitted while the website is 404 and the app remains in review. Desktop/mobile case-study captures were visually reviewed.

## December 3 — SpinReel Photo Video Maker branding refresh

Owner requested today's new banner/name/screenshots. Confirmed public wording directly from the December3 supplied banner: SpinReel Photo Video Maker. Replaced the shared banner asset,updating catalog artwork,social image and demo poster. Updated catalog/schema/SEO/product/help/privacy-directory/privacy-page naming and email subjects. Preserved existing app/privacy routes,package,Play URL,publication status,policy claims/effective date,features/prices and icon treatment. No domain migration or app code change.

Today's new screenshot set is UNVERIFIED/not located. Both canonical screenshot folders still list November files. Freshly downloaded all five current upload-order PNGs;SHA256 matches the website originals byte-for-byte. They were retained,not misreported as new. Requested the new screenshot folder from the owner;new banner alone is verified. Source provenance is retained privately under .internal/spinreel-refresh/. Do not generate or alter app screenshots to imitate replacements.

Stack remains Astro/static existing image pipeline;no dependency/backend/tracking changes. Local typecheck/build/site checks pass:23pages,933local references,metadata/schema/sitemap/policy-directory checks. Responsive browser evidence is recorded in .internal/spinreel-refresh/qa.json. Publication is recorded separately after successful deployment/live verification.

Publication verification:source30591fcb98c250d1f05df8253a7a650966184234 deployed successfully in Actions47203873564. Live product/catalog/privacy/directory return200 with new full display name;live social-banner SHA256 matches today's owner file. Eight desktop/mobile checks pass axe,image decode and overflow. Existing TikTok verification file preserved after rebase. New screenshot set is still awaiting owner folder location;existing five Drive files exactly match current site. Canonical Drive records updated in place.


## December 3, 2026 — Cursed Gem Windows email library v1

Added 32 versioned JPEG/PNG product images under public/email-media/products/cursed-gem-windows, referencing the six existing global assets without duplication. Product manifest and complete URL list are generated from scripts/email-media-catalog.json using the existing shared schema.

Product manifest: https://pirotess8330.github.io/velvet-and-pixel/email-media/products/cursed-gem-windows/manifest.json
Complete URLs: https://pirotess8330.github.io/velvet-and-pixel/email-media/products/cursed-gem-windows/asset-urls-v1.txt

Includes nine consistent 600×338 chapel thumbnails, three themed cinematic heroes, authentic gameplay and montage, aligned Abbey/Moonlit restoration pairs, Grand Restoration/customization showcases, transparent official wordmark and architectural ornaments, and official trailer poster with play indicator. All 32 product images are under 500 KB; total 7,254,875 bytes. Use selected images per V4 email rather than loading the whole library.

Release status is pre-release: the anonymous Google Play listing returned 404 on December 3. No game Google Play URL or install CTA is emitted. Website and press page are public; official trailer is https://www.youtube.com/watch?v=mCbLhHf5xJU. Do not infer game publication from website publication.

Local validation passed: Astro check (41 files, zero diagnostics), production build (23 pages), static/SEO/policy checks (933 references), all 53 root image records and the filtered 38-reference product manifest. Existing 21 image URLs/bytes/hashes and 25 rendered HTML/CSS/JS files remain unchanged. Publication and anonymous live checks follow the normal single batched main deployment; the private Drive handoff records the actual outcome. No navigation changes, source sharing changes, tracking, email sending or automated delivery. New replacement assets require new versioned filenames; keep existing URLs permanent.


Publication verification: source 325cfbecba509fbfadcc7366313ccb0a5e0be7d8 deployed successfully in https://github.com/pirotess8330/velvet-and-pixel/actions/runs/47217737998 . All 53 central image URLs passed anonymous live MIME/signature/bytes/SHA checks. All 38 CGW product/shared references were independently fully decoded with matching dimensions. Product manifest, URL list and usage returned HTTP200. Registered in the existing CGW Marketing Launch Playbook and central VP Marketing Strategy; existing studio Drive roadmap/handoff updated in place and read back. Private documentation: VP Drive / 00 — VP MARKETING HQ / APP CAMPAIGNS / Cursed Gem Windows / Email Media Library — v1 (https://drive.google.com/drive/folders/1z7XnJqS8tOw7Zhzt8K8dXdxVt3aP9r2L). Actual Outreach Manager import/render remains unperformed; delivery remains disabled. No game release claimed.


## December 4, 2026 — V6 additive personalization acceptance

Preserved owner-approved V6 Before & After copy from c2ac1d9. Both utility/game renderers retain the complete canonical introduction after the private opening, preserving blank-line paragraphs and line breaks. Optional private collaboration replaces only the invitation, with blank/null/omitted values falling back to canonical invitation; HTML and plain text agree. Default shared footer, media and release safeguards remain intact. README documents consumer send-ready nonblank-opening requirement; generic CLI previews remain allowed.

Validation: regression/CLI/schema/media/release checks pass; npm test covers23pages,933localreferences,62images; build passes; Astro48files zero diagnostics. Browser56cases at280/320/390/600/768/1024/1440px cover both categories, light/dark preferences, blocked images and personalized current copy with multiple paragraphs. No overflow or artwork distortion; historical V5 composition remains pixel-identical using frozen historical copy. Progressive-JPEG paint synchronization stabilizes screenshot comparison. Canonical reference/footer hashes unchanged. Actual Gmail/Outlook and Outreach Manager runtime import remain UNVERIFIED. No emails sent, recipient data committed or visible-site changes. Existing private Outreach Manager handoff/consumer contract and central marketing strategy updated in place. Repository-only renderer/docs update; skip redundant Pages deployment because no deployed website/media files changed.


## December 4, 2026 — Approved Where’s My Stuff? marketing integration

Permanent product introduction updated exactly to owner-approved copy. Existing renderer accepts transient signatureEmail and the existing Outreach variable names via variables: recipient_name, company_name, intro_paragraph, collaboration_paragraph, product_url, website_url, trailer_url, logo_url, artwork_url. Additive intro/canonical pitch, paragraph breaks and collaboration fallback remain shared across utility/game HTML/plain output. Legacy API remains compatible. Signature override changes only canonical footer contact/mailto/text, safely wraps long addresses and rejects unsafe mailbox/header syntax. Default footer source/reference unchanged. Private campaign address stays out of public source/manifests; the existing Outreach private handoff records it. Schema and README document mappings and canonical URL/media consistency checks rather than unrestricted override paths.

Validation:84browsercases (56Before&After/game +28Where’sMyStuff) at280/320/390/600/768/1024/1440px pass, including long-signature bounds, personalized multiline copy, dark/light preference and blocked images. Frozen V5 pixel baseline unchanged. Regression tests cover escaping, optional/blank input, default signature, HTML/plain parity, URL mismatch/schema rejection, header-injection rejection, media and release gates. Build, npm test (23pages,933references,62images) and Astro check (48files,zero diagnostics) pass. No new assets/dependencies, visible-site changes or email sending. Renderer/schema/product/docs are repository source only; no redundant Pages deployment required. Actual Outreach runtime adoption and Gmail/Outlook forced rendering remain UNVERIFIED; prior Gmail visual approval is owner-supplied evidence, not a new client test.


## December 4, 2026 — SpinReel email-media integration

Registered nine optimized derivatives plus the canonical product manifest using the existing utility renderer/footer. Existing approved banner matches canonical source SHA2563907b73a87379a7f402f75aa2aaedf17945d480b1fac8b9d9d68325508e2fea9. Seven full-resolution localized wordmark-corrected PNG masters uploaded beside eight original JPEGs; zero pixel changes outside wordmark region verified, original accent dots preserved. Existing icon and approved Cormorant Garamond typography reused. Five selected screenshots cover photos, pacing, audio, effects and export. No original overwritten or new promotional artwork/video generated.

Build and Astro48file check pass with zero diagnostics; npm test passes23pages/933references/71images and three product schemas. SpinReel28browsercases pass at280/320/390/600/768/1024/1440px including blocked images, light/dark preference and personalized current copy. All62priorasset records remain identical; templates/footer and visible site unchanged. Play listing confirms current feature/entitlement claims. Existing demo embed title/ID verified; full player blocked by environment embedder-identity error152, stream playback UNVERIFIED. New copy remains marketing-review; no emails sent. Public URL/dimension/byte inventory in docs/EMAIL_MEDIA.md and filtered product manifest. Deployment/live verification recorded separately after completion.


SpinReel publication verified December4: source0d9b13fa6ea4114d84d57428f362df58f37e7ef1; successful run https://github.com/pirotess8330/velvet-and-pixel/actions/runs/47270106875 ; artifact15810227828,85893847bytes,SHA25661f462a41b26cc7dd2efb1a3e5251d08d4f5a42f89d253e31106ede26f390213. All71live image URLs return anonymous directHTTPS200 with matching MIME/signature/bytes/SHA256. Nine new images independently decoded to verify dimensions/integrity; public filtered manifest/URLlist/usage read back. Product originals/corrected masters remain private and existing62records unchanged. Updated and read back existing marketing strategy, SpinReel campaign playbook and website Drive records. No emails sent. Full YouTube stream and actual Gmail/Outlook remain UNVERIFIED as described above.


## December 4, 2026 — Tattoo Flash Sheet Maker marketing registration

Registered existing stable slug as utility/marketing-review with exact proposed two-paragraph introduction, tagline, invitation and verified entitlement limits. Eight optimized images reuse approved website/Drive originals: dagger icon, transparent canonical-font title, banner, linked demo thumbnail, three promos and one honestly labeled editor-preview sheet example. Standalone finished export was not located; screenshot crop is disclosed, not claimed as a raw export. Dark/teal theme uses existing V5 layout and three-row schema. No template, renderer/footer, other product, visible website or shared-asset changes. V6 additive opening/collaboration and private signatureEmail already supported; no mailbox provisioning claim or address hardcoding.

Verified public Play description, product page and official YouTube embed identity. Public listing confirms50free active designs/3saved sheets, PNG/JPEG/background removal/backup free; one-time Pro unlimited library/sheets/PDF;50placements per sheet remains. Actual new maintenance candidates are not advertised. Full YouTube stream playback remains UNVERIFIED. Existing app roadmap and Outreach private handoff are used for coordination rather than new handoff systems.

Build and Astro48files zero-diagnostic check pass. npm test passes23pages/933references/79images/fourproduct schemas, optional output sections, privacy/escaping/footer/CLI and release gates. New product CLI emits HTML/plain text.28renderedbrowsercases pass all seven widths280/320/390/600/768/1024/1440 with light/dark, blocked images and personalized multiline copy; no overflow/distortion or content above600px. All71previous asset records identical. Preview screenshots remain private/local for marketing review; actual Gmail/Outlook acceptance UNVERIFIED. No emails sent. Deployment verification recorded after publication.


Tattoo Flash Sheet Maker publication verified December4: sourceb070146259c83e570f5273b1a65f55158f07220d; successful Pages run https://github.com/pirotess8330/velvet-and-pixel/actions/runs/47271068114 ; artifact15810538537,86611055bytes,SHA2561ad63c5a88323b2ae6713ea248e139707e836747b1c8abfde247237c29e9a4c6. All79live image URLs pass anonymous directHTTPS200/MIME/signatures/length/SHA256. Eight new images independently decoded with expected dimensions/integrity; product manifest/URLlist/usage read back. Existing71asset records and prior product manifests unchanged. Updated/read back existing master marketing strategy, app campaign playbook, website Drive records, app roadmap and private Outreach handoff. Copy remains marketing-review; raw finished export, full YouTube stream and actual Gmail/Outlook acceptance remain explicit gaps. Local private review captures under /workspace/artifacts/tattoo-flash-marketing-review/ include390px and1440px top/full views. No emails sent.


## December 4 — Cursed Potion Lab game-email and family-friendly website handoff

Registered game product/9selected optimized images through existing infrastructure;88total images/fiveproduct schemas. Existing79image records and other manifests preserved. No template/footer/schema redesign, new dependencies or CIjobs. First actual pre-release product exposed a released-only test-fixture assumption; fixture now supplies the canonical pre-launch product destination instead of a forbidden Play destination. Production renderer/release gates unchanged.

V5/V6HTML/plain rendering and CLI pass;28emailbrowsercases at280/320/390/600/768/1024/1440 include light/dark,blockedimages,privatepersonalization/longsignature and600pxcap;twoadditionalfamily-positioningpreviews retainfullcanonicalpitch. Main campaign stays entertainment-first;educationusesexistingprivatefields. No officialYouTubeURL,unverifiedstandaloneURL,PlayinstallCTA,price or claimedappavailability. Hero links existing public studio preview,whose128footage is historical;146stillsare labeleddevelopment. NewGameCodexemailpack/sourcecolor audit requested inexistinghandoff,notduplicated. No sends.

Standalone siteprivateworking source52074aafee35059ca69ed000bd48d651f9de62fe;sanitizedpublicsource624e6d1e3b6bfb52cffb8fadaf1fa1b209f6e2a9. Poor-judgment language removed and /learning-through-magic/ added withauthenticassets andexplicitlywebsite-onlyweightedsRGBdemo/keyboard/no-JSfallback,practicalfamilyactivities andnocurriculum/scientific/age-complianceclaims.20staticbrowserchecks passaxe/images/overflow/interactions/reducedmotion/video/keyboardcolor. Existingowner-onlyreviewSite updatedsuccessfully;privateSitebuildc84376423408aa2cf4299ad3abfe4d437116cef2. Standalonepublicdeployment remainsblocked;policy/launchflags unchanged. Do notactivatecentralstandalonelinks. No originalart/gamecode/policyoperation change.


Cursed Potion Lab media publication verified December4: sourcee8439ce0bf07e3628b52397ffa86401ffea5e443; successful Pages run https://github.com/pirotess8330/velvet-and-pixel/actions/runs/47273928917 ; artifact15812756343,87955454bytes,SHA25680d91f98e1efacb9455aee535ecb94a39bdcb5918751b01fe4299306c0cb549f. All88live library URLs pass directanonymousHTTPS200/MIME/signature/bytes/SHA256; nine new images independently decoded for dimensions/integrity, filtered inventory/URLlist/usage read back.79priorasset records preserved. Standalone sanitizedsource624e6d1e3b6bfb52cffb8fadaf1fa1b209f6e2a9 passes sourceCI47273710689;0GitHubdeployments and launchguard stillblocks. Existing owner-only private review updated natively,not publicly launched. No messages sent. Official current YouTube,newGameCodexemailpack/detailedcolor audit,Marketing copy/Gmail acceptance and existingpolicy/launch gates remain.


### Game Codex delivery integrated during this task — supersedes earlier pending-pack/audit notes

All11purpose-made email/learning files passed source-manifest byte/SHA256/MIME/dimension verification and are copied unchanged under their cpl-*-v1 filenames. Canonical icon/title/hero and three feature screenshots now use the compact landscape delivery; supplied demo thumbnail, curios and three learning panels are registered. Earlier9public URLs/records stay intact. Canonical game template/schema/footer unchanged. Official current YouTube destination remains pending; hero still opens the verified existing studio preview, with historical128footage disclosed. No fake demonstration object/Play CTA.

Learning page now integrates actual v147 color/proportion/sparkle comparison panels and source-backed observations: artistically tuned OKLab mixing, small Moonwater/Sunspun green and teal/yellow-green shifts, no-pigment star-sand/opal particles and Pearl sheen, no reliable black/white paint-tint lesson. Website encoded-sRGB toy remains explicitly separate. No secret discovery formulas, exact internal constants, scientific accuracy/efficacy or tutoring-mode claims. Only Pip/approvedanonymous silhouettes; entire private Game manifest/identity/provenance never published. Final media count99; current product20image records includes11newplus9retained.


Final delivered-pack acceptance: all11files match Game Codex hashes/bytes/dimensions/MIME and public email/website scope;1,510,439bytes total,largest222,664bytes. Active canonical icon/title/hero/mixing/companion/laboratory roles use the delivered landscape art; all88previous image records retained unchanged (99total). Landscape game feature images now fit the existing552px content column; portrait images retain280px maximum. No template/schema/footer or V6 semantic change. Regression checks include orientation fit and pre-launch canonical destinations.28finalemailbrowsercases andtwofamilyprivatepreviews pass. The new landscape images reduce vertical repetition versus portrait UI captures while keeping artwork legible. Marketing copy/real email-client approval and official current teaser destination remain pending; no sends.


Final publication verified: VP108ac5399ffa7dc4764c7094d4e7452da4e732f1, successful Pages run https://github.com/pirotess8330/velvet-and-pixel/actions/runs/47275644136 ; artifact15812284196,89369628bytes,SHA256187c5809367fee3f02cfa0506022f121afe5350b77b5425815746b52e9e88b02. All99live library images and filtered manifests pass anonymous directHTTPS200/MIME/signature/length/SHA256 checks.20retained/current CPL images independently decoded; dimensions/integrity match. Game Codex11file pack has exact source hashes/bytes. Existing88records unchanged. Active product fields use delivered art, with earlier9versions retained.

Source-backed learning site prepared at4a537c6e7d04f592562a5217a6df30ce92d05dbd (CI47275161924success), documentationf20f60d. Zero public standalone deployments and launchguard still blocks. Existing owner-only review successfully updated from exact static-build413703aad6499ac0a158d6fcf498188be58939d0;no sharing change. Existing shared Game Codex handoff, CPL playbook, VP master strategy and project records updated/readback; Outreach private consumer contract updated. Educational audit and11file email delivery are now integrated, superseding prior pending-pack notes. Official current teaser URL, Marketing copy/variant and actual Gmail/Outlook acceptance plus existing site/game policy/launch gates remain. No emails sent or sending activated.


## December 4 — Dedicated Creative Learning campaign

Implementation74354945a8cef88736effadf54a71848a8ee1a08 adds a constrained
campaignVariants selection to the existing game renderer and CPL manifest.
Gaming remains the default; creative-learning has a distinct parchment/Pip/color
composition with matching plain text. Full selected canonical pitch follows escaped
personal opening; collaboration overrides only the invitation. Identity/release/store/
shared-footer fields cannot be overridden. Existing utility template, approved V5
reference and shared HTML/plain footer are byte-identical. See marketing/README.md.

Six educational derivatives bring the public library to105images; all99previous
records/URLs preserved. Successful deployment47278523257. All105anonymous direct
HTTPS/MIME/bytes/hashes checks pass;26CPLimages independently decoded.56browser
email cases across280/320/390/600/768/1024/1440 pass proportions,600px cap,light/dark
preference,blocked images and additive personalization/signature wrapping. Browser
checks are not actual Gmail/Outlook acceptance. Current source build/check/test pass.

Pip-guided website activities prepared in standalone source47c828e (CI47278751344
success);20responsive/axe samples and existing interactions pass. Owner-only Marketing
preview includes distinct gaming/learning HTML,plain text and390/1440screenshots.
No dedicated public game-site deployment,Play install CTA,private preview campaign
link,send or automation activation. Marketing must visually approve each variant;
actual email-client review,current official teaser and existing game/site policy/
publication approvals remain outstanding. Public learning CTA remains omitted.
Existing Drive master strategy,CPL playbook,Game/website shared handoff and private
Outreach Manager handoff contain the final contract,review links and source revisions.


## December 4 — Actual flash-sheet export replacement published

Source78669e5f6dda90c49944d8aef63ee95b485d491a deployed successfully in Pages
run47300656439. Owner-supplied Goth Woodblock Collection export is selected by
stabletfsm-sheet-example at sheet-example-v2.jpg (1000x1414JPEG,230061bytes,
SHA25606b4844ee4b2e123389712ae763149d8ca4f9b9663266396900a09a6c4fcc194).
The entire title/credit/art/prices remain visible; only proportional resizing and
JPEG optimization applied. Private original and all105old public files unchanged.
Old editor crop remains at sheet-example-v1.jpg under legacy ID
 tfsm-sheet-example-editor-v1. Product output/disclosure,central+filtered media
manifests,URLlist/usage updated. Prices shown are artwork labels,not app price.

Build/check/test pass23pages/933references/106images/fiveproduct schemas;
48Astrofiles zero diagnostics.28browser cases280–1440px pass responsive,
light/dark preferences,blocked images,proportions,600px maximum and V6 copy.
All9TFSMimages including old/new examples verified anonymous directHTTPS200,
MIME,decoded dimensions,bytes/hashes;live manifests/URLlist/usage match.
Artifact15823403948,90374658bytes,digestSHA256
e08f24eb339109c56398ce5c3040d15367e4e7601e0fb905a8da7a4d6ef7cc6f.
Existing Drive roadmap/handoff and TFSM campaign playbook updated in place.
No visible-site/template/footer/release changes or outreach. Actual Gmail/Outlook
remains unverified; separately queued promo replacements remain separate work.


## December 4 — Cursed Potion Lab email V2 review package

Owner rejected both V1 visuals in actual Android Gmail dark mode. V2 source
72600966aaf5b6927e0c30637a3398bbc2c04918 is prepared for new visual review,
not accepted for sending. Product-scoped hero-first layout retains the canonical
renderer/template/schema and V6 interface. Compact centered144px VP wordmark,
12px header padding,immediate full-width hero,then recipient greeting/opening
and full product pitch. Removed icon/title stack,duplicate hero headline,top bars
and inset logo panel. Gaming midnight violet;Creative Learning midnight teal,
ivory/turquoise and Pip,with parchment confined to illustrated assets.

Shared footer/templates/reference and all106image files remain byte-identical.
Four other products rendered through both utility/game modes match prior outputs
byte-for-byte.56browsercases at280/320/390/600/768/1024/1440 pass light/dark
preferences,blocked images,proportions,600px cap and personalization/signature.
Build/check/test pass23pages/933references/106images/fiveproduct schemas;
48Astrofiles zero diagnostics. Browser preferences do not emulate Gmail. Actual
V2 Gmail/Outlook and visual acceptance remain unverified.

Owner confirms no current/planned YouTube delivery at present: it is no longer
an outstanding deliverable. Trailer unset;no video/play CTA or older-footage
fallback. Normal product URL is https://velvetandpixel.com/apps/cursed-potion-lab/ .
Inactive old thumbnails/URLs retained;historical video anchor/click roles removed.
Public central/filtered inventories/usage match expected bytes over directHTTPS200.
Successful existing Pages run47307877923;artifact15826109413,90374804bytes,
SHA256d7a44cf4292d1e4c4d1b3edf89f1a221e91e5f71eba3c1690bd270778c3d6f9a.
Private V2 HTML/plain/screenshots delivered through the existing owner-only review
Site at source36dc2bd854f5b1d05e3e7e19179a2dba7d7fe6a6;sharing unchanged.
Generated messages stay private/ignored. Existing shared handoff,CPLplaybook,
master strategy and Drive project records updated/readback. No new Outreach alpha
requirements,emails,drafts or automated sends. Prelaunch and public-site gates intact.


## December 4 — CPL V2 Android platform cue

Source0075c483f4a906ea5d3618438649e7f102b086e0 adds centered “Coming soon to
Android” and the existing small shared phone icon between wordmark and hero in
both variants. Verified released status/date replaces it with the official linked
Google Play badge; current actual product remains prelaunch. Matching plain text.
No other V2 styling/copy/art/footer changes,YouTube destination,new media/schema
or Outreach requirement. Existing npmtest and56browsercases280–1440px pass.
Focused fixtures verify prelaunch omission of Play badge,rejection of unverified
released state,and official linked badge before hero for verified release.

Owner-private V2 HTML/plain/screenshots refreshed successfully at review source
cb607cf6dbd2b8fbe594a27ddd4a771ffef75694;sharing unchanged. Existing Drive/shared
handoff and CPLplaybook updated/readback. No emails sent or automated sending.
Actual refreshed Gmail/Outlook rendering remains unverified. Canonical Pages
workflow47310676536 succeeded;artifact15827473995,90374815bytes,SHA256
a8d5b82248bc6fae7ed267d41b4e29d9c658af4a4afc9c58dfe72b05929ea78d.


## December 6 — Private Marketing Campaign Asset Manager (implemented, activation pending)

Website-owned Worker prepared for /admin/marketing/, separate from Outreach Manager.
Public Astro/GitHub Pages site remains unchanged. Cloudflare Access signed JWTs are
verified server-side (issuer,audience,RS256,expiry) with exactly one owner identity.
Private campaign settings and one-use confirmed Drive plans use a SQLite Durable
Object. Same-origin JSON mutations,no-store responses and sandboxed email previews.
No static admin page or private generated files appear in the Pages artifact.

Auto-discovers six canonical presentations plus one media-only CGW entry. The existing
canonical Node renderer generates vetted artifacts at build time; no second renderer,
template library or runtime schema compiler. Exports exact OUTREACH_TEMPLATE.html,
OUTREACH_TEMPLATE.txt,CAMPAIGN_CONFIG.json with unchanged personalization variables,
permanent product pitch,public media,canonical footer and private campaign signature.
Private WMS bootstrap/individual fallback downloads prepared; no actual recipients.
UI supports mobile/desktop preview,revision/source status,private settings and three
individual downloads. Optional Drive workflow plans replacements,checks versions,
requires confirmation,serializes owner writes,preserves existing file IDs/sharing,
rejects duplicate/stale files and reports partial progress. Production replacements
stay blocked until source approval/import validation pass. No Drive exports written.

Current actual Outreach Site source was audited read-only at5088f7d7cdc8cd0b5320a8acf938b5ee0d1678dd;
its GitHub repo is empty. All six canonical HTML exports fit the actual20k limit,
retain exact supported variables,escape through its real engine and validate its
V4 config. BLOCKER: actual sanitizer rejects the approved footer's mailto link.
Footer is preserved; importer compatibility is BLOCKED,not claimed successful.
No automatic CAMPAIGN_CONFIG file importer exists; manual field/config mapping is
included. No Outreach application code/state was changed. CGW has approved media
but lacks a canonical marketing product manifest,so export is explicitly blocked;
SpinReel/Tattoo source copy remains marketing-review. WMS/BAS source approved.

Security/regression tests pass for forged/expired/wrong-audience/owner JWTs,CSRF,
private responses,settings conflicts,Drive duplicates/version checks/If-Match,
limited-scope refusal,download fallback and synthetic one-use confirmations.
Android-size mobile touch emulation320/390 and768/1440 browser checks pass canonical
preview styling,placeholders,downloads,settings,no overflow/runtime errors.
Actual Cloudflare login,real Drive writes,physical Android and email clients remain
UNVERIFIED. Wrangler4.171.0 dry-run compiles a small Worker without new runtime deps.
Canonical marketing templates/footer/media/products are unchanged.

Deployment requires owner Cloudflare Access/AUD/secrets,Worker/DO activation and
apex proxy routing. Existing DNS-only deployment checks stay strict by default;
optional Actions variable VP_EDGE_MODE=cloudflare-access verifies CF ranges,
unchanged public canonical and anonymous admin authentication/denial. No DNS,
Cloudflare account,Access policy,GitHub settings or real Worker route changed here.
Cloudflare CLI is not authenticated. Optional Drive needs owner-authorized server
OAuth secrets and complete folder visibility; absent auth uses download fallback.
See admin/marketing/README.md for exact setup,commands,scope and acceptance limits.
No email sending,contact lists,research,scheduling or paid service provisioning.


Final implementation evidence: source9bb0e77c0ec56e248abf9910cb9703308334bd6c;
existing workflow47614995191 succeeded. Public Pages artifact15973470257,
90374836bytes,SHA256cacb028909685bb41449c76a4253defd19dcc26205424ac2abe10e469efe7680.
Worker dry-run artifact130913bytes,SHA256321effd32d931ade589145cb947831449b6ccc7abfb289cdf566833d08351e9f;
not deployed. Live studioHTTPS200;admin route404;no static admin/private files
in Pages output. Main build/test pass;Astro59files zero diagnostics,including a
fresh checkout check without generated admin modules. Final mobile touch-emulation
browser checks320/390/768/1440 pass;private screenshots/WMS3file fallback prepared.
Existing Drive roadmap,handoff,MasterMarketingStrategy and WMSplaybook updated and
readback verified. Sole administrator confirmed privately;bootstrapfolder/signature
and audit checkout excluded from public source. No real Drive writes,Cloudflare
activation,Outreach changes or sends. Remaining:Access/provider setup,actual importer
mailto/style compatibility,CGWcanonicalmanifest and real-host/Drive acceptance.

December6 follow-up: CGW's missing canonical manifest is now resolved as a
marketing-review draft, using the verified live custom-domain site description
and existing approved media. The prelaunch gate remains; no public Play URL/badge
was introduced. Existing V4.2 approval is not superseded by this candidate.
Seven canonical presentations now validate against six product manifests. Exact
owner steps are in admin/marketing/OWNER_SETUP.md. The setup-status helper prints
only missing input names,never secret values. A private importer handoff is ready;
no commercial Outreach code changed. The integration could not set the repository
variable (HTTP403),so the existing workflow now explicitly selects the guarded
Cloudflare edge mode. No owner GitHub settings step,DNS change or Worker activation.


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

Launch-ready Potion Lab integration prepared on review/epl-launch-ready. Approved V2 game/learning layouts reused; final released-format private three-file drafts use the same renderer/assembler, not a second template system. Canonical release projection and portfolio consume the existing product identity, permanent Play URL and support address. Public release remains development/Coming Soon; trailer unset; sending disabled. Current real importer accepts all files/placeholders and escaping, but strips head metadata/MSO and text-size-adjust, so no false production-ready or Gmail/Outlook acceptance claim. Exact private file/preview links and current source evidence are recorded in the existing Drive handoff/playbook. No research, recipients, sending, prices or unrelated product changes.

Launch preparation verification: studio source f178940 deployed successfully (Actions49727113446); game prelaunch source8e17634 deployed successfully (Actions49727575732). Game public routes17all200; parent guidance/fact sheet are now live. Public audit209files verifies HTTP200,MIME,bytes,SHA256,including180decoded images and19PDFs. Exact final private HTML/plain/JSON packages and four desktop/mobile previews are stored in the existing VP campaign structure; canonical shared Drive records retain their direct links. Public status remains Coming Soon and trailer null. Actual importer source8945881 accepts current packages, but strips metadata/MSO; no false production-ready or Gmail assertion. Terms outline is still excluded pending approved text; sender postal address is unverified. These remaining gaps are explicit rather than described as completed.


## Gothic chapel exporter completion — December 17

Owner directed completion and deployment of the existing private Campaign Asset Manager. Previously implemented review-branch controls were recovered and integrated without reverting the current Potion Lab work. The existing product selector now reveals General plus9chapels and two independent message purposes, for20packages from one shared Gothic layout. Existing VP Gmail drafts supply the body and follow-up copy; canonical footer is inserted once. Real personalization, app/store identity, current trailer and themed landing links remain. Private leaf entries inherit explicit parent signatures, preserve owner settings and do not inherit production Drive destinations. No existing historical export is replaced.

Current published Outreach version237/source94a12dc5740a75263ff9667b3574db42aa9e2c49 was refreshed read-only and audited. Its existing Template Variant CSV/resolver is the actual contract; Industry and Audience retain their real classifications. Blank variant inherits campaign default. One purpose per campaign template set avoids ambiguous same-chapel matches. No consumer code, contact records, campaigns, transport sender or sends were changed.

All20three-file packages pass actual config/package parsing, escaping,closed chapel labels,current CSV assignment,20kHTML/4ktext limits,20destination cap and exact parsed source/imported feature parity. Three mechanical gallery-row derivatives preserve all9authentic windows and live captions under the cap; historical assets retained. Existing unrelated product/variant HTML/plain bytes are unchanged. All26current presentations have proven matching importer evidence; false serializer/fidelity warnings corrected only with exact source hashes. Approval/readiness gates remain; no productionReady flag is forced.

Protected owner UI exercised80chapel/purpose/viewport combinations at320/390/768/1440,real previews and three-file responses,keyboard/touch/setting safety,no observed overflow or runtime errors. Browser emulation is not actual Gmail/Outlook certification. Standard Astro/build/static/media/schema/security and all20chapel regressions pass. Deployment uses the existing connected Workers Builds:vp-marketing-admin and Pages workflows; confirm matching build checks and anonymous new-media verification in the release handoff before claiming live completion.


## Commercial studio expansion — December 19, 2026 review milestone

Source prepared on `feature/commercial-studio-release-1`, based on main `77ae271`. Public website and existing product release states remain unchanged. See [the assessment, implementation sequence and validation evidence](COMMERCIAL_RELEASE_1.md) and [activation/rollback runbook](../commercial/DEPLOYMENT.md). Public pages, data-driven pricing/tools and isolated inquiry/admin source are implemented and locally verified. Live D1/Turnstile/notification provisioning, notification-provider adapter and three service-bundle inclusion definitions remain activation dependencies. No payments, customer messages or outreach were activated.


Owner-private interactive review: https://velvet-pixel-studio-expansion-review.mightycoil1.chatgpt.site

Implemented source revision: `2e6e5bab8a1ae9f140a6b70698b8268024903941`. Draft review: https://github.com/pirotess8330/velvet-and-pixel/pull/3. Private snapshot `c142f673195f76ac2ee506e59f6c09820a79069a`; deployment `appgdep_6b26dff4d768819186235c6b276652eb` succeeded, owner-only access confirmed. Static review has functioning navigation/calculators and intentionally disabled online submissions. Production website and release states are unchanged.


## Addendum release evidence — December 19, 2026

Authorized public Network/Heartbreaker rollout: `5df47b10c7ddefb3e9e10267296f13b88e92268c`, successful Pages run [50535384165](https://github.com/pirotess8330/velvet-and-pixel/actions/runs/50535384165). Verified anonymous HTTPS200 for `/spokane-creative-network/`, `/spokane-creative-network/heartbreaker-tattoo/`, `/portfolio/`, `/portfolio/heartbreaker-tattoo/` and the unchanged official logo. All26 sitemap destinations are accessible. Local public build27 pages; combined commercial review47. Browser captures/results and live evidence are in `/workspace/artifacts/creative-network-review/`.

Combined source: `10c9f2b07dcc63e51bfb9c5a808c76c7e3197d31`; existing PR3 includes the published release and additional private publication/eligibility controls. Full regressions and new SQLite/private-export/review/eligibility tests pass; no real emails or payments. Worker dry-run689.93KiB raw/64.71KiB gzip, preserving existing bindings. Current private review refreshed successfully at https://velvet-pixel-studio-expansion-review.mightycoil1.chatgpt.site (deployment `appgdep_6b26e9121fa88191bd573930ed1a21e1`, snapshot `d62aa44b627e557b204adb21c5b42e2c5f0c9d6e`).

The public website rollout is limited to the specifically authorized Network/Heartbreaker addition. Broader commercial design remains in review. New protected administration is source-tested and awaits the existing D1 activation dependencies; legal/PDF/tax/payment/recurring modules remain architecture only, with no binding draft agreements or collection activated. Eligibility and publication remain separate; no prior stored pricing is changed. [Detailed addendum and decisions](COMMERCIAL_ADDENDUM.md). Existing Master Project Plan, handoff and roadmap in Drive were updated in place; legal drafts were not replaced.


## Privacy/legal governance preparation — December 19, 2026

The existing registered app policies remain unchanged. General website privacy/terms sections and the Local Creative Program terms route are prepared in the commercial review with version/effective-date/approval controls; no general legal wording is approved or published by this change. The new grouped footer preserves application-policy discovery. New program terms are noindex/excluded until approved.

[PRIVACY_DATA_INVENTORY](PRIVACY_DATA_INVENTORY.md) records23 actual/deferred feature flows and separates source-proven behavior from unverified provider settings. The native inventory is in the existing Website & Implementation folder: https://docs.google.com/document/d/1V0Ha_ErFV5wurame-DR6G5ymu88NMORYQ6QBWGY9dCQ/edit . The live audit found edge-injected Cloudflare email protection as well as ordinary hosting processing; no analytics/advertising tags, embedded players or public forms were found in the sampled published pages. Provider logs/auth cookies/recovery remain account-level review items.

Calculator/recommendation/comparison use remains local and does not create a customer/prospect. Transfer uses a validated one-time tab selection with freshness/clear controls; attaching it to an identifiable submitted inquiry requires a separate affirmative choice. Spam protection loads only after visitor action. Server acceptance checks the current approved privacy version and denies collection while operational review is pending, even with infrastructure configured. Existing authenticated marketing exports are unchanged.

Full regression, legal/date/approval/governance/private-data tests and30 responsive browser checks pass, including no calculator API writes/external requests and synthetic active-submission consent/SDK checks. Eight existing central app privacy URLs and the Social HQ terms URL return anonymous HTTPS200. No email, payment, public customer account, ad tracker or live Worker deployment was activated.

Finalize separately approved wording/effective versions, actual processor/log/auth-cookie settings, notification arrangements, record-category retention/export/erasure/holds, backup recovery distinctions and privacy-contact arrangements before collecting commercial inquiries. The proposed30-day hosted-data retrieval window is not a global deletion policy and does not govern contracts/accounting. Later portal/payment/signing modules do not block informational content. [Launch checklist](PRIVACY_LAUNCH_CHECKLIST.md). Public production still uses the authorized Network release; the wider commercial/privacy work remains private review.


## Privacy review delivery evidence

Prepared implementation revision `3f6ab7169e7c0342cbcb5aa98355242949bbb622`. Owner-private review refreshed successfully at https://velvet-pixel-studio-expansion-review.mightycoil1.chatgpt.site (deployment `appgdep_6b26efca5dd88191a1bf10775aa6f127`, snapshot `8f5f87d24fc9b3844323de414c2443f93f4ef867`). This does not publish general legal text or change the production site/Worker. Native inventory verified in the designated Website & Implementation folder, unshared, with23 feature entries and a navigable outline.

Validation:48-page build; zero Astro errors/warnings/hints; full existing regressions plus legal/governance/storage/private-record checks pass;30 responsive and browser-privacy scenarios pass. Eight central app privacy routes and the existing Social HQ terms return anonymous HTTPS200; app-specific source content has no diff. Worker dry-run696.93KiB raw/66.36KiB gzip; deployed bindings unchanged. Readiness remains pending in the actual source, with no real provider submission or email.


## Approved design concepts gallery integration

Mirrors the scoped public gallery shared catalog, approved images/provenance, reusable cards/zoom, 15 detail and five collection routes. Existing twenty profession routes reuse ProfessionPage and show relevant catalog records where available; other professions show no empty gallery. Portfolio and comprehensive footer expose the gallery. Inquiry reference prefill adds only approved public context; gated direct submission, private portal, calculators and existing network/navigation are preserved. No production backend, customer invitation, payment or outreach enabled. Technical privacy inventory updated from actual data flow. Public release evidence recorded separately after deployment.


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


## Cloudflare deployment alignment — existing native build connection

Owner clarified that Codex environment variables have never worked reliably and must not be a prerequisite. Canonical history already records successful Cloudflare Workers Builds deployments of vp-marketing-admin from the existing GitHub repository (December7 activation, build33290413-0e28-4683-ab7f-254c65723856 and later production843e55d). Reuse this connection with Cloudflare-managed build authorization, existing build/deploy commands and keep_vars. No new provider, account, token transfer, runtime dependency or app migration is necessary. Public Astro site remains on GitHub Pages.

Corrected commercial/scripts/inquiry-preflight.mjs: no local CLOUDFLARE_API_TOKEN/CLOUDFLARE_ACCOUNT_ID requirement and no inference of installed Worker secrets from process.env. It now distinguishes source configuration gaps from remote settings requiring verification. Regression verifies absent/present synthetic local credentials produce the same assessment, no secret values leak, no remote readiness is claimed and D1/governance gates remain. Runbook documents Cloudflare-native build path and preserving explicit resource bindings (keep_vars protects text vars, not all binding types).

This is a deployment-path correction, not inquiry activation. Current remote build configuration, actual D1/Turnstile/email binding settings and inbox receipt remain UNVERIFIED from this chat. Existing historical native deployment is verified in canonical records; no account setting or resource was changed. Code still lacks production STUDIO_DB/route binding and approved privacy/governance records. Next release must use a scoped inquiry change, preserve campaign storage, routes and owner Access, stage ordered migrations, verify destination/sender and perform the authorized live acceptance check. Do not request another round of Codex environment-secret setup.


## Owner Cloudflare resource setup — recorded, not live activation

Owner supplied public Turnstile site key0x4AAAAAAG7j97TjiGwlu-Uc and D1 database ID8a167656-e56a-4ec3-9ded-b9634d24d458, and reports the requested Worker secrets/setup complete. Candidate Wrangler configuration now binds this dedicated STUDIO_DB with the existing ordered migrations directory, retains CAMPAIGN_STATE/Access/legacy routes, adds /api/studio/*, the recipient-restricted STUDIO_EMAIL binding and approved projects@ sender/recipient, and selects cloudflare-email transport. STUDIO_ENABLED, PORTAL_ENABLED and PORTAL_EMAIL_ENABLED explicitly remainfalse. No private secret was supplied, copied or committed.

Owner screenshots show Email Sending available on a free account, zero usage, no onboarded sending domain, and only velvetandpixel@gmail.com as a verified destination. This is not proof of projects@ destination verification or sender-domain readiness. Remaining account-side email actions: Onboard Domain velvetandpixel.com under Email Sending and complete provider verification; add/verify projects@velvetandpixel.com in Destination addresses. Preserve existing mail routing; no paid plan or arbitrary-recipient sending is required for internal notifications to the verified recipient. Existing projects@ contact is retained; Gmail is not silently substituted.

Checked official Cloudflare Email Service send-bindings and Workers API docs: send_email configuration, sender on an onboarded domain, destination_address restriction, structured send and messageId acceptance match the current adapter. No email sent. Owner-reported secrets/actual remote bindings, ordered migrations, recovery/retention, sender/recipient and inbox acceptance still require remote verification. Approved website privacy/governance records remain pending; do not activate collection just because identifiers are present.

Validation: native-deployment configuration assessment and regression, full commercial/inquiry/delivery tests, Asset Manager security and privacy checks passed with synthetic providers. No Cloudflare state, database rows, production deployment, real invitation, payment or outreach changed. Existing native GitHub-connected Workers Builds remains the release path; no Codex environment secrets required.


## Disabled inquiry backend — production deployment verified

Owner confirms Email Sending onboarding and projects@ destination verification complete. Scoped PR10 merged sourcee206b23fb138bbd4099b84e99c2f4d6a78003511 as0e90b7c2e7579c1f38ccbbb14f2f6ac3f932bfa6. Native Cloudflare Workers Builds26b42e62-0305-42f4-9df3-c9013c781585 succeeded, Worker versiona2ee600b-cd44-47d7-a687-1de4717659f6. Existing GitHub Pages run50957374012 also succeeded. Native build includes the exact-database/hash-pinned pending-migration phase; raw D1 journal/schema and provider/private build logs were not separately read back in this session. No need for Codex environment credentials; no token permission failure was observed.

Actual live Chromium evidence: /api/studio/config returnsHTTPS200 and enabledfalse with nullsiteKey/privacyVersion; an empty same-origin inquiry POST returns503, with no stored inquiry or notification. Public Start a Project retains its working projects@ email-first composition; the15-concept gallery remains. Anonymous requests to both existing Asset Manager and new /admin/marketing/studio/ require Cloudflare Access login. No real customer invitation, email, payment, legal draft publication or outreach occurred. Owner-authenticated HQ operations and actual inbox receipt remain UNVERIFIED; this is a disabled backend deployment, not public form activation.

Remaining content: approved effective website privacy policy and actual technical governance review. Current Planning master still explicitly INTERNAL DRAFT — NOT FOR PUBLICATION, version0.1, effective dateplaceholder. Do not set collection switches or approve draft text merely because the deployment succeeded. Retire the one-time bootstrap after remote migration/schema verification. Next: reconcile approved policy content, verify authorized HQ/database/email runtime and inbox receipt, then activate/retest the direct form in a scoped release. The wider commercial review/portal/batch work remains separate; retain the public gallery and email-first fallback in future merges.
