import assert from "node:assert/strict";
import vm from "node:vm";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { handleStudio } from "../worker.mjs";
import { readinessScript, readinessHtml } from "../readiness-ui.mjs";
import { verifyTurnstile } from "../lib/turnstile.mjs";
const f = fixture(),
  owner = await ownerFixture(f.env),
  sent = [];
Object.assign(f.env, {
  STUDIO_ENABLED: "false",
  PORTAL_ENABLED: "false",
  STUDIO_TURNSTILE_SITE_KEY: "synthetic-public-key",
  STUDIO_TURNSTILE_SECRET: "PRIVATE-TURNSTILE",
  STUDIO_RATE_SALT: "PRIVATE-RATE-SALT".repeat(3),
  STUDIO_NOTIFY_TRANSPORT: "cloudflare-email",
  STUDIO_NOTIFY_FROM: "projects@velvetandpixel.com",
  STUDIO_EMAIL: {
    send: async (message) => {
      sent.push(message);
      return { messageId: "synthetic-" + sent.length };
    },
  },
});
let verdict = {
    success: true,
    hostname: new URL(f.env.PUBLIC_ORIGIN).hostname,
    action: "studio-inquiry",
  },
  verifyCalls = 0;
const fetcher = async (u, opts) => {
  if (String(u).includes("/turnstile/")) {
    verifyCalls++;
    assert.equal(opts.redirect, "manual");
    assert.equal(opts.body.get("response"), "synthetic-token");
    return Response.json(verdict);
  }
  return owner.fetcher(u, opts);
};
const path = "/admin/marketing/studio",
  api = path + "/api/readiness";
const req = (p = api, body, jwt = owner.jwt, headers = {}) =>
  new Request(f.env.PUBLIC_ORIGIN + p, {
    method: body ? "POST" : "GET",
    headers: {
      Origin: f.env.PUBLIC_ORIGIN,
      "Sec-Fetch-Site": "same-origin",
      "Content-Type": "application/json",
      "X-VP-Admin": "1",
      ...(jwt ? { "Cf-Access-Jwt-Assertion": jwt } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
const call = (...a) => handleStudio(req(...a), f.env, { fetcher });
const value = (kind) => ({ id: crypto.randomUUID(), kind, confirm: true });
assert.equal((await call(api, undefined, null)).status, 401);
assert.equal(
  (
    await call(api, value("email"), owner.jwt, {
      Origin: "https://wrong.example.invalid",
    })
  ).status,
  403,
);
assert.equal(
  (await call(api, value("email"), owner.jwt, { "X-VP-Admin": "" })).status,
  403,
);
assert.equal(sent.length, 0);
let r = await call();
assert.equal(r.status, 200);
let status = await r.json();
assert.equal(status.publicSubmissionsEnabled, false);
assert.equal(status.checks.databaseSchema, true);
assert.equal(status.governance.ready, false);
assert.equal(status.turnstileSiteKey, "synthetic-public-key");
assert(!JSON.stringify(status).includes("PRIVATE-"));
assert.equal(r.headers.get("Cache-Control"), "private, no-store");
const page = await call(path + "/readiness");
assert.equal(page.status, 200);
assert(
  page.headers
    .get("Content-Security-Policy")
    .includes("frame-src https://challenges.cloudflare.com"),
);
assert(
  !(await call(path + "/")).headers
    .get("Content-Security-Policy")
    .includes("challenges.cloudflare.com"),
);
assert.equal(
  (await call(api, { ...value("database"), confirm: false })).status,
  400,
);
const baseline = f.sqlite
  .prepare("SELECT count(*) AS n FROM studio_customers")
  .get().n;
const db = value("database");
r = await call(api, db);
assert.equal((await r.json()).state, "passed");
assert.equal((await (await call(api, db)).json()).id, db.id);
assert.equal(
  f.sqlite
    .prepare("SELECT count(*) AS n FROM studio_readiness_checks WHERE id=?")
    .get(db.id).n,
  1,
);
assert.equal(
  f.sqlite.prepare("SELECT count(*) AS n FROM studio_customers").get().n,
  baseline,
);
assert.equal((await call(api, { ...db, kind: "email" })).status, 409);
const mail = value("email");
const parallel = await Promise.all([call(api, mail), call(api, mail)]);
assert(parallel.every((r) => r.status === 200));
assert.equal(sent.length, 1);
assert.equal(sent[0].to, "projects@velvetandpixel.com");
assert(sent[0].subject.includes("test"));
assert(sent[0].text.includes("not a customer inquiry"));
assert(!sent[0].text.includes("PRIVATE-"));
assert(sent[0].text.includes(mail.id));
assert.equal((await (await call(api, mail)).json()).state, "passed");
assert.equal(sent.length, 1);
assert.equal((await call(api, value("email"))).status, 429);
const confirmed = await (
  await call(api, { id: mail.id, kind: "email-receipt", confirm: true })
).json();
assert(confirmed.receipt_confirmed_at);
assert.equal(confirmed.receipt_confirmed_by, f.env.OWNER_EMAILS);
assert.equal(sent.length, 1);
assert.equal((await call(api, { ...value("email-receipt") })).status, 404);
assert.equal(
  (await call(api, { id: db.id, kind: "email-receipt", confirm: true })).status,
  404,
);
// Provider failures never trigger an automatic resend, including an uncertain acceptance.
f.sqlite
  .prepare(
    "UPDATE studio_readiness_checks SET send_slot=NULL WHERE kind='email'",
  )
  .run();
f.env.STUDIO_EMAIL.send = async () => {
  sent.push("uncertain");
  throw Error("PRIVATE-provider-error");
};
const uncertain = value("email");
let result = await (await call(api, uncertain)).json();
assert.equal(result.state, "unknown");
assert.equal(result.failure_code, "delivery-unknown");
assert(!JSON.stringify(result).includes("PRIVATE-"));
await call(api, uncertain);
assert.equal(sent.length, 2);
f.sqlite
  .prepare(
    "UPDATE studio_readiness_checks SET send_slot=NULL WHERE kind='email'",
  )
  .run();
f.env.STUDIO_EMAIL.send = async () => {
  throw Object.assign(Error("PRIVATE-config-error"), {
    code: "E_SENDER_NOT_VERIFIED",
  });
};
result = await (await call(api, value("email"))).json();
assert.equal(result.state, "failed");
assert.equal(result.failure_code, "E_SENDER_NOT_VERIFIED");
const turn = () => ({ ...value("turnstile"), token: "synthetic-token" });
assert.equal((await (await call(api, turn())).json()).state, "passed");
for (const bad of [
  { ...verdict, hostname: "wrong.example.invalid" },
  { ...verdict, action: "other" },
  { ...verdict, success: false },
]) {
  verdict = bad;
  assert.equal((await (await call(api, turn())).json()).state, "failed");
}
assert.equal(verifyCalls, 4);
const check = (verdict, env = f.env) =>
  verifyTurnstile(env, req(), "PRIVATE-token", crypto.randomUUID(), async () =>
    Response.json(verdict),
  );
for (const [provider, expected] of [
  ["invalid-input-secret", "turnstile-secret-invalid"],
  ["missing-input-secret", "turnstile-secret-missing"],
  ["invalid-input-response", "turnstile-token-invalid"],
  ["timeout-or-duplicate", "turnstile-token-expired-or-used"],
  ["internal-error", "turnstile-provider-internal-error"],
]) {
  const result = await check({
    success: false,
    "error-codes": [provider],
    private: "PRIVATE-verdict",
  });
  assert.equal(result.code, expected);
  assert(!JSON.stringify(result).includes("PRIVATE-"));
}
assert.equal(
  (await check({ success: false, "error-codes": ["PRIVATE-unrecognized"] }))
    .code,
  "turnstile-provider-rejected",
);
assert.equal(
  (
    await check({
      success: true,
      hostname: "wrong.invalid",
      action: "studio-inquiry",
    })
  ).code,
  "turnstile-hostname-mismatch",
);
assert.equal(
  (
    await check({
      success: true,
      hostname: new URL(f.env.PUBLIC_ORIGIN).hostname,
    })
  ).code,
  "turnstile-action-mismatch",
);
assert.equal((await check(null)).code, "turnstile-provider-invalid-response");
assert.equal(
  (await check({}, { ...f.env, STUDIO_TURNSTILE_SECRET: " padded " })).code,
  "turnstile-secret-whitespace",
);
const noFollow = await verifyTurnstile(
  f.env,
  req(),
  "PRIVATE-token",
  crypto.randomUUID(),
  async () =>
    new Response("", {
      status: 302,
      headers: { Location: "https://wrong.invalid/" },
    }),
);
assert.equal(noFollow.code, "turnstile-provider-http-302");
const unavailable = await verifyTurnstile(
  f.env,
  req(),
  "PRIVATE-token",
  crypto.randomUUID(),
  async () => {
    throw Error("PRIVATE-network-error");
  },
);
assert.equal(unavailable.code, "turnstile-provider-unreachable");
verdict = { success: false, "error-codes": ["invalid-input-secret"] };
const diagnosed = await (await call(api, turn())).json();
assert.equal(diagnosed.failure_code, "turnstile-secret-invalid");
assert(!JSON.stringify(diagnosed).includes("PRIVATE-"));
assert.equal((await (await call("/api/studio/config")).json()).enabled, false);
assert.equal((await call("/api/studio/inquiries", {})).status, 503);
new vm.Script(readinessScript);
assert(!readinessScript.includes("innerHTML"));
assert(!readinessHtml.includes("api.js"));
assert(readinessScript.includes("$('email').onclick"));
console.log(
  "PASS owner-only readiness, CSRF, secret redaction, durable operational records without fake customers, atomic email claims/cooldown/replay, ambiguous and definite failures, strict Turnstile verdicts and unchanged public collection gates. Synthetic providers only.",
);

const actualProtocol = await verifyTurnstile(
  f.env,
  req(),
  "PRIVATE-token",
  crypto.randomUUID(),
  async () =>
    Response.json(
      {
        success: false,
        "error-codes": ["invalid-input-secret"],
        private: "PRIVATE-verdict",
      },
      { status: 400 },
    ),
);
assert.equal(actualProtocol.code, "turnstile-secret-invalid");
assert(!JSON.stringify(actualProtocol).includes("PRIVATE-"));
const falseSuccess = await verifyTurnstile(
  f.env,
  req(),
  "PRIVATE-token",
  crypto.randomUUID(),
  async () =>
    Response.json(
      {
        success: true,
        hostname: new URL(f.env.PUBLIC_ORIGIN).hostname,
        action: "studio-inquiry",
      },
      { status: 503 },
    ),
);
assert.equal(falseSuccess.passed, false);
assert.equal(falseSuccess.code, "turnstile-provider-http-503");
