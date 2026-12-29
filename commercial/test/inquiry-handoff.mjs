import assert from "node:assert/strict";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { readinessSchemaSql } from "../scripts/native-build.mjs";
import { handleStudio } from "../worker.mjs";
const f = fixture(),
  owner = await ownerFixture(f.env);
f.env.PORTAL_ENABLED = "false";
f.env.STUDIO_ENABLED = "false";
delete f.env.STUDIO_PRIVATE_ASSETS;
delete f.env.PORTAL_RATE_SALT;
assert.equal(f.sqlite.prepare(readinessSchemaSql).get().inquiry_handoff, 1);
const base = "/admin/marketing/studio/api/";
const call = (route, data, extra = {}, method = data ? "POST" : "GET") =>
  handleStudio(
    new Request(f.env.PUBLIC_ORIGIN + base + route, {
      method,
      headers: {
        Origin: f.env.PUBLIC_ORIGIN,
        "Content-Type": "application/json",
        "X-VP-Admin": "1",
        "Cf-Access-Jwt-Assertion": owner.jwt,
        ...extra,
      },
      body: data ? JSON.stringify(data) : undefined,
    }),
    f.env,
    { fetcher: owner.fetcher },
  );
const input = {
  requestId: crypto.randomUUID(),
  name: "Synthetic <img src=x onerror=alert(1)>",
  email: "LEAD@example.invalid",
  businessName: "Synthetic studio",
  location: "Spokane",
  website: "https://example.invalid/",
  description: "A portfolio requested in an existing email conversation.",
  budget: "To discuss",
  timeline: "Next month",
};
const counts = () =>
  Object.fromEntries(
    [
      "studio_customers",
      "studio_businesses",
      "studio_projects",
      "studio_inquiries",
      "studio_inquiry_projects",
    ].map((t) => [t, f.sqlite.prepare("SELECT count(*) n FROM " + t).get().n]),
  );
assert.equal(
  (await call("email-inquiries", input, { "Cf-Access-Jwt-Assertion": "" }))
    .status,
  401,
);
assert.equal(
  (await call("email-inquiries", input, { Origin: "https://evil.invalid" }))
    .status,
  403,
);
assert.equal(
  (await call("email-inquiries", input, { "X-VP-Admin": "" })).status,
  403,
);
for (const patch of [
  { dataConsent: true },
  { description: "short" },
  { email: "bad\n@example.invalid" },
  { website: "https://user:secret@example.invalid" },
])
  assert.equal(
    (await call("email-inquiries", { ...input, ...patch })).status,
    400,
  );
assert.equal(counts().studio_inquiries, 0);
const responses = await Promise.all([
  call("email-inquiries", input),
  call("email-inquiries", input),
]);
assert.deepEqual(responses.map((r) => r.status).sort(), [200, 201]);
const a = await responses[0].json(),
  b = await responses[1].json();
assert.equal(a.reference, b.reference);
assert.equal(a.customerId, b.customerId);
assert.equal(counts().studio_customers, 3);
assert.equal(counts().studio_inquiries, 1);
assert.equal(
  (
    await call("email-inquiries", {
      ...input,
      description: "Changed contents cannot replace a saved inquiry.",
    })
  ).status,
  409,
);
const detail = await (await call("inquiries/" + a.reference)).json();
assert.equal(detail.inquiry.payload.email, "lead@example.invalid");
assert.equal(detail.inquiry.payload.source, "owner-recorded-email");
assert.equal(detail.inquiry.payload.recordedBy, "owner@example.invalid");
assert.ok(!("dataConsent" in detail.inquiry.payload));
assert.ok(!("privacyPolicyVersion" in detail.inquiry.payload));
assert.equal(detail.notification, null);
assert.equal(detail.project, null);
const projectRequest = {
  customerId: a.customerId,
  inquiryId: a.reference,
  businessName: input.businessName,
  title: "Synthetic email portfolio",
};
const before = counts();
assert.equal(
  (
    await call("portal/create-project", {
      ...projectRequest,
      customerId: "bob",
    })
  ).status,
  409,
);
assert.deepEqual(counts(), before);
const projects = await Promise.all([
  call("portal/create-project", projectRequest),
  call("portal/create-project", projectRequest),
]);
assert.deepEqual(projects.map((r) => r.status).sort(), [200, 201]);
const p = await projects[0].json(),
  p2 = await projects[1].json();
assert.equal(p.projectId, p2.projectId);
assert.equal(counts().studio_projects, 3);
assert.equal(counts().studio_businesses, 3);
assert.equal(counts().studio_inquiry_projects, 1);
const saved = await (await call("inquiries/" + a.reference)).json();
assert.equal(saved.project.id, p.projectId);
assert.equal(saved.inquiry.status, "reviewing");
const brief = await (
  await call("portal/onboarding?project=" + p.projectId)
).json();
assert.equal(brief.inquiry.id, a.reference);
assert.equal(JSON.parse(brief.inquiry.payload).description, input.description);
const exact = await (
  await call("portal/projects?project=" + p.projectId)
).json();
assert.equal(exact.projects.length, 1);
assert.equal(exact.projects[0].id, p.projectId);
const content = {
  title: "Synthetic proposal",
  summary: input.description,
  deliverables: "Portfolio gallery and contact pages",
  internalNotes: "OWNER-ONLY-HANDOFF-NOTE",
  selection: {
    packageId: "professional-portfolio",
    professionId: "visual-artists",
    localRequested: true,
    upgrades: [],
    recurringIds: [],
  },
};
let r = await call("portal/proposal-save", {
  projectId: p.projectId,
  revision: 0,
  content,
});
assert.equal(r.status, 200, await r.clone().text());
assert.equal((await r.json()).pricing.estimate.baseCents, 50000);
r = await call("portal/proposal-preview?project=" + p.projectId);
assert.equal(r.status, 200);
const preview = await r.text();
assert.ok(preview.includes(input.description));
assert.ok(!preview.includes(content.internalNotes));
assert.equal(
  (await call("portal/proposal-share", { projectId: p.projectId, revision: 1 }))
    .status,
  503,
);
assert.equal(
  (
    await call("portal/invite", {
      projectId: p.projectId,
      customerId: a.customerId,
    })
  ).status,
  503,
);
// A second correspondence record can share the customer without overwriting it.
const second = await (
  await call("email-inquiries", {
    ...input,
    requestId: crypto.randomUUID(),
    name: "Another received name",
  })
).json();
assert.equal(second.customerId, a.customerId);
assert.equal(counts().studio_customers, 3);
await call("inquiries/" + second.reference, { status: "closed" }, {}, "PUT");
assert.equal(
  (
    await call("portal/create-project", {
      ...projectRequest,
      inquiryId: second.reference,
    })
  ).status,
  409,
);
assert.equal(counts().studio_projects, 3);
for (const table of [
  "studio_outbox",
  "studio_portal_tokens",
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
    .get(p.projectId).n,
  0,
);
const publicResponse = await handleStudio(
  new Request(f.env.PUBLIC_ORIGIN + "/api/studio/inquiries", {
    method: "POST",
    headers: {
      Origin: f.env.PUBLIC_ORIGIN,
      "Content-Type": "application/json",
    },
    body: "{}",
  }),
  f.env,
  { fetcher: owner.fetcher },
);
assert.equal(publicResponse.status, 503);
const conflictId = crypto.randomUUID();
const beforeConflict = counts();
const conflict = await Promise.all([
  call("email-inquiries", {
    ...input,
    requestId: conflictId,
    email: "race-a@example.invalid",
  }),
  call("email-inquiries", {
    ...input,
    requestId: conflictId,
    email: "race-b@example.invalid",
  }),
]);
assert.deepEqual(conflict.map((r) => r.status).sort(), [201, 409]);
assert.equal(counts().studio_customers, beforeConflict.studio_customers + 1);
assert.equal(counts().studio_inquiries, beforeConflict.studio_inquiries + 1);
f.sqlite.exec("DROP TABLE studio_inquiry_projects");
assert.equal(
  (await call("email-inquiries", { ...input, requestId: crypto.randomUUID() }))
    .status,
  503,
);
f.sqlite.close();
console.log(
  "PASS owner-recorded email inquiry → deduplicated customer → single linked project → original brief → private proposal/preview; authenticated/CSRF-only, replay and concurrent handoff protection, no fabricated consent, invitations, notifications or public intake activation.",
);
