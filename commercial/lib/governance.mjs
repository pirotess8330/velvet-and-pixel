import source from "../data/governance.json" with { type: "json" };
import {
  legalRegistry,
  approvedPolicy,
  validateLegalRegistry,
} from "./legal.mjs";
export const governanceReview = source;
export function governanceReadiness({
  review = source,
  policies = legalRegistry,
} = {}) {
  const missing = [];
  try {
    validateLegalRegistry(policies);
  } catch {
    missing.push("valid-legal-registry");
  }
  const policy = approvedPolicy(review.privacyPolicyId, policies);
  if (!policy) missing.push("approved-effective-website-privacy-policy");
  if (
    review.reviewStatus !== "approved" ||
    !review.reviewedAt ||
    !review.approvalReference
  )
    missing.push("owner-privacy-review");
  for (const key of [
    "processorAssessmentReference",
    "retentionScheduleReference",
    "exportDeletionProcedureReference",
    "backupRecoveryAssessmentReference",
    "contactVerificationReference",
  ])
    if (!review[key]) missing.push(key);
  return {
    ready: missing.length === 0,
    missing,
    privacyVersion: policy?.version ?? null,
    privacyUrl: policy?.route ?? "/privacy/",
    noticeVersion: review.inquiryNoticeVersion,
  };
}
