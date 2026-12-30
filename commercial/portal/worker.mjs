import { ownerProposalSummary } from "./owner-proposal.mjs";
import { conversion } from "../conversion/worker.mjs";
import { customerProgress } from "./customer-progress.mjs";
import { authorize, requireMutation } from "../../admin/marketing/src/auth.mjs";
import { governanceReadiness } from "../lib/governance.mjs";
import { ownerPreparationReadiness } from "./preparation.mjs";
export { ownerPreparationReadiness } from "./preparation.mjs";
import review from "../data/portal-governance.json" with { type: "json" };
import {
  schemaVersion,
  validateAnswers,
  checklistItems,
} from "./questionnaire.mjs";
const base = "/api/portal",
  admin = "/admin/marketing/studio/api/portal";
const cookie = "__Host-vp-portal",
  encoder = new TextEncoder();
const now = () => Math.floor(Date.now() / 1000),
  id = () => crypto.randomUUID();
const err = (message, status = 400) =>
  Object.assign(Error(message), { status });
const headers = {
  "Cache-Control": "private, no-store",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};
const reply = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, ...extra },
  });
export const digest = async (value) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        typeof value === "string" ? encoder.encode(value) : value,
      ),
    ),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
export const secret = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const text = (v, max = 4000) => {
  if (
    typeof v !== "string" ||
    v.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)
  )
    throw err("Invalid text.");
  return v.trim();
};
async function body(request) {
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json")
    throw err("JSON required.", 415);
  const b = await limited(request, 60000);
  try {
    return JSON.parse(new TextDecoder().decode(b));
  } catch {
    throw err("Invalid JSON.");
  }
}
async function limited(request, max) {
  const reader = request.body?.getReader();
  if (!reader) throw err("Request body required.");
  let n = 0;
  const parts = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) {
      await reader.cancel();
      throw err("Upload or request too large.", 413);
    }
    parts.push(value);
  }
  const bytes = new Uint8Array(n);
  let offset = 0;
  for (const p of parts) {
    bytes.set(p, offset);
    offset += p.length;
  }
  return bytes;
}
function mutation(request, origin) {
  if (
    request.headers.get("Origin") !== origin ||
    request.headers.get("X-VP-Portal") !== "1" ||
    ["cross-site", "same-site"].includes(request.headers.get("Sec-Fetch-Site"))
  )
    throw err("Same-origin request required.", 403);
}
export function portalReadiness(env, governance, portalReview = review) {
  const missing = [];
  if (!governanceReadiness(governance).ready)
    missing.push("website-privacy-review");
  if (
    !portalReview.privacyPolicyVersion ||
    governanceReadiness(governance).privacyVersion !==
      portalReview.privacyPolicyVersion
  )
    missing.push("portal-privacy-policy-version");
  if (portalReview.status !== "approved") missing.push("portal-privacy-review");
  if (portalReview.approvedCapabilities?.core !== true)
    missing.push("core-portal-scope-approval");
  if (
    env.PORTAL_UPLOADS_ENABLED === "true" &&
    portalReview.approvedCapabilities?.uploads !== true
  )
    missing.push("upload-scope-approval");
  if (
    env.PORTAL_EMAIL_ENABLED === "true" &&
    portalReview.approvedCapabilities?.customerEmail !== true
  )
    missing.push("customer-email-scope-approval");
  for (const k of [
    "approvalReference",
    "authenticationReviewReference",
    "processorReviewReference",
    "retentionAndDeletionReference",
    "recoveryProcedureReference",
  ])
    if (!portalReview[k]) missing.push(k);
  if (
    env.PORTAL_EMAIL_ENABLED === "true" &&
    !portalReview.transactionalEmailProvider
  )
    missing.push("transactionalEmailProvider");
  if (
    env.PORTAL_EMAIL_ENABLED === "true" &&
    (!env.PORTAL_EMAIL_URL || !env.PORTAL_EMAIL_TOKEN)
  )
    missing.push("transactional-email-configuration");
  if (env.PORTAL_UPLOADS_ENABLED === "true") {
    if (!portalReview.privateStorageReviewReference)
      missing.push("privateStorageReviewReference");
    if (!env.STUDIO_PRIVATE_ASSETS) missing.push("STUDIO_PRIVATE_ASSETS");
  }
  for (const k of ["STUDIO_DB", "PORTAL_RATE_SALT"])
    if (!env[k]) missing.push(k);
  if (env.PORTAL_ENABLED !== "true") missing.push("PORTAL_ENABLED");
  return { ready: !missing.length, missing };
}
const preparationRoutes = {
  GET: new Set([
    "customers",
    "projects",
    "onboarding",
    "proposal",
    "proposal-preview",
    "proposal-print",
  ]),
  POST: new Set(["customers", "create-project", "proposal-save", "checklist"]),
};
const statement = (env, sql, ...args) =>
  env.STUDIO_DB.prepare(sql).bind(...args);
const event = (env, project, customer, kind, actor, detail = "") =>
  statement(
    env,
    "INSERT INTO studio_portal_events VALUES(?,?,?,?,?,?,?)",
    id(),
    project,
    customer,
    kind,
    actor,
    detail,
    now(),
  );
const activity = (env, project) =>
  statement(
    env,
    "INSERT INTO studio_portal_activity VALUES(?,?) ON CONFLICT(project_id) DO UPDATE SET last_customer_activity=excluded.last_customer_activity",
    project,
    now(),
  );
async function rate(env, request, scope, identity, limit = 8) {
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip) throw err("Network verification unavailable.", 503);
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.PORTAL_RATE_SALT),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const slot = Math.floor(now() / 3600);
  for (const v of [ip, identity].filter(Boolean)) {
    const hash = Array.from(
      new Uint8Array(
        await crypto.subtle.sign(
          "HMAC",
          key,
          encoder.encode(scope + ":" + slot + ":" + v),
        ),
      ),
    )
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
    const r = await statement(
      env,
      "INSERT INTO studio_rate_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
      "portal:" + hash,
      now() + 3600,
    ).first();
    if (r.count > limit) throw err("Please try later.", 429);
  }
  await statement(
    env,
    "DELETE FROM studio_rate_limits WHERE expires_at < ?",
    now(),
  ).run();
}
async function session(env, request) {
  const raw = request.headers
    .get("Cookie")
    ?.split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
  if (!raw || !/^[\w-]{43}$/.test(raw)) throw err("Please sign in.", 401);
  const hash = await digest(raw);
  const s = await statement(
    env,
    "SELECT * FROM studio_portal_sessions WHERE digest=? AND revoked_at IS NULL AND expires_at>? AND last_seen>?",
    hash,
    now(),
    now() - 28800,
  ).first();
  if (!s) throw err("Please request a fresh sign-in link.", 401);
  await statement(
    env,
    "UPDATE studio_portal_sessions SET last_seen=? WHERE digest=? AND revoked_at IS NULL",
    now(),
    hash,
  ).run();
  return s;
}
async function membership(env, project, customer) {
  const m = await statement(
    env,
    "SELECT 1 FROM studio_portal_memberships WHERE project_id=? AND customer_id=? AND state='active'",
    project,
    customer,
  ).first();
  if (!m) throw err("Project not available.", 404);
}
export async function issueToken(
  env,
  customer,
  project,
  actor,
  purpose = "invitation",
) {
  const raw = secret(),
    hash = await digest(raw),
    expiry = now() + (purpose === "invitation" ? 86400 : 900);
  await statement(
    env,
    "INSERT INTO studio_portal_tokens(digest,customer_id,project_id,purpose,created_by,created_at,expires_at) VALUES(?,?,?,?,?,?,?)",
    hash,
    customer,
    project,
    purpose,
    actor,
    now(),
    expiry,
  ).run();
  return {
    token: raw,
    digest: hash,
    expiresAt: expiry,
    url: env.PUBLIC_ORIGIN + "/portal/#token=" + raw,
  };
}
// Separate explicitly approved transactional adapter. Never reuse the refs-only inquiry notification transport.
async function deliver(env, customer, link, fetcher) {
  if (
    env.PORTAL_EMAIL_ENABLED !== "true" ||
    !env.PORTAL_EMAIL_URL ||
    !env.PORTAL_EMAIL_TOKEN
  )
    throw err("Transactional email is not activated.", 503);
  const u = new URL(env.PORTAL_EMAIL_URL);
  if (u.protocol !== "https:" || u.username || u.password)
    throw err("Invalid transactional adapter.", 503);
  const c = await statement(
    env,
    "SELECT email FROM studio_customers WHERE id=?",
    customer,
  ).first();
  if (!c) throw err("Customer unavailable.", 404);
  const result = await fetcher(u, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: "Bearer " + env.PORTAL_EMAIL_TOKEN,
      "Content-Type": "application/json",
      "Idempotency-Key": link.digest,
    },
    body: JSON.stringify({
      purpose: "portal-signin",
      to: c.email,
      signinUrl: link.url,
      expiresAt: link.expiresAt,
    }),
  });
  if (!result.ok) throw err("Email delivery could not be confirmed.", 502);
}
export function inspectFile(bytes, type) {
  const starts = (a) => a.every((b, i) => bytes[i] === b);
  if (
    type === "image/png" &&
    bytes.length >= 24 &&
    starts([137, 80, 78, 71, 13, 10, 26, 10])
  ) {
    const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (
      !d.getUint32(16) ||
      !d.getUint32(20) ||
      d.getUint32(16) * d.getUint32(20) > 40000000
    )
      throw err("Image dimensions exceed limits.");
    return;
  }
  if (type === "image/jpeg" && bytes.length > 4 && starts([255, 216, 255]))
    return;
  if (
    type === "image/webp" &&
    bytes.length > 16 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return;
  if (type === "application/pdf" && starts([37, 80, 68, 70, 45])) return;
  if (type === "text/plain") {
    try {
      const s = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      if (!s.includes("\0") && !/<(?:html|script|svg|iframe)\b/i.test(s))
        return;
    } catch {}
  }
  throw err(
    "Unsupported or mismatched file. Use PNG, JPEG, WebP, PDF or plain UTF-8 text.",
    415,
  );
}
export async function handlePortal(
  request,
  env,
  { fetcher = fetch, waitUntil, governance, portalReview } = {},
) {
  const u = new URL(request.url),
    isAdmin = u.pathname.startsWith(admin + "/") || u.pathname === admin;
  if (!isAdmin && !u.pathname.startsWith(base + "/")) return null;
  try {
    if (u.origin !== env.PUBLIC_ORIGIN) throw err("Invalid origin.", 403);
    if (!isAdmin && request.method === "GET" && u.pathname === base + "/config")
      return reply({
        enabled: portalReadiness(env, governance, portalReview).ready,
        uploadsEnabled:
          portalReadiness(env, governance, portalReview).ready &&
          env.PORTAL_UPLOADS_ENABLED === "true" &&
          Boolean(env.STUDIO_PRIVATE_ASSETS),
        emailEnabled:
          portalReadiness(env, governance, portalReview).ready &&
          env.PORTAL_EMAIL_ENABLED === "true",
      });
    let owner;
    if (isAdmin) {
      owner = await authorize(request, env, fetcher);
      if (request.method !== "GET") requireMutation(request, env.PUBLIC_ORIGIN);
    }
    const readiness = portalReadiness(env, governance, portalReview);
    if (
      isAdmin &&
      u.pathname === admin + "/readiness" &&
      request.method === "GET"
    )
      return reply({
        ...readiness,
        ownerPreparation: await ownerPreparationReadiness(env),
        capabilities: {
          uploads:
            env.PORTAL_UPLOADS_ENABLED === "true" &&
            Boolean(env.STUDIO_PRIVATE_ASSETS),
          customerEmail: env.PORTAL_EMAIL_ENABLED === "true",
        },
      });
    const preparationAllowed =
      isAdmin &&
      preparationRoutes[request.method]?.has(
        u.pathname.slice(admin.length + 1),
      );
    if (
      !readiness.ready &&
      !(preparationAllowed && (await ownerPreparationReadiness(env)).ready)
    )
      throw err(
        "Customer onboarding is not activated. Please contact the studio.",
        503,
      );
    if (
      ["assets", "asset-review", "download"].includes(
        u.pathname.split("/").pop(),
      ) &&
      (env.PORTAL_UPLOADS_ENABLED !== "true" || !env.STUDIO_PRIVATE_ASSETS)
    )
      throw err(
        "File uploads and downloads are not activated. Contact the studio.",
        503,
      );
    if (!["GET", "POST", "PUT"].includes(request.method))
      throw err("Method not allowed.", 405);
    if (!isAdmin && request.method !== "GET")
      mutation(request, env.PUBLIC_ORIGIN);
    if (
      !isAdmin &&
      u.pathname === base + "/request-link" &&
      request.method === "POST"
    ) {
      const b = await body(request),
        email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
      try {
        await rate(env, request, "request", email);
        if (
          email.length <= 254 &&
          /^\S+@\S+\.\S+$/.test(email) &&
          env.PORTAL_EMAIL_ENABLED === "true"
        ) {
          const task = (async () => {
            const c = await statement(
              env,
              "SELECT c.id FROM studio_customers c WHERE lower(c.email)=? AND EXISTS(SELECT 1 FROM studio_portal_memberships m WHERE m.customer_id=c.id AND m.state='active')",
              email,
            ).first();
            if (!c) return;
            const link = await issueToken(
              env,
              c.id,
              null,
              "customer-request",
              "signin",
            );
            try {
              await deliver(env, c.id, link, fetcher);
              await event(
                env,
                null,
                c.id,
                "signin-email-requested",
                "customer",
              ).run();
            } catch {
              await statement(
                env,
                "UPDATE studio_portal_tokens SET revoked_at=? WHERE digest=?",
                now(),
                link.digest,
              ).run();
            }
          })().catch(() => {});
          if (waitUntil) waitUntil(task);
          else await task;
        }
      } catch (e) {
        if (e.status !== 429) throw e;
      }
      return reply(
        {
          message:
            "If an eligible account exists and email delivery is available, a sign-in link will be sent. Otherwise contact the studio.",
        },
        202,
      );
    }
    if (
      !isAdmin &&
      u.pathname === base + "/redeem" &&
      request.method === "POST"
    ) {
      await rate(env, request, "redeem", null, 12);
      const b = await body(request);
      if (typeof b.token !== "string" || !/^[\w-]{43}$/.test(b.token))
        throw err("Link is invalid or expired.", 401);
      const hash = await digest(b.token),
        t = await statement(
          env,
          "SELECT * FROM studio_portal_tokens WHERE digest=? AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at>?",
          hash,
          now(),
        ).first();
      if (!t) throw err("Link is invalid or expired.", 401);
      if (t.project_id) await membership(env, t.project_id, t.customer_id);
      else if (
        !(await statement(
          env,
          "SELECT 1 FROM studio_portal_memberships WHERE customer_id=? AND state='active'",
          t.customer_id,
        ).first())
      )
        throw err("Link is invalid or expired.", 401);
      const raw = secret(),
        claim = id(),
        time = now();
      await env.STUDIO_DB.batch([
        statement(
          env,
          "UPDATE studio_portal_tokens SET consumed_at=?,claim=? WHERE digest=? AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at>?",
          time,
          claim,
          hash,
          time,
        ),
        statement(
          env,
          "INSERT INTO studio_portal_sessions(digest,customer_id,created_at,expires_at,last_seen) SELECT ?,customer_id,?,?,? FROM studio_portal_tokens WHERE digest=? AND claim=?",
          await digest(raw),
          time,
          time + 604800,
          time,
          hash,
          claim,
        ),
      ]);
      if (
        !(await statement(
          env,
          "SELECT 1 FROM studio_portal_tokens WHERE digest=? AND claim=?",
          hash,
          claim,
        ).first())
      )
        throw err("Link is invalid or expired.", 401);
      return reply({ signedIn: true }, 200, {
        "Set-Cookie":
          cookie +
          "=" +
          raw +
          "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=604800",
      });
    }
    if (isAdmin) {
      const b = request.method === "GET" ? null : await body(request),
        actor = owner.email || owner.sub || "owner";
      if (u.pathname === admin + "/customers" && request.method === "POST") {
        const name = text(b.name, 120),
          businessName = text(b.businessName, 160),
          email = text(b.email, 254).toLowerCase();
        if (!name || !/^\S+@\S+\.\S+$/.test(email))
          throw err("A name and valid customer email are required.");
        const customer = id(),
          created = new Date().toISOString();
        await statement(
          env,
          "INSERT INTO studio_customers(id,email,name,business_name,created_at) VALUES(?,?,?,?,?) ON CONFLICT(email) DO NOTHING",
          customer,
          email,
          name,
          businessName,
          created,
        ).run();
        const row = await statement(
          env,
          "SELECT id FROM studio_customers WHERE email=?",
          email,
        ).first();
        await event(env, null, row.id, "customer-recorded", actor).run();
        return reply(
          {
            customerId: row.id,
            created: row.id === customer,
            invitationSent: false,
          },
          row.id === customer ? 201 : 200,
        );
      }
      if (u.pathname === admin + "/customers" && request.method === "GET")
        return reply({
          customers: (
            await statement(
              env,
              "SELECT id,name,email,business_name FROM studio_customers ORDER BY created_at DESC LIMIT 100",
            ).all()
          ).results,
        });
      if (
        u.pathname === admin + "/create-project" &&
        request.method === "POST"
      ) {
        const customer = text(b.customerId, 120),
          title = text(b.title, 200),
          name = text(b.businessName, 160);
        if (!title || !name)
          throw err("Business and project names are required.");
        if (
          !(await statement(
            env,
            "SELECT 1 FROM studio_customers WHERE id=?",
            customer,
          ).first())
        )
          throw err("Choose an existing customer.", 404);
        const inquiryId = b.inquiryId ? text(b.inquiryId, 120) : null;
        const linked = () =>
          statement(
            env,
            "SELECT p.id AS projectId,p.business_id AS businessId FROM studio_inquiry_projects h JOIN studio_projects p ON p.id=h.project_id WHERE h.inquiry_id=?",
            inquiryId,
          ).first();
        if (inquiryId) {
          const inquiry = await statement(
            env,
            "SELECT customer_id,status FROM studio_inquiries WHERE id=?",
            inquiryId,
          ).first();
          if (!inquiry) throw err("Inquiry unavailable.", 404);
          if (inquiry.customer_id !== customer)
            throw err("Inquiry/customer association does not match.", 409);
          const existing = await linked();
          if (existing)
            return reply(
              { ...existing, created: false, invitationSent: false },
              200,
            );
          if (inquiry.status === "closed")
            throw err("Reopen this inquiry before creating its project.", 409);
        }
        const business = b.businessId
            ? text(b.businessId, 120)
            : "business-" + id(),
          project = "project-" + id(),
          date = new Date().toISOString();
        const permission = {
            arrangement: "confidential",
            basis: null,
            reference: null,
            effectiveDate: null,
            agreementVersion: null,
            channels: [],
            approvedMaterials: [],
            exceptions: [],
            testimonialAuthorized: false,
            nonpublicCaseStudyAuthorized: false,
          },
          publication = {
            status: "draft",
            reviewedBy: null,
            authorizationReference: null,
            restrictions: [
              "Private onboarding record. Separate publication authorization required.",
            ],
          };
        const actions = [];
        if (b.businessId) {
          if (
            !(await statement(
              env,
              "SELECT 1 FROM studio_businesses WHERE id=? AND customer_id=?",
              business,
              customer,
            ).first())
          )
            throw err("Business/customer association does not match.", 409);
        } else {
          const profile = {
            id: business,
            name,
            slug: business,
            categories: [
              {
                id: "unclassified",
                name: "Pending classification",
                professionId: "independent-businesses",
              },
            ],
            city: "",
            region: "",
            description: "",
            websiteUrl: "",
            socials: [],
            logo: null,
            promotionalImages: [],
            relationship: "customer",
            relationshipDisclosure: "",
            projectIds: [project],
            permission,
            publication,
            createdAt: date,
            updatedAt: date,
          };
          actions.push(
            statement(
              env,
              "INSERT INTO studio_businesses VALUES(?,?,?,?,?,?,?,?)",
              business,
              customer,
              "",
              JSON.stringify(profile),
              1,
              actor,
              date,
              date,
            ),
          );
        }
        const profile = {
          id: project,
          businessId: business,
          title,
          slug: project,
          serviceCategory: "pending-scope",
          description: "",
          deliverables: [],
          publicUrl: "",
          screenshots: [],
          completionDate: null,
          agreementVersion: null,
          confidentiality: "confidential",
          permission,
          publication,
          evidence: [],
          createdAt: date,
          updatedAt: date,
        };
        actions.push(
          statement(
            env,
            "INSERT INTO studio_projects VALUES(?,?,?,?,?,?,?)",
            project,
            business,
            JSON.stringify(profile),
            1,
            actor,
            date,
            date,
          ),
          event(env, project, customer, "project-created", actor),
        );
        if (inquiryId)
          actions.push(
            statement(
              env,
              "INSERT INTO studio_inquiry_projects VALUES(?,?,?,?)",
              inquiryId,
              project,
              actor,
              date,
            ),
            statement(
              env,
              "UPDATE studio_inquiries SET status=CASE WHEN status='new' THEN 'reviewing' ELSE status END,updated_at=? WHERE id=?",
              date,
              inquiryId,
            ),
            event(env, project, customer, "inquiry-linked", actor, inquiryId),
          );
        try {
          await env.STUDIO_DB.batch(actions);
        } catch (error) {
          // Concurrent clicks and a lost response resolve to the same project;
          // the losing batch rolls back its business/project inserts atomically.
          const existing = inquiryId && (await linked());
          if (existing)
            return reply(
              { ...existing, created: false, invitationSent: false },
              200,
            );
          throw error;
        }
        return reply(
          {
            projectId: project,
            businessId: business,
            created: true,
            publication: "draft",
            invitationSent: false,
          },
          201,
        );
      }
      if (u.pathname === admin + "/projects" && request.method === "GET")
        return reply({
          projects: (
            await statement(
              env,
              "SELECT p.id,p.business_id,p.profile,c.id AS customer_id,c.name,c.email FROM studio_projects p JOIN studio_businesses b ON b.id=p.business_id LEFT JOIN studio_customers c ON c.id=b.customer_id " +
                (u.searchParams.has("project") ? "WHERE p.id=? " : "") +
                "ORDER BY p.updated_at DESC LIMIT 100",
              ...(u.searchParams.has("project")
                ? [text(u.searchParams.get("project"), 120)]
                : []),
            ).all()
          ).results,
        });
      if (u.pathname === admin + "/invite" && request.method === "POST") {
        const project = text(b.projectId, 120),
          customer = text(b.customerId, 120);
        const p = await statement(
          env,
          "SELECT 1 FROM studio_projects p JOIN studio_businesses b ON b.id=p.business_id WHERE p.id=? AND b.customer_id=?",
          project,
          customer,
        ).first();
        if (!p)
          throw err(
            "Associate an existing customer with this project first.",
            404,
          );
        await env.STUDIO_DB.batch([
          statement(
            env,
            "INSERT INTO studio_portal_memberships VALUES(?,?,'active',?,?) ON CONFLICT(project_id,customer_id) DO UPDATE SET state='active',created_by=excluded.created_by",
            project,
            customer,
            actor,
            now(),
          ),
          statement(
            env,
            "INSERT INTO studio_portal_questionnaires VALUES(?,?,0,'{}','draft',?,?) ON CONFLICT(project_id) DO NOTHING",
            project,
            schemaVersion,
            now(),
            actor,
          ),
          event(env, project, customer, "invitation-created", actor),
        ]);
        const link = await issueToken(env, customer, project, actor);
        return reply(
          {
            url: link.url,
            reference: link.digest,
            expiresAt: link.expiresAt,
            delivery: "not-sent",
          },
          201,
        );
      }
      if (
        u.pathname === admin + "/revoke-invitation" &&
        request.method === "POST"
      ) {
        const project = text(b.projectId, 120),
          reference = text(b.reference, 64);
        const row = await statement(
          env,
          "UPDATE studio_portal_tokens SET revoked_at=? WHERE digest=? AND project_id=? AND purpose='invitation' RETURNING customer_id",
          now(),
          reference,
          project,
        ).first();
        if (!row) throw err("Invitation unavailable.", 404);
        await event(
          env,
          project,
          row.customer_id,
          "invitation-revoked",
          actor,
          reference,
        ).run();
        return reply({ revoked: true });
      }
      if (u.pathname === admin + "/revoke" && request.method === "POST") {
        const project = text(b.projectId, 120),
          customer = text(b.customerId, 120);
        await env.STUDIO_DB.batch([
          statement(
            env,
            "UPDATE studio_portal_memberships SET state='revoked' WHERE project_id=? AND customer_id=?",
            project,
            customer,
          ),
          statement(
            env,
            "UPDATE studio_portal_tokens SET revoked_at=? WHERE project_id=? AND customer_id=?",
            now(),
            project,
            customer,
          ),
          event(env, project, customer, "access-revoked", actor),
        ]);
        return reply({ revoked: true });
      }
      if (
        u.pathname === admin + "/revoke-sessions" &&
        request.method === "POST"
      ) {
        const c = text(b.customerId, 120);
        await env.STUDIO_DB.batch([
          statement(
            env,
            "UPDATE studio_portal_sessions SET revoked_at=? WHERE customer_id=?",
            now(),
            c,
          ),
          statement(
            env,
            "UPDATE studio_portal_tokens SET revoked_at=? WHERE customer_id=?",
            now(),
            c,
          ),
          event(env, null, c, "sessions-revoked", actor),
        ]);
        return reply({ revoked: true });
      }
      const project =
        request.method === "GET" ? u.searchParams.get("project") : b.projectId;
      if (
        !project ||
        !(await statement(
          env,
          "SELECT 1 FROM studio_projects WHERE id=?",
          project,
        ).first())
      )
        throw err("Project unavailable.", 404);
      const converted = await conversion({
        request,
        env,
        project,
        actor,
        body: b,
      });
      if (converted) return converted;
      if (u.pathname === admin + "/onboarding" && request.method === "GET")
        return reply({
          proposal: await ownerProposalSummary(env.STUDIO_DB, project),
          inquiry: await statement(
            env,
            "SELECT i.id,i.status,i.payload FROM studio_inquiries i JOIN studio_inquiry_projects h ON h.inquiry_id=i.id WHERE h.project_id=?",
            project,
          ).first(),
          invitations: (
            await statement(
              env,
              "SELECT digest AS reference,customer_id,created_by,created_at,expires_at,consumed_at,revoked_at FROM studio_portal_tokens WHERE project_id=? AND purpose='invitation' ORDER BY created_at DESC LIMIT 100",
              project,
            ).all()
          ).results,
          questionnaire: await statement(
            env,
            "SELECT * FROM studio_portal_questionnaires WHERE project_id=?",
            project,
          ).first(),
          submissions: (
            await statement(
              env,
              "SELECT * FROM studio_portal_submissions WHERE project_id=? ORDER BY created_at DESC",
              project,
            ).all()
          ).results,
          reviews: (
            await statement(
              env,
              "SELECT r.* FROM studio_portal_reviews r JOIN studio_portal_submissions s ON s.id=r.submission_id WHERE s.project_id=? ORDER BY r.created_at DESC,r.rowid DESC LIMIT 100",
              project,
            ).all()
          ).results,
          assets: (
            await statement(
              env,
              "SELECT id,filename,category,size,media_type,state,created_at FROM studio_portal_assets WHERE project_id=?",
              project,
            ).all()
          ).results,
          checklist: (
            await statement(
              env,
              "SELECT * FROM studio_portal_checklist WHERE project_id=?",
              project,
            ).all()
          ).results,
          history: (
            await statement(
              env,
              "SELECT * FROM studio_portal_events WHERE project_id=? ORDER BY created_at DESC LIMIT 100",
              project,
            ).all()
          ).results,
        });
      if (u.pathname === admin + "/checklist" && request.method === "POST") {
        if (
          !checklistItems.includes(b.item) ||
          !["pending", "complete", "waived"].includes(b.state)
        )
          throw err("Invalid checklist item.");
        const evidence = text(b.evidence);
        if (b.state !== "pending" && !evidence)
          throw err("Evidence or waiver reason required.");
        await env.STUDIO_DB.batch([
          statement(
            env,
            "INSERT INTO studio_portal_checklist VALUES(?,?,?,?,?,?) ON CONFLICT(project_id,item) DO UPDATE SET state=excluded.state,evidence=excluded.evidence,author=excluded.author,updated_at=excluded.updated_at",
            project,
            b.item,
            b.state,
            evidence,
            actor,
            now(),
          ),
          event(
            env,
            project,
            null,
            "checklist-updated",
            actor,
            JSON.stringify({ item: b.item, state: b.state, evidence }),
          ),
        ]);
        return reply({ saved: true });
      }
      if (u.pathname === admin + "/review" && request.method === "POST") {
        if (!["reviewed", "revision-requested"].includes(b.decision))
          throw err("Invalid review.");
        const s = await statement(
          env,
          "SELECT * FROM studio_portal_submissions WHERE id=? AND project_id=?",
          b.submissionId,
          project,
        ).first();
        if (!s) throw err("Submission unavailable.", 404);
        const msg = text(b.customerMessage);
        if (b.decision === "revision-requested" && !msg)
          throw err("Explain the requested changes.");
        const q = await statement(
          env,
          "SELECT * FROM studio_portal_questionnaires WHERE project_id=?",
          project,
        ).first();
        if (q.state !== "submitted" || q.revision !== s.revision)
          throw err("Review the current submission.", 409);
        await env.STUDIO_DB.batch([
          statement(
            env,
            "INSERT INTO studio_portal_reviews VALUES(?,?,?,?,?,?,?)",
            id(),
            s.id,
            b.decision,
            msg,
            text(b.internalNote || ""),
            actor,
            now(),
          ),
          statement(
            env,
            "UPDATE studio_portal_questionnaires SET state=?,updated_at=?,updated_by=? WHERE project_id=? AND revision=? AND state='submitted'",
            b.decision === "revision-requested"
              ? "revision-requested"
              : "submitted",
            now(),
            actor,
            project,
            s.revision,
          ),
          event(
            env,
            project,
            null,
            "questionnaire-reviewed",
            actor,
            b.decision,
          ),
        ]);
        return reply({ saved: true });
      }
      if (u.pathname === admin + "/asset-review" && request.method === "POST") {
        if (!["approved", "rejected"].includes(b.state))
          throw err("Invalid inspection decision.");
        const note = text(b.note);
        if (!note) throw err("Inspection evidence required.");
        const a = await statement(
          env,
          "UPDATE studio_portal_assets SET state=?,reviewed_by=?,reviewed_at=?,review_note=? WHERE id=? AND project_id=? AND state='quarantined' RETURNING id",
          b.state,
          actor,
          now(),
          note,
          b.assetId,
          project,
        ).first();
        if (!a) throw err("Asset unavailable for review.", 409);
        await event(
          env,
          project,
          null,
          "asset-reviewed",
          actor,
          JSON.stringify({ id: a.id, state: b.state }),
        ).run();
        return reply({ saved: true });
      }
      if (u.pathname === admin + "/download" && request.method === "GET")
        return await download(env, project, u.searchParams.get("asset"), true);
      throw err("Not found.", 404);
    }
    const s = await session(env, request);
    if (u.pathname === base + "/logout" && request.method === "POST") {
      await statement(
        env,
        "UPDATE studio_portal_sessions SET revoked_at=? WHERE digest=?",
        now(),
        s.digest,
      ).run();
      return reply({ signedOut: true }, 200, {
        "Set-Cookie":
          cookie + "=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0",
      });
    }
    if (u.pathname === base + "/projects" && request.method === "GET") {
      const rows = (
        await statement(
          env,
          "SELECT p.id,p.profile FROM studio_projects p JOIN studio_portal_memberships m ON m.project_id=p.id WHERE m.customer_id=? AND m.state='active'",
          s.customer_id,
        ).all()
      ).results;
      return reply({
        projects: rows.map((p) => ({
          id: p.id,
          title: JSON.parse(p.profile).title || "Your project",
        })),
      });
    }
    const project = u.searchParams.get("project");
    await membership(env, project, s.customer_id);
    if (u.pathname === base + "/proposal-response" && request.method === "POST")
      await rate(env, request, "discussion-response", s.customer_id, 30);
    const converted = await conversion({
      request,
      env,
      project,
      actor: s.customer_id,
      customer: s.customer_id,
      readBody: body,
    });
    if (converted) return converted;
    if (u.pathname === base + "/overview" && request.method === "GET") {
      const items = (
        await statement(
          env,
          "SELECT item,state FROM studio_portal_checklist WHERE project_id=?",
          project,
        ).all()
      ).results;
      const questionnaire = await statement(
          env,
          "SELECT schema_version,revision,answers,state FROM studio_portal_questionnaires WHERE project_id=?",
          project,
        ).first();
      const review = await statement(env,
        "SELECT r.decision,s.revision FROM studio_portal_reviews r JOIN studio_portal_submissions s ON s.id=r.submission_id WHERE s.project_id=? ORDER BY r.created_at DESC,r.rowid DESC LIMIT 1", project).first();
      const proposal = await statement(env,
        "SELECT p.state,(SELECT r.action FROM studio_proposal_responses r WHERE r.version_id=v.id AND r.customer_id=? ORDER BY r.created_at DESC,r.rowid DESC LIMIT 1) AS action FROM studio_proposal_versions v JOIN studio_proposal_publications p ON p.version_id=v.id WHERE v.project_id=? ORDER BY CASE p.state WHEN 'shared' THEN 0 ELSE 1 END,v.created_at DESC,v.rowid DESC LIMIT 1", s.customer_id, project).first();
      return reply({
        milestones: customerProgress({items, questionnaire, review, proposal, uploadsEnabled: env.PORTAL_UPLOADS_ENABLED === "true"}),
        questionnaire,
        messages: (
          await statement(
            env,
            "SELECT r.customer_message,r.created_at FROM studio_portal_reviews r JOIN studio_portal_submissions s ON r.submission_id=s.id WHERE s.project_id=? AND r.customer_message<>'' ORDER BY r.created_at DESC LIMIT 10",
            project,
          ).all()
        ).results,
      });
    }
    if (u.pathname === base + "/questionnaire" && request.method === "PUT") {
      const b = await body(request);
      if (
        b.schemaVersion !== schemaVersion ||
        !Number.isSafeInteger(b.revision)
      )
        throw err("Questionnaire version mismatch.", 409);
      let answers;
      try {
        answers = validateAnswers(b.answers);
      } catch (e) {
        throw err(e.message);
      }
      const result = await statement(
        env,
        "UPDATE studio_portal_questionnaires SET answers=?,revision=revision+1,updated_at=?,updated_by=? WHERE project_id=? AND revision=? AND state IN ('draft','revision-requested') RETURNING revision",
        JSON.stringify(answers),
        now(),
        s.customer_id,
        project,
        b.revision,
      ).first();
      if (!result)
        throw err(
          "This draft changed or was submitted. Reload before continuing.",
          409,
        );
      await activity(env, project).run();
      return reply(result);
    }
    if (u.pathname === base + "/submit" && request.method === "POST") {
      const b = await body(request),
        q = await statement(
          env,
          "SELECT * FROM studio_portal_questionnaires WHERE project_id=?",
          project,
        ).first();
      if (!q) throw err("Questionnaire unavailable.", 404);
      if (q.state === "submitted") return reply({ submitted: true });
      if (q.revision !== b.revision)
        throw err("Reload the saved draft before submitting.", 409);
      let answers;
      try {
        answers = validateAnswers(JSON.parse(q.answers), true);
      } catch (e) {
        throw err(e.message);
      }
      await env.STUDIO_DB.batch([
        statement(
          env,
          "INSERT INTO studio_portal_submissions SELECT ?,project_id,schema_version,revision,?, ?,? FROM studio_portal_questionnaires WHERE project_id=? AND revision=? AND state IN ('draft','revision-requested')",
          id(),
          JSON.stringify(answers),
          s.customer_id,
          now(),
          project,
          b.revision,
        ),
        statement(
          env,
          "UPDATE studio_portal_questionnaires SET state='submitted',updated_at=?,updated_by=? WHERE project_id=? AND revision=? AND state IN ('draft','revision-requested')",
          now(),
          s.customer_id,
          project,
          b.revision,
        ),
        activity(env, project),
        event(
          env,
          project,
          s.customer_id,
          "questionnaire-submitted",
          s.customer_id,
        ),
      ]);
      return reply({ submitted: true });
    }
    if (u.pathname === base + "/assets" && request.method === "GET")
      return reply({
        assets: (
          await statement(
            env,
            "SELECT id,filename,category,media_type,size,state,created_at FROM studio_portal_assets WHERE project_id=?",
            project,
          ).all()
        ).results,
      });
    if (u.pathname === base + "/assets" && request.method === "POST") {
      await rate(env, request, "upload", s.customer_id, 30);
      const type = request.headers.get("Content-Type")?.split(";")[0],
        filename = text(
          decodeURIComponent(request.headers.get("X-VP-Filename") || ""),
          180,
        ).replace(/[\\/\r\n"<>:]/g, "_"),
        category = request.headers.get("X-VP-Category");
      if (
        !filename ||
        ![
          "logo",
          "brand-guidelines",
          "photograph",
          "artwork",
          "portfolio",
          "written-content",
          "marketing",
          "reference",
          "technical-document",
        ].includes(category)
      )
        throw err("Choose an asset category and filename.");
      const usage = await statement(
        env,
        "SELECT count(*) AS files,coalesce(sum(size),0) AS bytes FROM studio_portal_assets WHERE project_id=?",
        project,
      ).first();
      if (usage.files >= 100 || usage.bytes >= 200 * 1024 * 1024)
        throw err("Project upload allowance reached. Contact the studio.", 413);
      const bytes = await limited(
        request,
        Math.min(10 * 1024 * 1024, 200 * 1024 * 1024 - usage.bytes),
      );
      if (!bytes.length) throw err("Empty file.");
      inspectFile(bytes, type);
      const hash = await digest(bytes),
        asset = id(),
        key = "projects/" + project + "/" + asset;
      const existing = await statement(
        env,
        "SELECT id,state FROM studio_portal_assets WHERE project_id=? AND digest=?",
        project,
        hash,
      ).first();
      if (existing)
        return reply({
          asset: existing.id,
          state: existing.state,
          duplicate: true,
        });
      const reserved = await statement(
        env,
        "INSERT INTO studio_portal_assets(id,project_id,customer_id,object_key,digest,filename,category,media_type,size,state,created_at) VALUES(?,?,?,?,?,?,?,?,?,'uploading',?) ON CONFLICT(project_id,digest) DO NOTHING RETURNING id",
        asset,
        project,
        s.customer_id,
        key,
        hash,
        filename,
        category,
        type,
        bytes.length,
        now(),
      ).first();
      if (!reserved)
        throw err(
          "This file is already uploading. Refresh the asset list.",
          409,
        );
      try {
        await env.STUDIO_PRIVATE_ASSETS.put(key, bytes, {
          httpMetadata: { contentType: type },
        });
        await env.STUDIO_DB.batch([
          statement(
            env,
            "UPDATE studio_portal_assets SET state='quarantined' WHERE id=?",
            asset,
          ),
          activity(env, project),
          event(
            env,
            project,
            s.customer_id,
            "asset-uploaded",
            s.customer_id,
            asset,
          ),
        ]);
      } catch {
        try {
          await env.STUDIO_PRIVATE_ASSETS.delete(key);
          await statement(
            env,
            "DELETE FROM studio_portal_assets WHERE id=? AND state='uploading'",
            asset,
          ).run();
        } catch {}
        throw err(
          "Upload could not be completed. Please contact the studio before retrying.",
          503,
        );
      }
      return reply({ asset, state: "quarantined" }, 201);
    }
    if (u.pathname === base + "/download" && request.method === "GET")
      return await download(env, project, u.searchParams.get("asset"), false);
    throw err("Not found.", 404);
  } catch (e) {
    return reply(
      {
        error: e.status
          ? e.message
          : "The request could not be completed. Please retry or contact the studio.",
      },
      e.status || 500,
    );
  }
}
async function download(env, project, asset, owner) {
  const a = await statement(
    env,
    "SELECT * FROM studio_portal_assets WHERE id=? AND project_id=?",
    asset,
    project,
  ).first();
  if (!a || (!owner && a.state !== "approved") || a.state === "uploading")
    throw err("Asset unavailable.", 404);
  const object = await env.STUDIO_PRIVATE_ASSETS.get(a.object_key);
  if (!object) throw err("Asset unavailable.", 404);
  return new Response(object.body, {
    headers: {
      ...headers,
      "Content-Type": "application/octet-stream",
      "Content-Disposition":
        "attachment; filename*=UTF-8''" + encodeURIComponent(a.filename),
      "Content-Security-Policy": "sandbox; default-src 'none'",
    },
  });
}
