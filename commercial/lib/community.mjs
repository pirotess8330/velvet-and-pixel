import { catalog } from "./pricing.mjs";
import source from "../../src/data/community/public-records.json" with { type: "json" };
export const publicRecordSnapshot = source;
export const publicationStates = [
  "draft",
  "ready-for-review",
  "approved",
  "published",
  "archived",
];
export const permissionArrangements = [
  "standard",
  "restricted",
  "confidential",
  "white-label",
  "custom",
];
export function publicationAllowed(record, channel) {
  const permission = record?.permission,
    publication = record?.publication;
  return Boolean(
    record &&
      ["approved", "published"].includes(publication?.status) &&
      publication.reviewedBy &&
      publication.authorizationReference &&
      permission?.basis &&
      permission.reference &&
      permission.effectiveDate &&
      permission.channels?.includes(channel) &&
      !["confidential", "white-label"].includes(permission.arrangement) &&
      permission.basis === "explicit-owner-authorization",
  );
}
const validUrl = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
};
export function validatePublicSnapshot(value) {
  if (
    value?.schemaVersion !== 1 ||
    typeof value.revision !== "string" ||
    !/^[a-z0-9.-]{1,80}$/.test(value.revision) ||
    !Array.isArray(value.businesses) ||
    !Array.isArray(value.projects)
  )
    throw Error("Invalid public record snapshot.");
  const businessKeys = [
    "id",
    "name",
    "slug",
    "categories",
    "city",
    "region",
    "description",
    "websiteUrl",
    "socials",
    "logo",
    "promotionalImages",
    "relationship",
    "relationshipDisclosure",
    "projectIds",
    "permission",
    "publication",
    "createdAt",
    "updatedAt",
  ];
  const projectKeys = [
    "id",
    "businessId",
    "title",
    "slug",
    "serviceCategory",
    "description",
    "deliverables",
    "publicUrl",
    "screenshots",
    "completionDate",
    "agreementVersion",
    "confidentiality",
    "permission",
    "publication",
    "evidence",
    "createdAt",
    "updatedAt",
  ];
  const ids = new Set();
  for (const [group, keys] of [
    [value.businesses, businessKeys],
    [value.projects, projectKeys],
  ])
    for (const row of group) {
      if (
        !row ||
        Object.keys(row).some((k) => !keys.includes(k)) ||
        !row.id ||
        !row.slug ||
        !/^[a-z0-9-]+$/.test(row.id) ||
        !/^[a-z0-9-]+$/.test(row.slug) ||
        ids.has(row.id)
      )
        throw Error(
          "Unknown/private fields or duplicate identifiers in public snapshot.",
        );
      ids.add(row.id);
      if (!validUrl(row.websiteUrl ?? row.publicUrl))
        throw Error("Use verified HTTPS business/project URLs.");
      for (const social of row.socials ?? [])
        if (
          Object.keys(social).some((k) => !["name", "url"].includes(k)) ||
          !validUrl(social.url)
        )
          throw Error("Invalid public social reference.");
      if (
        row.logo &&
        (!row.logo.url.startsWith("/community/") ||
          Object.keys(row.logo).some(
            (k) => !["url", "width", "height", "alt"].includes(k),
          ))
      )
        throw Error("Invalid public logo reference.");
      if (
        row.permission &&
        Object.keys(row.permission).some(
          (k) =>
            ![
              "arrangement",
              "basis",
              "reference",
              "effectiveDate",
              "agreementVersion",
              "channels",
              "approvedMaterials",
              "exceptions",
              "testimonialAuthorized",
              "nonpublicCaseStudyAuthorized",
            ].includes(k),
        )
      )
        throw Error(
          "Private permission fields must not enter the public snapshot.",
        );
      if (
        row.publication &&
        Object.keys(row.publication).some(
          (k) =>
            ![
              "status",
              "reviewedBy",
              "authorizationReference",
              "restrictions",
            ].includes(k),
        )
      )
        throw Error(
          "Private review fields must not enter the public snapshot.",
        );
    }
  for (const business of value.businesses) {
    if (
      !business.logo ||
      !business.name ||
      !business.description ||
      !Array.isArray(business.categories) ||
      !business.categories.length
    )
      throw Error("Business identity and approved media are required.");
    if (
      business.permission?.channels?.some((c) =>
        ["creative-network", "business-network"].includes(c),
      ) &&
      !business.projectIds.length
    )
      throw Error(
        "Network publication requires an authorized development project.",
      );
    for (const id of business.projectIds)
      if (
        !value.projects.some((p) => p.id === id && p.businessId === business.id)
      )
        throw Error("Business/project association mismatch.");
  }
  for (const project of value.projects)
    if (
      !value.businesses.some(
        (b) => b.id === project.businessId && b.projectIds.includes(project.id),
      )
    )
      throw Error("Project/business association mismatch.");
  return value;
}
validatePublicSnapshot(source);
// Public views are explicit allowlists; never spread private/admin records into an endpoint or page.
export function publicBusiness(record, channel = "creative-network") {
  if (
    !publicationAllowed(record, channel) ||
    ![
      "business-name",
      "logo",
      "website",
      "business-description",
      ...(record.socials?.length ? ["social-links"] : []),
    ].every((material) =>
      record.permission.approvedMaterials?.includes(material),
    )
  )
    return null;
  return {
    id: record.id,
    name: record.name,
    slug: record.slug,
    categories: record.categories.map((c) => ({
      id: c.id,
      name: c.name,
      professionId: c.professionId,
    })),
    city: record.city,
    region: record.region,
    description: record.description,
    websiteUrl: record.websiteUrl,
    socials: record.socials.map((s) => ({ name: s.name, url: s.url })),
    logo: {
      url: record.logo.url,
      width: record.logo.width,
      height: record.logo.height,
      alt: record.logo.alt,
    },
    promotionalImages: [...record.promotionalImages],
    relationship: record.relationship,
    relationshipDisclosure: record.relationshipDisclosure,
    projectIds: [...record.projectIds],
  };
}
export function publicProject(record) {
  if (
    !publicationAllowed(record, "portfolio") ||
    record.confidentiality !== "public-deliverables-only" ||
    ![
      "website",
      "service-description",
      ...(record.screenshots?.length ? ["screenshots"] : []),
    ].every((material) =>
      record.permission.approvedMaterials?.includes(material),
    )
  )
    return null;
  return {
    id: record.id,
    businessId: record.businessId,
    title: record.title,
    slug: record.slug,
    serviceCategory: record.serviceCategory,
    description: record.description,
    deliverables: [...record.deliverables],
    publicUrl: record.publicUrl,
    screenshots: record.screenshots.map((s) => ({
      assetId: s.assetId,
      alt: s.alt,
      caption: s.caption,
    })),
    completionDate: record.completionDate,
  };
}
export const businessNetworkBusinesses = source.businesses
  .map((b) => publicBusiness(b, "business-network"))
  .filter((record) => record !== null);
export const isCreativeBusiness = (b) =>
  b.categories.some((c) =>
    catalog.professions.some((p) => p.id === c.professionId && p.creative),
  );
export const networkBusinesses = source.businesses
  .map((b) => publicBusiness(b))
  .filter((record) => record !== null)
  .filter(isCreativeBusiness);
export const portfolioProjects = source.projects
  .map((p) => publicProject(p))
  .filter((record) => record !== null);
