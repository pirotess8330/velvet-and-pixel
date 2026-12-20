// Local read-only launch assessment. Never outputs secret values or changes provider settings.
import fs from "node:fs";
import ts from "typescript";
import { governanceReadiness } from "../lib/governance.mjs";
const file = process.argv[2] || "admin/marketing/wrangler.jsonc";
const parsed = ts.parseConfigFileTextToJson(
  file,
  fs.readFileSync(file, "utf8"),
);
if (parsed.error) throw Error("Cannot parse the deployment configuration.");
const c = parsed.config,
  issues = [];
for (const key of [
  "CLOUDFLARE_API_TOKEN",
  "CLOUDFLARE_ACCOUNT_ID",
  "STUDIO_TURNSTILE_SECRET",
  "STUDIO_RATE_SALT",
])
  if (!process.env[key]?.trim()) issues.push("Secret needed: " + key);
if (
  !c.d1_databases?.some(
    (d) => d.binding === "STUDIO_DB" && /^[a-f0-9-]{36}$/.test(d.database_id),
  )
)
  issues.push("Provision/bind STUDIO_DB in the existing account");
if (
  !c.routes?.some(
    (r) =>
      (typeof r === "string" ? r : r.pattern) ===
      "velvetandpixel.com/api/studio/*",
  )
)
  issues.push("Add public /api/studio/* route to the existing Worker");
if (!c.vars?.STUDIO_TURNSTILE_SITE_KEY)
  issues.push("Configure the approved Turnstile site key");
if (c.vars?.STUDIO_NOTIFY_TRANSPORT === "cloudflare-email") {
  if (
    !c.send_email?.some(
      (b) =>
        b.name === "STUDIO_EMAIL" &&
        b.destination_address === "projects@velvetandpixel.com",
    )
  )
    issues.push("Configure recipient-restricted STUDIO_EMAIL binding");
  if (!c.vars?.STUDIO_NOTIFY_FROM)
    issues.push("Configure a verified notification sender");
  issues.push(
    "Verify Email Service domain, recipient, free-plan eligibility/limits and actual inbox receipt in the owner account",
  );
} else if (!c.vars?.STUDIO_NOTIFY_URL || !process.env.STUDIO_NOTIFY_TOKEN)
  issues.push("Choose/configure an approved notification transport");
for (const missing of governanceReadiness().missing)
  issues.push("Approval/readiness: " + missing);
console.log(
  JSON.stringify(
    {
      configuration: file,
      enabled: c.vars?.STUDIO_ENABLED === "true",
      ready: false,
      missing: issues,
      liveChecks: [
        "Confirm existing Access protects Studio HQ",
        "Apply ordered D1 migrations to isolated staging first",
        "Verify backups/retention/export/deletion procedures",
        "Run an authorized synthetic submission and inbox receipt check before activation",
      ],
      note: "Presence of configuration is not proof of deployment or provider delivery. No provider calls, secrets printed or state changes.",
    },
    null,
    2,
  ),
);
