import assert from "node:assert/strict";
import { projectEmail, contacts } from "../src/lib/project-email.mjs";
const input = {
  name: "Sample visitor",
  business: "Sample & Studio",
  description:
    "I would like a website with a portfolio and project inquiry details.",
  budget: "Around $500",
  timeline: "Spring",
};
const result = projectEmail(input),
  url = new URL(result.href);
assert.equal(url.pathname, "projects@velvetandpixel.com");
assert.equal(contacts.developmentSupport, "support@velvetandpixel.com");
assert.equal(
  url.searchParams.get("subject"),
  "Project inquiry — Sample & Studio",
);
assert.ok(url.searchParams.get("body").includes(input.description));
assert.ok(!url.searchParams.has("cc"));
assert.ok(!url.searchParams.has("bcc"));
const hostile = projectEmail({
  ...input,
  business: "Name\r\nBcc: elsewhere@example.invalid",
  description:
    "Please quote this project. &cc=elsewhere@example.invalid <script>alert(1)</script>",
});
const parsed = new URL(hostile.href);
assert.ok(!parsed.searchParams.has("cc"));
assert.ok(!parsed.searchParams.has("bcc"));
assert.ok(!parsed.searchParams.get("subject").includes("\n"));
const long = projectEmail({ ...input, description: "A".repeat(2800) });
assert.equal(long.manualCopy, true);
assert.equal(new URL(long.href).searchParams.has("body"), false);
assert.ok(long.body.includes("A".repeat(2800)));
assert.throws(() => projectEmail({ ...input, name: "" }), /name/);
assert.throws(
  () => projectEmail({ ...input, description: "short" }),
  /little more/,
);
assert.throws(() => projectEmail({ ...input, bcc: "not-allowed" }), /fields/);
console.log(
  "PASS project recipient, support role, plain-text composition, escaped subject/body, no injected mail headers, long-message fallback and input validation. No email sent.",
);
