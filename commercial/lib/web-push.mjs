// Reuses the owner’s Social HQ Web Push transport; studio keys/subscriptions are independent.
export const base64url = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
export function unbase64url(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value))
    throw new Error("Invalid push subscription key");
  return Uint8Array.from(
    atob(
      value.replace(/-/g, "+").replace(/_/g, "/") +
        "=".repeat((4 - (value.length % 4)) % 4),
    ),
    (c) => c.charCodeAt(0),
  );
}
export function validateSubscription(input) {
  try {
    const url = new URL(input.endpoint);
    const host = url.hostname;
    const allowed =
      host === "fcm.googleapis.com" ||
      host === "updates.push.services.mozilla.com" ||
      host === "push.services.mozilla.com" ||
      host === "web.push.apple.com" ||
      host.endsWith(".notify.windows.com");
    if (
      !allowed ||
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      url.hash ||
      input.endpoint.length > 2048
    )
      throw new Error();
    const publicKey = unbase64url(input.keys.p256dh),
      auth = unbase64url(input.keys.auth);
    if (publicKey.length !== 65 || publicKey[0] !== 4 || auth.length !== 16)
      throw new Error();
    return {
      endpoint: url.href,
      keys: { p256dh: input.keys.p256dh, auth: input.keys.auth },
    };
  } catch {
    throw new Error(
      "This browser did not provide a supported push subscription. Open the studio workspace in Chrome, Safari or Firefox and try again.",
    );
  }
}
function concat(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}
const utf8 = (s) => new TextEncoder().encode(s);
async function hkdf(secret, salt, info, length) {
  const key = await crypto.subtle.importKey("raw", secret, "HKDF", false, [
    "deriveBits",
  ]);
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "HKDF", hash: "SHA-256", salt, info },
      key,
      length * 8,
    ),
  );
}
export async function encryptPush(subscription, payload) {
  const recipient = unbase64url(subscription.keys.p256dh);
  const ephemeral = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );
  const sender = new Uint8Array(
    await crypto.subtle.exportKey("raw", ephemeral.publicKey),
  );
  const receiver = await crypto.subtle.importKey(
    "raw",
    recipient,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "ECDH", public: receiver },
      ephemeral.privateKey,
      256,
    ),
  );
  const ikm = await hkdf(
    shared,
    unbase64url(subscription.keys.auth),
    concat(utf8("WebPush: info\0"), recipient, sender),
    32,
  );
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(ikm, salt, utf8("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(ikm, salt, utf8("Content-Encoding: nonce\0"), 12);
  const message = utf8(JSON.stringify(payload));
  if (message.length > 3000) throw new Error("Push message too large");
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce },
      await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]),
      concat(message, new Uint8Array([2])),
    ),
  );
  const header = new Uint8Array(21);
  header.set(salt);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = sender.length;
  return concat(header, sender, cipher);
}
export async function vapidAuthorization(env, endpoint, now = Date.now()) {
  if (
    !env.PUSH_VAPID_PRIVATE_JWK ||
    !env.PUSH_VAPID_PUBLIC_KEY ||
    !env.PUSH_VAPID_SUBJECT
  )
    throw new Error("Phone push server is not configured");
  const key = await crypto.subtle.importKey(
    "jwk",
    JSON.parse(env.PUSH_VAPID_PRIVATE_JWK),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const signingInput =
    base64url(utf8(JSON.stringify({ typ: "JWT", alg: "ES256" }))) +
    "." +
    base64url(
      utf8(
        JSON.stringify({
          aud: new URL(endpoint).origin,
          exp: Math.floor(now / 1000) + 12 * 60 * 60,
          sub: env.PUSH_VAPID_SUBJECT,
        }),
      ),
    );
  const signature = new Uint8Array(
    await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      utf8(signingInput),
    ),
  );
  return `vapid t=${signingInput}.${base64url(signature)}, k=${env.PUSH_VAPID_PUBLIC_KEY}`;
}
export class PushDeliveryError extends Error {
  stage;
  constructor(stage, cause) {
    const name = cause instanceof Error ? cause.name : "Error";
    const safeName = [
      "NotSupportedError",
      "OperationError",
      "DataError",
      "InvalidAccessError",
      "SyntaxError",
      "TimeoutError",
      "AbortError",
      "TypeError",
      "Error",
    ].includes(name)
      ? name
      : "Error";
    super(`Push delivery failed (${stage}/${safeName}).`);
    this.stage = stage;
    this.name = "PushDeliveryError";
  }
}
export async function pushStage(stage, work) {
  try {
    return await work();
  } catch (error) {
    throw new PushDeliveryError(stage, error);
  }
}
export async function pushCryptoCheck(env) {
  const pair = await pushStage("receiver-key", () =>
    crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, [
      "deriveBits",
    ]),
  );
  const publicKey = new Uint8Array(
    await crypto.subtle.exportKey("raw", pair.publicKey),
  );
  const sub = {
    endpoint: "https://fcm.googleapis.com/fcm/send/diagnostic",
    keys: {
      p256dh: base64url(publicKey),
      auth: base64url(crypto.getRandomValues(new Uint8Array(16))),
    },
  };
  await pushStage("vapid", () => vapidAuthorization(env, sub.endpoint));
  const bytes = await pushStage("encryption", () =>
    encryptPush(sub, { id: "diagnostic", title: "Diagnostic" }),
  );
  return { cryptoReady: true, encryptedBytes: bytes.length };
}
export async function sendWebPush(env, subscription, payload, fetcher = fetch) {
  const safe = validateSubscription(subscription);
  const authorization = await pushStage("vapid", () =>
    vapidAuthorization(env, safe.endpoint),
  );
  const encrypted = await pushStage("encryption", () =>
    encryptPush(safe, payload),
  );
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  let response;
  try {
    response = await pushStage("transport", () =>
      fetcher(safe.endpoint, {
        method: "POST",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          Authorization: authorization,
          "Content-Encoding": "aes128gcm",
          "Content-Type": "application/octet-stream",
          TTL: "86400",
          Urgency: "normal",
        },
        body: encrypted.buffer,
      }),
    );
  } finally {
    clearTimeout(timer);
  }
  // Manual mode never forwards the VAPID header or payload to a redirect destination.
  // A cleanup failure must never turn a successful provider acknowledgement into a retry.
  try {
    await response.body?.cancel();
  } catch {}
  return response.status;
}
