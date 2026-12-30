import { catalog } from "../lib/pricing.mjs";
import {
  validateProposal,
  pricingFor,
  projectEligibility,
  customerSnapshot,
  formalBlockers,
  hash,
  fail,
  validateTemplate,
  templateApproval,
  governance,
} from "./model.mjs";
import { proposalDocument } from "./render.mjs";
const headers = {
  "Cache-Control": "private, no-store",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
};
const reply = (value) => new Response(JSON.stringify(value), { headers });
const now = () => Math.floor(Date.now() / 1000),
  id = () => crypto.randomUUID();
// Called only after the existing owner authorization or customer membership check.
export async function conversion({
  request,
  env,
  project,
  actor,
  customer,
  body,
  readBody,
}) {
  const url = new URL(request.url),
    route = url.pathname.split("/").pop(),
    admin = !customer,
    db = env.STUDIO_DB;
  if (
    ![
      "proposal",
      "proposal-save",
      "proposal-share",
      "proposal-withdraw",
      "proposal-print",
      "proposal-preview",
      "proposals",
      "proposal-response",
      "proposal-template-import",
      "proposal-document-plan",
    ].includes(route)
  )
    return null;
  const q = (sql, ...args) => db.prepare(sql).bind(...args);
  const event = (kind, detail = "") =>
    q(
      "INSERT INTO studio_portal_events VALUES(?,?,?,?,?,?,?)",
      id(),
      project,
      customer || null,
      kind,
      actor,
      detail,
      now(),
    );
  const draft = () =>
    q(
      "SELECT * FROM studio_proposal_drafts WHERE project_id=?",
      project,
    ).first();
  const versions = async () =>
    (
      await q(
        "SELECT v.id,v.draft_revision,v.snapshot,v.created_at,p.state FROM studio_proposal_versions v JOIN studio_proposal_publications p ON p.version_id=v.id WHERE v.project_id=? " +
          (admin ? "" : "AND p.state='shared' ") +
          "ORDER BY v.created_at DESC,v.rowid DESC",
        project,
      ).all()
    ).results;
  if (route === "proposal" && admin && request.method === "GET") {
    const d = await draft();
    const local = await projectEligibility(db, project);
    return reply({
      eligibility: { businessId: local.association.id, state: local.eligibility?.state || "not-reviewed" },
      draft: d
        ? {
            revision: d.revision,
            content: JSON.parse(d.content),
            pricing: JSON.parse(d.pricing),
          }
        : null,
      catalog,
      governance,
      versions: (await versions()).map((v) => ({
        ...v,
        snapshot: JSON.parse(v.snapshot),
      })),
      responses: (
        await q(
          "SELECT r.* FROM studio_proposal_responses r JOIN studio_proposal_versions v ON v.id=r.version_id WHERE v.project_id=? ORDER BY r.created_at DESC LIMIT 100",
          project,
        ).all()
      ).results,
      templates: (
        await q(
          "SELECT id,template_id,version,master_revision,content_hash FROM studio_document_template_versions ORDER BY imported_at DESC LIMIT 100",
        ).all()
      ).results,
    });
  }
  if (route === "proposals" && !admin && request.method === "GET")
    return reply({
      versions: (await versions()).map((v) => ({
        ...v,
        snapshot: JSON.parse(v.snapshot),
      })),
    });
  if (route === "proposal-preview" && admin && request.method === "GET") {
    const d = await draft();
    if (!d) throw fail("Save a proposal draft before previewing it.", 404);
    const snapshot = customerSnapshot(
      JSON.parse(d.content),
      JSON.parse(d.pricing),
    );
    return new Response(
      proposalDocument(
        snapshot,
        "Private draft revision " +
          d.revision +
          " · not shared by this preview",
      ),
      {
        headers: {
          ...headers,
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy":
            "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        },
      },
    );
  }
  if (route === "proposal-print" && request.method === "GET") {
    const v = await q(
      "SELECT v.* FROM studio_proposal_versions v JOIN studio_proposal_publications p ON p.version_id=v.id WHERE v.project_id=? AND v.id=? AND (?=1 OR p.state='shared')",
      project,
      url.searchParams.get("version"),
      admin ? 1 : 0,
    ).first();
    if (!v) throw fail("Shared proposal unavailable.", 404);
    return new Response(
      proposalDocument(
        JSON.parse(v.snapshot),
        "Proposal revision " + v.draft_revision,
      ),
      {
        headers: {
          ...headers,
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy":
            "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        },
      },
    );
  }
  if (request.method !== "POST") throw fail("Method unavailable.", 405);
  const b = body ?? (await readBody(request));
  if (!b || typeof b !== "object" || Array.isArray(b))
    throw fail("Structured request required.");
  if (admin && route === "proposal-save") {
    if (!Number.isSafeInteger(b.revision) || b.revision < 0)
      throw fail("Expected draft revision required.");
    const content = validateProposal(b.content),
      pricing = await pricingFor(db, project, content),
      stamp = now();
    const write =
      b.revision === 0
        ? q(
            "INSERT OR IGNORE INTO studio_proposal_drafts VALUES(?,1,?,?,?,NULL,?,?)",
            project,
            JSON.stringify(content),
            JSON.stringify(pricing),
            pricing.catalogHash,
            actor,
            stamp,
          )
        : q(
            "UPDATE studio_proposal_drafts SET revision=revision+1,content=?,pricing=?,catalog_hash=?,share_claim=NULL,updated_by=?,updated_at=? WHERE project_id=? AND revision=?",
            JSON.stringify(content),
            JSON.stringify(pricing),
            pricing.catalogHash,
            actor,
            stamp,
            project,
            b.revision,
          );
    const results = await db.batch([
      q(
        "INSERT OR IGNORE INTO studio_catalog_snapshots VALUES(?,?,?,?)",
        pricing.catalogHash,
        catalog.revision,
        JSON.stringify(catalog),
        stamp,
      ),
      write,
    ]);
    const changes = results[1]?.meta?.changes ?? results[1]?.changes;
    if (changes !== 1) throw fail("Draft changed. Reload before saving.", 409);
    const d = { revision: b.revision + 1 };
    await event("proposal-draft-saved", "Revision " + d.revision).run();
    return reply({ revision: d.revision, pricing });
  }
  if (admin && route === "proposal-share") {
    const d = await draft();
    if (!d || d.revision !== b.revision)
      throw fail("Draft changed. Reload before sharing.", 409);
    const prior = await q(
      "SELECT v.id,p.state FROM studio_proposal_versions v JOIN studio_proposal_publications p ON p.version_id=v.id WHERE v.project_id=? AND v.draft_revision=?",
      project,
      d.revision,
    ).first();
    if (prior) {
      if (prior.state !== "shared")
        throw fail("Save a new draft revision before sharing again.", 409);
      return reply({ versionId: prior.id, shared: true });
    }
    const content = JSON.parse(d.content),
      pricing = await pricingFor(db, project, content);
    if (JSON.stringify(pricing) !== d.pricing)
      throw fail(
        "Catalog or eligibility changed. Save and review the refreshed pricing before sharing.",
        409,
      );
    const version = id(),
      claim = id(),
      stamp = now();
    await db.batch([
      q(
        "UPDATE studio_proposal_drafts SET share_claim=? WHERE project_id=? AND revision=? AND share_claim IS NULL",
        claim,
        project,
        b.revision,
      ),
      q(
        "INSERT INTO studio_proposal_versions SELECT ?,project_id,revision,?,?,catalog_hash,?,? FROM studio_proposal_drafts WHERE project_id=? AND share_claim=?",
        version,
        JSON.stringify(customerSnapshot(content, pricing)),
        JSON.stringify({
          internalNotes: content.internalNotes,
          eligibilityReference: pricing.eligibilityReference,
        }),
        actor,
        stamp,
        project,
        claim,
      ),
      q(
        "INSERT INTO studio_proposal_publications SELECT id,'shared',?,?,NULL,NULL FROM studio_proposal_versions WHERE id=?",
        stamp,
        actor,
        version,
      ),
    ]);
    const saved = await q(
      "SELECT id FROM studio_proposal_versions WHERE id=?",
      version,
    ).first();
    if (!saved) throw fail("Draft changed while sharing. Reload.", 409);
    await event("proposal-shared", "Revision " + d.revision).run();
    return reply({ versionId: version, shared: true, sendingEnabled: false });
  }
  if (admin && route === "proposal-withdraw") {
    if (
      typeof b.reason !== "string" ||
      !b.reason.trim() ||
      b.reason.length > 1000
    )
      throw fail("Withdrawal reason required.");
    const v = await q(
      "SELECT id FROM studio_proposal_versions WHERE id=? AND project_id=?",
      b.versionId,
      project,
    ).first();
    if (!v) throw fail("Proposal unavailable.", 404);
    await db.batch([
      q(
        "UPDATE studio_proposal_publications SET state='withdrawn',withdrawn_at=?,withdrawal_reason=? WHERE version_id=? AND state='shared'",
        now(),
        b.reason.trim(),
        v.id,
      ),
      event("proposal-withdrawn", v.id),
    ]);
    return reply({ withdrawn: true });
  }
  if (!admin && route === "proposal-response") {
    if (
      !["questions", "request-changes", "ready-to-discuss"].includes(
        b.action,
      ) ||
      typeof b.message !== "string" ||
      b.message.length > 4000 ||
      typeof b.requestId !== "string" ||
      !/^[a-f0-9-]{36}$/i.test(b.requestId)
    )
      throw fail("Invalid discussion response.");
    const v = await q(
      "SELECT v.id FROM studio_proposal_versions v JOIN studio_proposal_publications p ON p.version_id=v.id WHERE v.id=? AND v.project_id=? AND p.state='shared'",
      b.versionId,
      project,
    ).first();
    if (!v) throw fail("Shared proposal unavailable.", 404);
    const responseId = id();
    // Conditional insert also checks visibility inside the write transaction.
    await db.batch([
      q(
        "INSERT OR IGNORE INTO studio_proposal_responses SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM studio_proposal_publications WHERE version_id=? AND state='shared')",
        responseId,
        v.id,
        customer,
        b.requestId,
        b.action,
        b.message.trim(),
        now(),
        v.id,
      ),
    ]);
    const saved = await q(
      "SELECT action,message FROM studio_proposal_responses WHERE version_id=? AND customer_id=? AND request_id=?",
      v.id,
      customer,
      b.requestId,
    ).first();
    if (!saved) throw fail("Proposal was withdrawn.", 409);
    if (saved.action !== b.action || saved.message !== b.message.trim())
      throw fail("Response identifier already used.", 409);
    if (
      await q(
        "SELECT id FROM studio_proposal_responses WHERE id=?",
        responseId,
      ).first()
    )
      await db.batch([
        event("proposal-response", b.action),
        q(
          "INSERT INTO studio_portal_activity VALUES(?,?) ON CONFLICT(project_id) DO UPDATE SET last_customer_activity=excluded.last_customer_activity",
          project,
          now(),
        ),
      ]);
    return reply({ recorded: true, binding: false, acceptanceEnabled: false });
  }
  if (admin && route === "proposal-template-import") {
    const template = validateTemplate(b.template),
      contentHash = await hash(template),
      existing = await q(
        "SELECT * FROM studio_document_template_versions WHERE template_id=? AND version=?",
        template.templateId,
        template.version,
      ).first();
    if (existing && existing.content_hash !== contentHash)
      throw fail(
        "Immutable template version already exists. Use a new version.",
        409,
      );
    const templateId = existing?.id || id();
    await q(
      "INSERT OR IGNORE INTO studio_document_template_versions VALUES(?,?,?,?,?,?,?,?)",
      templateId,
      template.templateId,
      template.version,
      template.masterRevision,
      JSON.stringify(template),
      contentHash,
      actor,
      now(),
    ).run();
    return reply({
      templateId,
      contentHash,
      approval: templateApproval(template, contentHash),
      executionEnabled: false,
    });
  }
  if (admin && route === "proposal-document-plan") {
    const v = await q(
      "SELECT * FROM studio_proposal_versions WHERE project_id=? AND id=?",
      project,
      b.versionId,
    ).first();
    if (!v) throw fail("Proposal unavailable.", 404);
    const t = await q(
      "SELECT * FROM studio_document_template_versions WHERE id=?",
      b.templateVersionId,
    ).first();
    if (!t) throw fail("Import a versioned planning master first.");
    const approval = templateApproval(JSON.parse(t.content), t.content_hash),
      blockers = formalBlockers(JSON.parse(v.snapshot));
    if (!approval.approved) blockers.unshift(approval.reason);
    const fingerprint = await hash({
      version: v.id,
      template: t.content_hash,
      renderer: "vp-stationery-1",
      kind: "formal-quote",
    });
    await q(
      "INSERT OR IGNORE INTO studio_document_artifact_requests VALUES(?,?,?,'formal-quote',?,?,'blocked',?,NULL,NULL,?,?)",
      id(),
      project,
      v.id,
      t.id,
      fingerprint,
      JSON.stringify(blockers),
      actor,
      now(),
    ).run();
    return reply({
      fingerprint,
      state: "blocked",
      blockers,
      pdfGenerated: false,
      paymentEnabled: false,
    });
  }
  throw fail("Action unavailable.", 405);
}
