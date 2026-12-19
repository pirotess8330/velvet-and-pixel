# Website privacy and legal launch checklist

This is an engineering readiness record, not legal policy text. The approved public Network remains live. The new commercial/legal/footer changes stay in the existing review branch; application-specific policy sources and registered URLs are preserved.

## Prepared and locally verified

- `/privacy/` retains the full existing application-policy directory and adds a separate website-policy section.
- `/terms/` retains the existing application/service terms directory and adds a separate website-terms section.
- `/spokane-local-creative-program/terms/` is prepared but noindex/excluded from the sitemap while unapproved.
- One legal registry supports version, effective date and owner/legal approval references. It currently contains no approved general legal wording; no draft is rendered as an effective policy.
- Shared footer groups Explore, Community, Support and Legal, preserves existing brand typography and shows the supplied legal entity.
- Pricing/recommendation/comparison calculations stay local. No lead/customer record or analytics event is created by ordinary calculator use.
- Only an explicit transfer writes temporary tab-scoped selections; consuming/clearing removes them. Inclusion in a submitted inquiry requires a separate unchecked-by-default choice.
- Spam SDK loading is a deliberate visitor action; all accepted inquiry records require current privacy-version acknowledgment and the existing server security checks.
- Complete infrastructure/STUDIO_ENABLED cannot bypass pending privacy governance. The current source still denies live submission.
- Existing public-field projections/private-record permission checks, campaign export contracts and no-marketing-enrollment behavior are preserved.
- Technical inventory: [source and readable document](PRIVACY_DATA_INVENTORY.md); [native project document](https://docs.google.com/document/d/1V0Ha_ErFV5wurame-DR6G5ymu88NMORYQ6QBWGY9dCQ/edit).

## Information required to finalize policy and activate inquiries

1. Final website privacy, website terms and program-terms wording from the separate legal process; real versions/effective dates and publication approval. An inquiry acknowledgment is not an executed commercial agreement.
2. Actual Cloudflare/GitHub logging, authentication/session/cookie settings, Turnstile processing and provider terms/residency. Live HTML also includes Cloudflare's email-protection decoder; a source-only audit would miss it.
3. The approved notification adapter/provider/sender/recipient and its retention; current code sends record references only and no real provider was exercised in tests.
4. Retention by record category, rights-request verification/handling, export/rectification/erasure and legal holds, including immutable eligibility/history and provider backups. No general retention period or complete erasure workflow is currently implemented.
5. Confirm designated privacy contact and any necessary legal mailing contact, mailbox access/delegation and retention. Existing public contact is velvetandpixel@gmail.com; no message was sent as a deliverability test.
6. Applicable audiences/jurisdictions and lawful purposes/bases/consent requirements for the actual activated technologies. No unnecessary banner, ad tracker or framework-compliance claim is added.

The proposed 30-calendar-day period applies only to retrieval of supported hosted customer data after termination under approved future service terms. It is not an automatic deletion deadline or a rule for contracts, accounting, inquiries or unrelated records. Actual post-termination retention and backups remain separate.

## Activation sequence

Finalize the separately authored policy and operational decisions. Add the approved policy version/content to `src/data/legal/policies.json`, retaining prior versions and references. Record the actual completed review in `commercial/data/governance.json`; do not set the status merely to make tests or the button pass. Keep source/browser/inventory in sync, rerun tests, and provision/verify the existing D1/Turnstile/notification dependencies using `commercial/DEPLOYMENT.md`. Update the current inquiry notice to match the approved wording and real processing. Obtain the existing website publication approval; no live Worker or public commercial launch occurs in this task.

Customer portal Stage A now has source/UI and isolated tests; see CUSTOMER_PORTAL.md. Its live authentication, transactional email, private R2 storage, recovery, file-inspection and category-specific retention/deletion reviews remain pending. Later hosted-data accounts, payments and electronic-signature/PDF functionality have separate gates. These do not block an informational public website release. Do not collect live portal data before activation approval or describe later modules as implemented.

## Evidence

Source and live inventory: `/workspace/artifacts/privacy-review/live-audit.json`.
Existing app-policy HTTPS verification: `app-policy-live-verification.json` (eight app privacy routes and the existing Social HQ terms).
Browser checks: `browser-results.json` (30 route/viewport checks plus calculator egress/storage, selection consent and synthetic spam/submission scenarios).
Screenshots: `footer-390.png`, `footer-1440.png`, `policy-status-390.png`, `policy-status-1440.png`.
Full existing regression suite and new legal/governance/storage tests pass; actual approved operational policies remain pending. Worker bundling is a dry run only. Synthetic legal/SDK/inquiry fixtures are never production approval evidence.


## Privacy review delivery evidence

Prepared implementation revision `3f6ab7169e7c0342cbcb5aa98355242949bbb622`. Owner-private review refreshed successfully at https://velvet-pixel-studio-expansion-review.mightycoil1.chatgpt.site (deployment `appgdep_6b26efca5dd88191a1bf10775aa6f127`, snapshot `8f5f87d24fc9b3844323de414c2443f93f4ef867`). This does not publish general legal text or change the production site/Worker. Native inventory verified in the designated Website & Implementation folder, unshared, with23 feature entries and a navigable outline.

Validation:48-page build; zero Astro errors/warnings/hints; full existing regressions plus legal/governance/storage/private-record checks pass;30 responsive and browser-privacy scenarios pass. Eight central app privacy routes and the existing Social HQ terms return anonymous HTTPS200; app-specific source content has no diff. Worker dry-run696.93KiB raw/66.36KiB gzip; deployed bindings unchanged. Readiness remains pending in the actual source, with no real provider submission or email.
