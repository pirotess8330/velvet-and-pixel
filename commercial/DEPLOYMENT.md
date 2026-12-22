# Studio commercial module — activation runbook

Source is integrated into the existing `vp-marketing-admin` Worker; existing campaign and legacy-host handling remain in place. No new authentication system, email renderer, payment system or scheduled job is added.

## Established deployment connection (no Codex environment setup)

The canonical project history records successful Workers Builds deployments of `vp-marketing-admin` from this repository, including build33290413-0e28-4683-ab7f-254c65723856 and later production source843e55d57ff9b6ef4b957e052e8a5f91d1af69a3. The existing owner setup already specifies:

- Repository root `/`, existing connected GitHub repository and existing production branch.
- Build command: `npm run marketing:admin:build`.
- Deploy command: `npx wrangler@4.171.0 deploy --config admin/marketing/wrangler.jsonc`.
- Cloudflare-managed build token, with preview builds disabled.
- Worker runtime secrets/settings configured **in Cloudflare**, separate from build authorization and from this development workspace.

Keep the public static site on its existing GitHub Pages workflow. Merge only the reviewed inquiry change when ready; do not merge the unfinished commercial branch or unrelated Asset Manager work just to trigger a build. The current account configuration and successful inquiry deployment still need remote verification; historical deployment evidence is not proof that D1, Turnstile or email have been configured.

`keep_vars: true` preserves dashboard text variables; it does **not** promise preservation of every dashboard resource binding. Before the next deploy, reconcile the actual D1/email/R2 binding inventory with Wrangler configuration. Keep `CAMPAIGN_STATE`, its migration, Access settings and existing routes. Never replace production configuration with the example file or placeholder IDs. New inquiry storage must be dedicated, not the campaign Durable Object or another app's database.

Do not request credentials in chat, copy another app's private token, or require this workspace's environment-variable feature. If account-side configuration needs owner input, provide the exact Cloudflare dashboard action and non-secret resource identifier needed. The supported alternative to unavailable local CLI authorization is the existing native build connection.

## Before live activation

1. Reuse the existing **Cloudflare Workers Builds → vp-marketing-admin** GitHub connection. This is the established deployment path used by the live Asset Manager, not a new deployment system. Cloudflare manages its build authorization; no `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` is required in Codex. Confirm the existing Worker, Access application, owner allowlist, production branch and successful build history before changing its source. Do not create another account or weaken Access.
2. Provision one dedicated D1 database (suggested name `vp-studio-inquiries`). Add its returned ID to a `d1_databases` binding named `STUDIO_DB` in `admin/marketing/wrangler.jsonc`, using `migrations_dir: "../../commercial/migrations"`. Preserve the existing Durable Object binding/migrations and all existing vars/routes.
3. Apply every existing ordered migration in `commercial/migrations/` through `0005_inquiry_delivery.sql`, using Cloudflare account-side D1 migration execution or the existing authorized build tooling. Track applied migrations and apply only pending versions; do not replay/reset customer tables. Test first against an isolated staging database. Do not point this migration at campaign storage or another application database.
4. Configure Turnstile for the approved public website hostname. Set `STUDIO_TURNSTILE_SITE_KEY` (public) and the secret `STUDIO_TURNSTILE_SECRET`. Use a real approved hostname; test keys are limited to isolated tests.
5. Generate and store `STUDIO_RATE_SALT` as a private high-entropy secret using an established secret generator. Rate keys are keyed hashes of the edge-provided network address and hourly slot, not raw addresses. Five validated submission attempts per network/hour; expired counters are removed on demand.
6. Confirm the transactional notification provider and sender/recipient. Configure `STUDIO_NOTIFY_URL` and secret `STUDIO_NOTIFY_TOKEN` only after its adapter is approved. The adapter contract below must be implemented by that provider integration; an arbitrary mail-provider endpoint is not interchangeable.
7. Review the public inquiry notice and business wording. Finalize the three unconfigured service-bundle inclusions before advertising those bundles as purchasable packages. Program location boundaries remain manually confirmed until the owner supplies a precise rule.
8. Add route `velvetandpixel.com/api/studio/*` to the **same** Worker. `/admin/marketing/studio*` is already covered by its existing protected prefix. Confirm Access protects the admin prefix but not the public submission endpoint; the Worker still verifies the signed owner JWT for every admin request.
9. Set `STUDIO_ENABLED=false` initially. Deploy the Worker and website in a batched, reviewed change through existing deployment processes. Verify existing marketing exporter regressions and Access before setting `STUDIO_ENABLED=true`.
10. Complete a dedicated, owner-authorized live submission/notification check with test-only data. Local fixture tests are not evidence of a delivered provider message. Verify confirmation, exactly one durable record, owner notification, admin access and replay handling. No promotional messages or campaigns are part of activation.

No production resource IDs, tokens or account values are embedded in this repository. Missing configuration returns `enabled:false` and HTTP503 for submissions; the public form retains direct email and never reports a false success.

## Notification adapter contract

An event-driven POST to the configured HTTPS URL carries `Authorization: Bearer <secret>`, a stable `Idempotency-Key: vp-studio-<outbox UUID>`, and JSON:

```json
{
  "type": "studio-inquiry",
  "inquiryId": "<UUID>",
  "adminUrl": "https://velvetandpixel.com/admin/marketing/studio/#<UUID>"
}
```

Only record references are transmitted, not contact details/project text. The approved adapter authenticates the call, deduplicates using the supplied key and sends an internal notification using the chosen transactional service. Return 2xx only on durable acceptance. Never use this endpoint for contact lists or outreach. The adapter's provider delivery must not depend on a personal ChatGPT/Codex session.

The D1 outbox is created atomically with the inquiry. Delivery is attempted once on submission through Worker `waitUntil`; failed/pending notifications remain visible. Owner-triggered retries are bounded to three total attempts, with a 90-second lease and the same idempotency key. There is no scheduled polling. A duplicate inquiry request does not enqueue another notification. Notification failure does not discard a durably accepted inquiry. Monitor failed notices in the studio desk; the page confirmation says stored, not emailed.

## Administration and pricing

`/admin/marketing/studio/`: owner-only inquiries, customer records, status changes, internal notes, nonbinding preliminary estimate records and private price proposals. No customer login, formal agreements, invoices or payments.

Public catalogue: `src/data/commercial/catalog.json`; shared calculation/validation: `commercial/lib/pricing.mjs`. Prices use integer USD cents. The public static build, client calculator and Worker must use the same revision. Admin proposals are private drafts: download the proposed JSON, review it in source control, run the regression suite, and deploy the public build and Worker together. This is intentionally one price authority, not a second dynamic pricing database. Scope/eligibility/legal changes require source review rather than the price-only editor.

Local figures are **requested-unconfirmed**, never automatic eligibility approval. Review-only features are excluded from automatic totals. Proposed payment milestones and business policy fields are private planning inputs, not an agreement or warranty offered to customers.

## Tests and rollback

`npm run check && npm run build && npm test` includes all prior website/email/admin regressions plus `npm run test:commercial`. Browser test: set `PLAYWRIGHT_MODULE` to the installed Playwright module (or install it in your development tooling), `STUDIO_PREVIEW_URL` to the local static build and optionally `STUDIO_REVIEW_DIR`, then run `node commercial/test/browser.mjs`. Use the existing Chromium executable or set `CHROMIUM_EXECUTABLE`.

Fixtures use in-memory SQLite and synthetic signed Access assertions. All provider requests are intercepted; no test bypass exists in production authentication.

Disable `STUDIO_ENABLED` to stop new online submissions without removing saved inquiries or breaking direct email. Remove only the public `/api/studio/*` route if reverting this module; retain the established marketing route, Durable Object and legacy-domain behavior. Use the previous reviewed static site/Worker revision for a full rollback; do not drop customer tables.

## Creative Network publication and eligibility

The authorized Heartbreaker static release does not require D1. The protected studio desk now includes separate business/project publication and manual eligibility records. See `docs/COMMERCIAL_ADDENDUM.md`. Initialize only the explicitly authorized source snapshot through the protected button; no speculative clients are seeded. Future records default to draft; public edits reset review. Export approved allowlisted records for source review, never automatically from a completion/eligibility change. Private legal names/notes/verification/contract references stay out of that export. The new history and eligibility migration is confined to `STUDIO_DB`; preserve campaign storage. Actual deployed-state recording needs a revision/verified URLs, not a fake status toggle.

## Privacy activation gate

Follow `docs/PRIVACY_LAUNCH_CHECKLIST.md` and the 23-feature `docs/PRIVACY_DATA_INVENTORY.md` before collecting new commercial inquiries. Current source legal policies and `commercial/data/governance.json` are pending. Infrastructure and STUDIO_ENABLED are insufficient to activate submission: an effective approved privacy version plus documented owner, processor, retention, export/deletion, backup and contact review are required. Complete those reviews and separately approved wording; never force flags to skip them. Server rejects stale privacy versions and unconsented calculator attachments. Spam SDK loads only after the visitor chooses online submission. No source gate changes existing marketing exports or authorizes sending.

The current private record/history schema has no complete automated data-subject deletion workflow; append-only eligibility protections require a controlled reviewed redaction/erasure design. Do not promise deletion or a provider retention duration before that work is scoped and tested. No automatic 30-day purge is introduced. Hosted-data retrieval, statutory record preservation, database recovery and provider log retention are separate categories.

## Customer portal Stage A (review only)

See [CUSTOMER_PORTAL](../docs/CUSTOMER_PORTAL.md) for the assessed architecture, ordered migration0003, private R2 binding, customer routes, purpose-specific transactional contract, security limitations and activation/rollback sequence. Customer sessions are separate from owner Cloudflare Access; all owner endpoints still verify Access. Portal flags default disabled, the source privacy gate remains pending, and no live invitation/payment/collection action is authorized by this runbook. The existing refs-only notification adapter cannot carry customer sign-in secrets.

## Direct submission milestone — native Cloudflare notification option

The production email-first /start-a-project/ remains live until this activation is complete. Do not merge the entire commercial review just to activate its form. Keep public navigation, existing app/privacy URLs, Heartbreaker www links and working email fallback. Activate only the inquiry API/HQ and its public form in the scoped release; customer invitations, payments and other later modules remain disabled.

The implementation now supports `STUDIO_NOTIFY_TRANSPORT=cloudflare-email` instead of an external adapter. Add `send_email: [{name:"STUDIO_EMAIL",destination_address:"projects@velvetandpixel.com"}]` to the existing Worker configuration and set `STUDIO_NOTIFY_FROM` to the owner-approved verified sender on velvetandpixel.com. Sender is validated; recipient is fixed by the existing canonical contacts record. The native transport does not require STUDIO_NOTIFY_URL/STUDIO_NOTIFY_TOKEN; the legacy adapter remains available when explicitly configured. Do not combine setup with unrelated sender, DNS or marketing changes.

Verify current Cloudflare Email Service eligibility in the existing account, sender-domain onboarding and projects@ destination verification. Free Workers plans may send only to verified destinations. An alias being created or an MX record existing is not proof that the address is an allowed sending destination or that notification receipt works. Do not enable a paid plan or add another provider without owner authorization. Current source reference: https://developers.cloudflare.com/email-service/api/send-emails/workers-api/ and https://developers.cloudflare.com/email-service/configuration/send-bindings/ (checked20December2026). No provider SDK or runtime dependency is added.

Apply additive migration0005_inquiry_delivery.sql after the existing ordered migrations, first against isolated staging. It adds provider acceptance ID and bounded failure-code evidence to the existing outbox, without rewriting inquiries/customers. Existing sample preview packaging includes the migration; never reset a preview or production database. A provider acceptance ID means accepted by the email service, not confirmed in the inbox. Notifications contain only reference/HQ link; no visitor email, name or project details.

Native requests have a bounded12-second acceptance wait. Ambiguous errors/timeouts and interrupted native sends retain `delivery-unknown`; before retrying, inspect provider history. The owner-only retry UI requires explicit acknowledgment of a possible duplicate. Three total attempts remain the cap. Late attempts cannot overwrite a newer attempt's evidence. There is no automatic resend polling, customer email, invitation or marketing enrollment. Always monitor saved inquiries even when notification delivery fails.

`node commercial/scripts/inquiry-preflight.mjs` reads local configuration and reports missing secrets/bindings/routes/approval references without printing values or contacting providers. It does not prove remote account configuration, policy approval, backups or actual delivery. Development environment variables are not installed Worker secrets. The preflight intentionally does not infer Cloudflare runtime/build readiness from local credentials; verify remote names/settings through the existing Cloudflare project. Current source intentionally still has STUDIO_ENABLED disabled, no production D1 ID or sending binding, and unapproved privacy/governance records.

Before activation obtain the approved effective website privacy content from Planning (current known draft: https://docs.google.com/document/d/1bRN2iXr5qr8wAsAcOeJkC_Cn9UoY-I5f-2T55Gu-944/edit), document actual Cloudflare/D1/Turnstile/Email Service/mailbox processing, record-category retention, export/deletion, recovery/backup and contact verification. Do not treat a general instruction to implement the feature as approval of draft legal wording. Once configured and approved, run an owner-authorized synthetic live inquiry, verify durable storage/idempotency, actual projects@ receipt and private HQ access, and then enable public collection. Do not claim that local fixtures establish delivery.

Validation command: `npm run check && npm run build && npm test`; repeatable isolated UI roundtrip: `node commercial/test/inquiry-submission-browser.mjs`. The latter uses real handlers/SQLite with intercepted Turnstile/email and synthetic data, covering lost responses, duplicate clicks/retries, retained fields, provider failure, owner-only HQ and320/390/768/1440 widths. No actual email is sent by either test.


## Owner Cloudflare resource setup — recorded, not live activation

Owner supplied public Turnstile site key0x4AAAAAAG7j97TjiGwlu-Uc and D1 database ID8a167656-e56a-4ec3-9ded-b9634d24d458, and reports the requested Worker secrets/setup complete. Candidate Wrangler configuration now binds this dedicated STUDIO_DB with the existing ordered migrations directory, retains CAMPAIGN_STATE/Access/legacy routes, adds /api/studio/*, the recipient-restricted STUDIO_EMAIL binding and approved projects@ sender/recipient, and selects cloudflare-email transport. STUDIO_ENABLED, PORTAL_ENABLED and PORTAL_EMAIL_ENABLED explicitly remainfalse. No private secret was supplied, copied or committed.

Owner screenshots show Email Sending available on a free account, zero usage, no onboarded sending domain, and only velvetandpixel@gmail.com as a verified destination. This is not proof of projects@ destination verification or sender-domain readiness. Remaining account-side email actions: Onboard Domain velvetandpixel.com under Email Sending and complete provider verification; add/verify projects@velvetandpixel.com in Destination addresses. Preserve existing mail routing; no paid plan or arbitrary-recipient sending is required for internal notifications to the verified recipient. Existing projects@ contact is retained; Gmail is not silently substituted.

Checked official Cloudflare Email Service send-bindings and Workers API docs: send_email configuration, sender on an onboarded domain, destination_address restriction, structured send and messageId acceptance match the current adapter. No email sent. Owner-reported secrets/actual remote bindings, ordered migrations, recovery/retention, sender/recipient and inbox acceptance still require remote verification. Approved website privacy/governance records remain pending; do not activate collection just because identifiers are present.

Validation: native-deployment configuration assessment and regression, full commercial/inquiry/delivery tests, Asset Manager security and privacy checks passed with synthetic providers. No Cloudflare state, database rows, production deployment, real invitation, payment or outreach changed. Existing native GitHub-connected Workers Builds remains the release path; no Codex environment secrets required.


## Scoped disabled-backend bootstrap

Owner now confirms both email account steps complete. This supersedes earlier pending-onboarding/destination notes; actual runtime send and receipt still require verification. The approved public email-first inquiry remains unchanged.

The existing native build command also runs commercial/scripts/native-build.mjs. It applies only pending hash-pinned migrations to the exact owner-provisioned STUDIO_DB, only on native Workers Builds main with valid build/commit metadata and all collection/invitation switchesfalse. It never migrates from requests, local builds, GitHub CI or previews. Required Account / D1 / Edit permission belongs to the existing Cloudflare build token, not this development environment. Failure stops deployment; do not reset storage or substitute a different database. After successful remote migration evidence, retire commercial/data/native-build.json enabled tofalse before a later activation release.

Run npm run test:deployment for native execution/identity/hash/database/disabled-switch guards; npm test includes all existing public/Asset Manager checks plus reused inquiry, delivery, privacy and portal/conversion authorization boundary tests. The source bundles as browser ESM; local synthetic tests do not prove runtime settings, inbox receipt or recovery. Website privacy master remains explicitly unapproved.
