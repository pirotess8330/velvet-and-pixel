import activation from "../data/activation.json" with { type: "json" };
// A launch assessment, not a promise about the provider's continuing retention window.
export async function activationAssessment(env) {
  if (!env.STUDIO_DB) return false;
  try {
    const receipt = await env.STUDIO_DB.prepare(
      "SELECT checked_at,(SELECT count(*) FROM sqlite_schema WHERE type='table' AND name IN ('studio_push_devices','studio_push_jobs')) AS push_schema FROM studio_release_audits WHERE source_commit=? AND current_recovery_point=1 AND previous_day_recovery_point=1 ORDER BY checked_at DESC LIMIT 1",
    )
      .bind(activation.recoveryAssessmentSource)
      .first();
    const checked = Date.parse(receipt?.checked_at);
    return (
      receipt?.push_schema === 2 &&
      Number.isFinite(checked) &&
      checked <= Date.now() + 300000
    );
  } catch {
    return false;
  }
}
export { activation };
