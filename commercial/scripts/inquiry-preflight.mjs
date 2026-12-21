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
// Workers Builds deploys from the existing GitHub connection using Cloudflare-managed
// build authorization. Local environment variables do not describe that authorization
// or installed Worker secrets, and must not be treated as activation prerequisites.
const remoteChecks = [
  "Verify the existing vp-marketing-admin GitHub-connected Workers Builds project and successful build history",
  "Verify Worker secret STUDIO_TURNSTILE_SECRET in Cloudflare, not this workspace",
  "Verify Worker secret STUDIO_RATE_SALT in Cloudflare, not this workspace",
  "Verify preserved dashboard runtime variables and resource bindings before deployment",
];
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
  remoteChecks.push(
    "Verify the approved Turnstile site key in Cloudflare; its absence from local vars does not prove it is missing remotely",
  );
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
} else {
  if (!c.vars?.STUDIO_NOTIFY_URL)
    remoteChecks.push(
      "Verify an approved notification transport in Cloudflare; dashboard variables may be preserved by keep_vars",
    );
  remoteChecks.push(
    "If using the adapter transport, verify Worker secret STUDIO_NOTIFY_TOKEN in Cloudflare",
  );
}
for (const missing of governanceReadiness().missing)
  issues.push("Approval/readiness: " + missing);
console.log(
  JSON.stringify(
    {
      configuration: file,
      deployment: {
        provider: "cloudflare-workers-builds",
        worker: "vp-marketing-admin",
        authorization:
          "Existing GitHub connection and Cloudflare-managed build token",
        localEnvironmentCredentialsRequired: false,
        remoteConfigurationVerified: false,
      },
      remoteChecks,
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
