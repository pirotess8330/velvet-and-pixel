import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import ts from "typescript";
export const corePortalTables = [
  "studio_customers",
  "studio_businesses",
  "studio_projects",
  "studio_portal_memberships",
  "studio_portal_tokens",
  "studio_portal_sessions",
  "studio_portal_questionnaires",
  "studio_portal_submissions",
  "studio_portal_reviews",
  "studio_portal_events",
  "studio_portal_activity",
  "studio_proposal_drafts",
  "studio_proposal_versions",
  "studio_proposal_publications",
  "studio_proposal_responses",
  "studio_rate_limits",
];
export function portalSetupPlan(root = process.cwd(), env = process.env) {
  if (env.WORKERS_CI !== "1" || env.WORKERS_CI_BRANCH !== "main")
    return { run: false };
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "commercial/data/portal-core-setup.json")),
  );
  if (!manifest.enabled) return { run: false };
  if (
    !/^[a-f0-9]{40}$/i.test(env.WORKERS_CI_COMMIT_SHA || "") ||
    !/^[a-f0-9-]{36}$/i.test(env.WORKERS_CI_BUILD_UUID || "")
  )
    throw Error("Native build identity required for portal preparation.");
  const result = ts.parseConfigFileTextToJson(
      "wrangler.jsonc",
      fs.readFileSync(
        path.join(root, "admin/marketing/wrangler.jsonc"),
        "utf8",
      ),
    ),
    c = result.config;
  if (
    result.error ||
    c.name !== manifest.worker ||
    c.d1_databases?.find((d) => d.binding === "STUDIO_DB")?.database_id !==
      manifest.databaseId ||
    c.vars?.STUDIO_ENABLED !== "true" ||
    ["PORTAL_ENABLED", "PORTAL_EMAIL_ENABLED", "PORTAL_UPLOADS_ENABLED"].some(
      (k) => c.vars?.[k] !== "false",
    )
  )
    throw Error(
      "Unexpected deployment target or active customer capability; portal preparation refused.",
    );
  return { run: true };
}
export function runPortalSetup({
  root = process.cwd(),
  env = process.env,
  execute = execFileSync,
  log = console.log,
} = {}) {
  const plan = portalSetupPlan(root, env);
  if (!plan.run) {
    log("Core portal setup skipped outside the approved staged native build.");
    return plan;
  }
  const options = {
      cwd: root,
      env: { ...env, CI: "true" },
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    },
    config = ["--config", "admin/marketing/wrangler.jsonc"];
  try {
    const sql =
      "SELECT count(*) AS core FROM sqlite_schema WHERE type='table' AND name IN (" +
      corePortalTables.map((n) => "'" + n + "'").join(",") +
      ")";
    const rows = JSON.parse(
      execute(
        "npx",
        [
          "--yes",
          "wrangler@4.171.0",
          "d1",
          "execute",
          "STUDIO_DB",
          "--remote",
          ...config,
          "--command",
          sql,
          "--json",
        ],
        options,
      ),
    );
    if (
      !Array.isArray(rows) ||
      rows.length !== 1 ||
      rows[0].success !== true ||
      rows[0].results?.[0]?.core !== corePortalTables.length
    )
      throw Error();
    const secrets = JSON.parse(
      execute(
        "npx",
        ["--yes", "wrangler@4.171.0", "secret", "list", ...config],
        options,
      ),
    );
    if (
      !Array.isArray(secrets) ||
      secrets.some((s) => typeof s.name !== "string")
    )
      throw Error();
    if (!secrets.some((s) => s.name === "PORTAL_RATE_SALT"))
      execute(
        "npx",
        [
          "--yes",
          "wrangler@4.171.0",
          "secret",
          "put",
          "PORTAL_RATE_SALT",
          ...config,
        ],
        {
          ...options,
          input: Buffer.from(
            crypto.getRandomValues(new Uint8Array(48)),
          ).toString("base64url"),
        },
      );
    log(
      "PASS existing core portal schema and provider rate-limit secret. No customer rows read, migrations, email, file storage, invitations or public access activated.",
    );
    return { run: true, prepared: true };
  } catch {
    throw Error(
      "Core portal preparation could not be verified through the native deployment connection. Existing inquiry settings stay unchanged. Inspect D1/Worker-secret permissions; no secret value or customer data is logged.",
    );
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
)
  runPortalSetup();
