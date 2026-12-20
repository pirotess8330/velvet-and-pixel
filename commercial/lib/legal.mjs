import source from "../../src/data/legal/policies.json" with { type: "json" };
export const legalRegistry = source;
const validDate = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;
const validTimestamp = (value) =>
  typeof value === "string" &&
  validDate(value.slice(0, 10)) &&
  Number.isFinite(Date.parse(value));
const allowedStatuses = [
  "awaiting-approved-content",
  "draft",
  "approved",
  "published",
  "archived",
];
export function validateLegalRegistry(registry) {
  if (registry?.schemaVersion !== 1 || !Array.isArray(registry.policies))
    throw Error("Invalid legal registry.");
  const ids = new Set(),
    routes = new Set();
  for (const policy of registry.policies) {
    if (
      !/^[a-z0-9-]+$/.test(policy.id) ||
      ids.has(policy.id) ||
      routes.has(policy.route) ||
      !policy.route.startsWith("/") ||
      !allowedStatuses.includes(policy.status) ||
      !Array.isArray(policy.versions)
    )
      throw Error("Invalid or duplicate policy identity.");
    ids.add(policy.id);
    routes.add(policy.route);
    const versions = new Set();
    for (const version of policy.versions) {
      if (
        !/^[a-zA-Z0-9._-]{1,60}$/.test(version.version) ||
        versions.has(version.version) ||
        !allowedStatuses.includes(version.status) ||
        !Array.isArray(version.sections)
      )
        throw Error("Invalid policy version.");
      versions.add(version.version);
      if (
        ["approved", "published"].includes(version.status) &&
        (!version.approvalReference ||
          !version.legalReviewReference ||
          !validTimestamp(version.approvedAt) ||
          !validDate(version.effectiveDate) ||
          !version.sections.length)
      )
        throw Error(
          "Approved legal content needs dated approval, legal review, an effective date and actual content.",
        );
      for (const section of version.sections) {
        if (
          typeof section.heading !== "string" ||
          !Array.isArray(section.paragraphs) ||
          !section.paragraphs.every((p) => typeof p === "string")
        )
          throw Error("Legal sections must contain approved plain text.");
      }
    }
    if (policy.currentVersion !== null && !versions.has(policy.currentVersion))
      throw Error("Unknown current policy version.");
  }
  return registry;
}
validateLegalRegistry(source);
export function approvedPolicy(
  id,
  registry = source,
  today = new Date().toISOString().slice(0, 10),
) {
  const policy = registry.policies.find((p) => p.id === id);
  if (!policy || !["approved", "published"].includes(policy.status))
    return null;
  const version = policy.versions.find(
    (v) => v.version === policy.currentVersion,
  );
  if (
    !version ||
    !["approved", "published"].includes(version.status) ||
    !version.approvalReference ||
    !version.legalReviewReference ||
    !validTimestamp(version.approvedAt) ||
    !validDate(version.effectiveDate) ||
    version.effectiveDate > today ||
    !version.sections?.length
  )
    return null;
  return {
    ...version,
    id: policy.id,
    title: policy.title,
    route: policy.route,
  };
}
export function legalPageIndexable(path) {
  const policy = source.policies.find(
    (p) => p.route === path || p.legacyRoutes?.includes(path),
  );
  return (
    !policy ||
    ["/privacy/", "/terms/"].includes(path) ||
    Boolean(approvedPolicy(policy.id))
  );
}
