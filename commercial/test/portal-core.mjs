import assert from "node:assert/strict";
import { fixture } from "./fixtures/portal.mjs";
import { portalReadiness, issueToken } from "../portal/worker.mjs";
import { portalPage, portalPageHeaders } from "../portal/public-page.mjs";
const f = fixture();
delete f.env.STUDIO_PRIVATE_ASSETS;
f.env.PORTAL_UPLOADS_ENABLED = "false";
const review = {
  ...f.options.portalReview,
  privateStorageReviewReference: null,
  transactionalEmailProvider: null,
};
assert.equal(
  portalReadiness(f.env, f.options.governance, review).ready,
  true,
  "invitation/proposal access does not need disabled upload or customer-email resources",
);
let config = await (await f.request("config")).json();
assert.equal(config.enabled, true);
assert.equal(config.uploadsEnabled, false);
assert.equal(config.emailEnabled, false);
const invite = await issueToken(f.env, "alice", "alice", "fixture");
const sign = await f.request("redeem", "POST", { token: invite.token });
assert.equal(sign.status, 200);
f.setCookie(sign.headers.get("Set-Cookie").split(";")[0]);
assert.equal((await f.request("projects")).status, 200);
for (const route of [
  "assets?project=alice",
  "download?project=alice&asset=anything",
])
  assert.equal((await f.request(route)).status, 503);
f.env.PORTAL_UPLOADS_ENABLED = "true";
assert.equal(portalReadiness(f.env, f.options.governance, review).ready, false);
f.env.PORTAL_UPLOADS_ENABLED = "false";
f.env.PORTAL_EMAIL_ENABLED = "true";
assert.equal(portalReadiness(f.env, f.options.governance, review).ready, false);
f.env.PORTAL_EMAIL_ENABLED = "false";
assert.equal(
  portalReadiness(f.env, f.options.governance, {
    ...review,
    approvedCapabilities: { core: false, uploads: false, customerEmail: false },
  }).ready,
  false,
  "core access requires its own scope approval",
);
f.env.PORTAL_UPLOADS_ENABLED = "true";
assert.ok(
  portalReadiness(f.env, f.options.governance, {
    ...review,
    approvedCapabilities: { core: true, uploads: false, customerEmail: false },
  }).missing.includes("upload-scope-approval"),
);
f.env.PORTAL_UPLOADS_ENABLED = "false";
let fetched;
const request = new Request(
  f.env.PUBLIC_ORIGIN + "/portal/?token=do-not-forward",
  { headers: { Cookie: "PRIVATE-COOKIE", Authorization: "PRIVATE-AUTH" } },
);
const shell = await portalPage(request, f.env, async (url, options) => {
  fetched = { url, options };
  return new Response("<!doctype html><title>Private portal shell</title>", {
    headers: { "Content-Type": "text/html" },
  });
});
assert.equal(shell.status, 200);
assert.equal(fetched.url, f.env.PUBLIC_ORIGIN + "/portal/");
assert.ok(!JSON.stringify(fetched).includes("PRIVATE"));
assert.ok(!JSON.stringify(fetched).includes("do-not-forward"));
assert.match(shell.headers.get("Cache-Control"), /no-store/);
assert.match(
  shell.headers.get("Content-Security-Policy"),
  /connect-src 'self'/,
);
assert.equal(shell.headers.get("Referrer-Policy"), "no-referrer");
assert.match(shell.headers.get("X-Robots-Tag"), /noindex/);
assert.ok(
  !portalPageHeaders["Content-Security-Policy"].includes("cloudflareinsights"),
);
assert.equal(
  (await portalPage(new Request(f.env.PUBLIC_ORIGIN + "/portal"), f.env))
    .status,
  308,
);
assert.equal(
  (await portalPage(new Request(f.env.PUBLIC_ORIGIN + "/portal/nope/"), f.env))
    .status,
  404,
);
assert.equal(
  (
    await portalPage(
      new Request(f.env.PUBLIC_ORIGIN + "/portal/", { method: "POST" }),
      f.env,
    )
  ).status,
  405,
);
assert.equal(
  (
    await portalPage(
      new Request(f.env.PUBLIC_ORIGIN + "/portal/"),
      f.env,
      async () => new Response("", { status: 302 }),
    )
  ).status,
  503,
);
console.log(
  "PASS independently gated core portal/uploads/email; authenticated upload refusal; private no-store/no-referrer/no-index same-origin shell; no cookies, queries or invitation values forwarded to origin.",
);
