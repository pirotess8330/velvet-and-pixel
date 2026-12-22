import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  approvedPolicy,
  validateLegalRegistry,
  legalPageIndexable,
} from "../lib/legal.mjs";
import { governanceReadiness } from "../lib/governance.mjs";
import {
  saveSelection,
  consumeSelection,
  clearSelection,
  selectionStorageKey,
  selectionMaxAgeMs,
} from "../lib/selection-storage.mjs";
import { approvedGovernanceFixture } from "./fixtures/governance.mjs";
assert.equal(approvedPolicy("website-privacy").version, "1.0");
assert.equal(approvedPolicy("website-privacy").route, "/privacy/website/");
assert.equal(approvedPolicy("website-terms"), null);
assert.equal(approvedPolicy("local-creative-program-terms"), null);
assert.equal(legalPageIndexable("/privacy/"), true);
assert.equal(
  legalPageIndexable("/spokane-local-creative-program/terms/"),
  false,
);
assert.equal(governanceReadiness().ready, false);
assert.equal(governanceReadiness(approvedGovernanceFixture).ready, true);
const approved = structuredClone(approvedGovernanceFixture);
assert.equal(
  approvedPolicy("website-privacy", approved.policies).version,
  "synthetic-test-v1",
);
for (const field of [
  "retentionScheduleReference",
  "exportDeletionProcedureReference",
  "backupRecoveryAssessmentReference",
  "processorAssessmentReference",
  "contactVerificationReference",
]) {
  const test = structuredClone(approved);
  test.review[field] = null;
  assert.equal(governanceReadiness(test).ready, false, field);
}
const draft = structuredClone(approved.policies);
draft.policies[0].status = "draft";
assert.equal(approvedPolicy("website-privacy", draft), null);
const future = structuredClone(approved.policies);
future.policies[0].versions[0].effectiveDate = "2999-01-01";
assert.equal(approvedPolicy("website-privacy", future), null);
for (const field of [
  "approvalReference",
  "legalReviewReference",
  "approvedAt",
  "effectiveDate",
]) {
  const invalid = structuredClone(approved.policies);
  invalid.policies[0].versions[0][field] = null;
  assert.throws(() => validateLegalRegistry(invalid));
}
const invalidDate = structuredClone(approved.policies);
invalidDate.policies[0].versions[0].effectiveDate = "2026-02-31";
assert.throws(() => validateLegalRegistry(invalidDate));
const store = new Map();
const storage = {
  setItem: (k, v) => store.set(k, v),
  getItem: (k) => store.get(k) ?? null,
  removeItem: (k) => store.delete(k),
};
const selection = {
  packageId: "essential-website",
  professionId: "visual-artists",
  localRequested: false,
  upgrades: [],
  recurringIds: [],
};
saveSelection(storage, selection, 1000);
assert.deepEqual(consumeSelection(storage, 1001), selection);
assert.equal(store.has(selectionStorageKey), false);
saveSelection(storage, selection, 1000);
assert.equal(consumeSelection(storage, 1000 + selectionMaxAgeMs + 1), null);
assert.equal(store.has(selectionStorageKey), false);
saveSelection(storage, selection, 1000);
clearSelection(storage);
assert.equal(store.size, 0);
assert.throws(() =>
  saveSelection(storage, {
    ...selection,
    email: "unnecessary@example.invalid",
  }),
);
const inventory = JSON.parse(
  readFileSync("commercial/data/privacy-inventory.json"),
);
assert(inventory.features.length >= 20);
for (const entry of inventory.features)
  for (const key of [
    "informationCollected",
    "collectionMethod",
    "purpose",
    "processing",
    "storage",
    "thirdPartyProcessors",
    "administrativeAccess",
    "retention",
    "backupArrangements",
    "exportDeletion",
    "userControls",
    "security",
    "unresolved",
  ])
    assert.notEqual(entry[key], undefined, entry.id + " " + key);
const futureOps = JSON.parse(
  readFileSync("commercial/contracts/future-operations.json"),
);
assert.equal(
  futureOps.hostedDataPortability.terminationRetrievalWindow.calendarDays,
  30,
);
assert.equal(futureOps.hostedDataPortability.automaticDeletionEnabled, false);
assert.equal(
  futureOps.hostedDataPortability
    .contractsAccountingAndOtherBusinessRecordsExcludedFromRetrievalDeadline,
  true,
);
assert.equal(futureOps.paymentProcessing.enabled, false);
assert.equal(
  futureOps.paymentProcessing.rawCardDataStoredByVelvetAndPixel,
  false,
);
console.log(
  "PASS legal approval/version/effective-date gates, pending operational launch safeguards, optional browser selection storage/freshness/clear controls, complete inventory fields and scoped future hosting/payment safeguards.",
);
