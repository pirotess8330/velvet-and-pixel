import assert from "node:assert/strict";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { handlePortal, issueToken } from "../portal/worker.mjs";
import {
  validateTemplate,
  resolveTemplate,
  templateApproval,
  hash,
  validateProposal,
} from "../conversion/model.mjs";
const f = fixture(),
  owner = await ownerFixture(f.env),
  options = { ...f.options, fetcher: owner.fetcher };
async function admin(route, data, jwt = owner.jwt) {
  return handlePortal(
    new Request(
      f.env.PUBLIC_ORIGIN + "/admin/marketing/studio/api/portal/" + route,
      {
        method: data ? "POST" : "GET",
        headers: {
          Origin: f.env.PUBLIC_ORIGIN,
          "Content-Type": "application/json",
          "X-VP-Admin": "1",
          "Cf-Access-Jwt-Assertion": jwt,
        },
        body: data ? JSON.stringify(data) : undefined,
      },
    ),
    f.env,
    options,
  );
}
const content = {
  title: "Portfolio <script>alert(1)</script>",
  summary: "Creative business project",
  deliverables: "Five pages",
  internalNotes: "DO-NOT-EXPOSE-OWNER",
  selection: {
    packageId: "professional-portfolio",
    professionId: "visual-artists",
    localRequested: true,
    upgrades: [{ id: "additional-page", quantity: 2 }],
  },
};
// Match the canonical upgrade identifier rather than inventing source options.
const { catalog } = await import("../lib/pricing.mjs");
content.selection.upgrades = [
  {
    id: catalog.upgrades.find(
      (x) => x.name === "Additional standard website page",
    ).id,
    quantity: 2,
  },
];
assert.equal((await admin("proposal?project=alice", null, "")).status, 401);
assert.equal(
  (await admin("proposal-save", { projectId: "alice", revision: 8, content }))
    .status,
  409,
);
assert.equal(
  f.sqlite.prepare("SELECT count(*) n FROM studio_proposal_drafts").get().n,
  0,
);
let r = await admin("proposal-save", {
  projectId: "alice",
  revision: 0,
  content,
});
assert.equal(r.status, 200, await r.clone().text());
let saved = await r.json();
let preview = await admin("proposal-preview?project=alice");
assert.equal(preview.status, 200);
assert.ok(!(await preview.text()).includes("DO-NOT-EXPOSE-OWNER"));
assert.equal(
  f.sqlite.prepare("SELECT count(*) n FROM studio_proposal_versions").get().n,
  0,
);
assert.deepEqual((await (await admin('proposal?project=alice')).json()).eligibility,{businessId:'alice',state:'not-reviewed'});
assert.equal(saved.pricing.estimate.baseCents, 40000);
assert.equal(saved.pricing.eligibilityStatus, "pending");
assert.ok(saved.pricing.proposedUpgradeIds.length);
assert.equal(saved.pricing.localPricing.standardBaseCents, 50000);
assert.equal(saved.pricing.localPricing.standardTotalCents - saved.pricing.localPricing.discountCents, saved.pricing.estimate.oneTimeCents);
assert.equal(f.sqlite.prepare('SELECT count(*) n FROM studio_eligibility_reviews').get().n, 0);
assert.ok(saved.pricing.blockers.some(x => x.includes('approval pending')));
assert.equal(
  (await admin("proposal-save", { projectId: "alice", revision: 0, content }))
    .status,
  409,
);
assert.equal(
  (await admin("proposal-share", { projectId: "alice", revision: 0 })).status,
  409,
);
const token = await issueToken(f.env, "alice", "alice", "fixture");
r = await f.request("redeem", "POST", { token: token.token });
f.setCookie(r.headers.get("Set-Cookie").split(";")[0]);
assert.deepEqual(
  (await (await f.request("proposals?project=alice")).json()).versions,
  [],
);
r = await admin("proposal-share", { projectId: "alice", revision: 1 });
assert.equal(r.status, 200, await r.clone().text());
const version = (await r.json()).versionId;
assert.equal((await f.request("proposal-preview?project=alice")).status, 405);
let customer = await (await f.request("proposals?project=alice")).json();
assert.equal(customer.versions.length, 1);
assert.equal(customer.eligibility, undefined, 'owner review metadata is not a customer API field');
assert.ok(!JSON.stringify(customer).includes("DO-NOT-EXPOSE"));
assert.ok(!JSON.stringify(customer).includes("eligibilityReference"));
assert.equal(customer.versions[0].snapshot.acceptanceEnabled, false);
assert.equal((await f.request("proposals?project=bob")).status, 404);
assert.equal(
  (
    await f.request("proposal-save?project=alice", "POST", {
      revision: 1,
      content,
    })
  ).status,
  405,
);
let print = await f.request("proposal-print?project=alice&version=" + version);
assert.equal(print.status, 200);
const html = await print.text();
assert.ok(!html.includes("<script>"));
assert.ok(html.includes("&lt;script&gt;"));
assert.ok(!html.includes("NaN"));
assert.ok(!html.includes("DO-NOT-EXPOSE"));
assert.match(html, /Standard development subtotal/);
assert.match(html, /Proposed Spokane Local Business discount/);
assert.match(html, /Spokane eligibility approval pending/);
assert.equal(f.sqlite.prepare('SELECT count(*) n FROM studio_eligibility_reviews').get().n, 0);
assert.match(
  print.headers.get("Content-Security-Policy"),
  /default-src 'none'/,
);
const response = {
  versionId: version,
  requestId: crypto.randomUUID(),
  action: "questions",
  message: "Please clarify scope.",
};
for (let i = 0; i < 2; i++)
  assert.equal(
    (await f.request("proposal-response?project=alice", "POST", response))
      .status,
    200,
  );
assert.equal(
  f.sqlite.prepare("SELECT count(*) n FROM studio_proposal_responses").get().n,
  1,
);
assert.equal(
  (
    await f.request("proposal-response?project=alice", "POST", {
      ...response,
      message: "Changed replay",
    })
  ).status,
  409,
);
assert.equal(
  (
    await f.request("proposal-response?project=alice", "POST", {
      ...response,
      action: "accept",
    })
  ).status,
  400,
);
assert.throws(
  () =>
    f.sqlite.prepare("UPDATE studio_proposal_versions SET snapshot='{}'").run(),
  /immutable/,
);
// Old shared prices remain frozen when future draft selections change.
const updated = structuredClone(content);
updated.selection.packageId = "business-website";
updated.selection.upgrades = [];
r = await admin("proposal-save", {
  projectId: "alice",
  revision: 1,
  content: updated,
});
assert.equal(r.status, 200);
assert.equal((await r.json()).pricing.estimate.baseCents, 85000);
assert.equal(
  JSON.parse(
    f.sqlite
      .prepare("SELECT snapshot FROM studio_proposal_versions WHERE id=?")
      .get(version).snapshot,
  ).pricing.estimate.baseCents,
  40000,
);
const parallel = await Promise.all([
  admin("proposal-save", { projectId: "alice", revision: 2, content: updated }),
  admin("proposal-save", { projectId: "alice", revision: 2, content: updated }),
]);
assert.deepEqual(parallel.map((x) => x.status).sort(), [200, 409]);
// Eligibility changes between draft and share require a new owner-reviewed draft.
f.sqlite
  .prepare(
    "INSERT INTO studio_eligibility_reviews VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
  )
  .run(
    "review",
    "alice",
    "alice",
    "visual-artists",
    "Spokane",
    "approved",
    "manual-owner-review",
    "2026-12-19",
    "fixture",
    null,
    "private evidence",
    "fixture",
    "2026-12-19",
  );
assert.equal(
  (await admin("proposal-share", { projectId: "alice", revision: 3 })).status,
  409,
);
assert.equal(
  (
    await admin("proposal-save", {
      projectId: "alice",
      revision: 3,
      content: updated,
    })
  ).status,
  200,
);
assert.equal(
  JSON.parse(
    f.sqlite.prepare("SELECT pricing FROM studio_proposal_drafts").get()
      .pricing,
  ).eligibilityStatus,
  "approved",
);
assert.deepEqual((await (await admin('proposal?project=alice')).json()).eligibility,{businessId:'alice',state:'approved'});
const shared = await admin("proposal-share", {
  projectId: "alice",
  revision: 4,
});
assert.equal(shared.status, 200, await shared.clone().text());
const t = {
  templateId: "vp-commercial-03",
  version: "fixture-1",
  masterRevision: "synthetic-not-approved",
  fields: [{ key: "customer", label: "Customer", required: true }],
  sections: [{ title: "Fixture only", paragraphs: ["Hello {{customer}}."] }],
};
assert.equal(
  templateApproval(validateTemplate(t), await hash(t)).approved,
  false,
);
assert.throws(() => resolveTemplate(t, {}), /Required/);
assert.equal(
  resolveTemplate(t, { customer: "Alice" })[0].paragraphs[0],
  "Hello Alice.",
);
assert.throws(
  () =>
    validateTemplate({
      ...t,
      sections: [{ title: "Unknown {{secret}}", paragraphs: [] }],
    }),
  /undeclared/,
);
r = await admin("proposal-template-import", {
  projectId: "alice",
  template: t,
});
assert.equal(r.status, 200);
const imported = await r.json();
assert.equal(imported.executionEnabled, false);
assert.equal(
  (
    await admin("proposal-template-import", {
      projectId: "alice",
      template: { ...t, sections: [{ title: "Changed", paragraphs: [] }] },
    })
  ).status,
  409,
);
const plan = {
  projectId: "alice",
  versionId: version,
  templateVersionId: imported.templateId,
};
for (let i = 0; i < 2; i++) {
  r = await admin("proposal-document-plan", plan);
  assert.equal(r.status, 200);
  const p = await r.json();
  assert.equal(p.state, "blocked");
  assert.equal(p.pdfGenerated, false);
  assert.ok(p.blockers.some((x) => x.includes("approved")));
}
assert.equal(
  f.sqlite
    .prepare("SELECT count(*) n FROM studio_document_artifact_requests")
    .get().n,
  1,
);
assert.equal(f.objects.size, 0);
assert.equal(
  (
    await admin("proposal-withdraw", {
      projectId: "alice",
      versionId: version,
      reason: "Revised scope",
    })
  ).status,
  200,
);
assert.equal(
  (await f.request("proposal-print?project=alice&version=" + version)).status,
  404,
);
assert.equal(
  (
    await f.request("proposal-response?project=alice", "POST", {
      ...response,
      requestId: crypto.randomUUID(),
    })
  ).status,
  404,
);
assert.throws(
  () => validateProposal({ ...content, reviewBy: "2026-99-99" }),
  /Invalid review date/,
);
console.log(
  "Conversion: owner authorization, tenant isolation, CAS races, frozen prices, conditional local proposal pricing without eligibility grants, explicit sharing/withdrawal, idempotent nonbinding responses, escaped stationery, immutable draft imports and blocked/deduplicated final artifacts passed. No email, payment or permanent PDF generated.",
);
