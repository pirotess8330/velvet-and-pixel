import assert from "node:assert/strict";
import vm from "node:vm";
import {
  handlePortal,
  issueToken,
  digest,
  inspectFile,
  portalReadiness,
} from "../portal/worker.mjs";
import { validateAnswers, schemaVersion } from "../portal/questionnaire.mjs";
import { portalAdminScript } from "../portal/admin-ui.mjs";
new vm.Script(portalAdminScript);
import { fixture } from "./fixtures/portal.mjs";
const f = fixture(),
  { sqlite, env, request } = f;
assert.equal(portalReadiness(env).ready, false);
assert.equal(
  (
    await (
      await handlePortal(
        new Request(env.PUBLIC_ORIGIN + "/api/portal/config"),
        env,
      )
    ).json()
  ).enabled,
  false,
);
assert.equal((await request("projects")).status, 401);
assert.equal((await request("redeem", "POST", { token: "bad" })).status, 401);
const link = await issueToken(env, "alice", "alice", "fixture");
assert.equal(
  sqlite.prepare("SELECT digest FROM studio_portal_tokens").get().digest,
  await digest(link.token),
);
assert.ok(
  !JSON.stringify(
    sqlite.prepare("SELECT * FROM studio_portal_tokens").get(),
  ).includes(link.token),
);
let r = await request("redeem", "POST", { token: link.token });
assert.equal(r.status, 200);
assert.match(r.headers.get("Set-Cookie"), /Secure; HttpOnly; SameSite=Lax/);
f.setCookie(r.headers.get("Set-Cookie").split(";")[0]);
assert.equal(
  (await request("redeem", "POST", { token: link.token })).status,
  401,
);
let b = await (await request("projects")).json();
assert.deepEqual(b.projects, [{ id: "alice", title: "alice project" }]);
assert.ok(!JSON.stringify(b).includes("DO-NOT-EXPOSE"));
assert.equal((await request("overview?project=bob")).status, 404);
assert.equal((await request("overview?project=alice")).status, 200);
assert.equal(
  (
    await request("questionnaire?project=alice", "PUT", {
      schemaVersion,
      revision: 0,
      answers: {
        businessName: "Example",
        types: ["portfolio"],
        workflows: "hidden",
      },
    })
  ).status,
  200,
);
assert.equal(
  JSON.parse(
    sqlite
      .prepare(
        "SELECT answers FROM studio_portal_questionnaires WHERE project_id='alice'",
      )
      .get().answers,
  ).workflows,
  undefined,
);
assert.equal(
  (
    await request("questionnaire?project=alice", "PUT", {
      schemaVersion,
      revision: 0,
      answers: {},
    })
  ).status,
  409,
);
assert.equal(
  (
    await request(
      "questionnaire?project=alice",
      "PUT",
      { schemaVersion, revision: 1, answers: {} },
      { Origin: "https://evil.invalid" },
    )
  ).status,
  403,
);
assert.equal(
  (
    await request(
      "questionnaire?project=alice",
      "PUT",
      { schemaVersion, revision: 1, answers: {} },
      { "Sec-Fetch-Site": "same-site" },
    )
  ).status,
  403,
);
const complete = {
  businessName: "Example",
  location: "Spokane",
  types: ["portfolio"],
  summary: "A portfolio",
  sensitive: "no",
};
assert.equal(
  (
    await request("questionnaire?project=alice", "PUT", {
      schemaVersion,
      revision: 1,
      answers: complete,
    })
  ).status,
  200,
);
assert.equal(
  (await request("submit?project=alice", "POST", { revision: 1 })).status,
  409,
);
assert.equal(
  (await request("submit?project=alice", "POST", { revision: 2 })).status,
  200,
);
assert.equal(
  (await request("submit?project=alice", "POST", { revision: 2 })).status,
  200,
);
assert.equal(
  sqlite.prepare("SELECT count(*) n FROM studio_portal_submissions").get().n,
  1,
);
assert.equal(
  (
    await request("questionnaire?project=alice", "PUT", {
      schemaVersion,
      revision: 2,
      answers: complete,
    })
  ).status,
  409,
);
assert.throws(() => validateAnswers({ ...complete, unexpected: "x" }));
assert.throws(() => validateAnswers({ types: ["portfolio"] }, true));
assert.throws(() =>
  inspectFile(new TextEncoder().encode("<script>bad</script>"), "text/plain"),
);
// Use the session cookie without exposing its value in output.
const sessionLink = await issueToken(env, "alice", "alice", "fixture");
const sr = await request("redeem", "POST", { token: sessionLink.token });
const sessionCookie = sr.headers.get("Set-Cookie").split(";")[0];
async function sendFile(bytes, type = "text/plain", project = "alice") {
  return handlePortal(
    new Request(env.PUBLIC_ORIGIN + "/api/portal/assets?project=" + project, {
      method: "POST",
      headers: {
        Origin: env.PUBLIC_ORIGIN,
        "X-VP-Portal": "1",
        "CF-Connecting-IP": "192.0.2.1",
        "X-VP-Filename": "notes.txt",
        "X-VP-Category": "written-content",
        "Content-Type": type,
        Cookie: sessionCookie,
      },
      body: bytes,
    }),
    env,
    f.options,
  );
}
r = await sendFile("private project notes");
assert.equal(r.status, 201);
const asset = (await r.json()).asset;
assert.equal(
  (await request("download?project=alice&asset=" + asset)).status,
  404,
);
assert.equal(
  (await (await sendFile("private project notes")).json()).duplicate,
  true,
);
assert.equal(f.objects.size, 1);
assert.equal((await sendFile("not an image", "image/png")).status, 415);
assert.equal((await sendFile("other", "text/plain", "bob")).status, 404);
assert.equal(
  (await sendFile(new Uint8Array(10 * 1024 * 1024 + 1))).status,
  413,
);
sqlite
  .prepare("UPDATE studio_portal_assets SET state='approved' WHERE id=?")
  .run(asset);
r = await request("download?project=alice&asset=" + asset);
assert.equal(r.status, 200);
assert.equal(await r.text(), "private project notes");
assert.match(r.headers.get("Content-Disposition"), /attachment/);
assert.equal(r.headers.get("Content-Type"), "application/octet-stream");
const generic = await (
  await request("request-link", "POST", { email: "alice@example.invalid" })
).json();
assert.deepEqual(
  await (
    await request("request-link", "POST", { email: "nobody@example.invalid" })
  ).json(),
  generic,
);
const expired = await issueToken(env, "alice", "alice", "fixture");
sqlite
  .prepare("UPDATE studio_portal_tokens SET expires_at=0 WHERE digest=?")
  .run(expired.digest);
assert.equal(
  (await request("redeem", "POST", { token: expired.token })).status,
  401,
);
sqlite
  .prepare(
    "UPDATE studio_portal_memberships SET state='revoked' WHERE customer_id='alice'",
  )
  .run();
assert.equal((await request("overview?project=alice")).status, 404);
assert.equal((await request("logout", "POST", {})).status, 200);
assert.equal((await request("projects")).status, 401);
console.log(
  "Portal: migrations, hashed tokens, replay/expiry, private sessions, CSRF, tenant separation, questionnaire revisions/submission, quarantine/dedup/download, request privacy and revocation passed. No email sent.",
);

// All owner operations use the production Access verifier with a signed, isolated fixture assertion.
const { ownerFixture } = await import("./fixtures/portal.mjs");
const af = fixture(),
  owner = await ownerFixture(af.env);
const options = { ...af.options, fetcher: owner.fetcher };
async function admin(name, data, jwt = owner.jwt) {
  return handlePortal(
    new Request(
      af.env.PUBLIC_ORIGIN + "/admin/marketing/studio/api/portal/" + name,
      {
        method: data ? "POST" : "GET",
        headers: {
          Origin: af.env.PUBLIC_ORIGIN,
          "Content-Type": "application/json",
          "X-VP-Admin": "1",
          "Cf-Access-Jwt-Assertion": jwt,
        },
        body: data ? JSON.stringify(data) : undefined,
      },
    ),
    af.env,
    options,
  );
}
assert.equal((await admin("projects", null, "")).status, 401);
assert.equal((await admin("projects")).status, 200);
let created = await admin("create-project", {
  customerId: "alice",
  title: "New private project",
  businessName: "Example business",
});
assert.equal(created.status, 201);
const newProject = (await created.json()).projectId;
const record = JSON.parse(
  af.sqlite
    .prepare("SELECT profile FROM studio_projects WHERE id=?")
    .get(newProject).profile,
);
assert.equal(record.publication.status, "draft");
assert.equal(record.permission.arrangement, "confidential");
assert.deepEqual(record.permission.channels, []);
assert.equal(
  (
    await admin("create-project", {
      customerId: "unknown",
      title: "No",
      businessName: "No",
    })
  ).status,
  404,
);
assert.equal(
  (await admin("invite", { projectId: newProject, customerId: "bob" })).status,
  404,
);
const invited = await admin("invite", {
  projectId: newProject,
  customerId: "alice",
});
assert.equal(invited.status, 201);
const invitation = await invited.json();
assert.equal(invitation.delivery, "not-sent");
assert.ok(invitation.url.includes("/portal/#token="));
let history = await (await admin("onboarding?project=" + newProject)).json();
assert.ok(!JSON.stringify(history).includes(invitation.url));
assert.equal(
  (
    await admin("checklist", {
      projectId: newProject,
      item: "agreement",
      state: "complete",
      evidence: "",
    })
  ).status,
  400,
);
assert.equal(
  (
    await admin("checklist", {
      projectId: newProject,
      item: "requirements",
      state: "complete",
      evidence: "Synthetic administrative test evidence",
    })
  ).status,
  200,
);
assert.equal(
  (
    await admin("checklist", {
      projectId: newProject,
      item: "unknown",
      state: "complete",
      evidence: "bad",
    })
  ).status,
  400,
);
assert.equal(
  (await admin("revoke", { projectId: newProject, customerId: "alice" }))
    .status,
  200,
);
assert.equal(
  af.sqlite
    .prepare("SELECT state FROM studio_portal_memberships WHERE project_id=?")
    .get(newProject).state,
  "revoked",
);
const replay = fixture();
const race = await issueToken(replay.env, "alice", "alice", "fixture");
const rs = await Promise.all([
  replay.request("redeem", "POST", { token: race.token }),
  replay.request("redeem", "POST", { token: race.token }),
]);
assert.deepEqual(rs.map((r) => r.status).sort(), [200, 401]);
assert.equal(
  replay.sqlite.prepare("SELECT count(*) n FROM studio_portal_sessions").get()
    .n,
  1,
);
console.log(
  "Portal owner authorization, private project creation, guarded invitations/checklists, revocation and simultaneous token redemption passed.",
);
// Submission review must persist both customer feedback and separately private owner notes.
af.sqlite
  .prepare(
    "UPDATE studio_portal_questionnaires SET answers=?,state='submitted',revision=1 WHERE project_id='alice'",
  )
  .run(JSON.stringify(complete));
af.sqlite
  .prepare(
    "INSERT INTO studio_portal_submissions VALUES('review-fixture','alice',1,1,?,'alice',?)",
  )
  .run(JSON.stringify(complete), Math.floor(Date.now() / 1000));
assert.equal(
  (
    await admin("review", {
      projectId: "alice",
      submissionId: "review-fixture",
      decision: "revision-requested",
      customerMessage: "Please clarify your content.",
      internalNote: "PRIVATE-OWNER-ONLY",
    })
  ).status,
  200,
);
assert.equal(
  af.sqlite
    .prepare(
      "SELECT state FROM studio_portal_questionnaires WHERE project_id='alice'",
    )
    .get().state,
  "revision-requested",
);
assert.equal(
  af.sqlite
    .prepare(
      "SELECT internal_note FROM studio_portal_reviews WHERE submission_id='review-fixture'",
    )
    .get().internal_note,
  "PRIVATE-OWNER-ONLY",
);
const mail = fixture();
mail.env.PORTAL_EMAIL_ENABLED = "true";
mail.env.PORTAL_EMAIL_URL = "https://delivery.example.invalid/portal";
mail.env.PORTAL_EMAIL_TOKEN = "synthetic-not-a-real-secret";
const jobs = [],
  deliveries = [];
mail.options.waitUntil = (p) => jobs.push(p);
mail.options.fetcher = async (u, options) => {
  assert.equal(String(u), mail.env.PORTAL_EMAIL_URL);
  deliveries.push(JSON.parse(options.body));
  return new Response("", { status: 202 });
};
assert.equal(
  (
    await mail.request("request-link", "POST", {
      email: "alice@example.invalid",
    })
  ).status,
  202,
);
await Promise.all(jobs);
assert.equal(deliveries.length, 1);
assert.equal(deliveries[0].to, "alice@example.invalid");
assert.ok(deliveries[0].signinUrl.includes("/portal/#token="));
await mail.request("request-link", "POST", {
  email: "unknown@example.invalid",
});
await Promise.all(jobs);
assert.equal(deliveries.length, 1);
assert.equal(
  mail.sqlite.prepare("SELECT count(*) n FROM studio_customers").get().n,
  2,
);
mail.options.fetcher = async () => new Response("", { status: 503 });
await mail.request("request-link", "POST", { email: "bob@example.invalid" });
await Promise.all(jobs);
assert.ok(
  mail.sqlite
    .prepare(
      "SELECT revoked_at FROM studio_portal_tokens WHERE customer_id='bob'",
    )
    .get().revoked_at,
);
console.log(
  "Portal persisted revision review, private notes and intercepted transactional success/failure/unknown-account tests passed.",
);
assert.throws(
  () =>
    sqlite.prepare("UPDATE studio_portal_submissions SET answers='{}'").run(),
  /immutable/,
);
assert.throws(
  () => sqlite.prepare("DELETE FROM studio_portal_submissions").run(),
  /privacy/,
);
const recorded = await admin("customers", {
  name: "Synthetic contact",
  email: "new@example.invalid",
  businessName: "Synthetic business",
});
assert.equal(recorded.status, 201);
const recordedAgain = await admin("customers", {
  name: "Another",
  email: "new@example.invalid",
  businessName: "Another",
});
assert.equal(recordedAgain.status, 200);
assert.equal((await recordedAgain.json()).invitationSent, false);
const failUpload = fixture(),
  uploadLink = await issueToken(failUpload.env, "alice", "alice", "fixture");
const uploadSession = await failUpload.request("redeem", "POST", {
  token: uploadLink.token,
});
const uploadCookie = uploadSession.headers.get("Set-Cookie").split(";")[0];
failUpload.env.STUDIO_PRIVATE_ASSETS.put = async () => {
  throw Error("Synthetic storage failure");
};
const failure = await handlePortal(
  new Request(
    failUpload.env.PUBLIC_ORIGIN + "/api/portal/assets?project=alice",
    {
      method: "POST",
      headers: {
        Origin: failUpload.env.PUBLIC_ORIGIN,
        "X-VP-Portal": "1",
        "CF-Connecting-IP": "192.0.2.1",
        "X-VP-Filename": "failed.txt",
        "X-VP-Category": "reference",
        "Content-Type": "text/plain",
        Cookie: uploadCookie,
      },
      body: "Synthetic upload failure fixture",
    },
  ),
  failUpload.env,
  failUpload.options,
);
assert.equal(failure.status, 503);
assert.equal(
  failUpload.sqlite.prepare("SELECT count(*) n FROM studio_portal_assets").get()
    .n,
  0,
);
console.log(
  "Portal immutable snapshots, explicit customer creation/deduplication and failed-storage cleanup passed.",
);
assert.throws(
  () => validateAnswers({ ...complete, businessName: "   " }, true),
  /required/,
);
assert.throws(
  () =>
    validateAnswers(
      { ...complete, website: "https://user:password@example.invalid" },
      true,
    ),
  /credentials/,
);
const quota = fixture();
for (let i = 0; i < 100; i++)
  quota.sqlite
    .prepare(
      "INSERT INTO studio_portal_assets(id,project_id,customer_id,object_key,digest,filename,category,media_type,size,state,created_at) VALUES(?,'bob','bob',?,?,'fixture.txt','reference','text/plain',1,'quarantined',0)",
    )
    .run("quota-" + i, "quota/" + i, "digest-" + i);
assert.throws(
  () =>
    quota.sqlite
      .prepare(
        "INSERT INTO studio_portal_assets(id,project_id,customer_id,object_key,digest,filename,category,media_type,size,state,created_at) VALUES('over-quota','bob','bob','quota/overflow','overflow','fixture.txt','reference','text/plain',1,'quarantined',0)",
      )
      .run(),
  /allowance/,
);
const inv = await admin("invite", { projectId: "alice", customerId: "alice" });
const invBody = await inv.json();
assert.equal(
  (
    await admin("revoke-invitation", {
      projectId: "alice",
      reference: invBody.reference,
    })
  ).status,
  200,
);
assert.ok(
  af.sqlite
    .prepare("SELECT revoked_at FROM studio_portal_tokens WHERE digest=?")
    .get(invBody.reference).revoked_at,
);
console.log(
  "Portal required-field/credential-URL validation, atomic upload allowance and individual invitation revocation passed.",
);
