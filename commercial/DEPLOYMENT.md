# Studio commercial module — activation runbook

Source is integrated into the existing `vp-marketing-admin` Worker; existing campaign and legacy-host handling remain in place. No new authentication system, email renderer, payment system or scheduled job is added.

## Before live activation

1. Authenticate Wrangler to the existing owner-managed Cloudflare account. Confirm the existing Worker, Access application and owner allowlist. Do not deploy through a temporary account or weaken Access.
2. Provision one dedicated D1 database (suggested name `vp-studio-inquiries`). Add its returned ID to a `d1_databases` binding named `STUDIO_DB` in `admin/marketing/wrangler.jsonc`, using `migrations_dir: "../../commercial/migrations"`. Preserve the existing Durable Object binding/migrations and all existing vars/routes.
3. Apply the ordered migrations `commercial/migrations/0001_studio.sql` and `commercial/migrations/0002_business_publication.sql` to that new database using the existing account's normal D1 migration procedure. Test first against an isolated staging database. Do not point this migration at campaign storage or another application database.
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

`node commercial/scripts/inquiry-preflight.mjs` reads local configuration and reports missing secrets/bindings/routes/approval references without printing values or contacting providers. It does not prove remote account configuration, policy approval, backups or actual delivery. Environment secrets are not the same as installed Worker secrets; inspect existing remote names/settings once authenticated. Current source intentionally still has STUDIO_ENABLED disabled, no production D1 ID or sending binding, and unapproved privacy/governance records.

Before activation obtain the approved effective website privacy content from Planning (current known draft: https://docs.google.com/document/d/1bRN2iXr5qr8wAsAcOeJkC_Cn9UoY-I5f-2T55Gu-944/edit), document actual Cloudflare/D1/Turnstile/Email Service/mailbox processing, record-category retention, export/deletion, recovery/backup and contact verification. Do not treat a general instruction to implement the feature as approval of draft legal wording. Once configured and approved, run an owner-authorized synthetic live inquiry, verify durable storage/idempotency, actual projects@ receipt and private HQ access, and then enable public collection. Do not claim that local fixtures establish delivery.

Validation command: `npm run check && npm run build && npm test`; repeatable isolated UI roundtrip: `node commercial/test/inquiry-submission-browser.mjs`. The latter uses real handlers/SQLite with intercepted Turnstile/email and synthetic data, covering lost responses, duplicate clicks/retries, retained fields, provider failure, owner-only HQ and320/390/768/1440 widths. No actual email is sent by either test.
