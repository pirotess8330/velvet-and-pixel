import contacts from "../../src/data/studio-contacts.json" with { type: "json" };
export function notificationTransport(env) {
  if (env.STUDIO_NOTIFY_TRANSPORT === "cloudflare-email") {
    return env.STUDIO_EMAIL &&
      typeof env.STUDIO_EMAIL.send === "function" &&
      typeof env.STUDIO_NOTIFY_FROM === "string" &&
      /^[A-Za-z0-9._+-]+@velvetandpixel\.com$/.test(env.STUDIO_NOTIFY_FROM)
      ? "cloudflare-email"
      : null;
  }
  if (env.STUDIO_NOTIFY_TRANSPORT && env.STUDIO_NOTIFY_TRANSPORT !== "adapter")
    return null;
  try {
    return new URL(env.STUDIO_NOTIFY_URL).protocol === "https:" &&
      env.STUDIO_NOTIFY_TOKEN
      ? "adapter"
      : null;
  } catch {
    return null;
  }
}
export async function sendInquiryNotification(
  env,
  { inquiryId, outboxId },
  fetcher = fetch,
) {
  const adminUrl = new URL(
    "/admin/marketing/studio/#" + inquiryId,
    env.PUBLIC_ORIGIN,
  ).href;
  if (notificationTransport(env) === "cloudflare-email") {
    return sendNativeEmail(env, {
      to: contacts.projectInquiries,
      from: env.STUDIO_NOTIFY_FROM,
      subject: "New Velvet & Pixel project inquiry",
      text:
        "A project inquiry has been saved securely.\n\nReference: " +
        inquiryId +
        "\nReview it in your private Studio HQ:\n" +
        adminUrl +
        "\n\nSign in with your authorized owner account. The inquiry remains saved even if this notification is delayed.",
      headers: { "X-VP-Inquiry-Reference": inquiryId },
    });
  }
  if (notificationTransport(env) !== "adapter")
    throw Error("Notification transport unavailable.");
  const response = await fetcher(env.STUDIO_NOTIFY_URL, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
    headers: {
      Authorization: "Bearer " + env.STUDIO_NOTIFY_TOKEN,
      "Content-Type": "application/json",
      "Idempotency-Key": "vp-studio-" + outboxId,
    },
    body: JSON.stringify({ type: "studio-inquiry", inquiryId, adminUrl }),
  });
  return { accepted: response.ok, messageId: null };
}

// Share native acceptance/timeout handling with the explicit owner-only test.
async function sendNativeEmail(env, message) {
  let timer;
  let result;
  try {
    result = await Promise.race([
      env.STUDIO_EMAIL.send(message),
      new Promise((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              Object.assign(Error("Email acceptance timed out."), {
                code: "DELIVERY_UNKNOWN",
              }),
            ),
          12000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
  if (
    !result ||
    typeof result.messageId !== "string" ||
    !result.messageId ||
    result.messageId.length > 500 ||
    /[\r\n]/.test(result.messageId)
  )
    throw Object.assign(Error("Email acceptance could not be confirmed."), {
      code: "DELIVERY_UNKNOWN",
    });
  return { accepted: true, messageId: result.messageId };
}
export async function sendReadinessNotification(env, checkId) {
  if (notificationTransport(env) !== "cloudflare-email")
    throw Error("Native email unavailable.");
  return sendNativeEmail(env, {
    to: contacts.projectInquiries,
    from: env.STUDIO_NOTIFY_FROM,
    subject: "Velvet & Pixel inquiry notification test",
    text:
      "Owner-requested technical test. This is not a customer inquiry.\n\nReference: " +
      checkId +
      "\nReview the test result in your private Studio HQ:\n" +
      new URL("/admin/marketing/studio/readiness", env.PUBLIC_ORIGIN).href +
      "\n\nReceiving this message confirms inbox delivery for this test. No customer answers or assets are included.",
    headers: { "X-VP-Readiness-Reference": checkId },
  });
}
// Unknown/native transport failures can mean acceptance happened before the response was lost.
// Require the owner to check provider history before approving a potentially duplicate retry.
export function notificationFailure(error, transport) {
  if (transport !== "cloudflare-email") return "adapter-failure";
  const definite = new Set([
    "E_VALIDATION_ERROR",
    "E_FIELD_MISSING",
    "E_TOO_MANY_RECIPIENTS",
    "E_TOO_MANY_ATTACHMENTS",
    "E_SENDER_NOT_VERIFIED",
    "E_SENDER_DOMAIN_NOT_AVAILABLE",
    "E_SENDER_DOMAIN_NOT_CONFIGURED",
    "E_EMAIL_SENDING_NOT_READY",
    "E_RECIPIENT_NOT_ALLOWED",
    "E_RECIPIENT_PLAN_RESTRICTED",
    "E_RECIPIENT_SUPPRESSED",
    "E_ACCOUNT_SUSPENDED",
    "E_CONTENT_TOO_LARGE",
    "E_RATE_LIMIT_EXCEEDED",
    "E_DAILY_LIMIT_EXCEEDED",
    "E_HEADER_NOT_ALLOWED",
    "E_HEADER_USE_API_FIELD",
    "E_HEADER_VALUE_INVALID",
    "E_HEADER_VALUE_TOO_LONG",
    "E_HEADER_NAME_INVALID",
    "E_HEADERS_TOO_LARGE",
    "E_HEADERS_TOO_MANY",
  ]);
  return definite.has(error?.code) ? error.code : "delivery-unknown";
}
