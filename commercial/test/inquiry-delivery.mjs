import assert from "node:assert/strict";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { approvedGovernanceFixture } from "./fixtures/governance.mjs";
import { handleStudio, deliverNotification } from "../worker.mjs";
import { notificationTransport } from "../lib/notifications.mjs";
const f = fixture(),
  owner = await ownerFixture(f.env),
  sent = [];
Object.assign(f.env, {
  STUDIO_ENABLED: "true",
  STUDIO_TURNSTILE_SITE_KEY: "fixture-public",
  STUDIO_TURNSTILE_SECRET: "fixture-private",
  STUDIO_RATE_SALT: "fixture-only-random-salt",
  STUDIO_NOTIFY_TRANSPORT: "cloudflare-email",
  STUDIO_NOTIFY_FROM: "projects@velvetandpixel.com",
  STUDIO_EMAIL: {
    send: async (message) => {
      sent.push(message);
      return { messageId: "fixture-accepted-" + sent.length };
    },
  },
});
let verify;
const fetcher = async (url, options) =>
  String(url).includes("turnstile")
    ? verify
      ? verify()
      : Response.json({
          success: true,
          hostname: new URL(f.env.PUBLIC_ORIGIN).hostname,
          action: "studio-inquiry",
        })
    : owner.fetcher(url, options);
const opts = { fetcher, governance: approvedGovernanceFixture };
let ip = 1;
const request = (path, data, jwt) =>
  new Request(f.env.PUBLIC_ORIGIN + path, {
    method: data ? "POST" : "GET",
    headers: {
      Origin: f.env.PUBLIC_ORIGIN,
      "Content-Type": "application/json",
      "Sec-Fetch-Site": "same-origin",
      "CF-Connecting-IP": "192.0.2." + ip++,
      "X-VP-Admin": "1",
      ...(jwt ? { "Cf-Access-Jwt-Assertion": jwt } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
const payload = () => ({
  name: "Synthetic visitor",
  businessName: "Fixture business",
  email: "visitor@example.invalid",
  phone: "",
  professionId: "visual-artists",
  location: "Spokane",
  website: "",
  serviceId: "essential-website",
  description: "PRIVATE-SYNTHETIC project details must stay in the database.",
  objectives: "",
  functionality: "",
  budget: "",
  timeline: "",
  interests: "",
  localRequested: false,
  dataConsent: true,
  websiteConfirm: "",
  requestId: crypto.randomUUID(),
  turnstileToken: "fixture-token",
  privacyVersion: "synthetic-test-v1",
});
const submit = (p) =>
  handleStudio(request("/api/studio/inquiries", p), f.env, opts);
const details = (id) =>
  f.sqlite.prepare("SELECT * FROM studio_outbox WHERE inquiry_id=?").get(id);
assert.equal(notificationTransport(f.env), "cloudflare-email");
assert.equal(
  notificationTransport({
    ...f.env,
    STUDIO_NOTIFY_FROM: "injected\r\n@example.invalid",
  }),
  null,
);
assert.equal(notificationTransport({ ...f.env, STUDIO_EMAIL: null }), null);
assert.equal(
  notificationTransport({ ...f.env, STUDIO_NOTIFY_TRANSPORT: "unknown" }),
  null,
);
assert.equal(
  (
    await (
      await handleStudio(request("/api/studio/config"), f.env, {
        fetcher,
        governance: {
          ...approvedGovernanceFixture,
          review: {
            ...approvedGovernanceFixture.review,
            reviewStatus: "pending",
          },
        },
      })
    ).json()
  ).enabled,
  false,
  "Pending operational review must keep production disabled even after policy publication",
);
const first = payload();
let r = await submit(first);
assert.equal(r.status, 201, await r.clone().text());
let reference = (await r.json()).reference;
assert.equal(sent.length, 1);
assert.equal(sent[0].to, "projects@velvetandpixel.com");
assert.equal(sent[0].from, "projects@velvetandpixel.com");
assert(!JSON.stringify(sent[0]).includes(first.email));
assert(!JSON.stringify(sent[0]).includes("PRIVATE-SYNTHETIC"));
assert(sent[0].text.includes("/admin/marketing/studio/#" + reference));
assert.equal(details(reference).provider_message_id, "fixture-accepted-1");
assert.equal(details(reference).state, "sent");
r = await submit(first);
assert.equal(r.status, 200);
assert.equal((await r.json()).reference, reference);
assert.equal(sent.length, 1);
r = await submit({
  ...first,
  description: "Different details must not silently replace the saved inquiry.",
});
assert.equal(r.status, 409);
assert.equal(sent.length, 1);
// Two requests that both pass the initial read still create only one inquiry/outbox.
let count = 0,
  release;
const barrier = new Promise((resolve) => (release = resolve));
verify = async () => {
  count++;
  if (count === 2) release();
  await barrier;
  return Response.json({
    success: true,
    hostname: new URL(f.env.PUBLIC_ORIGIN).hostname,
    action: "studio-inquiry",
  });
};
const raced = payload();
const races = await Promise.all([submit(raced), submit(raced)]);
assert.deepEqual(races.map((x) => x.status).sort(), [200, 201]);
assert.equal(
  f.sqlite
    .prepare("SELECT count(*) n FROM studio_inquiries WHERE request_id=?")
    .get(raced.requestId).n,
  1,
);
assert.equal(sent.length, 2);
verify = undefined;
// Durable success must survive email failure and retain retry evidence without private error text.
f.env.STUDIO_EMAIL.send = async () => {
  throw Object.assign(Error("do-not-store-provider-secret"), {
    code: "E_SENDER_DOMAIN_NOT_CONFIGURED",
  });
};
r = await submit(payload());
assert.equal(r.status, 201);
reference = (await r.json()).reference;
assert.equal(details(reference).state, "failed");
assert.equal(details(reference).failure_code, "E_SENDER_DOMAIN_NOT_CONFIGURED");
assert(!JSON.stringify(details(reference)).includes("do-not-store"));
f.env.STUDIO_EMAIL.send = async () => {
  throw Error("uncertain-provider-response");
};
r = await submit(payload());
assert.equal(r.status, 201);
reference = (await r.json()).reference;
assert.equal(details(reference).failure_code, "delivery-unknown");
const retry =
  "/admin/marketing/studio/api/inquiries/" + reference + "/retry-notification";
assert.equal(
  (await handleStudio(request(retry, {}, owner.jwt), f.env, opts)).status,
  409,
);
assert.equal(
  (
    await handleStudio(
      request(retry, { acknowledgePossibleDuplicate: true }),
      f.env,
      opts,
    )
  ).status,
  401,
);
f.env.STUDIO_EMAIL.send = async () => ({ messageId: "fixture-retried" });
r = await handleStudio(
  request(retry, { acknowledgePossibleDuplicate: true }, owner.jwt),
  f.env,
  opts,
);
assert.equal(r.status, 200);
assert.equal(details(reference).state, "sent");
assert.equal(details(reference).provider_message_id, "fixture-retried");
// A late first attempt cannot overwrite a newer lease's acceptance evidence.
let resolveFirst, started;
const beginning = new Promise((resolve) => (started = resolve));
f.env.STUDIO_EMAIL.send = () => {
  started();
  return new Promise((resolve) => (resolveFirst = resolve));
};
const leaseInquiry = payload();
const pending = submit(leaseInquiry);
await beginning;
const leased = f.sqlite
  .prepare("SELECT * FROM studio_outbox WHERE state='sending'")
  .get();
assert.equal(leased.failure_code, "delivery-unknown");
f.sqlite
  .prepare("UPDATE studio_outbox SET lease_until=0 WHERE id=?")
  .run(leased.id);
f.env.STUDIO_EMAIL.send = async () => ({ messageId: "newer-accepted" });
assert.equal(
  await deliverNotification(
    f.env,
    leased.id,
    fetcher,
    approvedGovernanceFixture,
  ),
  true,
);
resolveFirst({ messageId: "late-old-acceptance" });
await pending;
assert.equal(details(leased.inquiry_id).provider_message_id, "newer-accepted");
console.log(
  "PASS native fixed-recipient notification, approval gate, private reference-only content, durable failure, exact replay/race protection, ambiguous retry acknowledgment and stale-lease fencing. No real email sent.",
);
