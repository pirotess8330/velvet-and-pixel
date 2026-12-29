const fail = (message, status = 400) =>
  Object.assign(Error(message), { status });
const fields = {
  name: [1, 120],
  email: [3, 254],
  businessName: [0, 160],
  location: [0, 200],
  website: [0, 500],
  description: [20, 5000],
  budget: [0, 200],
  timeline: [0, 200],
};
export function validateEmailInquiry(value) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).some(
      (k) => !["requestId", ...Object.keys(fields)].includes(k),
    ) ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      value.requestId || "",
    )
  )
    throw fail("Invalid email inquiry record.");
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
  clean.email = clean.email.toLowerCase();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(clean.email))
    throw fail("Enter a valid email address.");
  if (clean.website) {
    let url;
    try {
      url = new URL(clean.website);
    } catch {
      throw fail("Use a complete website address.");
    }
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      throw fail("Use a public website address without credentials.");
  }
  return clean;
}
// Called only after the existing signed owner authorization and mutation guard.
// This records correspondence already received; it never fabricates form consent,
// sends a notice, creates a project or subscribes anyone to marketing.
export async function recordEmailInquiry(env, owner, value) {
  const clean = validateEmailInquiry(value);
  const requestId = value.requestId.toLowerCase();
  const fingerprint = Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(JSON.stringify(clean)),
      ),
    ),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const existing = () =>
    env.STUDIO_DB.prepare(
      "SELECT id,customer_id,payload FROM studio_inquiries WHERE request_id=?",
    )
      .bind(requestId)
      .first();
  const replay = (row) => {
    const payload = JSON.parse(row.payload);
    if (
      payload.source !== "owner-recorded-email" ||
      payload.requestFingerprint !== fingerprint
    )
      throw fail(
        "This record reference was already used for different details. Your fields have been kept.",
        409,
      );
    return { reference: row.id, customerId: row.customer_id, created: false };
  };
  const prior = await existing();
  if (prior) return replay(prior);
  const customerId = crypto.randomUUID(),
    reference = crypto.randomUUID(),
    date = new Date().toISOString();
  const payload = {
    ...clean,
    source: "owner-recorded-email",
    recordedBy: owner.email,
    recordedAt: date,
    requestFingerprint: fingerprint,
  };
  try {
    await env.STUDIO_DB.batch([
      env.STUDIO_DB.prepare(
        "INSERT INTO studio_customers(id,email,name,business_name,created_at) VALUES(?,?,?,?,?) ON CONFLICT(email) DO NOTHING",
      ).bind(customerId, clean.email, clean.name, clean.businessName, date),
      env.STUDIO_DB.prepare(
        "INSERT INTO studio_inquiries(id,request_id,customer_id,payload,created_at,updated_at) VALUES(?,?,(SELECT id FROM studio_customers WHERE email=?),?,?,?)",
      ).bind(
        reference,
        requestId,
        clean.email,
        JSON.stringify(payload),
        date,
        date,
      ),
    ]);
  } catch (error) {
    const stored = await existing();
    if (stored) return replay(stored);
    throw error;
  }
  const stored = await existing();
  return {
    reference: stored.id,
    customerId: stored.customer_id,
    created: true,
  };
}
