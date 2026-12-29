import { approvedPolicy } from "../lib/legal.mjs";
export const ownerPreparationTables = [
  "studio_customers",
  "studio_businesses",
  "studio_projects",
  "studio_portal_questionnaires",
  "studio_portal_submissions",
  "studio_portal_reviews",
  "studio_portal_assets",
  "studio_portal_checklist",
  "studio_portal_events",
  "studio_portal_tokens",
  "studio_proposal_drafts",
  "studio_proposal_versions",
  "studio_proposal_publications",
  "studio_proposal_responses",
  "studio_catalog_snapshots",
  "studio_document_template_versions",
  "studio_inquiry_projects",
  "studio_inquiries",
  "studio_notes",
  "studio_preliminary_quotes",
  "studio_outbox",
];
export const ownerPreparationSchemaSql =
  "SELECT count(*) AS count FROM sqlite_schema WHERE type='table' AND name IN (" +
  ownerPreparationTables.map((name) => "'" + name + "'").join(",") +
  ")";
// Owner preparation is already covered by the published protected-administration
// policy. It never grants customer access, issues tokens or publishes a proposal.
export async function ownerPreparationReadiness(env) {
  const missing = [];
  if (!approvedPolicy("website-privacy"))
    missing.push("website-privacy-policy");
  if (!env.STUDIO_DB) missing.push("STUDIO_DB");
  else {
    try {
      const row = await env.STUDIO_DB.prepare(
        ownerPreparationSchemaSql,
      ).first();
      if (row?.count !== ownerPreparationTables.length)
        missing.push("project-preparation-schema");
    } catch {
      missing.push("project-preparation-schema");
    }
  }
  return { ready: missing.length === 0, missing };
}
