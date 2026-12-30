import { customDevelopmentAmount } from "./custom-development.mjs";
import { catalog, estimate, proposedMilestones } from "../lib/pricing.mjs";
import governance from "../data/catalog-governance.json" with { type: "json" };
import operations from "../contracts/future-operations.json" with { type: "json" };
export { governance };
export const fail = (message, status = 400) =>
  Object.assign(Error(message), { status });
export const hash = async (value) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(
          typeof value === "string" ? value : JSON.stringify(value),
        ),
      ),
    ),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
const clean = (value, label, max = 4000) => {
  if (
    typeof value !== "string" ||
    value.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)
  )
    throw fail("Invalid " + label + ".");
  return value.trim();
};
export function validateProposal(input) {
  const allowed = [
    "title",
    "summary",
    "deliverables",
    "exclusions",
    "dependencies",
    "acceptanceCriteria",
    "internalNotes",
    "selection",
    "expenses",
    "reviewBy",
    "customDevelopmentCents",
  ];
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some((k) => !allowed.includes(k))
  )
    throw fail("Invalid proposal fields.");
  const out = {};
  for (const key of [
    "title",
    "summary",
    "deliverables",
    "exclusions",
    "dependencies",
    "acceptanceCriteria",
    "internalNotes",
  ])
    out[key] = clean(input[key] ?? "", key, key === "title" ? 180 : 4000);
  if (!out.title) throw fail("A proposal title is required.");
  out.selection = structuredClone(input.selection);
  estimate(out.selection); // Existing canonical validation and nonduplication.
  const custom = customDevelopmentAmount(input.customDevelopmentCents, catalog.packages.find(p => p.id === out.selection.packageId), out.selection.localRequested);
  if (custom !== undefined) out.customDevelopmentCents = custom;
  if (input.reviewBy) {
    out.reviewBy = clean(input.reviewBy, "review date", 10);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(out.reviewBy) ||
      !Number.isFinite(Date.parse(out.reviewBy)) ||
      new Date(out.reviewBy).toISOString().slice(0, 10) !== out.reviewBy
    )
      throw fail("Invalid review date.");
  } else out.reviewBy = "";
  if (
    !Array.isArray(input.expenses ?? []) ||
    (input.expenses ?? []).length > 20
  )
    throw fail("Invalid third-party expense estimates.");
  out.expenses = (input.expenses ?? []).map((e) => {
    if (
      !e ||
      Object.keys(e).some(
        (k) => !["description", "cents", "frequency"].includes(k),
      ) ||
      !Number.isSafeInteger(e.cents) ||
      e.cents < 0 ||
      e.cents > 100000000 ||
      !["once", "monthly"].includes(e.frequency)
    )
      throw fail("Invalid expense estimate.");
    return {
      description: clean(e.description, "expense description", 300),
      cents: e.cents,
      frequency: e.frequency,
    };
  });
  return out;
}
export async function projectEligibility(db, project) {
  const association = await db
    .prepare(
      "SELECT b.id,b.customer_id,b.profile FROM studio_projects p JOIN studio_businesses b ON b.id=p.business_id WHERE p.id=?",
    )
    .bind(project)
    .first();
  if (!association) throw fail("Project unavailable.", 404);
  const eligibility = await db
    .prepare(
      "SELECT id,state,profession_id FROM studio_eligibility_reviews WHERE business_id=? AND customer_id=? ORDER BY created_at DESC,rowid DESC LIMIT 1",
    )
    .bind(association.id, association.customer_id)
    .first();
  return { association, eligibility };
}
export async function pricingFor(db, project, content, data = catalog) {
  const {association, eligibility} = await projectEligibility(db, project);
  const approved = Boolean(eligibility?.state === "approved");
  const selection = {
    ...content.selection,
    localRequested: Boolean(content.selection.localRequested),
  };
  const business = JSON.parse(association.profile);
  if (
    selection.heartbreakerAffiliated &&
    !(
      business.slug === "heartbreaker-tattoo" &&
      business.relationship === "affiliated-founder-developed"
    )
  )
    throw fail(
      "Heartbreaker hosting affiliation must be verified in the business record.",
    );
  const result = estimate(selection, data),
    blockers = [],
    pkg = data.packages.find(p => p.id === result.packageId),
    custom = customDevelopmentAmount(content.customDevelopmentCents, pkg, selection.localRequested);
  if (custom !== undefined) {
    const total = custom + result.lines.reduce((sum, line) => sum + line.totalCents, 0);
    if (total > 100000000) throw fail("Development estimate including additional work must not exceed $1,000,000.00.");
    result.baseCents = custom;
    result.oneTimeCents = total;
    result.combinedPeriodCents = total + result.recurringPeriodCents;
    blockers.push("Owner-entered development estimate requires final scope and price review.");
  }
  const proposed = result.lines.filter(
    (l) => !governance.establishedUpgradeExceptions.includes(l.id),
  );
  if (proposed.length)
    blockers.push(
      "Selected modular upgrades use a proposed schedule; final scope and pricing approval required.",
    );
  if (result.review.length)
    blockers.push(
      "Compatibility or individually scoped selections require review.",
    );
  if (content.selection.localRequested && !approved)
    blockers.push(
      "Spokane eligibility approval pending. The proposed local discount is conditional and must be confirmed before a formal quote.",
    );
  if (result.recurring.length)
    blockers.push(
      "Recurring commencement, resource limits, retention and approved service schedules remain required.",
    );
  if (result.oneTimeCents === null)
    blockers.push(
      "Individually scoped development price has not been established.",
    );
  const standard = selection.localRequested ? estimate({...selection, localRequested:false}, data) : null;
  return {
    estimate: result,
    ...(custom !== undefined ? {customDevelopment:true} : {}),
    ...(standard ? {localPricing:{standardBaseCents:standard.baseCents,standardLines:standard.lines,standardTotalCents:standard.oneTimeCents,discountCents:standard.oneTimeCents === null || result.oneTimeCents === null ? null : standard.oneTimeCents-result.oneTimeCents}} : {}),
    scope: [...pkg.scope],
    catalogHash: await hash(data),
    catalogRevision: data.revision,
    businessReference: {
      documentId: governance.sourceDocumentId,
      version: governance.sourceVersion,
    },
    proposedUpgradeIds: proposed.map((l) => l.id),
    eligibilityStatus:
      selection.localRequested ? (approved ? "approved" : "pending") : "standard",
    eligibilityReference: approved ? eligibility.id : null,
    blockers,
    milestones:
      result.oneTimeCents === null
        ? null
        : proposedMilestones(result.oneTimeCents),
    tax: { status: "not-calculated-requires-verified-treatment", cents: null },
    binding: false,
  };
}
export function customerSnapshot(content, pricing) {
  const { internalNotes, selection, ...publicContent } = content;
  const { eligibilityReference, ...publicPricing } = pricing;
  return {
    schemaVersion: 1,
    content: publicContent,
    pricing: publicPricing,
    purpose: "nonbinding-proposal-review",
    acceptanceEnabled: false,
  };
}
export function formalBlockers(snapshot) {
  return [
    ...new Set([
      "Approved execution template and agreement integration required.",
      "Approved final scope, quote validity and financial review required.",
      "Tax treatment and any applicable rate/exemption require verification.",
      "Electronic acceptance and permanent document finalization are not activated.",
      ...(snapshot?.pricing?.blockers ?? []),
    ]),
  ];
}
export function validateTemplate(input) {
  if (
    !input ||
    Object.keys(input).some(
      (k) =>
        ![
          "templateId",
          "version",
          "masterRevision",
          "sections",
          "fields",
        ].includes(k),
    )
  )
    throw fail("Invalid template import.");
  const entry = operations.agreements.templates.find(
    (t) => t.id === input.templateId,
  );
  if (!entry) throw fail("Unknown template identifier.");
  const version = clean(input.version, "template version", 60),
    masterRevision = clean(input.masterRevision, "master revision", 180);
  if (
    !version ||
    !masterRevision ||
    !Array.isArray(input.sections) ||
    !input.sections.length ||
    input.sections.length > 40 ||
    !Array.isArray(input.fields) ||
    input.fields.length > 100
  )
    throw fail(
      "Template version, source revision, sections and fields are required.",
    );
  const fields = input.fields.map((f) => {
    if (
      !f ||
      Object.keys(f).some((k) => !["key", "label", "required"].includes(k)) ||
      !/^[_a-zA-Z][_a-zA-Z0-9]{0,79}$/.test(f.key) ||
      typeof f.required !== "boolean"
    )
      throw fail("Invalid template field.");
    return {
      key: f.key,
      label: clean(f.label, "field label", 160),
      required: f.required,
    };
  });
  if (new Set(fields.map((f) => f.key)).size !== fields.length)
    throw fail("Duplicate template field.");
  const sections = input.sections.map((s) => {
    if (
      !s ||
      Object.keys(s).some((k) => !["title", "paragraphs"].includes(k)) ||
      !Array.isArray(s.paragraphs) ||
      s.paragraphs.length > 50
    )
      throw fail("Invalid template section.");
    return {
      title: clean(s.title, "section title", 200),
      paragraphs: s.paragraphs.map((p) => clean(p, "template paragraph", 8000)),
    };
  });
  for (const section of sections)
    for (const text of [section.title, ...section.paragraphs])
      for (const m of text.matchAll(/\{\{([^}]+)\}\}/g))
        if (!fields.some((f) => f.key === m[1]))
          throw fail("Template has an undeclared placeholder.");
  const out = {
    templateId: entry.id,
    version,
    masterRevision,
    fields,
    sections,
  };
  if (JSON.stringify(out).length > 45000)
    throw fail("Template content exceeds the import limit.");
  return out;
}
export function templateApproval(template, contentHash, registry = operations) {
  const entry = registry.agreements.templates.find(
    (t) => t.id === template.templateId,
  );
  const ready = Boolean(
    entry?.status === "approved" &&
      entry.version === template.version &&
      entry.approvedContentHash === contentHash &&
      entry.approvedMasterRevision === template.masterRevision &&
      entry.approvalReference,
  );
  return {
    approved: ready,
    reference: ready ? entry.approvalReference : null,
    reason: ready
      ? null
      : "The planning master is not an approved, hash-matched execution version.",
  };
}
export function resolveTemplate(template, fields) {
  const values = {};
  if (!fields || typeof fields !== "object" || Array.isArray(fields))
    throw fail("Structured template fields are required.");
  for (const f of template.fields) {
    const value = fields[f.key];
    if (value === undefined || value === null || value === "") {
      if (f.required) throw fail("Required template field missing: " + f.label);
      values[f.key] = "";
    } else values[f.key] = clean(value, f.label, 8000);
  }
  if (
    Object.keys(fields).some((k) => !template.fields.some((f) => f.key === k))
  )
    throw fail("Unknown template data field.");
  const replace = (text) =>
    text.replace(/\{\{([^}]+)\}\}/g, (_, key) => values[key]);
  return template.sections.map((s) => ({
    title: replace(s.title),
    paragraphs: s.paragraphs.map(replace),
  }));
}
