import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { approvedPolicy } from "../commercial/lib/legal.mjs";
import governance from "../commercial/data/governance.json" with { type: "json" };
const p = approvedPolicy("website-privacy");
assert.equal(p.version, "1.1");
assert.equal(p.route, "/privacy/website/");
assert.equal(p.sections.length, 25);
const content =
  [
    p.title,
    p.versionLabel,
    ...p.metadata,
    ...p.sections.flatMap((s) => [s.heading, ...s.paragraphs]),
  ].join("\n") + "\n";
assert.equal(
  createHash("sha256").update(content).digest("hex"),
  p.contentSha256,
);
assert(!content.includes("date of publication"));
assert(!content.includes("INTERNAL DRAFT"));
assert.equal(p.publicationTimeZone, "America/Los_Angeles");
const html = fs.readFileSync("dist/privacy/website/index.html", "utf8");
assert(html.includes("data-approved-website-policy"));
assert(html.includes(p.effectiveDate));
assert(html.includes("Version 1.1"));
assert(html.includes("velvetandpixel@gmail.com"));
assert(html.includes("601 W Maxwell Ave, Suite 2, Spokane, WA 99201"));
assert(html.includes("Cloudflare Web Analytics"));
assert(
  fs
    .readFileSync("dist/privacy/index.html", "utf8")
    .includes("/privacy/website/"),
);
assert(
  fs
    .readFileSync("dist/start-a-project/index.html", "utf8")
    .includes("/privacy/website/"),
);
assert(
  fs
    .readFileSync("dist/sitemap-0.xml", "utf8")
    .includes("https://velvetandpixel.com/privacy/website/"),
);
for (const path of [
  "before-after-studio",
  "cursed-gem-mosaics",
  "cursed-gem-windows",
  "indexpilot",
  "social-media-manager",
  "tattoo-flash-organizer",
  "wheres-my-stuff",
])
  assert(fs.existsSync("dist/privacy/" + path + "/index.html"));
assert(fs.existsSync("dist/spinreel/privacy/index.html"));
const registry = JSON.parse(fs.readFileSync("src/data/legal/policies.json"));
const old = registry.policies
  .find((x) => x.id === "website-privacy")
  .versions.find((x) => x.version === "1.0");
const original =
  [
    p.title,
    old.versionLabel,
    ...old.metadata,
    ...old.sections.flatMap((s) => [s.heading, ...s.paragraphs]),
  ].join("\n") + "\n";
assert.equal(
  createHash("sha256").update(original).digest("hex"),
  "35529ed71029d567b73c774f720743745e7e7bb89d833a784535e7b8b9128fbe",
);
for (let i = 0; i < 25; i++)
  if (![2, 10, 12].includes(i))
    assert.deepEqual(p.sections[i], old.sections[i]);
assert.equal(p.sections[2].paragraphs[1], old.sections[2].paragraphs[1]);
assert.equal(governance.reviewStatus, "approved");
assert(
  fs
    .readFileSync("src/pages/start-a-project.astro", "utf8")
    .includes("project-email-form"),
);
assert(
  fs
    .readFileSync("src/components/DirectInquiry.astro", "utf8")
    .includes("project-inquiry"),
);
console.log(
  "PASS approved1.1 direct-inquiry amendment, original1.0 hash/history, unchanged other sections,25sections, publication date/contact/address, policy/index/footer/inquiry/sitemap links and preserved app policies.",
);
