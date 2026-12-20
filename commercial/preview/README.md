# Owner-private interactive portal review

This is a development-only Sites entry point, never imported by the production marketing Worker or static public site. It uses the actual portal handlers and UI with a **separate sample D1 database and private R2 bucket**. The Sites audience must remain confirmed owner-only. Do not deploy this entry point on a public or production host.

The sample identity adapter signs a synthetic owner assertion and verifies it through the existing Access verifier using an intercepted fixture JWKS. Synthetic governance permits testing isolated sample records; it is not a real privacy/legal approval. Sites supplies the external owner-only boundary. No production Access assertion, customer data, provider credentials, notifications or payments are connected. Email delivery is always disabled. Actual production gates and authentication are unchanged.

The review hub links to customer and owner views and can prefill an untouched sample questionnaire. Customer entry issues a real one-use sample invitation and reactivates only the sample membership so the owner can continue reviewing after testing revocation. The prefill action requires an exact-origin custom-header POST and never overwrites a started draft. Changes persist in the sample database across devices and page reloads. Use harmless sample files and answers only; uploaded materials remain private, quarantined until inspected and deduplicated by the normal portal handler. There is no automatic data reset or retention claim.

## Packaging

Register/reuse the private sample Site and preserve its ID in its separate `.openai/hosting.json`:

```json
{"project_id":"RETURNED_PRIVATE_SAMPLE_SITE_ID","d1":"DB","r2":"BUCKET"}
```

Run the normal static build first if public source inputs changed. With an existing development esbuild installation, set `ESBUILD_MODULE` to its module path, then:

```sh
node commercial/preview/build.mjs /absolute/path/to/private-site-checkout
node commercial/test/hosted-preview.mjs
```

The builder embeds only the actual portal HTML and its32 required CSS/script/font/icon assets, not the full marketing media library. It emits a standalone Worker and copies the same three ordered schema migrations with explicit statement boundaries/journal for Sites. Schemas are applied before deployment, never created/altered by a request handler. Runtime seeding is limited to deterministic sample DML. No production deployment configuration is edited. Preserve applied migration SQL and journal entries; future schema changes must append migrations rather than rewrite applied history. The embedded UI must be rebuilt when the production portal build changes.

Publish the separate Site through its native owner-private deployment workflow. Keep temporary source credentials in memory/stdin only. A successful native deployment/URL is required before claiming the preview is live. Do not expose service-access tokens or make the Site public to simplify testing. Production release and real authentication/email/storage acceptance remain separately gated.

## Validation

The local browser test runs the exact bundled Worker with isolated SQLite/R2 test adapters. It covers sample entry, conditional questionnaire autosave/reload, explicit submission, private upload, owner revision request, internal-note isolation, asset approval/authorized download, checklist evidence and responsive widths360/390/768/1440. It sends no email. Native hosted provisioning and live sample writes must be verified separately. No test proves the production provider configuration or independent security certification.
