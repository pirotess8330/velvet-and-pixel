// Return only allowlisted diagnostic codes. Never retain tokens, secrets or raw verdicts.
const providerCodes = new Map([
  ["missing-input-secret", "turnstile-secret-missing"],
  ["invalid-input-secret", "turnstile-secret-invalid"],
  ["missing-input-response", "turnstile-token-missing"],
  ["invalid-input-response", "turnstile-token-invalid"],
  ["timeout-or-duplicate", "turnstile-token-expired-or-used"],
  ["bad-request", "turnstile-provider-bad-request"],
  ["internal-error", "turnstile-provider-internal-error"],
]);
export async function verifyTurnstile(
  env,
  request,
  token,
  id,
  fetcher = fetch,
  { includeRemoteIp = false } = {},
) {
  const failed = (code) => ({ passed: false, code });
  const secret = env.STUDIO_TURNSTILE_SECRET;
  if (typeof secret !== "string" || !secret)
    return failed("turnstile-secret-missing");
  if (secret.trim() !== secret) return failed("turnstile-secret-whitespace");
  const body = new URLSearchParams({
    secret,
    response: token,
    idempotency_key: id,
  });
  if (includeRemoteIp && request.headers.get("CF-Connecting-IP"))
    body.set("remoteip", request.headers.get("CF-Connecting-IP"));
  let response, verdict;
  try {
    response = await fetcher(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        redirect: "manual",
        signal: AbortSignal.timeout(10000),
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      },
    );
  } catch {
    return failed("turnstile-provider-unreachable");
  }
  const httpFailure = () =>
    failed(`turnstile-provider-http-${response.status}`);
  try {
    verdict = await response.json();
  } catch {
    return response.ok
      ? failed("turnstile-provider-invalid-response")
      : httpFailure();
  }
  if (!verdict || typeof verdict !== "object" || Array.isArray(verdict))
    return response.ok
      ? failed("turnstile-provider-invalid-response")
      : httpFailure();
  if (verdict.success !== true) {
    const codes = Array.isArray(verdict["error-codes"])
      ? verdict["error-codes"]
      : [];
    for (const [provider, code] of providerCodes)
      if (codes.includes(provider)) return failed(code);
    return response.ok ? failed("turnstile-provider-rejected") : httpFailure();
  }
  if (!response.ok) return httpFailure();
  if (verdict.hostname !== new URL(request.url).hostname)
    return failed("turnstile-hostname-mismatch");
  if (verdict.action !== "studio-inquiry")
    return failed("turnstile-action-mismatch");
  return { passed: true, code: null };
}
