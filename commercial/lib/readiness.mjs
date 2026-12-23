import { governanceReadiness } from "./governance.mjs";
import {
  notificationTransport,
  sendReadinessNotification,
  notificationFailure,
} from "./notifications.mjs";
const fail = (message, status = 400) =>
  Object.assign(Error(message), { status });
const fields =
  "id,kind,state,actor,created_at,updated_at,provider_message_id,failure_code,receipt_confirmed_at,receipt_confirmed_by";
export async function readinessStatus(env, owner, governance) {
  const database = await env.STUDIO_DB.prepare(
    "SELECT count(*) AS count FROM sqlite_schema WHERE type='table' AND name IN ('studio_customers','studio_inquiries','studio_outbox','studio_readiness_checks')",
  ).first();
  const history = await env.STUDIO_DB.prepare(
    `SELECT ${fields} FROM studio_readiness_checks ORDER BY created_at DESC,id DESC LIMIT 30`,
  ).all();
  return {
    owner: owner.email,
    turnstileSiteKey:
      typeof env.STUDIO_TURNSTILE_SITE_KEY === "string"
        ? env.STUDIO_TURNSTILE_SITE_KEY
        : null,
    checks: {
      databaseSchema: database?.count === 4,
      turnstileSiteKey: Boolean(env.STUDIO_TURNSTILE_SITE_KEY),
      turnstileSecret: Boolean(env.STUDIO_TURNSTILE_SECRET),
      rateSalt:
        typeof env.STUDIO_RATE_SALT === "string" &&
        env.STUDIO_RATE_SALT.length >= 32,
      nativeEmail: notificationTransport(env) === "cloudflare-email",
    },
    publicSubmissionsEnabled: env.STUDIO_ENABLED === "true",
    portalEnabled: env.PORTAL_ENABLED === "true",
    governance: governanceReadiness(governance),
    history: history.results,
  };
}
export async function runReadinessCheck(
  env,
  owner,
  value,
  request,
  fetcher = fetch,
) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).some(
      (k) => !["id", "kind", "confirm", "token"].includes(k),
    ) ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      value.id || "",
    ) ||
    !["database", "email", "turnstile", "email-receipt"].includes(value.kind) ||
    value.confirm !== true
  )
    throw fail("Confirm the requested setup check.");
  const old = await env.STUDIO_DB.prepare(
    `SELECT ${fields} FROM studio_readiness_checks WHERE id=?`,
  )
    .bind(value.id)
    .first();
  if (value.kind === "email-receipt") {
    if (!old || old.kind !== "email")
      throw fail("No matching notification test was found.", 404);
    if (old.state === "failed")
      throw fail(
        "This test was rejected by the provider. Start a new test after correcting its configuration.",
        409,
      );
    if (!old.receipt_confirmed_at)
      await env.STUDIO_DB.prepare(
        "UPDATE studio_readiness_checks SET receipt_confirmed_at=?,receipt_confirmed_by=? WHERE id=? AND receipt_confirmed_at IS NULL",
      )
        .bind(new Date().toISOString(), owner.email, value.id)
        .run();
    return env.STUDIO_DB.prepare(
      `SELECT ${fields} FROM studio_readiness_checks WHERE id=?`,
    )
      .bind(value.id)
      .first();
  }
  if (old) {
    if (old.kind !== value.kind)
      throw fail("This check reference belongs to another check.", 409);
    return old;
  }
  if (
    value.kind === "email" &&
    notificationTransport(env) !== "cloudflare-email"
  )
    throw fail(
      "The native Cloudflare email binding or sender is not configured.",
      503,
    );
  if (
    value.kind === "turnstile" &&
    (!env.STUDIO_TURNSTILE_SECRET ||
      typeof value.token !== "string" ||
      !value.token ||
      value.token.length > 2048)
  )
    throw fail("Complete the spam-prevention check first.");
  const now = new Date().toISOString(),
    slot = value.kind === "email" ? Math.floor(Date.now() / 600000) : null;
  const claim = await env.STUDIO_DB.prepare(
    "INSERT INTO studio_readiness_checks(id,kind,state,actor,created_at,updated_at,send_slot) VALUES(?,?,'running',?,?,?,?) ON CONFLICT DO NOTHING RETURNING id",
  )
    .bind(value.id, value.kind, owner.email, now, now, slot)
    .first();
  if (!claim) {
    const replay = await env.STUDIO_DB.prepare(
      `SELECT ${fields} FROM studio_readiness_checks WHERE id=?`,
    )
      .bind(value.id)
      .first();
    if (replay) {
      if (replay.kind !== value.kind)
        throw fail("This check reference belongs to another check.", 409);
      return replay;
    }
    throw fail(
      "An email check was already started in this ten-minute window. Check its result and inbox before sending another.",
      429,
    );
  }
  let state = "passed",
    provider = null,
    failure = null;
  try {
    if (value.kind === "database") {
      // Verify durable read/write and duplicate suppression in operational records,
      // without inserting a fictional customer or project inquiry.
      const duplicate = await env.STUDIO_DB.prepare(
        "INSERT INTO studio_readiness_checks(id,kind,state,actor,created_at,updated_at) VALUES(?,'database','running',?,?,?) ON CONFLICT DO NOTHING RETURNING id",
      )
        .bind(value.id, owner.email, now, now)
        .first();
      const record = await env.STUDIO_DB.prepare(
        "SELECT id,actor,kind FROM studio_readiness_checks WHERE id=?",
      )
        .bind(value.id)
        .first();
      if (
        duplicate ||
        record?.id !== value.id ||
        record.actor !== owner.email ||
        record.kind !== "database"
      )
        throw fail("Database verification failed.");
    } else if (value.kind === "email") {
      const result = await sendReadinessNotification(env, value.id);
      provider = result.messageId;
    } else {
      const response = await fetcher(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          redirect: "manual",
          signal: AbortSignal.timeout(10000),
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            secret: env.STUDIO_TURNSTILE_SECRET,
            response: value.token,
            idempotency_key: value.id,
          }),
        },
      );
      if (!response.ok) throw fail("Spam check provider unavailable.");
      const verdict = await response.json();
      if (
        verdict.success !== true ||
        verdict.hostname !== new URL(request.url).hostname ||
        verdict.action !== "studio-inquiry"
      )
        throw fail("Spam check failed.");
    }
  } catch (error) {
    if (value.kind === "email") {
      failure = notificationFailure(error, "cloudflare-email");
      state = failure === "delivery-unknown" ? "unknown" : "failed";
    } else {
      state = "failed";
      failure =
        value.kind === "database"
          ? "database-check-failed"
          : "turnstile-check-failed";
    }
  }
  await env.STUDIO_DB.prepare(
    "UPDATE studio_readiness_checks SET state=?,updated_at=?,provider_message_id=?,failure_code=? WHERE id=? AND state='running'",
  )
    .bind(state, new Date().toISOString(), provider, failure, value.id)
    .run();
  return env.STUDIO_DB.prepare(
    `SELECT ${fields} FROM studio_readiness_checks WHERE id=?`,
  )
    .bind(value.id)
    .first();
}
