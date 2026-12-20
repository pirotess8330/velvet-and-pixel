# Independent software studio expansion — Release 1

## Assessment and source baseline

Repository: pirotess8330/velvet-and-pixel. Working branch: feature/commercial-studio-release-1, based on current main77ae271 (not the older tattoo-review checkout). Existing public origin/canonical: https://velvetandpixel.com; www is an existing alias and must retain its redirect. No brand/domain migration is required.

Verified stack: Node24, Astro7.4.5 with sitemap3.7.4, TypeScript5.9.3; Cormorant Garamond, DM Sans, Great Vibes and Silkscreen. Public static output deploys through the existing GitHub Pages workflow. Source assets are processed by Astro; approved historical email media remains at stable public URLs. Existing app registry, release flags, product pages, support/privacy/terms routes and canonical media remain authoritative.

The current site has a three-link shared header, an editorial home, app catalogue/product pages, three factual own-business case studies, a mailto-only Hire the Studio section and app-oriented support. Reuse the layout, design tokens, brand lockup, app cards, real images and case-study sources. No runtime frontend framework, backend rewrite or new dependency is necessary for the public expansion.

A separate vp-marketing-admin Cloudflare Worker already verifies owner-only Cloudflare Access and uses a SQLite-backed Durable Object for campaign settings. Its approved authentication module is reusable. Campaign storage, three-file exports, sender configuration and protected APIs must not be repurposed for customer records. There is no website inquiry API, customer database, Turnstile configuration or transactional notification transport in this source.

## Release 1 implementation sequence

1. Establish one source-controlled USD service/pricing/eligibility catalogue and pure estimate/recommendation/comparison logic, with meaningful money/compatibility regression tests.
2. Evolve the shared header/footer and homepage; add services, ownership/migration, Spokane program, profession pages, portfolio and about. Preserve every published product/support/legal URL.
3. Add the reusable estimator, rental comparison, local savings, recommendation and optional hosting/maintenance selectors. Estimates are nonbinding; local eligibility is requested, not automatically approved. Incompatible or review-only upgrades are excluded from automatic totals; included features are never billed twice.
4. Add an approachable structured inquiry flow, clear data-use notice and direct email. Prepare server-side validation, anti-abuse, rate limiting, idempotent persistence and notification outbox. Never display a successful submission without durable acceptance.
5. Add an owner-only studio desk for inquiries, customers, statuses, notes, preliminary estimates and catalogue draft/export. Reuse the existing Access verifier under its protected route; keep marketing functionality intact. Pricing drafts require an explicit source deployment before becoming public; no hidden competing live catalogue.
6. Validate functional flows, narrow-phone/tablet/desktop presentation, keyboard/focus, metadata, sitemap/canonicals, preserved app/media/release contracts and worker security. Produce a private phone-accessible review and update the existing Drive handoff/roadmap.

## Lean infrastructure proposal

Keep Astro and GitHub Pages. Add a narrowly dispatched commercial module to the existing Worker, with public /api/studio endpoints and protected /admin/marketing/studio routes. The protected prefix reuses the existing Access application; every admin request still verifies the signed owner identity server-side. Add an isolated D1 binding for relational inquiry/customer/estimate records; never use campaign tables. No R2, payment processor, customer accounts, recurring scheduler or new AI runtime is needed in Release 1.

The public client, validation and preliminary quote preparation use the same catalogue and pricing engine. Git remains the public catalogue authority; the admin can persist reviewed draft changes and export the exact source JSON. Publishing price changes uses the existing build/deploy path, keeping crawlable prices and calculator/API values aligned.

The inquiry endpoint remains closed until storage, Turnstile, rate-limit configuration, an approved notification transport and data-use/publication review are ready. Notifications use an event-driven outbox with stable idempotency keys and bounded/manual retries; no polling or outreach campaigns. Direct email remains usable during setup. No personal ChatGPT/Codex session is production infrastructure.

## Genuine unresolved inputs and deployment dependencies

- Monthly bundle prices are supplied but their exact inclusions are not. Pending owner confirmation; do not infer what a bundle buys or enable an ambiguous bundle in the estimator.
- Spokane geographic boundary is deliberately configurable/pending, with manual confirmation during quoting. Do not invent a radius, ZIP list or additional discount program.
- No transactional provider is present; owner choice is pending. Prepare an adapter, not unapproved account creation or sending.
- Wrangler4.171.0 whoami reports not authenticated. No production Cloudflare resource or credential changes have been made. D1 provisioning, Turnstile site/secret, owner-notification identity and deploy authentication remain live-activation dependencies.
- Proposed deposits/revisions/warranty/IP terms are design inputs for private draft estimates, not approved contracts. Do not replace legal terms or activate payments.
- Heartbreaker public origin verified against the existing repository CNAME and live HTTPS200: https://www.heartbreakerspokane.com/. A December19 current public capture is included as an own-business portfolio example. No savings, conversion results or customer testimonial is claimed.

## Later releases — deliberately excluded

Release2: approved formal quotes/SOW/agreements, acceptance and chosen payment provider. Release3: approved recurring billing/invoicing. Release4: customer portal, monitoring, Search Console and reporting. These modules do not block the public commercial website and basic inquiry desk.

## Implemented review milestone

- Shared navigation, accessible compact mobile menu, active states, contextual services navigation and expanded footer; existing logo/type/palette and headline retained.
- Services/pricing/scope and upgrade catalogues; all eleven profession pages; permanent Spokane creative program; ownership/migration; hosting/maintenance and search visibility; portfolio/about; separate development support and structured project inquiry/data-use notice.
- One integer-cent catalogue feeds crawlable public prices, estimator, local savings, recurring selections, rental comparison, web-first profession-aware recommendations and server-side preliminary estimates. Included features and grouped recurring services are not charged twice. Review-only upgrades are visibly excluded from totals.
- Existing Worker dispatches a narrowly scoped inquiry module and owner-only studio desk. Dedicated D1 schema; server validation; same-origin checks; Turnstile; keyed hourly rate limits; atomic/idempotent inquiry/outbox storage; internal reference-only notifications with bounded retries. Private status/notes/customer records/preliminary estimates and price-only catalogue drafts. Existing signed Access verifier is reused unchanged.
- Online submission is disabled until real infrastructure is configured. A static preview cannot falsely accept data. Direct email remains available. No production resources, messages, payments or public website have been changed.

## Verification evidence

Astro check: zero errors/warnings/hints. Static build:44 pages. Existing regression suite passes:2060 local links/assets, metadata/canonicals/sitemap, app policies,191 hosted marketing images, product manifests, shared email renderer/chapel packages and protected campaign exporter security. One stale legacy-subject test assertion was aligned with the existing canonical subject; no marketing wording was changed.

Commercial tests use actual SQLite statements with in-memory storage, the existing signed Access verifier and intercepted provider calls. They verify invalid/oversized/cross-origin requests, spam failure, rate limits, persistence, duplicate submission, notification retry limits, status/notes, immutable live catalogue and nonbinding quote calculations. No real provider messages were sent.

Browser review covers70 route/viewport combinations at360,390,768,1024 and1440 pixels; no horizontal overflow. Functional checks cover menu navigation/Escape/focus, eligibility and included-upgrade estimates, optional hosting totals, estimator handoff, disabled unconfigured submission, ownership comparison, web-first recommendations and reduced motion. Synthetic admin browser fixtures verify literal display of untrusted markup and private notes. Actual production Access and transactional delivery remain activation checks, not claimed as proven by fixtures.

Wrangler dry-run successfully bundles the existing Worker plus commercial module:653KiB raw /56KiB gzip. Existing deployed bindings are preserved. No remote deployment was performed.

Review captures and detailed logs: `/workspace/artifacts/commercial-studio-review/` and `/workspace/artifacts/commercial-regression.log`. Activation/rollback instructions and the explicit binding template are in `commercial/DEPLOYMENT.md` and `commercial/deployment-binding.example.json`.

Status: Release1 source and local verification complete for review; production inquiry provisioning/notification adapter and the three unconfigured bundle definitions remain outstanding. Public commercial launch is not complete. Releases2–4 remain deferred. No outreach or payment activation.


Owner-private interactive review: https://velvet-pixel-studio-expansion-review.mightycoil1.chatgpt.site

Implemented source revision: `2e6e5bab8a1ae9f140a6b70698b8268024903941`. Draft review: https://github.com/pirotess8330/velvet-and-pixel/pull/3. Private snapshot `c142f673195f76ac2ee506e59f6c09820a79069a`; deployment `appgdep_6b26dff4d768819186235c6b276652eb` succeeded, owner-only access confirmed. Static review has functioning navigation/calculators and intentionally disabled online submissions. Production website and release states are unchanged.


## Owner commercial addendum

The immediately authorized Creative Network/Heartbreaker publication is isolated from the broader review. See [addendum architecture, policy and phase decisions](COMMERCIAL_ADDENDUM.md) and [public record/asset verification](CREATIVE_NETWORK.md). Business/project publication and Local Creative Program eligibility are separate decisions. Standard portfolio terms require approved agreements; current publication uses explicit owner authorization. Future legal, tax, payment, recurring and document-generation requirements are architecture only and do not block public content.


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

## Customer portal and commercial operations — Stage A review

Continues the existing implementation; see [CUSTOMER_PORTAL](CUSTOMER_PORTAL.md). Customer/owner interfaces, migration0003, hashed single-use invitation/session auth, private questionnaire autosave/submission/revision history, private quarantined assets and onboarding checklist/dashboard are implemented and locally tested. Existing source pricing, customer/business/project identities, Access authentication, marketing exporter, app release/legal routes and publishing architecture are preserved. The privacy inventory's former future-account entry now describes actual Stage A processing, access expiry versus retention, private R2 and the unselected transactional provider.

Astro check is clean;49-page build and full existing regressions plus portal security tests pass. Actual Chromium workflow/screenshots cover five viewport widths, save/resume, conditional requirements, submission, upload quarantine, signed-owner review, customer revision feedback without internal notes and no browser storage/overflow. Worker dry-run succeeds without production provisioning. See the portal runbook for activation/rollback and current limitations.

Not live: actual STUDIO_DB/R2/email provider/sender configuration and portal privacy/security/retention/recovery approvals are missing. No real invitation/email was sent. Stages B–D are sequenced, not completed; no binding agreement/payment/cancellation/closure/recurring/reporting workflow was activated. The previous owner-private static site is not an authenticated portal staging environment. Public deployment remains unchanged.

## Commercial conversion milestone — workstream alignment

Continue on `feature/commercial-studio-release-1`; preserve Stage A and its existing isolated owner-private review. See `docs/CUSTOMER_PORTAL.md` for the reconciled requirements matrix, exact catalog discrepancies and Planning dependencies. The consolidated v0.1 business catalog is the policy authority; implementation metadata records proposed/inferred/unresolved items without changing established prices. Accepted quote history is untouched.

Completed in this milestone: nonbinding project proposal preparation with autosave, server-side canonical pricing, manual eligibility gating, immutable explicit sharing/withdrawal, customer discussion and print preview; text-only versioned master imports and guarded, deduplicated formal-document planning. Production acceptance, permanent PDF execution, invoices/payments and later operational workflows remain pending. New schema migration is additive; no reset of sample or production records. Public pricing marks the proposed upgrade schedule explicitly.

Next authorized implementation priorities: refine scoped quote preparation against approved Planning content, introduce actual approved-template mappings and permanent rendering after approval, then acceptance/invoice architecture. Do not let future payments or recurring operations block existing nonbinding review. Do not treat the presence of six reconstructed legal drafts as approval for binding use.

## Owner review refinement — guided administration

The owner identified unclear invitation/test history, a long technical checklist, raw questionnaire JSON, empty file-review controls and unclear proposal purpose. The existing owner workspace now separates Overview, Requirements, Files, Proposal and Setup checks, with state-based next-action guidance. Proposal preparation has five steps and an owner-only customer-safe draft preview before explicit sharing. Setup checks retain existing D1 keys and manual authorization; no financial/legal state is automatically approved. Technical template setup is secondary. See docs/CUSTOMER_PORTAL.md for behavior and remaining automation limits. This is a private-review usability update, not public commercial activation.

## Owner-approved local business expansion

The Spokane Local Business Program is the parent of the creative and small-business marketing identities. This supersedes all prior creative-only local eligibility restrictions; it is one program, one runtime catalog and one manual qualification workflow. Monetary amounts and recurring-service prices are unchanged. All fixed service IDs, the legacy `localCreativeCents` price field and historical records remain compatible; the field name no longer defines eligibility. Professional and Expanded website display names follow the owner's updated labels while their existing package scope and IDs remain stable.

Implemented: three distinct audience landing pages, parent/program links and metadata, new industry recommendation entries/service pages, provisional estimates for all categories, owner-confirmed independent-business/location approval, category-independent business qualification for new proposal drafts, inquiry segmentation/allowlisted attribution and shared directory views. The broader network and creative view use the same business/project records, with independent publication channel permissions. Only the specifically authorized Heartbreaker listing is in either view. Its creative profile URL remains available with a canonical general profile; index pages have distinct content. No new customer, project, endorsement or statistic was invented.

Legacy creative eligibility input is accepted for qualifying existing creative integrations; the new owner interface sends independent-business confirmation. Historical accepted/preliminary/shared quote amounts are never recalculated. Draft pricing is refreshed only on owner save and must be reviewed before sharing if the catalog revision changed. Nonlocal customers use standard pricing. Local estimates remain requested/unconfirmed until manual approval; no geographic radius/ZIP rule or automatic approval has been introduced. Tattoo professionals remain excluded from proactive outreach, independently of public service availability.

Legal template family IDs and existing creative terms URL are preserved. Program terms now have a parent route and one registry entry with the old route as an alias; both remain unapproved/nonindexable. No binding legal content was authored or approved. Planning must revise the authoritative catalog/program terms, portfolio/network master references and any creative-only legal passages; the source catalog-governance amendment records this owner-approved override rather than silently presenting the old Drive v0.1 as current. Exact geographic eligibility boundary still needs owner confirmation. No new discounts, recurring prices, live payments, outreach, production publication or automatic marketing enrollment.

Inquiry attribution is optional and backward-compatible: only audience and five allowlisted UTM keys, bounded to160 characters, are included on intentional form submission. Audience choice does not create another pricing resolver or infer local eligibility. No advertising tracker/cookie was introduced. Public/private record allowlists and existing portal/readiness gates remain intact. Source privacy inventory describes actual changes.

## Parent-program and inquiry usability review

Owner feedback clarified that audience identities must not appear to be three competing programs. The parent hero no longer lists three program-name links. It introduces one program; contextual “Creative work” and “Everyday business” links lead to audience examples. Child pages retain their established routes/names and one parent breadcrumb. The “two ways to explore” heading is removed.

Public calculator and inquiry selects now progressively enhance to a branded dark/pink dialog with keyboard arrows, Home/End, type-ahead, Escape, focus return and native fallback without JavaScript. Native form values, change events, validation and pricing remain authoritative. No new dependency or processor was introduced. Checkboxes remain real controls with grouped labels and a visible focus treatment.

An ordinary inquiry ignores tab-stored calculator data. Only the calculator's explicit transfer action adds an estimate marker and allows the existing single-use, expiring session-storage handoff to be consumed. The estimate explanation and unchecked opt-in share one container, hidden when there is no deliberate transfer. Changing the project/package/profession removes the mismatched attachment. Discard/reset stays with the calculator; no discard control is shown in the inquiry. No estimate is submitted without explicit selection consent. Vendor implementation copy was removed from the main form; security behavior and detailed privacy/provider disclosures are preserved.

Contact direction: projects@velvetandpixel.com for new work and support@velvetandpixel.com for existing customers were recommended as aliases that may route to the same inbox. The owner confirmed they are NOT set up and must remain proposals. Existing working Gmail contacts remain active. No mailbox, DNS, delivery, sender identity, legal contact or app-specific support address was changed, and no verification email was sent. Separate program-specific addresses are not required for the two audience identities.
