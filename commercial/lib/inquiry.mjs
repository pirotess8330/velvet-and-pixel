import { catalog, estimate } from "./pricing.mjs";
const fail = (message) => Object.assign(Error(message), { status: 400 });
export function validateInquiry(value) {
  const fields = {
    name: [1, 120],
    businessName: [0, 160],
    email: [3, 254],
    phone: [0, 40],
    professionId: [1, 80],
    location: [1, 200],
    website: [0, 2048],
    serviceId: [1, 80],
    description: [20, 5000],
    objectives: [0, 2000],
    functionality: [0, 2000],
    budget: [0, 200],
    timeline: [0, 200],
    interests: [0, 500],
  };
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).some(
      (k) =>
        ![
          ...Object.keys(fields),
          "localRequested",
          "dataConsent",
          "websiteConfirm",
          "requestId",
          "turnstileToken",
          "selection",
          "selectionConsent",
          "privacyVersion",
          "attribution",
        ].includes(k),
    )
  )
    throw fail("Invalid inquiry fields.");
  const clean = {};
  for (const [key, [min, max]] of Object.entries(fields)) {
    const text = value[key] ?? "";
    if (
      typeof text !== "string" ||
      text.trim().length < min ||
      text.length > max ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)
    )
      throw fail("Please check " + key + ".");
    clean[key] = text.trim();
  }
  if (value.attribution !== undefined) {
    const keys = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
      "utm_term",
      "audience",
    ];
    if (
      !value.attribution ||
      typeof value.attribution !== "object" ||
      Array.isArray(value.attribution) ||
      Object.keys(value.attribution).some((k) => !keys.includes(k))
    )
      throw fail("Invalid campaign attribution.");
    clean.attribution = {};
    for (const [key, text] of Object.entries(value.attribution)) {
      if (
        typeof text !== "string" ||
        text.length > 160 ||
        /[\u0000-\u001f]/.test(text)
      )
        throw fail("Invalid campaign attribution.");
      if (
        key === "audience" &&
        !["business", "creative", "small-business"].includes(text)
      )
        throw fail("Invalid local program audience.");
      clean.attribution[key] = text;
    }
  }
  clean.email = clean.email.toLowerCase();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(clean.email))
    throw fail("Enter a valid email address.");
  if (clean.website) {
    let parsed;
    try {
      parsed = new URL(clean.website);
    } catch {
      throw fail("Use a complete https:// website address.");
    }
    if (
      !["https:", "http:"].includes(parsed.protocol) ||
      parsed.username ||
      parsed.password
    )
      throw fail("Invalid website address.");
  }
  if (
    !catalog.professions.some((p) => p.id === clean.professionId) ||
    !catalog.packages.some((p) => p.id === clean.serviceId)
  )
    throw fail("Choose a listed profession and service.");
  if (typeof value.localRequested !== "boolean" || value.dataConsent !== true)
    throw fail("Confirm the inquiry data notice.");
  if (value.websiteConfirm) throw fail("Unable to submit this inquiry.");
  if (
    typeof value.requestId !== "string" ||
    !/^[a-f0-9-]{36}$/.test(value.requestId)
  )
    throw fail("Refresh the inquiry and try again.");
  if (
    typeof value.turnstileToken !== "string" ||
    !value.turnstileToken ||
    value.turnstileToken.length > 2048
  )
    throw fail("Complete the spam check.");
  clean.localRequested = value.localRequested;
  clean.dataConsent = true;
  clean.noticeVersion = "studio-inquiry-v2";
  if (
    typeof value.privacyVersion !== "string" ||
    !value.privacyVersion ||
    value.privacyVersion.length > 60
  )
    throw fail("Reload the inquiry to read the current privacy information.");
  if (
    value.selectionConsent !== undefined &&
    typeof value.selectionConsent !== "boolean"
  )
    throw fail("Invalid selection consent.");
  clean.selectionConsent = Boolean(value.selection && value.selectionConsent);
  let selection = null,
    computed = null;
  if (value.selection) {
    if (value.selectionConsent !== true)
      throw fail("Choose whether to include calculator selections.");
    selection = value.selection;
    computed = estimate(selection);
    if (
      selection.packageId !== clean.serviceId ||
      selection.professionId !== clean.professionId ||
      Boolean(selection.localRequested) !== clean.localRequested
    )
      throw fail(
        "Estimator selections must match your inquiry service, profession and eligibility request.",
      );
  }
  return {
    payload: clean,
    selection,
    computed,
    requestId: value.requestId,
    turnstileToken: value.turnstileToken,
    privacyVersion: value.privacyVersion,
  };
}
