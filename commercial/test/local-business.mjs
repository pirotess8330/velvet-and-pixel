import { validateInquiry } from "../lib/inquiry.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { catalog, estimate } from "../lib/pricing.mjs";
import { validateEligibility } from "../lib/administration.mjs";
import {
  businessNetworkBusinesses,
  networkBusinesses,
  publicRecordSnapshot,
  isCreativeBusiness,
  publicBusiness,
} from "../lib/community.mjs";
import { pricingFor, validateProposal } from "../conversion/model.mjs";
import { fixture } from "./fixtures/portal.mjs";
import { legalPageIndexable, approvedPolicy } from "../lib/legal.mjs";
const amounts = Object.fromEntries(
  ["packages", "upgrades", "recurring", "bundles"].map((g) => [
    g,
    catalog[g].map((r) => ({
      id: r.id,
      standardCents: r.standardCents,
      localCreativeCents: r.localCreativeCents,
      monthlyCents: r.monthlyCents,
    })),
  ]),
);
assert.equal(
  createHash("sha256").update(JSON.stringify(amounts)).digest("hex"),
  "a273a4a60f848e5ccf4597985c8f414bdb5355891e26c9833bf3690b2edb515a",
  "Established monetary amounts changed.",
);
assert.equal(catalog.localProgram.geographicBoundary, null);
assert.equal(catalog.localProgram.standardForNoncreative, false);
assert.equal(
  catalog.professions.find((p) => p.id === "tattoo-professionals")
    .outreachEligible,
  false,
);
for (const p of catalog.professions) {
  const request = { packageId: "essential-website", professionId: p.id };
  assert.equal(estimate(request).oneTimeCents, 30000);
  assert.equal(
    estimate({ ...request, localRequested: true }).oneTimeCents,
    25000,
  );
  assert.equal(
    estimate({ ...request, localRequested: true }).eligibility,
    "requested-unconfirmed",
  );
}
const owner = { email: "owner@example.invalid" },
  input = {
    businessId: "alice",
    professionId: "restaurants-cafes",
    state: "approved",
    location: "Spokane",
    verificationMethod: "owner-manual-review",
    verifiedAt: "2026-12-20",
    locationQualifies: true,
    independentBusiness: true,
  };
assert.equal(validateEligibility(input, owner).approvedBy, owner.email);
for (const key of ["locationQualifies", "independentBusiness"])
  assert.throws(
    () => validateEligibility({ ...input, [key]: false }, owner),
    /Approval requires/,
  );
assert.equal(
  validateEligibility(
    {
      ...input,
      professionId: "visual-artists",
      independentBusiness: undefined,
      independentCreative: true,
    },
    owner,
  ).state,
  "approved",
);
assert.equal(publicRecordSnapshot.businesses.length, 1);
assert.equal(businessNetworkBusinesses.length, 1);
assert.equal(networkBusinesses.length, 1);
assert.equal(networkBusinesses[0].id, businessNetworkBusinesses[0].id);
const b = structuredClone(publicRecordSnapshot.businesses[0]);
b.categories = [
  {
    id: "restaurants-cafes",
    name: "Restaurant",
    professionId: "restaurants-cafes",
  },
];
assert.equal(isCreativeBusiness(b), false);
assert.ok(publicBusiness(b, "business-network"));
b.permission.channels = ["portfolio"];
assert.equal(publicBusiness(b, "business-network"), null);
b.permission.channels = ["business-network"];
b.publication.status = "draft";
assert.equal(publicBusiness(b, "business-network"), null);
const f = fixture(),
  content = validateProposal({
    title: "Restaurant website",
    selection: {
      packageId: "essential-website",
      professionId: "restaurants-cafes",
      localRequested: true,
    },
  });
assert.equal(
  (await pricingFor(f.env.STUDIO_DB, "alice", content)).estimate.oneTimeCents,
  30000,
);
f.sqlite
  .prepare(
    "INSERT INTO studio_eligibility_reviews VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
  )
  .run(
    "local-review",
    "alice",
    "alice",
    "restaurants-cafes",
    "Spokane",
    "approved",
    "owner-manual-review",
    "2026-12-20",
    owner.email,
    null,
    "Verified independent business",
    owner.email,
    "2026-12-20",
  );
assert.equal(
  (await pricingFor(f.env.STUDIO_DB, "alice", content)).estimate.oneTimeCents,
  25000,
);
content.selection.professionId = "retail-stores";
assert.equal(
  (await pricingFor(f.env.STUDIO_DB, "alice", content)).estimate.oneTimeCents,
  25000,
);
assert.equal(
  legalPageIndexable("/spokane-local-business-program/terms/"),
  false,
);
assert.equal(
  legalPageIndexable("/spokane-local-creative-program/terms/"),
  false,
);
assert.equal(approvedPolicy("local-creative-program-terms"), null);
console.log(
  "PASS unchanged monetary values, all-industry provisional estimates, manual business/location approval, legacy creative compatibility, noncreative approved proposals, category-independent eligibility, shared authorized directory views, unapproved terms gates and tattoo outreach exclusion.",
);

const inquiry = {
  name: "Sample local business",
  email: "sample@example.invalid",
  professionId: "restaurants-cafes",
  location: "Spokane",
  serviceId: "essential-website",
  description: "A menu website for an independent cafe.",
  localRequested: true,
  dataConsent: true,
  requestId: crypto.randomUUID(),
  turnstileToken: "fixture",
  privacyVersion: "fixture-v1",
  attribution: {
    audience: "small-business",
    utm_campaign: "local-introduction",
  },
};
assert.equal(
  validateInquiry(inquiry).payload.attribution.audience,
  "small-business",
);
assert.throws(
  () => validateInquiry({ ...inquiry, attribution: { unexpected: "value" } }),
  /attribution/,
);
assert.throws(
  () =>
    validateInquiry({
      ...inquiry,
      attribution: { audience: "unapproved-discount" },
    }),
  /audience/,
);

assert.throws(
  () =>
    validateEligibility(
      {
        ...input,
        professionId: "visual-artists",
        independentBusiness: false,
        independentCreative: true,
      },
      owner,
    ),
  /Approval requires/,
);
