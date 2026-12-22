import { legalRegistry } from "../../lib/legal.mjs";
import { governanceReview } from "../../lib/governance.mjs";
export const approvedGovernanceFixture = {
  review: structuredClone(governanceReview),
  policies: structuredClone(legalRegistry),
};
const fixture = approvedGovernanceFixture,
  policy = fixture.policies.policies.find((p) => p.id === "website-privacy");
policy.status = "approved";
policy.currentVersion = "synthetic-test-v1";
policy.versions = [
  {
    version: "synthetic-test-v1",
    status: "approved",
    effectiveDate: "2000-01-01",
    approvedAt: "2000-01-01T00:00:00Z",
    approvalReference: "synthetic-owner-approval",
    legalReviewReference: "synthetic-review-only",
    sections: [
      {
        heading: "Test fixture",
        paragraphs: ["Synthetic test data, not a real legal policy."],
      },
    ],
  },
];
fixture.review.reviewStatus = "approved";
fixture.review.reviewedAt = "2000-01-01T00:00:00Z";
for (const key of [
  "approvalReference",
  "processorAssessmentReference",
  "retentionScheduleReference",
  "exportDeletionProcedureReference",
  "backupRecoveryAssessmentReference",
  "contactVerificationReference",
])
  fixture.review[key] = "synthetic-" + key;
