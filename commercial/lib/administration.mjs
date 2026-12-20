import {
  publicRecordSnapshot,
  publicationStates,
  permissionArrangements,
  publicationAllowed,
  publicBusiness,
  publicProject,
  validatePublicSnapshot,
} from "./community.mjs";
import { catalog } from "./pricing.mjs";
const fail = (message, status = 400) =>
  Object.assign(Error(message), { status });
const id = (value) =>
  typeof value === "string" && /^[a-z0-9-]{1,100}$/.test(value);
const text = (value, max = 5000) =>
  typeof value === "string" && value.length <= max;
function permissionValid(permission) {
  return (
    permission &&
    permissionArrangements.includes(permission.arrangement) &&
    Array.isArray(permission.channels) &&
    permission.channels.every((c) =>
      ["business-network", "creative-network", "portfolio"].includes(c),
    ) &&
    Array.isArray(permission.approvedMaterials) &&
    permission.approvedMaterials.every((x) =>
      [
        "business-name",
        "logo",
        "website",
        "screenshots",
        "service-description",
        "business-description",
        "social-links",
      ].includes(x),
    ) &&
    typeof permission.testimonialAuthorized === "boolean" &&
    typeof permission.nonpublicCaseStudyAuthorized === "boolean" &&
    (!permission.effectiveDate ||
      /^\d{4}-\d{2}-\d{2}$/.test(permission.effectiveDate))
  );
}
export function editRecord(kind, input, existing, owner) {
  if (
    !input ||
    Object.keys(input).some(
      (k) =>
        !["record", "expectedVersion", "legalName", "customerId"].includes(k),
    ) ||
    !Number.isSafeInteger(input.expectedVersion) ||
    input.expectedVersion < 0
  )
    throw fail("A record and expected version are required.");
  if (input.expectedVersion !== (existing?.version ?? 0))
    throw fail("This record changed; reload before saving.", 409);
  const record = structuredClone(input.record);
  if (
    !record ||
    !id(record.id) ||
    !id(record.slug) ||
    !permissionValid(record.permission)
  )
    throw fail("Invalid record identity or permission configuration.");
  const allowed = Object.keys(
    publicRecordSnapshot[kind === "business" ? "businesses" : "projects"][0],
  );
  if (Object.keys(record).some((key) => !allowed.includes(key)))
    throw fail(
      "Private record fields belong in the protected administration fields.",
    );
  if (
    kind === "project" &&
    existing &&
    record.businessId !== existing.business_id
  )
    throw fail(
      "Project business association requires a separately reviewed migration.",
    );
  if (existing && record.id !== JSON.parse(existing.profile).id)
    throw fail("Stable identifiers cannot be renamed.");
  if (
    kind === "business" &&
    (!text(record.name, 160) ||
      !record.name ||
      !text(record.description, 3000) ||
      !Array.isArray(record.categories) ||
      !record.categories.length ||
      !Array.isArray(record.projectIds) ||
      !record.projectIds.every(id))
  )
    throw fail(
      "Business name, category, description and stable project identifiers are required.",
    );
  if (
    kind === "project" &&
    (!id(record.businessId) ||
      !text(record.title, 200) ||
      !Array.isArray(record.deliverables) ||
      !Array.isArray(record.screenshots))
  )
    throw fail("Project business, title and deliverables are required.");
  if (input.legalName !== undefined && !text(input.legalName, 200))
    throw fail("Invalid legal business name.");
  record.publication = {
    status: "draft",
    reviewedBy: null,
    authorizationReference: null,
    restrictions: record.publication?.restrictions ?? [],
  };
  record.createdAt = existing
    ? JSON.parse(existing.profile).createdAt
    : new Date().toISOString();
  record.updatedAt = new Date().toISOString();
  return {
    record,
    legalName: input.legalName ?? existing?.legal_name ?? "",
    customerId: input.customerId ?? existing?.customer_id ?? null,
    updatedBy: owner.email,
  };
}
export function reviewRecord(existing, input, owner) {
  if (
    !existing ||
    !input ||
    Object.keys(input).some(
      (k) =>
        ![
          "expectedVersion",
          "state",
          "authorizationReference",
          "releaseEvidence",
        ].includes(k),
    ) ||
    input.expectedVersion !== existing.version
  )
    throw fail("This record changed; reload before reviewing.", 409);
  const record = JSON.parse(existing.profile),
    current = record.publication?.status ?? "draft";
  const transitions = {
    draft: ["ready-for-review", "archived"],
    "ready-for-review": ["draft", "approved", "archived"],
    approved: ["draft", "published", "archived"],
    published: ["draft", "archived"],
    archived: ["draft"],
  };
  if (
    !publicationStates.includes(input.state) ||
    !transitions[current]?.includes(input.state)
  )
    throw fail(
      "Move through draft, ready for review and explicit approval before publication.",
    );
  if (["approved", "published"].includes(input.state)) {
    if (
      !text(input.authorizationReference, 500) ||
      !input.authorizationReference?.trim()
    )
      throw fail("An explicit owner authorization reference is required.");
    record.publication = {
      ...record.publication,
      status: "approved",
      reviewedBy: owner.email,
      authorizationReference: input.authorizationReference,
    };
    if (
      !record.permission.channels.length ||
      !record.permission.channels.every((channel) =>
        publicationAllowed(record, channel),
      )
    )
      throw fail(
        "Confidential, white-label or unapproved agreement permissions cannot publish. Use explicit owner authorization in this phase.",
      );
  }
  if (
    input.state === "published" &&
    (!input.releaseEvidence ||
      !/^([a-f0-9]{40})$/.test(input.releaseEvidence.revision) ||
      !Array.isArray(input.releaseEvidence.urls) ||
      !input.releaseEvidence.urls.length ||
      !input.releaseEvidence.urls.every((u) =>
        u.startsWith("https://velvetandpixel.com/"),
      ))
  )
    throw fail(
      "Record the deployed source revision and verified public URLs before marking published.",
    );
  record.publication = {
    ...record.publication,
    status: input.state,
    ...(input.releaseEvidence
      ? { releaseEvidence: input.releaseEvidence }
      : {}),
  };
  record.updatedAt = new Date().toISOString();
  return record;
}
export function validateEligibility(input, owner) {
  const keys = [
    "businessId",
    "customerId",
    "professionId",
    "location",
    "state",
    "verificationMethod",
    "verifiedAt",
    "quoteId",
    "notes",
    "locationQualifies",
    "independentCreative",
    "independentBusiness",
  ];
  if (
    !input ||
    Object.keys(input).some((k) => !keys.includes(k)) ||
    !id(input.businessId) ||
    ![
      "pending-review",
      "approved",
      "not-eligible",
      "requires-updated-verification",
    ].includes(input.state) ||
    !text(input.location, 300) ||
    !input.location ||
    !text(input.notes ?? "", 5000) ||
    !text(input.verificationMethod, 300)
  )
    throw fail("Invalid eligibility review.");
  const profession = catalog.professions.find(
    (p) => p.id === input.professionId,
  );
  if (!profession) throw fail("Choose a known professional category.");
  if (
    input.state === "approved" &&
    (!(
      input.independentBusiness === true ||
      (input.independentBusiness === undefined &&
        profession.creative &&
        input.independentCreative === true)
    ) ||
      input.locationQualifies !== true ||
      input.verificationMethod !== "owner-manual-review" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(input.verifiedAt ?? ""))
  )
    throw fail(
      "Approval requires an independent small business, manually confirmed location and dated owner verification.",
    );
  return {
    ...input,
    approvedBy: input.state === "approved" ? owner.email : null,
    reviewedBy: owner.email,
  };
}
export function exportPublicRecords(businessRows, projectRows, revision) {
  const permittedBusinesses = businessRows
    .map((row) => JSON.parse(row.profile))
    .filter(
      (row) =>
        publicationAllowed(row, "business-network") ||
        publicationAllowed(row, "creative-network") ||
        publicationAllowed(row, "portfolio"),
    );
  const permittedProjects = projectRows
    .map((row) => JSON.parse(row.profile))
    .filter(
      (row) =>
        publicProject(row) &&
        permittedBusinesses.some((b) => b.id === row.businessId),
    );
  function safeMetadata(record) {
    return {
      ...record,
      permission: {
        ...record.permission,
        reference: "owner-authorized-publication",
        agreementVersion: null,
        exceptions: [],
      },
      publication: {
        status: record.publication.status,
        reviewedBy: "owner",
        authorizationReference: "owner-authorized-publication",
        restrictions: [],
      },
    };
  }
  const businesses = permittedBusinesses
    .map((record) => {
      const view = publicBusiness(
        record,
        record.permission.channels.includes("business-network")
          ? "business-network"
          : record.permission.channels.includes("creative-network")
            ? "creative-network"
            : "portfolio",
      );
      if (!view) return null;
      return safeMetadata({
        ...view,
        projectIds: view.projectIds.filter((id) =>
          permittedProjects.some((p) => p.id === id),
        ),
        permission: record.permission,
        publication: record.publication,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      });
    })
    .filter(Boolean);
  const projects = permittedProjects
    .filter((p) => businesses.some((b) => b.id === p.businessId))
    .map((record) =>
      safeMetadata({
        ...publicProject(record),
        agreementVersion: null,
        confidentiality: "public-deliverables-only",
        permission: record.permission,
        publication: record.publication,
        evidence: [],
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      }),
    );
  return validatePublicSnapshot({
    schemaVersion: 1,
    revision,
    businesses,
    projects,
  });
}
export async function adminRecords(path, method, body, env, owner) {
  if (
    method !== "GET" &&
    (!body || typeof body !== "object" || Array.isArray(body))
  )
    throw fail("Object body required.");
  const db = env.STUDIO_DB,
    now = new Date().toISOString();
  if (path === "/api/community" && method === "GET") {
    const businesses = await db
      .prepare("SELECT * FROM studio_businesses ORDER BY created_at")
      .all();
    const projects = await db
      .prepare("SELECT * FROM studio_projects ORDER BY created_at")
      .all();
    const eligibility = await db
      .prepare(
        "SELECT * FROM studio_eligibility_reviews ORDER BY created_at DESC LIMIT 100",
      )
      .all();
    return {
      businesses: businesses.results,
      projects: projects.results,
      eligibility: eligibility.results,
      publicRevision: publicRecordSnapshot.revision,
    };
  }
  if (path === "/api/community/initialize" && method === "POST") {
    if (Object.keys(body).length)
      throw fail("Initialization accepts no external records.");
    const statements = [];
    for (const record of publicRecordSnapshot.businesses)
      statements.push(
        db
          .prepare(
            "INSERT INTO studio_businesses(id,profile,updated_by,created_at,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
          )
          .bind(record.id, JSON.stringify(record), owner.email, now, now),
      );
    for (const record of publicRecordSnapshot.projects)
      statements.push(
        db
          .prepare(
            "INSERT INTO studio_projects(id,business_id,profile,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
          )
          .bind(
            record.id,
            record.businessId,
            JSON.stringify(record),
            owner.email,
            now,
            now,
          ),
      );
    await db.batch(statements);
    return { saved: true };
  }
  if (path === "/api/community/export" && method === "POST") {
    if (Object.keys(body).some((k) => k !== "revision"))
      throw fail("Only a proposed public revision is accepted.");
    const businesses = await db
        .prepare("SELECT * FROM studio_businesses")
        .all(),
      projects = await db.prepare("SELECT * FROM studio_projects").all();
    return {
      snapshot: exportPublicRecords(
        businesses.results,
        projects.results,
        body.revision,
      ),
      status: "reviewed-source-deployment-required",
    };
  }
  if (path === "/api/eligibility" && method === "POST") {
    const review = validateEligibility(body, owner);
    const business = await db
      .prepare("SELECT * FROM studio_businesses WHERE id=?")
      .bind(review.businessId)
      .first();
    if (!business) throw fail("Business not found.", 404);
    if (review.customerId && business.customer_id !== review.customerId)
      throw fail("Applicant must be associated with this business.");
    if (review.quoteId) {
      const quote = await db
        .prepare(
          "SELECT q.id,i.customer_id FROM studio_preliminary_quotes q JOIN studio_inquiries i ON i.id=q.inquiry_id WHERE q.id=?",
        )
        .bind(review.quoteId)
        .first();
      if (
        !quote ||
        !business.customer_id ||
        quote.customer_id !== business.customer_id
      )
        throw fail("Quote must belong to this business applicant.");
    }
    const reviewId = crypto.randomUUID();
    await db
      .prepare(
        "INSERT INTO studio_eligibility_reviews(id,business_id,customer_id,profession_id,location,state,verification_method,verified_at,approved_by,quote_id,notes,reviewed_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
      )
      .bind(
        reviewId,
        review.businessId,
        review.customerId ?? null,
        review.professionId,
        review.location,
        review.state,
        review.verificationMethod,
        review.verifiedAt ?? null,
        review.approvedBy,
        review.quoteId ?? null,
        review.notes ?? "",
        owner.email,
        now,
      )
      .run();
    return { id: reviewId, saved: true, existingPricingChanged: false };
  }
  const match =
    /^\/api\/(businesses|projects)\/([a-z0-9-]{1,100})(?:\/(review|history))?$/.exec(
      path,
    );
  if (!match) return null;
  const table =
    match[1] === "businesses" ? "studio_businesses" : "studio_projects";
  const kind = match[1] === "businesses" ? "business" : "project";
  const existing = await db
    .prepare("SELECT * FROM " + table + " WHERE id=?")
    .bind(match[2])
    .first();
  if (method === "GET" && match[3] === "history") {
    return {
      history: (
        await db
          .prepare(
            "SELECT * FROM studio_record_history WHERE record_kind=? AND record_id=? ORDER BY version",
          )
          .bind(kind, match[2])
          .all()
      ).results,
    };
  }
  if (method === "PUT" && !match[3]) {
    const change = editRecord(kind, body, existing, owner);
    if (change.record.id !== match[2])
      throw fail("Record identity and route must match.");
    if (
      kind === "project" &&
      !(await db
        .prepare("SELECT id FROM studio_businesses WHERE id=?")
        .bind(change.record.businessId)
        .first())
    )
      throw fail("Associated business not found.");
    const profile = JSON.stringify(change.record);
    let saved;
    if (existing)
      saved = await db
        .prepare(
          "UPDATE " +
            table +
            " SET profile=?,version=version+1,updated_by=?,updated_at=?" +
            (kind === "business" ? ",legal_name=?,customer_id=?" : "") +
            " WHERE id=? AND version=? RETURNING version",
        )
        .bind(
          profile,
          owner.email,
          now,
          ...(kind === "business" ? [change.legalName, change.customerId] : []),
          match[2],
          body.expectedVersion,
        )
        .first();
    else
      saved = await db
        .prepare(
          kind === "business"
            ? "INSERT INTO studio_businesses(id,customer_id,legal_name,profile,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING RETURNING version"
            : "INSERT INTO studio_projects(id,business_id,profile,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING RETURNING version",
        )
        .bind(
          ...(kind === "business"
            ? [
                match[2],
                change.customerId,
                change.legalName,
                profile,
                owner.email,
                now,
                now,
              ]
            : [
                match[2],
                change.record.businessId,
                profile,
                owner.email,
                now,
                now,
              ]),
        )
        .first();
    if (!saved) throw fail("Record changed; reload before saving.", 409);
    return { saved: true, version: saved.version, state: "draft" };
  }
  if (method === "POST" && match[3] === "review") {
    if (!existing) throw fail("Record not found.", 404);
    const record = reviewRecord(existing, body, owner);
    const saved = await db
      .prepare(
        "UPDATE " +
          table +
          " SET profile=?,version=version+1,updated_by=?,updated_at=? WHERE id=? AND version=? RETURNING version",
      )
      .bind(
        JSON.stringify(record),
        owner.email,
        now,
        match[2],
        body.expectedVersion,
      )
      .first();
    if (!saved) throw fail("Record changed; reload before reviewing.", 409);
    return {
      saved: true,
      version: saved.version,
      state: record.publication.status,
      automaticPublication: false,
    };
  }
  return null;
}
