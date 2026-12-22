# PRIVACY_DATA_INVENTORY

Review: 2026-12-22. Technical inventory, not an approved legal policy or a claim of regulatory compliance.

Velvet & Pixel central public website and commercial review; application-specific practices/policies remain separate.

## Publication and source boundary

Published baseline: `0e90b7c2e7579c1f38ccbbb14f2f6ac3f932bfa6`. The wider commercial frontend and operational workflows remain in review. A scoped Cloudflare inquiry backend and Access-protected Studio HQ are deployed with public collection and invitations disabled; the public inquiry remains email-first. Actual authenticated database operations and inbox receipt remain unverified. No current general website/program policy text is approved in the source registry. Existing application privacy/terms pages remain authoritative and unchanged.

The inventory distinguishes source-proven behavior from provider configuration that is UNVERIFIED. No unspecified retention, backup window, consent exemption or legal compliance is assumed. Browser QA and anonymous public snapshots support observations; they cannot prove account-level log settings or all provider internals.

## Information needed to finalize the website privacy policy

- Approved website/privacy/program-terms wording, actual version/effective date and owner/legal publication approval.
- Actual infrastructure/Access/Turnstile/email-provider configuration, processor terms, logs/cookies, residency and retention.
- Category-specific inquiry/customer/note/eligibility/approval retention, correction/export/erasure and legal-hold procedures, including append-only history and backups.
- Designated privacy contact and any required legal mailing contact; mailbox delegation/retention and service-related reply handling.
- Applicable audience/jurisdictions, lawful purposes/bases, rights and any required consent controls based on actual enabled technologies.
- Portal Stage A source requires separate authentication/email/private-storage/recovery/retention approval before activation. Later hosted data, payments and signing remain separately gated; the proposed 30-day retrieval window is not a blanket deletion policy.

## Public website infrastructure and request logs

**Status:** Published57-page static site and scoped disabled Cloudflare inquiry backend; broader commercial frontend/operations remain private review

**Information:** Network/request metadata needed to serve requests, potentially IP address, user agent, requested URL, timestamps, referrer and edge security events. Actual retained provider fields are unverified.

**Collection method:** HTTPS requests for static HTML, locally hosted fonts, artwork and scripts.

**Purpose:** Deliver and secure the website.

**Browser/server processing:** Browser rendering; Cloudflare/GitHub infrastructure handles requests. No application visit-event database is implemented.

**Storage location:** GitHub Pages static deployment behind the existing Cloudflare domain; provider request/security logs are separate from source and customer D1.

**Third parties:** GitHub Pages and Cloudflare; provider subprocessor/residency details need review.

**Administrative access:** Owner/provider account access; exact infrastructure roles and log privileges require account review.

**Retention:** Provider-controlled logs, recovery and retention settings have not been independently verified. No fixed period is asserted.

**Backups:** No project-managed backup job is defined in source. Actual provider snapshots/recovery windows and deletion from backups require account-level verification.

**Access, export and deletion:** No application log-export/deletion API. Provider-account and privacy-request procedures must be established.

**User controls:** Normal browser controls; external links are visitor initiated.

**Security:** HTTPS; existing domain and deployment controls; public assets contain approved public data only.

**Unresolved requirements:** Confirm actual logging, retention, residency, account roles, recovery and provider privacy terms before final policy.

**Source evidence:** astro.config.mjs; .github/workflows/pages.yml; docs/CUSTOM_DOMAIN.md; live-audit.json


## Direct studio contact and application/development support

**Status:** Published mailto links; no separate web support/contact submission form

**Information:** Whatever the visitor chooses to email, sender address and ordinary email/provider metadata; attachments only if voluntarily sent.

**Collection method:** Visitor chooses a mailto link or contacts the existing mailbox directly.

**Purpose:** Respond to support, privacy and project questions. No unrelated marketing enrollment.

**Browser/server processing:** Visitor mail app/email providers and operator mailbox, not a website form database.

**Storage location:** Existing general studio Gmail mailbox; projects@velvetandpixel.com and support@velvetandpixel.com are owner-confirmed created role addresses. Exact alias forwarding destinations, mailbox access, provider retention and receipt remain account-level verification items. Website does not archive email.

**Third parties:** Google/Gmail for the existing general mailbox; domain routing and role-address recipient providers require account confirmation; visitor email provider.

**Administrative access:** Authorized studio mailbox access; actual delegation/retention rules require confirmation.

**Retention:** No fixed mailbox retention or guaranteed response deadline is configured or promised.

**Backups:** Provider-controlled logs, recovery and retention settings have not been independently verified. No fixed period is asserted.

**Access, export and deletion:** Mailbox-native export/deletion and manual privacy requests; provider/recipient copies are separate. No website self-service mail deletion.

**User controls:** Choose whether and what to email; avoid credentials, government IDs, medical/customer records and card data.

**Security:** No password/card fields or attachments upload on the website; mailbox security is provider managed.

**Unresolved requirements:** Confirm designated privacy contact, any legal mailing contact, mailbox access/delegation, retention and request handling. Deliverability is not tested by sending.

**Source evidence:** src/pages/support.astro; src/pages/development-support.astro; existing mailto links; connected VP account identity


## Structured commercial project inquiry

**Status:** Backend deployed with public collection disabled; live config returns enabledfalse and inquiry POST503; public inquiry remains email-first

**Information:** Name, optional business/phone/website, email, profession, city/region, service, project description, optional objectives/functionality/budget/timeline/interests, eligibility request, privacy acknowledgment/version; calculator selections only after explicit attachment choice. Optional campaign attribution (allowlisted utm_source/medium/campaign/content/term) and local-program audience are included only when the visitor intentionally submits an inquiry. No automatic marketing enrollment or new tracking cookies.

**Collection method:** Intentional JSON POST after acknowledgment and spam check. No customer record from merely browsing or calculating.

**Purpose:** Evaluate scope, reply about the inquiry and prepare preliminary estimates.

**Browser/server processing:** Form values stay in browser memory before submission; server validates, recalculates and durably stores accepted data. In-flight fields are locked; network failure retains input and the original request ID for safe replay. Same ID with different content is rejected and simultaneous duplicates resolve to one stored record/outbox.

**Storage location:** Proposed isolated Cloudflare STUDIO_DB: studio_customers, studio_inquiries and preliminary quote records. No production D1 provisioned in current source configuration.

**Third parties:** Cloudflare Worker/D1/Turnstile; optional Cloudflare Email Service or existing approved adapter receives references only, separately inventoried.

**Administrative access:** Owner-only studio desk and D1 account access, not a public customer account.

**Retention:** No automatic inquiry/customer/note/quote expiry is implemented. Category-specific schedule is pending.

**Backups:** No project-managed backup job is defined in source. Actual provider snapshots/recovery windows and deletion from backups require account-level verification.

**Access, export and deletion:** Owner can read individual inquiry JSON and limited lists through protected APIs; full operational export/rectification/erasure procedures are not implemented. Manual database procedure requires approval.

**User controls:** Optional fields, explicit selection opt-in, calculator clear/reset, no data submission until deliberate action, direct projects@ email alternative and stored-reference confirmation. No inquiry-side calculator discard control.

**Security:** Same-origin JSON, body/field caps, validation, prepared SQL, rate limits, Turnstile, idempotency, durable acceptance, no-store private responses, existing Access authorization.

**Unresolved requirements:** Approve policy text/version, purposes/legal basis, processors, retention and tested export/deletion/backups procedure before activation. Form wording cannot establish regulatory compliance.

**Source evidence:** commercial/worker.mjs; commercial/lib/inquiry.mjs; commercial/migrations/0001_studio.sql; src/scripts/project-inquiry.ts


## Pricing, savings, hosting and ownership calculators

**Status:** Implemented in private commercial review

**Information:** Package/profession/eligibility selections, compatible upgrades, optional service choices, hypothetical costs and duration. No name/email requested in these tools.

**Collection method:** Visitor manipulates local controls.

**Purpose:** Show preliminary nonbinding estimates, potential local savings and cost comparisons.

**Browser/server processing:** Browser-side pure pricing functions; no calculator API, telemetry event or lead creation.

**Storage location:** DOM/JavaScript memory; optional transfer is separately inventoried.

**Third parties:** None introduced by this feature.

**Administrative access:** No owner access to unsubmitted local calculations.

**Retention:** Until page reset/navigation/browser cleanup; browser behavior may preserve form state.

**Backups:** No studio backup of local calculation state.

**Access, export and deletion:** Clear/reset controls; no server record exists to export/delete.

**User controls:** Calculate freely, clear values, choose whether to carry selections to an inquiry.

**Security:** Integer-cent arithmetic, validated compatibility, included-feature nonduplication, explicit nonbinding/tax-exclusive labels.

**Unresolved requirements:** Final policy must distinguish browser processing from any explicitly submitted selection. Browser/OS autofill is outside application control.

**Source evidence:** commercial/lib/pricing.mjs; src/scripts/commercial-tools.ts; src/components/commercial/Tools.astro


## Project recommendation wizard

**Status:** Implemented in private commercial review

**Information:** Selected goal/profession, optional approximate budget and device-specific needs; no identity.

**Collection method:** Local form controls.

**Purpose:** Suggest a scoped starting solution, preferring web where suitable.

**Browser/server processing:** Browser-side deterministic rules; no AI/provider request.

**Storage location:** Browser memory only.

**Third parties:** None introduced by this feature.

**Administrative access:** No studio access unless visitor separately includes information in an inquiry.

**Retention:** Local page state only; no server retention.

**Backups:** No studio backups.

**Access, export and deletion:** Reset values or leave the page.

**User controls:** Optional budget, clear/reset, no lead generated.

**Security:** Escaped DOM text, no eval or external AI runtime.

**Unresolved requirements:** No special tracking consent system is introduced for this local computation; applicable disclosure review remains with policy owner.

**Source evidence:** commercial/lib/pricing.mjs#recommend; src/scripts/commercial-tools.ts


## Optional calculator-to-inquiry handoff

**Status:** Implemented in review; explicit transfer and attachment choices

**Information:** Nonidentifying estimator selections, version and save timestamp. No contact/project free text stored by this feature.

**Collection method:** Only the Bring these selections action writes vp-project-selection to sessionStorage.

**Purpose:** Carry the visitor’s chosen estimate into a draft inquiry without a server lead.

**Browser/server processing:** Browser-side; consumed and removed only when an inquiry is reached with the explicit estimate-transfer marker. Ordinary inquiries ignore stale tab selections. It is transmitted only after separate include-selection opt-in and intentional submission.

**Storage location:** Current origin/tab sessionStorage plus transient inquiry-page memory.

**Third parties:** None introduced by this feature.

**Administrative access:** No server access before intentional submission.

**Retention:** 30-minute freshness limit checked on access; consumed/cleared explicitly. This is not a guaranteed physical purge while an inactive/restored browser session persists.

**Backups:** No studio backup; browser session restoration is browser controlled.

**Access, export and deletion:** Clear calculator selections at the calculator, change inquiry choices to remove an incompatible transferred attachment, or use browser storage controls.

**User controls:** Transfer is optional and explicitly marked in the navigation URL; the attachment checkbox starts unchecked and is grouped with its explanation. The entire section is hidden without a deliberate transfer. Expired/malformed values are discarded.

**Security:** Storage payload is validated with the same estimator; no personal form data or bearer tokens stored.

**Unresolved requirements:** Do not describe this 30-minute local freshness limit as the proposed 30-day hosted-data retrieval period.

**Source evidence:** commercial/lib/selection-storage.mjs; src/scripts/project-inquiry.ts


## Spokane Local Business Program verification

**Status:** Implemented/tested private architecture; not live

**Information:** Private applicant/business/quote association, category, qualifying location, status, method/date, author/approval and optional internal notes.

**Collection method:** Explicit owner review through protected administration; public calculator request is not approval.

**Purpose:** Assess independent small-business and Spokane-area eligibility through manual owner review; professional category is segmentation rather than a creative-only restriction.

**Browser/server processing:** Server-side private D1 records; append-only review history.

**Storage location:** studio_eligibility_reviews; associations to private businesses/customers/preliminary quotes.

**Third parties:** Cloudflare D1 when provisioned.

**Administrative access:** Existing signed Cloudflare Access owner allowlist; server verifies issuer, audience, signature, expiry and owner identity. No Heartbreaker staff/customer role or competitive-use integration.

**Retention:** No expiry is implemented. A lawful category-specific retention/rectification process remains unresolved.

**Backups:** No project-managed backup job is defined in source. Actual provider snapshots/recovery windows and deletion from backups require account-level verification.

**Access, export and deletion:** Review/history visible to owner. SQL triggers block routine UPDATE/DELETE; a controlled privacy redaction/erasure process must be designed/tested before any erasure promise or live collection.

**User controls:** Request review without automatically granting a discount or public listing. Questions/requests via studio contact. Creative and small-business audience pages use one program, one price catalog and one qualification workflow. Requesting local pricing does not approve it.

**Security:** Owner auth, prepared SQL, explicit verification, business/quote association checks, private export excludes these fields.

**Unresolved requirements:** Approve evidence minimization, retention, review correction and lawful erasure/holds; do not request government ID through ordinary forms. Exact geography remains pending/manual.

**Source evidence:** commercial/lib/administration.mjs; commercial/migrations/0002_business_publication.sql


## Private business/customer/project records and notes

**Status:** Implemented/tested, awaiting D1 activation

**Information:** Legal name/customer association, contact data, draft project descriptions, versions, internal notes, preliminary estimates and approval metadata as entered by owner.

**Collection method:** Accepted inquiry or deliberate authenticated administration, not a calculator visit.

**Purpose:** Operate the commissioned development relationship.

**Browser/server processing:** Server-side private storage; only approved public snapshot fields may be exported.

**Storage location:** Isolated STUDIO_DB, separate from marketing CampaignState and Heartbreaker systems.

**Third parties:** Cloudflare D1 when provisioned.

**Administrative access:** Existing signed Cloudflare Access owner allowlist; server verifies issuer, audience, signature, expiry and owner identity. No Heartbreaker staff/customer role or competitive-use integration.

**Retention:** No blanket retention period is configured. A historical estimate is not recalculated when pricing/eligibility later changes.

**Backups:** No project-managed backup job is defined in source. Actual provider snapshots/recovery windows and deletion from backups require account-level verification.

**Access, export and deletion:** Protected detail/history APIs and reviewed source exports exist; no complete customer self-service access/export/deletion flow. Private legal names/notes are excluded from public exports.

**User controls:** Contact studio for access/correction/deletion; procedure and legally required preservation must be approved before live promises.

**Security:** Owner authorization, optimistic versions, automatic record history, no private fields in public projections.

**Unresolved requirements:** Finalize retention/holds, data-request identity verification without collecting unnecessary IDs, and history redaction/deletion.

**Source evidence:** commercial/lib/administration.mjs; commercial/admin-ui.mjs; D1 migrations


## Public Local Business Network, creative directory view and portfolio

**Status:** Published: authorized Heartbreaker entry only

**Information:** Authorized public business name/logo, city/region, public description, website/social links, authentic screenshots and verified deliverables; affiliation disclosure.

**Collection method:** Explicit approved snapshot publication through source review and deployment.

**Purpose:** Promote supported businesses and demonstrate real development work. One shared business/project record may appear in authorized general and creative-focused views. Each channel requires permission; no second business record is created.

**Browser/server processing:** Static rendering; visitor search/filtering is local when enough entries exist.

**Storage location:** Public source snapshot/Git history, static GitHub Pages/CDN assets and browser caches.

**Third parties:** GitHub/Cloudflare; linked social/booking sites receive data only after visitor follows their links.

**Administrative access:** Owner curates publication; public visitors can access only allowed public fields.

**Retention:** Until reviewed withdrawal/archive and next deployment; Git/CDN/browser copies and third-party copies may persist. No guaranteed global erasure.

**Backups:** Public source/history and deployment artifacts are copies; provider/cache history must be considered.

**Access, export and deletion:** Owner can update/archive approved source and deploy; history/caches require a separate removal assessment.

**User controls:** Publication permissions are separate from eligibility. Heartbreaker authorization remains in effect.

**Security:** Allowlisted projections, channel/material checks, suppression of drafts/confidential/white-label content, no private record API for visitors.

**Unresolved requirements:** Review future customer permission exceptions and withdrawal handling; do not assume an unapproved standard agreement grants rights.

**Source evidence:** src/data/community/public-records.json; commercial/lib/community.mjs; docs/CREATIVE_NETWORK.md


## Portfolio and Network permission/review controls

**Status:** Implemented/tested private controls; public deployment stays manual

**Information:** Permission arrangement, channels/materials, dated owner authorization, separate testimonial/case-study flags, review state/history and release evidence.

**Collection method:** Owner-only edit/review/export workflow.

**Purpose:** Prevent accidental disclosure and preserve authorization evidence.

**Browser/server processing:** Private server review; public export strips private author, exceptions and contract/authorization references.

**Storage location:** D1 business/project profiles and record history; sanitized public snapshot only after deployment.

**Third parties:** Cloudflare D1; approved public Git/Pages copies as above.

**Administrative access:** Existing signed Cloudflare Access owner allowlist; server verifies issuer, audience, signature, expiry and owner identity. No Heartbreaker staff/customer role or competitive-use integration.

**Retention:** No automatic deletion of private approval/history records is implemented.

**Backups:** No project-managed backup job is defined in source. Actual provider snapshots/recovery windows and deletion from backups require account-level verification.

**Access, export and deletion:** Owner history/detail access; legal retention and redaction procedure pending.

**User controls:** Editing public content resets to draft. Completion and eligibility never publish.

**Security:** Explicit authorization, optimistic conflicts, public allowlist, no automatic publication, no testimonial/nonpublic case-study text fields in public output.

**Unresolved requirements:** Define lawful retention for permission evidence and exceptions without placing private agreements in public Git.

**Source evidence:** commercial/lib/administration.mjs; commercial/lib/community.mjs


## Cloudflare Turnstile spam prevention

**Status:** Implemented, disabled until infrastructure/privacy approval and visitor action

**Information:** Turnstile token plus provider browser/network/device challenge processing. Project code does not send inquiry text/contact fields to siteverify; raw IP is passed to verification.

**Collection method:** SDK loads only after visitor clicks Enable secure online submission. Server verifies token, hostname and action.

**Purpose:** Prevent automated submissions.

**Browser/server processing:** Cloudflare SDK/provider processing and server-to-provider verification.

**Storage location:** Token is transient in browser/request; not stored in inquiry payload. Provider processing/retention is separate.

**Third parties:** Cloudflare Turnstile.

**Administrative access:** Studio sees verdict, not challenge internals; provider privileges/telemetry require assessment.

**Retention:** No application token retention; provider retention is unverified.

**Backups:** Provider-controlled logs, recovery and retention settings have not been independently verified. No fixed period is asserted.

**Access, export and deletion:** No app API exports/deletes provider telemetry; provider procedure must be documented.

**User controls:** Choose when to load spam protection; direct email remains available.

**Security:** Server secret only, bounded verification timeout, hostname/action verification, duplicate-request protection.

**Unresolved requirements:** Review current Turnstile data practices, terms, consent/legal basis, residency and retention before enabling; do not claim no diagnostics/fingerprinting merely because no advertising tracker exists.

**Source evidence:** src/scripts/project-inquiry.ts; commercial/worker.mjs


## Submission rate limiting and application logging

**Status:** Implemented, not active on production inquiry endpoint

**Information:** Keyed digest of edge-provided IP and hourly slot, counter and expiry; raw IP is used transiently, not stored in the rate table.

**Collection method:** Validated submission attempts.

**Purpose:** Limit abusive traffic without a raw-IP customer table.

**Browser/server processing:** Worker-side HMAC/counter processing; edge/provider logs are separate.

**Storage location:** studio_rate_limits. No customer payload is logged by application code.

**Third parties:** Cloudflare.

**Administrative access:** Existing signed Cloudflare Access owner allowlist; server verifies issuer, audience, signature, expiry and owner identity. No Heartbreaker staff/customer role or competitive-use integration.

**Retention:** Logical expiry about one hour; stale rows are removed on subsequent requests, not by a guaranteed timed purge. Provider logs have independent unverified retention.

**Backups:** No project-managed backup job is defined in source. Actual provider snapshots/recovery windows and deletion from backups require account-level verification.

**Access, export and deletion:** No public access; owner-controlled maintenance procedure after approved retention review.

**User controls:** No special visitor control beyond opting not to submit and direct email alternative.

**Security:** Private rate secret, prepared SQL, bounded attempts; source observability disabled, not proof provider logs are absent.

**Unresolved requirements:** Verify deployed log settings and rate-data physical cleanup/backups; do not promise one-hour provider-wide deletion.

**Source evidence:** commercial/worker.mjs#rate; admin/marketing/wrangler.jsonc


## Analytics, cookies and browser storage

**Status:** No public analytics/advertising integration found in source or sampled live HTML

**Information:** No app-defined visit analytics events, ad identifiers or fingerprinting code. Essential infrastructure/security may process request metadata; SDK/auth cookies are separate entries.

**Collection method:** Public source/live script and header inventory; locally hosted fonts; videos are outbound links, not embedded players.

**Purpose:** Public content delivery; no advertising audience creation.

**Browser/server processing:** Local calculators and browser rendering.

**Storage location:** Ordinary browser caches; optional session selection key only. No public localStorage, application-set cookies, service worker or third-party embedded player found.

**Third parties:** No active analytics vendor detected. Cloudflare/GitHub delivery remains applicable.

**Administrative access:** Owner can inspect infrastructure settings; no analytics account is introduced.

**Retention:** No analytics dataset managed by this app. Browser/provider data follow independent settings.

**Backups:** Browser/provider-controlled caches; no extra application analytics backup.

**Access, export and deletion:** Browser controls/clear calculator values; policy review before any later analytics integration.

**User controls:** No decorative cookie banner is installed. Essential auth/spam controls are described separately.

**Security:** No advertising tags, tracking pixels, session-replay SDK or public sendBeacon; preflight check records script/form/cookie findings.

**Unresolved requirements:** Account-level Cloudflare analytics/security features and actual cookie lifetimes need verification. Consent requirements depend on actual deployed technologies/jurisdictions.

**Source evidence:** source search; src/components/AppVideo.astro; live-audit.json; browser egress tests


## Internal new-inquiry notification adapter

**Status:** Reviewed-source implementation; production not activated. Optional Cloudflare Email Service binding and legacy reference-only adapter; no actual provider delivery verified.

**Information:** Inquiry/outbox reference and private Studio HQ link; native sender/recipient mailbox identifiers and provider acceptance ID/failure code. Visitor names, email addresses and project descriptions are not included in internal notification content.

**Collection method:** Durable acceptance creates an outbox row; one event-driven attempt and owner-triggered bounded retries.

**Purpose:** Alert the studio about an accepted inquiry, not subscribe or market to the visitor.

**Browser/server processing:** Worker performs an event-driven send after atomic inquiry/outbox persistence. Native structured send uses the existing Cloudflare account when explicitly configured; the previous approved adapter path remains supported. A lease/attempt fence prevents late results overwriting newer evidence. Unknown acceptance requires explicit owner acknowledgment before a possibly duplicate retry.

**Storage location:** Existing dedicated D1 studio_outbox adds provider_message_id and failure_code through additive migration0005. Actual native delivery also involves Cloudflare Email Service and the configured destination mailbox; no marketing storage or ChatGPT runtime.

**Third parties:** Cloudflare Email Service only if configured/verified; recipient mailbox/routing providers require account-level assessment. Existing custom adapter provider remains configuration-dependent.

**Administrative access:** Existing signed Cloudflare Access owner allowlist; server verifies issuer, audience, signature, expiry and owner identity. No Heartbreaker staff/customer role or competitive-use integration.

**Retention:** Outbox has no automatic expiry; provider/recipient retention is not yet established.

**Backups:** No project-managed backup job is defined in source. Actual provider snapshots/recovery windows and deletion from backups require account-level verification.

**Access, export and deletion:** Owner can inspect/retry delivery state; no end-to-end provider export/erasure implemented.

**User controls:** Owner can see saved inquiries and notification states, inspect provider evidence and retry up to three attempts. Unknown acceptance requires an explicit possible-duplicate acknowledgment. No customer email/invitation or marketing subscription is sent.

**Security:** Fixed projects@velvetandpixel.com recipient, verified-domain sender requirement, private references only, owner-authorized retries, no raw provider error messages stored. Service acceptance is distinguished from inbox delivery.

**Unresolved requirements:** Cloudflare domain onboarding, recipient verification/free-plan eligibility, credentials/bindings and actual mailbox receipt; approved privacy/processor/retention/export/deletion/backup/contact reviews. No billable upgrade or guaranteed deliverability assumed.

**Source evidence:** commercial/worker.mjs#deliverNotification; commercial/DEPLOYMENT.md


## Owner administrative authentication

**Status:** Existing marketing Access protection; commercial admin source not deployed

**Information:** Provider identity/subject/email and signed authentication claims; author identity in private changes/history. No local account password database.

**Collection method:** Cloudflare Access assertion on private requests.

**Purpose:** Restrict administration to the designated owner.

**Browser/server processing:** Cloudflare Access/identity provider plus Worker verification.

**Storage location:** Provider session/auth logs; transient JWT processing; private record author fields.

**Third parties:** Cloudflare Access and configured identity provider (selection/session settings not independently inspected).

**Administrative access:** Exactly one configured owner; provider account roles require review.

**Retention:** JWT expiry is enforced. Actual cookie/session and authentication-log retention remain provider configuration, unverified.

**Backups:** Provider-controlled logs, recovery and retention settings have not been independently verified. No fixed period is asserted.

**Access, export and deletion:** Provider session/account controls; no public account export/deletion screen.

**User controls:** Sign out/use provider controls; never send passwords or tokens through support forms.

**Security:** Signed issuer/audience/expiry/owner verification, same-origin mutation check, no-store, private CSP and secrets server-side.

**Unresolved requirements:** Confirm identity provider, MFA/session rules, cookie names/lifetimes, delegates, logs and access recovery. No regulatory certification claimed.

**Source evidence:** admin/marketing/src/auth.mjs; commercial/worker.mjs; existing protected route


## Existing private campaign/export tool

**Status:** Existing private production tool; export contract unchanged

**Information:** Owner campaign settings, signature/contact values, folder/file identifiers, template copy and short-lived Drive replacement plans. Not a contact/prospect list store in this repo.

**Collection method:** Owner chooses settings, preview/download or approved Drive export.

**Purpose:** Prepare the established three-file campaign package, not send or activate a campaign.

**Browser/server processing:** Private Worker/Durable Object; preview may load approved media.

**Storage location:** CampaignState settings/last-save metadata; authorized Google Drive files; browser downloads.

**Third parties:** Cloudflare Durable Objects, Google OAuth/Drive when configured.

**Administrative access:** Existing owner Access only; independent from new D1/customer records.

**Retention:** Settings/last-save state have no automatic expiry. Plans expire after five minutes and are purged by the existing alarm. Drive revision/history retention is provider controlled.

**Backups:** Durable Object/Drive recovery is provider controlled; not audited by this website task.

**Access, export and deletion:** Existing download/Drive workflow and owner source controls; full retention/deletion procedure not changed.

**User controls:** Owner review/conditional replacement; no campaign sending endpoint introduced.

**Security:** Secrets server-side; source requires full Drive scope for complete folder visibility; conflict/duplicate checks and one-time plan approval remain intact.

**Unresolved requirements:** Review existing broad OAuth permission/Drive sharing, retention and token revocation operationally; do not weaken working export checks or imply all data is only browser-local.

**Source evidence:** admin/marketing/src/worker.mjs; drive.mjs; ui.js; existing security tests


## Website legal policy versions and acknowledgments

**Status:** Prepared; no general website/program policy content approved or published by this work

**Information:** Approved policy version/effective date/review metadata; submitted inquiry stores the policy/notice version and affirmative contact acknowledgment, not a signed commercial agreement.

**Collection method:** Reviewed source publication; intentional acknowledgment with inquiry.

**Purpose:** Describe actual practices and identify the notice shown for a submission.

**Browser/server processing:** Static approved content; version validation at server acceptance.

**Storage location:** Source-controlled legal registry plus accepted inquiry payload when active.

**Third parties:** GitHub/Cloudflare for published content; private D1 for acknowledgment.

**Administrative access:** Owner publishes only approved content; no legal-template signing UI.

**Retention:** Policy Git history persists; acknowledgment retention follows unresolved inquiry schedule, not a global 30-day timer.

**Backups:** Git/hosting/private database copies as applicable.

**Access, export and deletion:** Version history retained in source; personal acknowledgment access/deletion depends on approved data procedure.

**User controls:** Read website and application-specific policies separately; no draft is labeled an effective approved policy.

**Security:** Unapproved/undated/future-effective legal content cannot satisfy the launch gate; app policy URLs remain unchanged.

**Unresolved requirements:** Obtain separately prepared final wording, actual effective/version approval and retention/legal-basis decisions; no framework compliance claim.

**Source evidence:** src/data/legal/policies.json; commercial/lib/legal.mjs; governance.mjs; inquiry notice


## Customer invitations, sessions and private onboarding

**Status:** Stage A source and isolated fixtures implemented; production disabled, D1/R2/email/provider/privacy reviews pending

**Information:** Existing customer email/name/business association; project memberships; hashed invitation and session tokens; issue/expiry/revocation/last-seen times; questionnaire business/project/visual/content/technology/budget/location answers; submission/review versions; customer-visible revision messages and private owner notes; asset original filenames, categories, digests, sizes, media types and private object keys; checklist evidence/history and meaningful activity dates. Never passwords, recovery codes, payment-card data or regulated customer records.

**Collection method:** Explicit owner invitation; customer-initiated sign-in POST, questionnaire edits/autosaves/submission and private upload; owner checklist and inspection/review actions.

**Purpose:** Authorized project onboarding and secure customer-specific access; no marketing enrollment or Heartbreaker reuse.

**Browser/server processing:** Browser conditional questionnaire and temporary in-memory answers; server authorization/validation, hashed token verification, D1 storage, private R2 upload quarantine. Autosave is server-side, not localStorage.

**Storage location:** Proposed existing STUDIO_DB plus private STUDIO_PRIVATE_ASSETS R2 binding, neither provisioned/verified here. HttpOnly host-only secure customer session cookie; no JS token storage.

**Third parties:** Cloudflare D1/R2/Workers; transactional provider not selected or approved. Existing refs-only inquiry notifier and Gmail campaign tooling are not authorized for sign-in payloads.

**Administrative access:** Existing single-owner signed Cloudflare Access verifier; customer-specific active project memberships checked on each action/download. Internal notes/checklist evidence excluded from customer payloads.

**Retention:** Invitation24h/sign-in15min usability; session7-day absolute/8-hour idle. These are access-expiry settings, not deletion periods. Category-specific data/log retention is pending approval.

**Backups:** D1/R2/transactional provider backup, recovery, retention and deletion behavior UNVERIFIED; no job or automatic purge configured.

**Access, export and deletion:** Customer can read submitted requirements and download approved private assets; owner can inspect project history. Complete identity-verified rights-request exports/redaction/deletion and legal holds remain an activation review, not a completed erasure API. Expiry/revocation does not erase records/backups.

**User controls:** Explicit continue on token link; fresh-link request; logout; save/resume and explicit submission; customer uploads are deliberate; manual owner recovery/revocation; direct studio contact. No automatic enrollment or binding agreement.

**Security:** 256-bit random single-use token digests; atomic claim/session transaction; exact-origin/custom-header mutations; rate limits with HMAC IP/email keys; Secure HttpOnly SameSite session; membership isolation; optimistic draft revisions; quarantined private uploads and attachment-only downloads. Signatures are not malware scans; no public R2 URLs.

**Unresolved requirements:** Approved provider/sender and delivery adapter, D1/R2 account provisioning, actual mailbox/browser/recovery acceptance, private storage inspection/scanning decision, retention/deletion/backup/processor reviews and effective approved policy. No live customer invitations or provider tests.

**Source evidence:** commercial/portal/; commercial/migrations/0003_customer_portal.sql; src/pages/portal.astro; src/scripts/customer-portal.ts; commercial/test/portal.mjs; docs/CUSTOMER_PORTAL.md


## Future payment processing and financial records

**Status:** Disabled architecture only

**Information:** No card or payment details collected. Future provider transaction references, invoice info and payment status only.

**Collection method:** No payment form or provider SDK currently installed.

**Purpose:** Future approved project payments and accounting.

**Browser/server processing:** Established external provider required; raw cards excluded from VP infrastructure.

**Storage location:** No payment data store/processor implemented.

**Third parties:** Unselected; must be documented before approval/activation.

**Administrative access:** Future least-privilege financial administration, separate from public business pages and Heartbreaker marketing.

**Retention:** Accounting/contract preservation needs legal/tax review; proposed hosted-data 30 days does not apply.

**Backups:** Provider and finance recovery rules must be defined.

**Access, export and deletion:** Future transaction/invoice export and lawful deletion/holds; not implemented.

**User controls:** No live payment collection or consent claims.

**Security:** Raw-card storage prohibited in blueprint; owner approval required.

**Unresolved requirements:** Provider, lawful transaction fields, tax classification, retention and security assessment remain unresolved for this later phase.

**Source evidence:** commercial/contracts/future-operations.json#paymentProcessing


## Future electronic agreements and signed documents

**Status:** Architecture only; all legal templates await approved content

**Information:** No signer signatures/acceptance records collected. Future project fields, approved exact versions, signer evidence and signed documents.

**Collection method:** No signing endpoint, binding draft package or final PDF generator currently exists.

**Purpose:** Future approved contracting and customer access to applicable agreements.

**Browser/server processing:** Architecture only.

**Storage location:** No accepted agreement or signed PDF storage implemented.

**Third parties:** Signature/storage/PDF implementation not selected.

**Administrative access:** Restricted project/customer/owner access to be designed; no confidential contract in public snapshot.

**Retention:** Signed agreement/contract retention is separate from hosting retrieval; legal requirements unresolved.

**Backups:** Signed-version backup/recovery and retention must be defined.

**Access, export and deletion:** Future customer access/export plus lawful preservation/deletion; no current self-service capability.

**User controls:** Unapproved drafts cannot bind; privacy acknowledgment is not an electronic commercial signature.

**Security:** Blueprint calls for immutable accepted versions and version-controlled approved templates.

**Unresolved requirements:** Final legal text/approval, signer verification, evidence, immutable retention and secure file handling before activation.

**Source evidence:** commercial/contracts/future-operations.json#agreements


## Future customer hosting, portability and termination

**Status:** Architecture only; no customer hosting data collected by this module

**Information:** Future supported customer data, source deliveries and hosting/account/service references.

**Collection method:** Future approved hosting arrangements, not current calculator selection.

**Purpose:** Provide customer-controlled technology and orderly service termination.

**Browser/server processing:** Architecture only.

**Storage location:** Future customer-owned infrastructure where suitable; managed storage arrangements must be scoped.

**Third parties:** Hosting/storage providers not chosen per customer.

**Administrative access:** Project/customer-specific authorization and separation required.

**Retention:** Proposed 30 calendar days is a hosted-data retrieval window after termination, subject to approved service terms/technical needs. Post-termination deletion schedule remains configurable/unset. It is not a universal retention or erasure deadline.

**Backups:** Backups have separate lifecycle/holds; exact provider recovery retention unverified.

**Access, export and deletion:** Future source handoff, supported business-data export, termination and documented deletion required.

**User controls:** Customer-owned source/data rights and cancellation terms depend on approved agreements.

**Security:** No hidden remote disabling; optional service cancellation does not by itself terminate ownership rights.

**Unresolved requirements:** Finalize scoped retrieval/deletion, legally required preservation, backup distinctions and provider responsibilities before hosting customer data.

**Source evidence:** commercial/contracts/future-operations.json#hostedDataPortability


## Owner-private website review hosting

**Status:** Published owner-private nonproduction review: original static studio Site and separate interactive sample portal

**Information:** Owner sign-in/access metadata handled by Sites; sample questionnaire answers, review/checklist notes/history and any harmless test files the owner deliberately enters/uploads. No real customer source data is imported. The owner is instructed not to use confidential or sensitive real records.

**Collection method:** Owner opens the private preview, deliberately changes sample forms or uploads test assets.

**Purpose:** Interactive visual/functional review of customer and owner workflows before production activation. No email or marketing enrollment.

**Browser/server processing:** Separate hosted preview Worker reuses actual portal handlers with a clearly labeled synthetic identity/governance adapter; source production authentication and activation gates remain unchanged. Original studio preview remains static.

**Storage location:** Verified separate Sites-provisioned D1 sample database/private R2 binding; normal HttpOnly secure sample portal session cookie. No production STUDIO_DB or customer bucket is connected.

**Third parties:** Sites/OpenAI owner-only preview access and Cloudflare Workers/D1/R2 hosting, for development review only. No transactional provider or live payments.

**Administrative access:** Confirmed owner-only Site audience; synthetic customer/owner roles are demonstrations inside that outer access boundary. No public/external audience.

**Retention:** Preview provider logs, database/object lifecycle and backup retention are unverified. No automatic reset/purge or fixed record period asserted.

**Backups:** Sample preview storage/provider recovery remains separate from future production customer backups; no backup job is introduced.

**Access, export and deletion:** Owner can read/edit sample drafts, inspect reviews, download approved sample assets and manage the private Site. Submitted snapshots remain immutable; no complete preview-wide erasure workflow is claimed.

**User controls:** Owner switches sample roles intentionally; example prefill affects only an untouched sample draft; edits persist across devices. No customer email is sent. Production does not depend on ChatGPT/Codex review hosting.

**Security:** Owner-only platform access, noindex/no-referrer/private caching, isolated sample bindings, actual session/project checks and upload quarantine; the sample adapter is not part of the production entry point.

**Unresolved requirements:** Hosted HTTPS checks verified database schema/readiness, one-use sign-in, saved-answer reload, real R2 quarantine, owner inspection and authorized download. Provider logs, backup retention and eventual cleanup remain unverified and require separate assessment. Sample sign-in/approvals are not production authorization or legal acceptance.

**Source evidence:** commercial/preview/; commercial/test/hosted-preview.mjs; /workspace/artifacts/customer-portal-review/live-verification.json; confirmed owner-only Sites deployment/access evidence


## Cloudflare email-address protection

**Status:** Observed on all five sampled live pages

**Information:** Public studio email rendering and ordinary request metadata for the decoder resource; no project/contact form payload is passed by application code.

**Collection method:** Cloudflare injects /cdn-cgi/scripts/5c5dd728/cloudflare-static/email-decode.min.js at the hosting edge.

**Purpose:** Render the public contact address while applying the hosting email-protection feature.

**Browser/server processing:** Edge HTML handling and a browser decoder resource, separate from repository-authored scripts.

**Storage location:** Public page/address and browser cache; no feature-specific application data table.

**Third parties:** Cloudflare, already an infrastructure provider.

**Administrative access:** Hosting account configuration; no business/customer access role is introduced.

**Retention:** Provider-controlled logs, recovery and retention settings have not been independently verified. No fixed period is asserted.

**Backups:** Provider-controlled logs, recovery and retention settings have not been independently verified. No fixed period is asserted.

**Access, export and deletion:** No application-level telemetry export/deletion endpoint for this provider feature.

**User controls:** Direct contact remains visitor initiated; browser script controls may affect rendering.

**Security:** Sampled live responses showed no Set-Cookie header, which is not proof that no conditional security cookie ever exists. No advertising/analytics marker was observed in those samples.

**Unresolved requirements:** Verify actual edge settings, provider telemetry and retention before final disclosure; source-only scanning would have missed this active script.

**Source evidence:** /workspace/artifacts/privacy-review/live-audit.json; anonymous public HTML snapshots


## Versioned proposals, customer discussion and template preparation

**Status:** Implemented in review source and isolated sample preview only; production conversion not activated

**Information:** Project scope, selected services, server-calculated preliminary prices, manually reviewed eligibility reference (owner-only), internal notes, customer discussion responses, actor IDs/timestamps; imported structured master text/version/hash and blocked document intents. No payment-card data or signature acceptance.

**Collection method:** Intentional owner draft editing/autosave, explicit share/withdraw and customer discussion submission through existing authenticated portal APIs. Planning-master JSON import is explicit owner action.

**Purpose:** Prepare scoped nonbinding proposals, preserve pricing and review history, validate future approved-template integration.

**Browser/server processing:** Server-side validation/pricing and project authorization; browser form state in memory. Existing client calculators remain browser-local until intentionally associated with an inquiry or project.

**Storage location:** Private studio D1 tables in migration 0004. Customer projections exclude draft-only notes, eligibility evidence and selection inputs. Draft print HTML generated on demand; no permanent PDF/object storage writes. Private review uses existing isolated sample D1/R2.

**Third parties:** Existing Cloudflare deployment/database infrastructure; owner-private Sites review boundary for synthetic sample only. No new email, payment or document provider. Google Drive masters are source references, not runtime data dependencies.

**Administrative access:** Existing single-owner Cloudflare Access authorization; existing customer session plus active project membership checked on every customer request.

**Retention:** No approved fixed retention period. Shared versions/catalog snapshots/template versions are immutable through ordinary workflows; require an authorized retention/export/deletion procedure before production activation.

**Backups:** No new backup job. Actual provider backup/recovery behavior remains subject to infrastructure review; immutable history is not a backup.

**Access, export and deletion:** Authorized print-friendly nonbinding records; no general customer-data export/deletion workflow yet. Drafts editable with optimistic concurrency. Withdrawn shared versions retained privately. Dedicated reviewed retention tooling still required.

**User controls:** Explicit sharing separate from autosave; customer questions/request-changes/ready-to-discuss actions are nonbinding. No automatic marketing enrollment, work authorization, electronic acceptance, charges or emails. Owner guidance now separates drafts from submitted reviews and hides file approval when no file is pending. A customer-safe owner-only draft print preview does not share, send or create a permanent artifact.

**Security:** Existing same-origin/CSRF, bounded JSON and owner/session guards; server-side catalog/eligibility calculation, immutable snapshots, conditional revision writes, escaped text-only stationery with restrictive CSP, idempotent responses and blocked/deduplicated final-artifact plans.

**Unresolved requirements:** Approved legal masters, actual production retention/export/deletion and processor assessment; final quote/tax/acceptance review. No real customer information should be entered into the sample preview.

**Source evidence:** commercial/conversion/*; commercial/migrations/0004_commercial_conversion.sql; commercial/test/conversion.mjs; src/scripts/customer-portal.ts; owner usability pass: commercial/portal/owner-guide.mjs and owner-only proposal-preview


## Illustrative design concepts gallery and inquiry reference

**Status:** Published public static gallery and informational local/profession pages; mirrored in commercial review without activating its gated inquiry API

**Information:** Gallery has no personal-input collection. An optional known concept/profession query parameter can prefill an editable inquiry description with a public reference URL.

**Collection method:** Visitor chooses concept/profession links; approved public reference data is embedded at build time. Unknown IDs are ignored. No automatic submission.

**Purpose:** Explore illustrative design directions and optionally identify a design reference when contacting the studio.

**Browser/server processing:** Static HTML/images and browser-only filtering navigation, dialog zoom and optional description prefill. Public email-first inquiry is sent only through visitor mail app; existing gated review submission is unchanged.

**Storage location:** Public Git catalog and web derivatives, deployed to existing Pages/edge. Original approved masters remain in existing Drive campaign folders. No new cookie, local/session storage, D1/R2 record, tracker or runtime Drive access.

**Third parties:** Existing GitHub Pages and Cloudflare request delivery. Email providers only if visitor sends inquiry. Google Drive is authoring/master storage, not visitor runtime.

**Administrative access:** Existing repository/deployment and Drive authorized editors. Public catalog contains only approved concept descriptions and artwork, no private business/customer fields.

**Retention:** Public assets/versioned source remain until editorial removal or version replacement; existing provider log retention unresolved as infrastructure entry. Optional submitted inquiry follows its existing retention workflow.

**Backups:** Existing Git source history and Drive master storage; no new asset backup job or duplicate original archive. Existing provider deletion/recovery behavior requires account review.

**Access, export and deletion:** Full-size public images accessible; editorial removal requires catalog/deployment change. No gallery customer record to export/delete. Submitted inquiry follows inquiry process.

**User controls:** Browse without JavaScript, open/enlarge image, dismiss modal, edit/remove reference before sending, direct email alternative. No automatic lead or marketing enrollment.

**Security:** Approved-only build projection, allowlisted catalog reference lookup, textContent/textarea assignment, no private endpoints or credentials. Images have checksum provenance; immutable full-size derivatives verified pixel-equal.

**Unresolved requirements:** Existing provider log/privacy/account-level settings remain subject to infrastructure review; no new legal-policy approval is inferred.

**Source evidence:** src/data/design-concepts; src/components/concepts; src/scripts/concept-inquiry.ts; scripts/design-concept-sources.json; scripts/test-design-concepts.mjs


## Prior implementation milestones retained from the readable companion

## Limited Start a Project production release — integration boundary

The owner confirmed that projects@velvetandpixel.com and support@velvetandpixel.com are created and authorized publishing working project inquiries. PR #4 (https://github.com/pirotess8330/velvet-and-pixel/pull/4) isolates an email-first page from production main; source 23c368d249f520a93db26f59240132f2c141814d merged as bdddd677e069a2272e8a5f0b0df76aba587137c0. Deployment run 50614415957 completed successfully. Live https://velvetandpixel.com/start-a-project/ returns HTTPS 200; Chromium verifies its canonical URL, active draft preparation, projects@ recipient, honest unsent status and no HTTP form submission. Homepage entry links, sitemap and sampled existing application/support/privacy routes return the expected content. No email was sent; actual inbox receipt remains UNVERIFIED.

The production /start-a-project/ prepares an email draft entirely in the browser, addressed to projects@velvetandpixel.com. Visitors review and send in their own email application. No automatic site submission, backend email service, customer record, invitation, payment or marketing enrollment is activated. support@ is used for development support; app-specific policy/contact URLs and general studio Gmail remain unchanged. Full commercial review source and private portal remain separate.

Actual processing: name and project description, optional business/location/website/budget/timing, remain in browser page memory. No new cookies/local/session storage or trackers. Explicit Copy writes the prepared message to clipboard. Opening the draft passes the message to the visitor's email application; sending uses their mail provider and the configured domain routing/recipient mailbox. Domain MX is Cloudflare Email Routing; individual forwarding destination, receiving provider, delegated access, retention/backups/export/deletion and reply identity remain UNVERIFIED. Alias creation is owner-confirmed, not delivery proof. No test email was sent.

Astro check passes (82 files, zero diagnostics; this supersedes an earlier provisional 81-file count), production build 28 pages, full tests and dedicated message-composition tests pass. Browser verification covers 360/390/430/768/1440px, no overflow, recipient/draft encoding, honest unsent status, edit invalidation, full long-message fallback, no-JS direct contact and homepage links. PR CI run 50614279065 passes. No legal draft has been published. Automatic HTTP submission remains pending configured runtime/transactional transport and reviewed privacy/legal readiness.

Future merge requirement: preserve this working production inquiry entry point until automatic submission is production-ready. Do not overwrite it with the commercial review's disabled backend form or revert owner-created aliases to proposed status. Reconcile the two routes explicitly; retain the review's deliberate calculator handoff and other approved UI work. The wider commercial platform has not been authorized for wholesale production deployment.

## Prior processing note retained from the readable companion

## Asset Manager batch export — actual processing addition

Owner-selected JSON exports reuse existing private campaign configuration. Template IDs/catalog revision are POSTed to the existing owner-authenticated Worker; a DO read snapshot prepares canonical HTML/plain/config including campaign signature addresses and existing subject/defaults. No recipient records, personalized message contents, private Drive folders or credentials are included. Generation does not write application storage or contact Outreach/Drive. Explicit browser download uses an in-memory Blob, revoked on selection/settings change; no new cookies, browser persistent storage, processor, tracking or retention policy. The downloaded file is private and remains under owner/browser control. Existing provider request handling/log practices remain as inventoried. Real production Worker deployment and receiving batch-import adoption are pending. Synthetic local tests do not establish live deployment. Source footer hashes identify the actual producer version; no changes to footer content or legal text were made.

## Direct inquiry delivery implementation — not activated

Adds optional Cloudflare native notification, durable provider acceptance/failure evidence, bounded acknowledged ambiguous retries, lease fencing, exact replay/conflict/concurrency handling, in-flight form protection and canonical projects@ contact. All tests use synthetic storage/intercepted email. Public email-first page remains active; production deployment/approved policy and infrastructure acceptance are pending. No real inquiry or email sent.

## Owner Cloudflare identifiers integrated — collection remains disabled

Owner supplied nonsecret D1 ID and Turnstile site key; candidate configuration uses dedicated STUDIO_DB and recipient-restricted STUDIO_EMAIL to projects@. No remote migration or send occurred. Owner screenshots show no onboarded sending domain and only Gmail verified; projects@ verification and domain onboarding remain. Worker secrets are owner-reported, not read back. Existing pending policy/governance and collection gates remain; no new processor, customer record or data collection activated.

## Owner email setup confirmed; disabled backend deployment prepared

Owner confirms Email Sending domain onboarding and projects@ verification. Scoped backend uses the existing Cloudflare Worker/Access and native build connection with dedicated D1. Source-only staged release, public submissions/invitations disabled, public email-first page unchanged. Native-build-only, main-branch, identity/database/hash-pinned pending migrations are prepared; no runtime migrations. No real email, customer record, production migration or activation is claimed before actual remote verification. Approved privacy content still absent; no draft published. Native build token must authorize D1 operations; no workspace credentials requested.

## Disabled inquiry backend deployed through native Cloudflare build

Owner confirms domain onboarding and projects@ verification. Native build26b42e62-0305-42f4-9df3-c9013c781585 and Worker deployment succeeded from0e90b7c; configured phase applies only pending exact/hash-pinned migrations. Public config200 enabledfalse; empty inquiry POST503; private HQ/Asset Manager require Access; email-first page and15 concepts preserved. No inquiry or email generated in live check. D1 schema/journal, runtime secrets, owner HQ operations, inbox receipt and account retention/recovery remain not separately verified. Draft privacy/governance gates remain; public collection and invitations disabled. No additional processor, tracker, scheduled polling or paid service.

## Maintenance and launch gate

Source authority: `commercial/data/privacy-inventory.json`; this Markdown is its readable companion. Update both when a collection field, processor, cookie/storage key, logging/retention behavior, authorization or deployment changes. Re-run source/egress/private-projection/inquiry tests before activating a feature.

`commercial/data/governance.json` keeps the operational review pending. Even complete infrastructure and STUDIO_ENABLED cannot enable new inquiries unless an approved effective website privacy version and documented owner/processor/retention/deletion/backup/contact review exist. This is an engineering safeguard, not independent proof that a legal assessment was performed. Final legal wording is authored/approved separately.

No marketing outreach, payment activation, new trackers, public registration or binding draft agreements are authorized by this document.
