import {
  base64url,
  unbase64url,
  validateSubscription,
  sendWebPush,
} from "./web-push.mjs";
const path = "/admin/marketing/studio/";
const fail = (message, status = 400) =>
  Object.assign(Error(message), { status });
const owners = (env) =>
  (env.OWNER_EMAILS || "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
export function pushConfiguration(env) {
  try {
    if (
      !env.STUDIO_PUSH_PRIVATE_JWK ||
      !env.STUDIO_PUSH_STORAGE_KEY ||
      !env.STUDIO_DB
    )
      return null;
    const jwk = JSON.parse(env.STUDIO_PUSH_PRIVATE_JWK);
    if (
      jwk.kty !== "EC" ||
      jwk.crv !== "P-256" ||
      !jwk.d ||
      unbase64url(jwk.x).length !== 32 ||
      unbase64url(jwk.y).length !== 32 ||
      unbase64url(env.STUDIO_PUSH_STORAGE_KEY).length !== 32
    )
      return null;
    const raw = new Uint8Array(65);
    raw[0] = 4;
    raw.set(unbase64url(jwk.x), 1);
    raw.set(unbase64url(jwk.y), 33);
    return {
      PUSH_VAPID_PRIVATE_JWK: env.STUDIO_PUSH_PRIVATE_JWK,
      PUSH_VAPID_PUBLIC_KEY: base64url(raw),
      PUSH_VAPID_SUBJECT: "mailto:projects@velvetandpixel.com",
    };
  } catch {
    return null;
  }
}
async function storageKey(env, usage) {
  return crypto.subtle.importKey(
    "raw",
    unbase64url(env.STUDIO_PUSH_STORAGE_KEY),
    "AES-GCM",
    false,
    [usage],
  );
}
async function seal(env, id, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(id) },
    await storageKey(env, "encrypt"),
    new TextEncoder().encode(JSON.stringify(value)),
  );
  return JSON.stringify({
    iv: base64url(iv),
    data: base64url(new Uint8Array(ciphertext)),
  });
}
async function open(env, id, value) {
  const sealed = JSON.parse(value);
  return JSON.parse(
    new TextDecoder().decode(
      await crypto.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: unbase64url(sealed.iv),
          additionalData: new TextEncoder().encode(id),
        },
        await storageKey(env, "decrypt"),
        unbase64url(sealed.data),
      ),
    ),
  );
}
async function deviceId(owner, endpoint) {
  return base64url(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(owner + "\n" + endpoint),
      ),
    ),
  );
}
export async function pushStatus(env, owner) {
  const configuration = pushConfiguration(env);
  if (!configuration) return { configured: false, devices: [] };
  const { results } = await env.STUDIO_DB.prepare(
    "SELECT id,created_at,accepted_at FROM studio_push_devices WHERE owner_email=? ORDER BY created_at DESC",
  )
    .bind(owner.email)
    .all();
  return {
    configured: true,
    publicKey: configuration.PUSH_VAPID_PUBLIC_KEY,
    devices: results,
  };
}
export async function subscribePush(env, owner, input) {
  if (!pushConfiguration(env))
    throw fail("Phone notifications are not configured yet.", 503);
  const sub = validateSubscription(input);
  await crypto.subtle.importKey(
    "raw",
    unbase64url(sub.keys.p256dh),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  const id = await deviceId(owner.email, sub.endpoint),
    encrypted = await seal(env, id, sub),
    at = new Date().toISOString();
  // One conditional statement bounds devices even when requests arrive together.
  await env.STUDIO_DB.prepare(
    "INSERT INTO studio_push_devices(id,owner_email,subscription,created_at) SELECT ?,?,?,? WHERE (SELECT count(*) FROM studio_push_devices WHERE owner_email=?)<10 OR EXISTS(SELECT 1 FROM studio_push_devices WHERE id=?) ON CONFLICT(id) DO UPDATE SET subscription=excluded.subscription",
  )
    .bind(id, owner.email, encrypted, at, owner.email, id)
    .run();
  const row = await env.STUDIO_DB.prepare(
    "SELECT id FROM studio_push_devices WHERE id=? AND owner_email=?",
  )
    .bind(id, owner.email)
    .first();
  if (!row)
    throw fail(
      "Remove an old device before enabling another. Up to ten devices are supported.",
      409,
    );
  return { enabled: true, deviceId: id };
}
export async function unsubscribePush(env, owner, id) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(id))
    throw fail("Invalid device.");
  await env.STUDIO_DB.batch([
    env.STUDIO_DB.prepare(
      "DELETE FROM studio_push_jobs WHERE device_id IN (SELECT id FROM studio_push_devices WHERE id=? AND owner_email=?)",
    ).bind(id, owner.email),
    env.STUDIO_DB.prepare(
      "DELETE FROM studio_push_devices WHERE id=? AND owner_email=?",
    ).bind(id, owner.email),
  ]);
  return { disabled: true };
}
// Insert in the same transaction as the inquiry. No historical inquiry replay.
export function inquiryPushStatement(env, inquiryId) {
  if (!pushConfiguration(env) || owners(env).length !== 1) return [];
  const now = Date.now();
  return [
    env.STUDIO_DB.prepare(
      "INSERT OR IGNORE INTO studio_push_jobs(id,device_id,inquiry_id,next_at,created_at) SELECT ?||':'||id,id,?,?,? FROM studio_push_devices WHERE owner_email=?",
    ).bind(inquiryId, inquiryId, now, now, owners(env)[0]),
  ];
}
export async function testPush(env, owner, id) {
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(id))
    throw fail("Enable this device before sending a test.");
  if (!pushConfiguration(env))
    throw fail("Phone notifications are not configured yet.", 503);
  const now = Date.now(),
    at = new Date(now).toISOString(),
    cutoff = new Date(now - 60000).toISOString(),
    job = "test:" + crypto.randomUUID();
  await env.STUDIO_DB.batch([
    env.STUDIO_DB.prepare(
      "INSERT INTO studio_push_jobs(id,device_id,next_at,created_at) SELECT ?,id,?,? FROM studio_push_devices WHERE id=? AND owner_email=? AND (last_test_at IS NULL OR last_test_at<=?)",
    ).bind(job, now, now, id, owner.email, cutoff),
    env.STUDIO_DB.prepare(
      "UPDATE studio_push_devices SET last_test_at=? WHERE id=? AND owner_email=? AND EXISTS(SELECT 1 FROM studio_push_jobs WHERE id=?)",
    ).bind(at, id, owner.email, job),
  ]);
  const row = await env.STUDIO_DB.prepare(
    "SELECT id FROM studio_push_jobs WHERE id=?",
  )
    .bind(job)
    .first();
  if (!row)
    throw fail(
      "Enable this device first, or wait one minute before another test.",
      429,
    );
  return { queued: true };
}
export async function drainStudioPush(
  env,
  { fetcher = fetch, now = Date.now } = {},
) {
  const configuration = pushConfiguration(env);
  if (!configuration || owners(env).length !== 1) return;
  const db = env.STUDIO_DB,
    start = now();
  // Bound queue retention independently of delivery; do not retain old endpoint jobs.
  await db
    .prepare("DELETE FROM studio_push_jobs WHERE created_at<?")
    .bind(start - 7 * 86400000)
    .run();
  const { results } = await db
    .prepare(
      "SELECT id FROM studio_push_jobs WHERE (status='pending' AND next_at<=?) OR (status='sending' AND lease_until<=?) ORDER BY created_at LIMIT 3",
    )
    .bind(start, start)
    .all();
  for (const candidate of results) {
    if (now() - start > 20000) break;
    const token = crypto.randomUUID(),
      at = now();
    await db
      .prepare(
        "UPDATE studio_push_jobs SET status='sending',lease_token=?,lease_until=?,attempts=attempts+1 WHERE id=? AND ((status='pending' AND next_at<=?) OR (status='sending' AND lease_until<=?))",
      )
      .bind(token, at + 120000, candidate.id, at, at)
      .run();
    const row = await db
      .prepare(
        "SELECT j.*,d.subscription,d.owner_email FROM studio_push_jobs j JOIN studio_push_devices d ON d.id=j.device_id WHERE j.id=? AND j.lease_token=?",
      )
      .bind(candidate.id, token)
      .first();
    if (!row) continue;
    let state = "failed",
      code = "expired",
      accepted = false;
    if (row.owner_email !== owners(env)[0]) {
      await unsubscribePush(env, { email: row.owner_email }, row.device_id);
      continue;
    }
    if (at - row.created_at < 86400000 && row.attempts <= 6) {
      try {
        const sub = await open(env, row.device_id, row.subscription);
        const payload = {
          id: row.id,
          title: row.inquiry_id
            ? "Velvet & Pixel · New project inquiry"
            : "Velvet & Pixel notification test",
          body: row.inquiry_id
            ? "A new inquiry is ready in your private studio inbox. Reference: " +
              row.inquiry_id
            : "Phone notifications are connected. This is a technical test.",
          url: path + (row.inquiry_id ? "#" + row.inquiry_id : ""),
          icon: "/logo-icon-180.png",
        };
        const status = await sendWebPush(configuration, sub, payload, fetcher);
        if (status === 404 || status === 410) {
          await unsubscribePush(env, { email: row.owner_email }, row.device_id);
          continue;
        }
        accepted = status >= 200 && status < 300;
        code = accepted
          ? null
          : status === 401 || status === 403
            ? "configuration"
            : "provider";
        state = accepted ? "sent" : row.attempts < 6 ? "pending" : "failed";
      } catch {
        code = "delivery";
        state = row.attempts < 6 ? "pending" : "failed";
      }
    }
    // Lease fencing prevents a delayed older attempt overwriting a newer result.
    await db.batch([
      db
        .prepare(
          "UPDATE studio_push_devices SET accepted_at=? WHERE id=? AND EXISTS(SELECT 1 FROM studio_push_jobs WHERE id=? AND lease_token=? AND ?=1)",
        )
        .bind(
          new Date(now()).toISOString(),
          row.device_id,
          row.id,
          token,
          accepted ? 1 : 0,
        ),
      db
        .prepare(
          "UPDATE studio_push_jobs SET status=?,failure_code=?,next_at=?,lease_until=0,lease_token=NULL WHERE id=? AND lease_token=?",
        )
        .bind(
          state,
          code,
          now() + Math.min(3600000, 60000 * 2 ** (row.attempts - 1)),
          row.id,
          token,
        ),
    ]);
  }
}
