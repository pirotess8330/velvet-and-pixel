import { activationAssessment } from "./lib/activation.mjs";
import {
  pushStatus,
  subscribePush,
  unsubscribePush,
  testPush,
  inquiryPushStatement,
  drainStudioPush,
} from "./lib/studio-push.mjs";
import { pushScript, pushServiceWorker } from "./push-ui.mjs";
import { portalAdminHtml, portalAdminScript } from "./portal/admin-ui.mjs";
import { handlePortal } from "./portal/worker.mjs";
import { governanceReadiness } from "./lib/governance.mjs";
import { adminRecords } from "./lib/administration.mjs";
import { authorize, requireMutation } from "../admin/marketing/src/auth.mjs";
import {
  catalog,
  estimate,
  proposedMilestones,
  validateCatalogDraft,
} from "./lib/pricing.mjs";
import { validateInquiry } from "./lib/inquiry.mjs";
import contacts from "../src/data/studio-contacts.json" with { type: "json" };
import {
  notificationTransport,
  sendInquiryNotification,
  notificationFailure,
} from "./lib/notifications.mjs";
import { adminHtml, adminScript } from "./admin-ui.mjs";
import { readinessHtml, readinessScript } from "./readiness-ui.mjs";
import { readinessStatus, runReadinessCheck } from "./lib/readiness.mjs";
import { verifyTurnstile } from "./lib/turnstile.mjs";
import { ownerPreparationReadiness } from "./portal/preparation.mjs";
import { recordEmailInquiry } from "./lib/email-inquiries.mjs";
const admin = "/admin/marketing/studio";
const security = {
  "X-VP-Studio-Release": "studio-conditional-spokane-proposals-v1",
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'none'; img-src 'self'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};
const reply = (body, status = 200, type = "application/json") =>
  new Response(type === "application/json" ? JSON.stringify(body) : body, {
    status,
    headers: { ...security, "Content-Type": type + "; charset=utf-8" },
  });
const fail = (message, status = 400) =>
  Object.assign(Error(message), { status });
const infrastructureReady = (env) =>
  Boolean(
    env.STUDIO_ENABLED === "true" &&
      env.STUDIO_DB &&
      env.STUDIO_TURNSTILE_SITE_KEY &&
      env.STUDIO_TURNSTILE_SECRET &&
      env.STUDIO_RATE_SALT &&
      notificationTransport(env) &&
      /^[a-z0-9-]+\.cloudflareaccess\.com$/.test(
        env.ACCESS_TEAM_DOMAIN || "",
      ) &&
      env.ACCESS_AUD &&
      /^[^\s,@]+@[^\s,@]+\.[^\s,@]+$/.test((env.OWNER_EMAILS || "").trim()),
  );
const ready = async (env, governance) => {
  const policy = governanceReadiness(governance);
  return (
    infrastructureReady(env) &&
    policy.ready &&
    (await activationAssessment(env)) &&
    (await ownerPreparationReadiness(env)).ready
  );
};
async function json(request) {
  if (!request.headers.get("Content-Type")?.startsWith("application/json"))
    throw fail("JSON request required.", 415);
  let size = 0;
  const parts = [];
  const reader = request.body?.getReader();
  if (!reader) throw fail("Missing request.");
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 20000) {
      await reader.cancel();
      throw fail("Inquiry too large.", 413);
    }
    parts.push(value);
  }
  const bytes = new Uint8Array(size);
  let cursor = 0;
  for (const part of parts) {
    bytes.set(part, cursor);
    cursor += part.length;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw fail("Invalid JSON.");
  }
}
async function rate(env, request) {
  const address = request.headers.get("CF-Connecting-IP");
  if (!address) throw fail("Request network could not be verified.", 503);
  const now = Math.floor(Date.now() / 1000),
    slot = Math.floor(now / 3600);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.STUDIO_RATE_SALT),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const hash = Array.from(
    new Uint8Array(
      await crypto.subtle.sign(
        "HMAC",
        key,
        new TextEncoder().encode(slot + ":" + address),
      ),
    ),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  await env.STUDIO_DB.prepare(
    "DELETE FROM studio_rate_limits WHERE expires_at < ?",
  )
    .bind(now)
    .run();
  const row = await env.STUDIO_DB.prepare(
    "INSERT INTO studio_rate_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
  )
    .bind(hash, now + 3600)
    .first();
  if (row.count > 5)
    throw fail("Too many attempts. Please try later or email the studio.", 429);
}
export async function deliverNotification(
  env,
  id,
  fetcher = fetch,
  governance,
) {
  if (!(await ready(env, governance))) return false;
  const now = Date.now();
  const leaseUntil = now + 90000;
  const leased = await env.STUDIO_DB.prepare(
    "UPDATE studio_outbox SET state='sending',attempts=attempts+1,lease_until=?,updated_at=?,failure_code=? WHERE id=? AND state!='sent' AND attempts<3 AND (state!='sending' OR lease_until<?) RETURNING inquiry_id,attempts",
  )
    .bind(
      leaseUntil,
      new Date(now).toISOString(),
      notificationTransport(env) === "cloudflare-email"
        ? "delivery-unknown"
        : null,
      id,
      now,
    )
    .first();
  if (!leased) return false;
  let sent = false,
    messageId = null,
    failure = null;
  try {
    const result = await sendInquiryNotification(
      env,
      { inquiryId: leased.inquiry_id, outboxId: id },
      fetcher,
    );
    sent = result.accepted;
    messageId = result.messageId;
    if (!sent) failure = "adapter-failure";
  } catch (error) {
    failure = notificationFailure(error, notificationTransport(env));
  }
  const written = await env.STUDIO_DB.prepare(
    "UPDATE studio_outbox SET state=?,lease_until=0,updated_at=?,provider_message_id=?,failure_code=? WHERE id=? AND state='sending' AND attempts=? AND lease_until=? RETURNING id",
  )
    .bind(
      sent ? "sent" : "failed",
      new Date().toISOString(),
      messageId,
      failure,
      id,
      leased.attempts,
      leaseUntil,
    )
    .first();
  return Boolean(written && sent);
}
export async function handleStudio(
  request,
  env,
  { fetcher = fetch, waitUntil, governance } = {},
) {
  const portalResponse = await handlePortal(request, env, {
    fetcher,
    waitUntil,
    governance,
  });
  if (portalResponse) return portalResponse;
  const url = new URL(request.url);
  if (
    !(
      url.pathname.startsWith("/api/studio/") ||
      url.pathname === admin ||
      url.pathname.startsWith(admin + "/")
    )
  )
    return null;
  try {
    if (!env.PUBLIC_ORIGIN || url.origin !== env.PUBLIC_ORIGIN)
      throw fail("Invalid studio origin.", 403);
    if (url.pathname.startsWith("/api/studio/")) {
      if (request.method === "GET" && url.pathname === "/api/studio/config") {
        const enabled = await ready(env, governance);
        return reply({
          enabled,
          siteKey: enabled ? env.STUDIO_TURNSTILE_SITE_KEY : null,
          catalogRevision: catalog.revision,
          privacyVersion: enabled
            ? governanceReadiness(governance).privacyVersion
            : null,
        });
      }
      if (request.method !== "POST" || url.pathname !== "/api/studio/inquiries")
        throw fail("Not found.", 404);
      if (
        request.headers.get("Origin") !== env.PUBLIC_ORIGIN ||
        ["cross-site", "same-site"].includes(
          request.headers.get("Sec-Fetch-Site"),
        )
      )
        throw fail("Same-origin inquiry required.", 403);
      if (!(await ready(env, governance)))
        throw fail(
          "Online inquiries are not active yet. Please email " +
            contacts.projectInquiries +
            ".",
          503,
        );
      const value = validateInquiry(await json(request));
      const policy = governanceReadiness(governance);
      if (value.privacyVersion !== policy.privacyVersion)
        throw fail(
          "The privacy information has changed. Reload the inquiry before submitting.",
          409,
        );
      value.payload.privacyPolicyVersion = policy.privacyVersion;
      value.payload.noticeVersion = policy.noticeVersion;
      await rate(env, request);
      const existing = await env.STUDIO_DB.prepare(
        "SELECT id,payload,estimate FROM studio_inquiries WHERE request_id=?",
      )
        .bind(value.requestId)
        .first();
      const payload = JSON.stringify(value.payload);
      const estimateRecord = value.computed
        ? JSON.stringify({
            selection: value.selection,
            computed: value.computed,
          })
        : null;
      const replay = (stored) => {
        if (stored.payload !== payload || stored.estimate !== estimateRecord)
          throw fail(
            "This inquiry was already saved with different details. Reload to start a new inquiry.",
            409,
          );
        return reply({ accepted: true, reference: stored.id });
      };
      if (existing) return replay(existing);
      const verdict = await verifyTurnstile(
        env,
        request,
        value.turnstileToken,
        value.requestId,
        fetcher,
        { includeRemoteIp: true },
      );
      if (!verdict.passed)
        throw fail(
          "Spam verification could not be completed. Please try again or email the studio.",
          [
            "turnstile-provider-unreachable",
            "turnstile-provider-http-error",
            "turnstile-provider-invalid-response",
            "turnstile-provider-internal-error",
          ].includes(verdict.code) ||
            verdict.code.startsWith("turnstile-provider-http-")
            ? 503
            : 400,
        );
      const id = crypto.randomUUID(),
        customerId = crypto.randomUUID(),
        created = new Date().toISOString(),
        outboxId = crypto.randomUUID();
      try {
        await env.STUDIO_DB.batch([
          env.STUDIO_DB.prepare(
            "INSERT INTO studio_customers(id,email,name,business_name,created_at) VALUES(?,?,?,?,?) ON CONFLICT(email) DO NOTHING",
          ).bind(
            customerId,
            value.payload.email,
            value.payload.name,
            value.payload.businessName,
            created,
          ),
          env.STUDIO_DB.prepare(
            "INSERT INTO studio_inquiries(id,request_id,customer_id,payload,estimate,created_at,updated_at) VALUES(?,?,(SELECT id FROM studio_customers WHERE email=?),?,?,?,?)",
          ).bind(
            id,
            value.requestId,
            value.payload.email,
            JSON.stringify(value.payload),
            value.computed
              ? JSON.stringify({
                  selection: value.selection,
                  computed: value.computed,
                })
              : null,
            created,
            created,
          ),
          env.STUDIO_DB.prepare(
            "INSERT INTO studio_outbox(id,inquiry_id,updated_at) VALUES(?,?,?)",
          ).bind(outboxId, id, created),
          ...inquiryPushStatement(env, id),
        ]);
      } catch (error) {
        const stored = await env.STUDIO_DB.prepare(
          "SELECT id,payload,estimate FROM studio_inquiries WHERE request_id=?",
        )
          .bind(value.requestId)
          .first();
        if (stored) return replay(stored);
        throw error;
      }
      const pushTask = drainStudioPush(env, { fetcher }).catch(() => false);
      if (waitUntil) waitUntil(pushTask);
      else await pushTask;
      const task = deliverNotification(
        env,
        outboxId,
        fetcher,
        governance,
      ).catch(() => false);
      if (waitUntil) waitUntil(task);
      else await task;
      return reply({ accepted: true, reference: id }, 201);
    }
    const owner = await authorize(request, env, fetcher);
    if (!["GET", "POST", "PUT"].includes(request.method))
      throw fail("Method not allowed.", 405);
    if (request.method !== "GET") requireMutation(request, env.PUBLIC_ORIGIN);
    if (request.method === "GET" && url.pathname === admin + "/readiness") {
      const response = reply(readinessHtml, 200, "text/html");
      response.headers.set(
        "Content-Security-Policy",
        security["Content-Security-Policy"]
          .replace(
            "script-src 'self'",
            "script-src 'self' https://challenges.cloudflare.com",
          )
          .replace(
            "connect-src 'self'",
            "connect-src 'self' https://challenges.cloudflare.com",
          ) + "; frame-src https://challenges.cloudflare.com",
      );
      return response;
    }
    if (request.method === "GET" && url.pathname === admin + "/readiness.js")
      return reply(readinessScript, 200, "text/javascript");
    if (request.method === "GET" && url.pathname === admin + "/portal")
      return reply(portalAdminHtml, 200, "text/html");
    if (request.method === "GET" && url.pathname === admin + "/portal/app.js")
      return reply(portalAdminScript, 200, "text/javascript");
    if (request.method === "GET" && [admin, admin + "/"].includes(url.pathname))
      return reply(adminHtml, 200, "text/html");
    if (request.method === "GET" && url.pathname === admin + "/sw.js")
      return reply(pushServiceWorker, 200, "text/javascript");
    if (request.method === "GET" && url.pathname === admin + "/push.js")
      return reply(pushScript, 200, "text/javascript");
    if (request.method === "GET" && url.pathname === admin + "/app.js")
      return reply(adminScript, 200, "text/javascript");
    if (request.method === "GET" && url.pathname === admin + "/api/catalog")
      return reply({
        catalog,
        enabled: await ready(env, governance),
        owner: owner.email,
        governance: governanceReadiness(governance),
      });
    if (!env.STUDIO_DB)
      throw fail("Commercial database is not configured.", 503);
    if (url.pathname === admin + "/api/push" && request.method === "GET")
      return reply(await pushStatus(env, owner));
    if (
      url.pathname.startsWith(admin + "/api/push/") &&
      request.method === "POST"
    ) {
      const input = await json(request),
        action = url.pathname.slice((admin + "/api/push/").length);
      if (action === "subscribe")
        return reply(await subscribePush(env, owner, input));
      if (action === "unsubscribe")
        return reply(await unsubscribePush(env, owner, input.deviceId));
      if (action === "device") {
        const { base64url } = await import("./lib/web-push.mjs");
        if (typeof input.endpoint !== "string" || input.endpoint.length > 2048)
          throw fail("Invalid device.");
        const id = base64url(
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(owner.email + "\n" + input.endpoint),
            ),
          ),
        );
        const row = await env.STUDIO_DB.prepare(
          "SELECT id FROM studio_push_devices WHERE id=? AND owner_email=?",
        )
          .bind(id, owner.email)
          .first();
        return reply({ deviceId: row?.id || null });
      }
      if (action === "test") {
        const result = await testPush(env, owner, input.deviceId),
          task = drainStudioPush(env, { fetcher }).catch(() => false);
        if (waitUntil) waitUntil(task);
        else await task;
        return reply(result);
      }
      throw fail("Not found.", 404);
    }
    if (
      url.pathname === admin + "/api/email-inquiries" &&
      request.method === "POST"
    ) {
      if (!(await ownerPreparationReadiness(env)).ready)
        throw fail("Private inquiry preparation is not ready.", 503);
      const result = await recordEmailInquiry(env, owner, await json(request));
      return reply(result, result.created ? 201 : 200);
    }
    if (url.pathname === admin + "/api/readiness") {
      if (request.method === "GET")
        return reply(await readinessStatus(env, owner, governance));
      if (request.method === "POST")
        return reply(
          await runReadinessCheck(
            env,
            owner,
            await json(request),
            request,
            fetcher,
          ),
        );
      throw fail("Method not allowed.", 405);
    }
    if (
      /^\/api\/(community|businesses|projects|eligibility)(?:\/|$)/.test(
        url.pathname.slice(admin.length),
      )
    ) {
      const handled = await adminRecords(
        url.pathname.slice(admin.length),
        request.method,
        request.method === "GET" ? undefined : await json(request),
        env,
        owner,
      );
      if (handled) return reply(handled);
      throw fail("Not found.", 404);
    }
    if (request.method === "GET" && url.pathname === admin + "/api/inquiries") {
      const records = await env.STUDIO_DB.prepare(
        "SELECT i.id,i.status,i.created_at,c.name,c.email,c.business_name,json_extract(i.payload,'$.source') AS source,o.state AS notification_state,h.project_id FROM studio_inquiries i JOIN studio_customers c ON c.id=i.customer_id LEFT JOIN studio_outbox o ON o.inquiry_id=i.id LEFT JOIN studio_inquiry_projects h ON h.inquiry_id=i.id ORDER BY i.created_at DESC LIMIT 100",
      ).all();
      return reply({ inquiries: records.results });
    }
    if (request.method === "GET" && url.pathname === admin + "/api/customers") {
      const records = await env.STUDIO_DB.prepare(
        "SELECT id,email,name,business_name,created_at FROM studio_customers ORDER BY created_at DESC LIMIT 100",
      ).all();
      return reply({ customers: records.results });
    }
    if (
      request.method === "POST" &&
      url.pathname === admin + "/api/catalog-drafts"
    ) {
      const draft = validateCatalogDraft(await json(request));
      const id = crypto.randomUUID();
      await env.STUDIO_DB.prepare(
        "INSERT INTO studio_catalog_drafts(id,author,catalogue,created_at) VALUES(?,?,?,?)",
      )
        .bind(id, owner.email, JSON.stringify(draft), new Date().toISOString())
        .run();
      return reply(
        { id, catalog: draft, status: "draft-source-deployment-required" },
        201,
      );
    }
    const match = new RegExp(
      "^" +
        admin +
        "/api/inquiries/([a-f0-9-]{36})(?:/(notes|estimate|retry-notification))?$",
    ).exec(url.pathname);
    if (!match) throw fail("Not found.", 404);
    const row = await env.STUDIO_DB.prepare(
      "SELECT * FROM studio_inquiries WHERE id=?",
    )
      .bind(match[1])
      .first();
    if (!row) throw fail("Inquiry not found.", 404);
    if (request.method === "GET" && !match[2]) {
      const notes = await env.STUDIO_DB.prepare(
        "SELECT * FROM studio_notes WHERE inquiry_id=? ORDER BY created_at",
      )
        .bind(row.id)
        .all();
      const quotes = await env.STUDIO_DB.prepare(
        "SELECT * FROM studio_preliminary_quotes WHERE inquiry_id=? ORDER BY created_at DESC",
      )
        .bind(row.id)
        .all();
      const notification = await env.STUDIO_DB.prepare(
        "SELECT state,attempts,provider_message_id,failure_code FROM studio_outbox WHERE inquiry_id=?",
      )
        .bind(row.id)
        .first();
      return reply({
        project: await env.STUDIO_DB.prepare(
          "SELECT project_id AS id FROM studio_inquiry_projects WHERE inquiry_id=?",
        )
          .bind(row.id)
          .first(),
        notification,
        inquiry: {
          ...row,
          payload: JSON.parse(row.payload),
          estimate: row.estimate ? JSON.parse(row.estimate) : null,
        },
        notes: notes.results,
        quotes: quotes.results,
      });
    }
    const body = await json(request),
      created = new Date().toISOString();
    if (request.method === "PUT" && !match[2]) {
      if (
        Object.keys(body).length !== 1 ||
        ![
          "new",
          "reviewing",
          "awaiting-customer",
          "quoted-preliminary",
          "closed",
        ].includes(body.status)
      )
        throw fail("Invalid status.");
      await env.STUDIO_DB.prepare(
        "UPDATE studio_inquiries SET status=?,updated_at=? WHERE id=?",
      )
        .bind(body.status, created, row.id)
        .run();
      return reply({ saved: true });
    }
    if (request.method === "POST" && match[2] === "notes") {
      if (
        Object.keys(body).length !== 1 ||
        typeof body.body !== "string" ||
        !body.body.trim() ||
        body.body.length > 5000
      )
        throw fail("Use a note of 1–5000 characters.");
      await env.STUDIO_DB.prepare(
        "INSERT INTO studio_notes(id,inquiry_id,author,body,created_at) VALUES(?,?,?,?,?)",
      )
        .bind(
          crypto.randomUUID(),
          row.id,
          owner.email,
          body.body.trim(),
          created,
        )
        .run();
      return reply({ saved: true }, 201);
    }
    if (request.method === "POST" && match[2] === "estimate") {
      const computed = estimate(body);
      const milestones =
        computed.oneTimeCents === null
          ? null
          : proposedMilestones(computed.oneTimeCents);
      const draft = {
        ...computed,
        milestones,
        status: "preliminary-not-a-contract",
      };
      await env.STUDIO_DB.prepare(
        "INSERT INTO studio_preliminary_quotes(id,inquiry_id,author,selections,estimate,created_at) VALUES(?,?,?,?,?,?)",
      )
        .bind(
          crypto.randomUUID(),
          row.id,
          owner.email,
          JSON.stringify(body),
          JSON.stringify(draft),
          created,
        )
        .run();
      return reply(draft, 201);
    }
    if (request.method === "POST" && match[2] === "retry-notification") {
      if (
        Object.keys(body).some((k) => k !== "acknowledgePossibleDuplicate") ||
        (body.acknowledgePossibleDuplicate !== undefined &&
          typeof body.acknowledgePossibleDuplicate !== "boolean")
      )
        throw fail("Invalid notification retry request.");
      const outbox = await env.STUDIO_DB.prepare(
        "SELECT id,state,failure_code FROM studio_outbox WHERE inquiry_id=?",
      )
        .bind(row.id)
        .first();
      if (
        outbox?.failure_code === "delivery-unknown" &&
        body.acknowledgePossibleDuplicate !== true
      )
        throw fail(
          "Check email provider history before retrying; the previous notification may have been accepted.",
          409,
        );
      const acceptedByEmailService = outbox
        ? await deliverNotification(env, outbox.id, fetcher, governance)
        : false;
      return reply({
        acceptedByEmailService,
        // Compatibility alias: service acceptance only, never inbox delivery evidence.
        delivered: acceptedByEmailService,
      });
    }
    throw fail("Method not allowed.", 405);
  } catch (error) {
    return reply(
      {
        error: error.status
          ? error.message
          : "Unable to complete this request. Please try again or email the studio.",
      },
      error.status || 503,
    );
  }
}
