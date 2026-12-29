import assert from "node:assert/strict";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import {
  pushConfiguration,
  pushStatus,
  subscribePush,
  unsubscribePush,
  testPush,
  inquiryPushStatement,
  drainStudioPush,
} from "../lib/studio-push.mjs";
import { base64url, pushCryptoCheck } from "../lib/web-push.mjs";
import { handleStudio } from "../worker.mjs";
import { pushServiceWorker } from "../push-ui.mjs";
import vm from "node:vm";
import { readFileSync } from "node:fs";
const badge = readFileSync("public/notifications/studio-badge-v1.png");
assert.equal(badge.readUInt32BE(16), 96);
assert.equal(badge.readUInt32BE(20), 96);
assert.equal(badge[25], 6, "Android badge must be RGBA, not an opaque square");
const f = fixture(),
  owner = await ownerFixture(f.env);
const identity = { email: f.env.OWNER_EMAILS };
const pair = await crypto.subtle.generateKey(
  { name: "ECDSA", namedCurve: "P-256" },
  true,
  ["sign", "verify"],
);
Object.assign(f.env, {
  STUDIO_PUSH_PRIVATE_JWK: JSON.stringify(
    await crypto.subtle.exportKey("jwk", pair.privateKey),
  ),
  STUDIO_PUSH_STORAGE_KEY: base64url(
    crypto.getRandomValues(new Uint8Array(32)),
  ),
});
const receiver = await crypto.subtle.generateKey(
  { name: "ECDH", namedCurve: "P-256" },
  true,
  ["deriveBits"],
);
const sub = {
  endpoint: "https://fcm.googleapis.com/fcm/send/SYNTHETIC-PRIVATE-ENDPOINT",
  keys: {
    p256dh: base64url(
      new Uint8Array(await crypto.subtle.exportKey("raw", receiver.publicKey)),
    ),
    auth: base64url(crypto.getRandomValues(new Uint8Array(16))),
  },
};
assert.equal(
  (await pushCryptoCheck(pushConfiguration(f.env))).cryptoReady,
  true,
);
for (const endpoint of [
  "https://example.com/private",
  "https://fcm.googleapis.com.evil.invalid/a",
  "http://fcm.googleapis.com/a",
  "https://fcm.googleapis.com:8443/a",
])
  await assert.rejects(
    subscribePush(f.env, identity, { ...sub, endpoint }),
    /supported push/,
  );
const device = await subscribePush(f.env, identity, sub);
assert.equal(
  (await subscribePush(f.env, identity, sub)).deviceId,
  device.deviceId,
);
let status = await pushStatus(f.env, identity);
assert.equal(status.devices.length, 1);
assert.ok(!JSON.stringify(status).includes("PRIVATE-ENDPOINT"));
const stored = await f.env.STUDIO_DB.prepare(
  "SELECT subscription FROM studio_push_devices",
).first();
assert.ok(!stored.subscription.includes(sub.endpoint));
assert.ok(!stored.subscription.includes(sub.keys.auth));
const calls = [];
const fetcher = async (url, options) => {
  calls.push({ url, options });
  return new Response(null, { status: 201 });
};
await testPush(f.env, identity, device.deviceId);
await assert.rejects(
  testPush(f.env, identity, device.deviceId),
  (e) => e.status === 429,
);
await Promise.all([
  drainStudioPush(f.env, { fetcher }),
  drainStudioPush(f.env, { fetcher }),
]);
assert.equal(calls.length, 1);
assert.equal(calls[0].options.redirect, "manual");
assert.equal(calls[0].options.headers["Content-Encoding"], "aes128gcm");
assert.ok(
  !Buffer.from(calls[0].options.body).includes(
    Buffer.from("notification test"),
  ),
);
assert.equal(
  (await f.env.STUDIO_DB.prepare("SELECT status FROM studio_push_jobs").first())
    .status,
  "sent",
);
assert.ok((await pushStatus(f.env, identity)).devices[0].accepted_at);
// Durable atomic event enqueue and uniqueness; old inquiries are not backfilled.
const inquiry = "11111111-1111-4111-8111-111111111111";
await f.env.STUDIO_DB.prepare(
  "INSERT INTO studio_inquiries(id,request_id,customer_id,payload,created_at,updated_at) VALUES(?,?,?,?,?,?)",
)
  .bind(inquiry, crypto.randomUUID(), "alice", "{}", "2026-12-29", "2026-12-29")
  .run();
await f.env.STUDIO_DB.batch(inquiryPushStatement(f.env, inquiry));
await f.env.STUDIO_DB.batch(inquiryPushStatement(f.env, inquiry));
assert.equal(
  (
    await f.env.STUDIO_DB.prepare(
      "SELECT count(*) AS n FROM studio_push_jobs WHERE inquiry_id=?",
    )
      .bind(inquiry)
      .first()
  ).n,
  1,
);
await drainStudioPush(f.env, {
  fetcher: async () => new Response(null, { status: 503 }),
});
const job = await f.env.STUDIO_DB.prepare(
  "SELECT * FROM studio_push_jobs WHERE inquiry_id=?",
)
  .bind(inquiry)
  .first();
assert.equal(job.status, "pending");
assert.equal(job.attempts, 1);
assert.equal(job.failure_code, "provider");
await drainStudioPush(f.env, { fetcher });
assert.equal(calls.length, 1, "backoff prevents an immediate retry");
await drainStudioPush(f.env, {
  fetcher: async () => new Response(null, { status: 410 }),
  now: () => Date.now() + 120000,
});
assert.equal(
  (await pushStatus(f.env, identity)).devices.length,
  0,
  "expired subscription removed",
);
await subscribePush(f.env, identity, sub);
assert.equal(
  (
    await f.env.STUDIO_DB.prepare(
      "SELECT count(*) AS n FROM studio_push_jobs",
    ).first()
  ).n,
  0,
  "registration never blasts historical inquiries",
);
const privateRequest = (path, body, authenticated = true) =>
  new Request(f.env.PUBLIC_ORIGIN + "/admin/marketing/studio/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      ...(authenticated ? { "Cf-Access-Jwt-Assertion": owner.jwt } : {}),
      Origin: f.env.PUBLIC_ORIGIN,
      "X-VP-Admin": "1",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
const opts = { fetcher: owner.fetcher };
assert.equal(
  (await handleStudio(privateRequest("api/push", null, false), f.env, opts))
    .status,
  401,
);
assert.equal(
  (await handleStudio(privateRequest("api/push", null), f.env, opts)).status,
  200,
);
const csrf = privateRequest("api/push/test", { deviceId: device.deviceId });
csrf.headers.delete("X-VP-Admin");
assert.equal((await handleStudio(csrf, f.env, opts)).status, 403);
const sw = await handleStudio(privateRequest("sw.js"), f.env, opts);
assert.equal(sw.status, 200);
assert.match(sw.headers.get("Cache-Control"), /no-store/);
await unsubscribePush(
  f.env,
  { email: "another-owner@example.invalid" },
  device.deviceId,
);
assert.equal((await pushStatus(f.env, identity)).devices.length, 1);
await unsubscribePush(f.env, identity, device.deviceId);
assert.equal((await pushStatus(f.env, identity)).devices.length, 0);
// Worker has no offline cache and refuses external or unrelated click targets.
const listeners = {},
  shown = [],
  opened = [];
vm.runInNewContext(pushServiceWorker, {
  URL,
  self: {
    location: { origin: "https://studio.example.invalid" },
    addEventListener: (name, fn) => (listeners[name] = fn),
    registration: {
      showNotification: async (title, data) => shown.push({ title, data }),
    },
    clients: {
      matchAll: async () => [],
      openWindow: async (url) => opened.push(url),
    },
  },
});
assert.equal(listeners.fetch, undefined);
let pending;
listeners.push({
  data: {
    json: () => ({ url: "https://evil.invalid/", body: "Synthetic test" }),
  },
  waitUntil: (p) => (pending = p),
});
await pending;
assert.equal(shown[0].data.icon, "/logo-icon-180.png");
assert.equal(shown[0].data.badge, "/notifications/studio-badge-v1.png");
assert.equal(
  shown[0].data.data.url,
  "https://studio.example.invalid/admin/marketing/studio/",
);
listeners.notificationclick({
  notification: { close() {}, data: { url: "https://evil.invalid/" } },
  waitUntil: (p) => (pending = p),
});
await pending;
assert.deepEqual(opened, [
  "https://studio.example.invalid/admin/marketing/studio/",
]);
console.log(
  "PASS Social HQ transport reuse, studio-only keys, encrypted devices, owner/CSRF protection, atomic event jobs, replay safety, lease fencing, bounded retries, expired devices, same-origin clicks and no private cache.",
);
