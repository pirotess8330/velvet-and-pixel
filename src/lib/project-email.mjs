import contacts from "../data/studio-contacts.json" with { type: "json" };
export { contacts };
const fields = {
  name: 120,
  business: 160,
  location: 200,
  website: 500,
  description: 3000,
  budget: 200,
  timeline: 200,
};
export function projectEmail(input) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some((k) => !Object.hasOwn(fields, k))
  )
    throw Error("Please check the inquiry fields.");
  const values = {};
  for (const [key, max] of Object.entries(fields)) {
    const value = input[key] ?? "";
    if (
      typeof value !== "string" ||
      value.length > max ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)
    )
      throw Error("Please shorten or check " + key + ".");
    values[key] = value.trim();
  }
  if (!values.name || values.description.length < 20)
    throw Error("Please add your name and a little more about the project.");
  const subject =
    "Project inquiry" +
    (values.business
      ? " — " + values.business.replace(/[\r\n]/g, " ").slice(0, 80)
      : "");
  const body = [
    ["Name", values.name],
    ["Business", values.business],
    ["Business location", values.location],
    ["Existing website", values.website],
    ["Project", values.description],
    ["Approximate budget", values.budget],
    ["Desired timing", values.timeline],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => k + ":\n" + v)
    .join("\n\n");
  const base =
      "mailto:" +
      contacts.projectInquiries +
      "?subject=" +
      encodeURIComponent(subject),
    full = base + "&body=" + encodeURIComponent(body),
    manualCopy = full.length > 1800;
  return {
    recipient: contacts.projectInquiries,
    subject,
    body,
    href: manualCopy ? base : full,
    manualCopy,
  };
}
