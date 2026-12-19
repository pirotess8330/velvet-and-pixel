import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  publicRecordSnapshot,
  publicBusiness,
  publicProject,
  publicationAllowed,
  validatePublicSnapshot,
} from "../lib/community.mjs";
const source = structuredClone(publicRecordSnapshot),
  business = source.businesses[0],
  project = source.projects[0];
assert.equal(source.businesses.length, 1);
assert.equal(business.id, "heartbreaker-tattoo");
assert.equal(publicBusiness(business).name, "Heartbreaker Tattoo");
assert.equal(publicProject(project).id, "heartbreaker-website");
for (const status of ["draft", "ready-for-review", "archived"])
  assert.equal(
    publicBusiness({
      ...business,
      publication: { ...business.publication, status },
    }),
    null,
  );
for (const arrangement of ["confidential", "white-label"])
  assert.equal(
    publicBusiness({
      ...business,
      permission: { ...business.permission, arrangement },
    }),
    null,
  );
assert.equal(
  publicBusiness({
    ...business,
    permission: { ...business.permission, channels: ["portfolio"] },
  }),
  null,
);
assert.equal(
  publicBusiness({
    ...business,
    permission: {
      ...business.permission,
      basis: "approved-agreement",
      agreementVersion: "unverified-draft",
    },
  }),
  null,
);
assert.equal(
  publicBusiness({
    ...business,
    permission: { ...business.permission, approvedMaterials: [] },
  }),
  null,
);
assert.equal(
  publicProject({ ...project, confidentiality: "confidential" }),
  null,
);
assert.equal(
  publicProject({
    ...project,
    permission: { ...project.permission, approvedMaterials: ["website"] },
  }),
  null,
);
const withPrivate = {
  ...business,
  legalName: "PRIVATE LEGAL RECORD",
  internalNotes: "PRIVATE NOTES",
  eligibilityEvidence: "PRIVATE LOCATION",
  customerEmail: "private@example.invalid",
  contracts: ["PRIVATE AGREEMENT"],
};
const output = JSON.stringify(publicBusiness(withPrivate));
assert(!output.includes("PRIVATE"));
assert(!output.includes("private@example"));
assert(!output.includes("permission"));
const bad = structuredClone(source);
bad.businesses[0].internalNotes = "private";
assert.throws(() => validatePublicSnapshot(bad), /private/);
const missing = structuredClone(source);
missing.projects = [];
assert.throws(() => validatePublicSnapshot(missing), /association/);
assert(publicationAllowed(business, "creative-network"));
const logo = readFileSync("public" + business.logo.url);
assert.equal(logo.toString("ascii", 8, 12), "WEBP");
console.log(
  "PASS shared network/project records, authorized Heartbreaker only, independent publication/channel/material guards, draft/confidential/white-label suppression, no private-record leakage and authentic logo reference.",
);
