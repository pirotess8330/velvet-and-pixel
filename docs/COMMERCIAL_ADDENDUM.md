# Commercial platform addendum — implementation and decisions

## Scope and existing implementation

Continue `feature/commercial-studio-release-1` and PR3; preserve the completed Astro pages, canonical pricing/renderer, existing Access authentication and isolated inquiry module. The owner specifically authorizes Heartbreaker publication. Release the additive public Network/portfolio independently of the larger commercial redesign and private D1 setup. Never use future payments/contracts/tax/reporting work as a gate on authorized public content.

Public implementation and asset verification: [CREATIVE_NETWORK](CREATIVE_NETWORK.md). The public release contains the reviewed, allowlisted Heartbreaker snapshot, actual logo/capture, four public routes and contextual/home/footer links. The full commercial review additionally connects service/program/profession pages. No invented businesses, testimonials, migration results or outreach.

## Shared records and private administration

One approved public snapshot in `src/data/community/public-records.json`, shared by the portfolio and Network. Stable business/project IDs are distinct from editable names/slugs. Public projection functions select only explicitly allowed fields and validate permission/channel/material authorization. Drafts, archived/confidential/white-label records and unapproved agreements do not publish. The current phase requires explicit owner authorization; future standard agreement portfolio rights cannot silently grant permission before final approval.

`commercial/migrations/0002_business_publication.sql` extends the same isolated D1 database with private business/project records, legal-name/customer associations, optimistic versions, atomic history triggers and append-only eligibility reviews. Legal names, application/contract records, customer identities, location evidence and internal notes never enter public endpoints or static exports. The existing signed owner Access verifier protects all admin reads/writes. Heartbreaker has no role or API granting it access to VP customer records; there is no competitive-data reuse path.

Owner studio desk additions: business/project JSON drafts, publication channels/materials/arrangements, private legal names, review states/authorization references, version history, approved-source export and dated manual eligibility records. Editing public content resets approval to draft. Approved→published additionally needs deployed source revision and verified URL evidence; recording a state does not deploy anything. Completed work or program approval never triggers publication. Public export removes author identity, private authorization/contract references, permission exceptions and administrative evidence. Git review/deployment remains the public publication step, matching the established catalogue workflow.

Eligibility supports pending-review, approved, not-eligible and requires-updated-verification; business/applicant/quote association, category/location, dated verification, authorized owner and notes/history. Approval requires an independent creative category and explicit manual location confirmation. No geographic radius/ZIP boundary is invented. A later review does not mutate existing stored estimate/quote snapshots. Discount customers receive equivalent engineering/ownership/warranty protections.

These private controls are source-implemented and tested; production D1/Turnstile/notification provisioning remains the existing separate activation dependency. They are not claimed to be live simply because the public Network deploys.

## Legal, stationery and later operations — architecture only

`commercial/contracts/future-operations.json` records all fourteen document families using stable IDs, awaiting approved content. No replacement legal prose, signing workflow or final PDF generator is implemented. Contracting entity follows the owner instruction: La Rompe Corazones LLC, doing business as Velvet & Pixel. Public brand remains Velvet & Pixel.

The blueprint specifies template versions/approval, project fields/conditional sections, combined agreement packages, electronic acceptance evidence, exact immutable accepted versions, signed-document retention references and document history. Draft templates cannot bind customers. Retention details await the approved policy; no invented period.

Official stationery tokens: US Letter, white paper, near-black body, restrained pink, Cormorant serif titles/DM Sans body, numbered sections, subtle tables/rules, identifiers/versions/page numbers and coherent signature blocks. The actual existing official logo is `/email-media/global/velvet-and-pixel-wordmark.png`; its light lettering needs an approved print-compatible presentation when final documents are rendered. No substitute logo or completed legal PDF is fabricated. The same tokens apply to future proposals/quotes/invoices/change orders/handoffs/maintenance/SEO reports.

Operational requirements are recorded, not activated:7-calendar-day invoices; existing 50/50 and40/30/30/custom milestone bands; two consolidated revisions;10-business-day customer review; proposed30-day defect warranty with corrections separate from allowances; inactivity review30days and closure90days with notice. No automatic remote disabling, deposit forfeiture or conversion of fixed-price cancellation into hourly billing. Stage-based settlements separately track payments, earned work, nonrecoverable expenses, refundable amounts, compensation and paid deliverables. Ownership/source/data portability and applicable perpetual rights survive optional service cancellation, according to approved agreements; reusable technology remains protected.

Tax is explicitly unverified/disabled. Advertised estimates are tax-exclusive; discounts precede applicable tax. Future invoices retain address-based classification/rate/exemption/authorized-override evidence and immutable itemized tax snapshots, separating tax liabilities from development/hosting/maintenance/SEO revenue, including bundle allocations. No Washington rate or universal service treatment is hardcoded.

Recurring definitions stay in the existing catalogue. Website Care and Application Care retain stable IDs and30/60-minute allowances; SEO Growth has90 total professional minutes. No rollover, unauthorized extra work or warranty allowance consumption. Optional monthly cancellation, hosting ownership/provider/resource/backups/cancellation data and future activity/labor/reporting records are modeled. No annual commitment, billing, subscriptions, search guarantees or scheduled reports are activated. Bundle prices remain unchanged; exact bundle inclusions still require confirmation before automatic estimation.

## Verification and next milestones

Public route/SEO/media tests and existing regressions; responsive captures at360/390/768/1440; owner Access/CSRF, conflict, review-transition, private-export, immutable eligibility/history and unchanged stored-estimate tests. Actual workflow/live evidence is recorded in the handoff after deployment. Source evidence/captures: `/workspace/artifacts/creative-network-review/`.

Next: complete owner review of the wider commercial site; provision the existing inquiry infrastructure; obtain approved legal content, tax classifications and provider decisions before the corresponding later modules. No speculative customer applications, marketing outreach, competing-tattoo-studio contact or live payments.

Canonical project workspace: https://drive.google.com/drive/folders/1msq1hKlUbP4dm9rUIQjNl_YfHq8ZWMcI
Update its existing Master Project Plan, Legal Document Register and Document Design Standard; do not duplicate legal drafts or large media in new documents.

## Document and workflow clarification

The fourteen existing template IDs are retained, with explicit production classifications in `commercial/contracts/future-operations.json`. Questionnaires/checklists/administrative and approval state belong in interactive database-backed workflows; no manual PDF-editing requirement. Public legal policies remain approved, version-controlled website content. Drive masters specify content and functionality; they are not the production database. Formal/final permanent PDF records derive from exact approved structured versions, with immutable accepted artifacts, on-demand generation and reuse rather than autosave-generated duplicates. Approved canonical wordmark/serif/sans/pink stationery and balanced title spacing remain the document direction. See CUSTOMER_PORTAL.md for the operational boundary; later formal workflow modules remain unimplemented and gated.
