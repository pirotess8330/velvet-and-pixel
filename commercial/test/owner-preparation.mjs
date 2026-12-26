import assert from "node:assert/strict";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { handlePortal, ownerPreparationReadiness } from "../portal/worker.mjs";

// Production defaults: no public intake, no customer portal, no email or R2.
const f = fixture(),
  owner = await ownerFixture(f.env);
f.env.STUDIO_ENABLED = "false";
f.env.PORTAL_ENABLED = "false";
delete f.env.STUDIO_PRIVATE_ASSETS;
delete f.env.PORTAL_RATE_SALT;
const options = { fetcher: owner.fetcher };
async function admin(route, data, extra = {}) {
  return handlePortal(
    new Request(
      f.env.PUBLIC_ORIGIN + "/admin/marketing/studio/api/portal/" + route,
      {
        method: data ? "POST" : "GET",
        headers: {
          Origin: f.env.PUBLIC_ORIGIN,
          "Content-Type": "application/json",
          "X-VP-Admin": "1",
          "Cf-Access-Jwt-Assertion": owner.jwt,
          ...extra,
        },
        body: data ? JSON.stringify(data) : undefined,
      },
    ),
    f.env,
    options,
  );
}
assert.equal((await ownerPreparationReadiness({})).ready, false);
assert.equal(
  (await admin("customers", undefined, { "Cf-Access-Jwt-Assertion": "" }))
    .status,
  401,
);
assert.equal(
  (
    await admin(
      "customers",
      {
        name: "Synthetic",
        email: "test@example.invalid",
        businessName: "Test",
      },
      { Origin: "https://evil.invalid" },
    )
  ).status,
  403,
);
assert.equal(
  (
    await admin(
      "customers",
      {
        name: "Synthetic",
        email: "test@example.invalid",
        businessName: "Test",
      },
      { "X-VP-Admin": "" },
    )
  ).status,
  403,
);
const readiness = await (await admin("readiness")).json();
assert.equal(readiness.ready, false);
assert.equal(readiness.ownerPreparation.ready, true);
const customerData = {
  name: "Synthetic owner-entered lead",
  email: "manual@example.invalid",
  businessName: "Fixture business",
};
let response = await admin("customers", customerData);
assert.equal(response.status, 201, await response.clone().text());
const { customerId } = await response.json();
response = await admin("customers", customerData);
assert.equal(response.status, 200);
assert.equal((await response.json()).customerId, customerId);
response = await admin("create-project", {
  customerId,
  businessName: "Fixture business",
  title: "Email inquiry portfolio",
});
assert.equal(response.status, 201, await response.clone().text());
const { projectId } = await response.json();
const content = {
  title: "Synthetic discussion proposal",
  summary: "Owner-entered email project brief",
  deliverables: "A portfolio website",
  internalNotes: "OWNER-ONLY-NEVER-PRINT",
  selection: {
    packageId: "professional-portfolio",
    professionId: "visual-artists",
    localRequested: true,
    upgrades: [],
    recurringIds: [],
  },
};
response = await admin("proposal-save", { projectId, revision: 0, content });
assert.equal(response.status, 200, await response.clone().text());
const saved = await response.json();
assert.equal(saved.pricing.estimate.baseCents, 50000);
assert.equal(saved.pricing.eligibilityStatus, "standard");
assert.equal(
  (await admin("proposal-save", { projectId, revision: 0, content })).status,
  409,
);
assert.equal(
  (await (await admin("proposal?project=" + projectId)).json()).draft.content
    .summary,
  content.summary,
);
const preview = await admin("proposal-preview?project=" + projectId);
assert.equal(preview.status, 200);
const html = await preview.text();
assert.match(html, /Synthetic discussion proposal/);
assert.ok(!html.includes(content.internalNotes));
assert.match(preview.headers.get("Cache-Control"), /no-store/);
assert.equal(
  (
    await admin("checklist", {
      projectId,
      item: "commercial-approval",
      state: "complete",
      evidence: "Synthetic owner decision",
    })
  ).status,
  200,
);
assert.equal((await admin("onboarding?project=" + projectId)).status, 200);
for (const [route, data] of [
  ["invite", { projectId, customerId }],
  ["proposal-share", { projectId, revision: saved.revision }],
  ["proposal-template-import", { projectId, template: {} }],
  ["proposal-document-plan", { projectId }],
  ["asset-review", { projectId }],
  ["download?project=" + projectId + "&asset=anything", undefined],
])
  assert.equal((await admin(route, data)).status, 503, route);
for (const [route, method, data] of [
  ["projects", "GET"],
  ["request-link", "POST", { email: customerData.email }],
  ["redeem", "POST", { token: "test" }],
  ["assets", "POST", {}],
]) {
  const response = await handlePortal(
    new Request(f.env.PUBLIC_ORIGIN + "/api/portal/" + route, {
      method,
      headers: {
        Origin: f.env.PUBLIC_ORIGIN,
        "Content-Type": "application/json",
        "X-VP-Portal": "1",
      },
      body: data ? JSON.stringify(data) : undefined,
    }),
    f.env,
    options,
  );
  assert.equal(response.status, 503, route);
}
assert.equal(
  (
    await (
      await handlePortal(
        new Request(f.env.PUBLIC_ORIGIN + "/api/portal/config"),
        f.env,
      )
    ).json()
  ).enabled,
  false,
);
for (const table of [
  "studio_portal_tokens",
  "studio_outbox",
  "studio_proposal_versions",
  "studio_proposal_publications",
])
  assert.equal(
    f.sqlite.prepare("SELECT count(*) n FROM " + table).get().n,
    0,
    table,
  );
assert.equal(
  f.sqlite
    .prepare(
      "SELECT count(*) n FROM studio_portal_memberships WHERE project_id=?",
    )
    .get(projectId).n,
  0,
);
f.sqlite.exec("DROP TABLE studio_document_template_versions");
assert.equal((await ownerPreparationReadiness(f.env)).ready, false);
assert.equal((await admin("customers")).status, 503);
f.sqlite.close();
console.log(
  "PASS owner-only email inquiry → customer/project → private proposal → preliminary pricing → safe preview/checklist; authorization, CSRF, duplicates, revision conflict and schema failure; portal, sharing, tokens, uploads and notifications stay disabled.",
);
