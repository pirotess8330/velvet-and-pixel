// The existing Workers Builds command invokes this after the Asset Manager build.
// No remote operation runs in local/GitHub builds or unapproved branches.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import {
  ownerPreparationSchemaSql,
  ownerPreparationTables,
} from "../portal/preparation.mjs";
// Return only schema checks, never customer rows or request payloads.
export const readinessSchemaSql = `SELECT
EXISTS(SELECT 1 FROM sqlite_schema WHERE type='table' AND name='studio_customers') AS customers,
EXISTS(SELECT 1 FROM sqlite_schema WHERE type='table' AND name='studio_inquiries') AS inquiries,
EXISTS(SELECT 1 FROM sqlite_schema WHERE type='table' AND name='studio_outbox') AS outbox,
EXISTS(SELECT 1 FROM sqlite_schema WHERE type='table' AND name='studio_readiness_checks') AS readiness_checks,
EXISTS(SELECT 1 FROM pragma_index_list('studio_inquiries') l JOIN pragma_index_info(l.name) i WHERE l.[unique]=1 AND i.name='request_id' AND (SELECT count(*) FROM pragma_index_info(l.name))=1) AS unique_request_id,
(SELECT count(*)=5 FROM pragma_table_info('studio_outbox') WHERE name IN ('attempts','lease_until','provider_message_id','failure_code','state')) AS notification_recovery,
(${ownerPreparationSchemaSql})=${ownerPreparationTables.length} AS owner_preparation,
(EXISTS(SELECT 1 FROM pragma_index_list('studio_inquiry_projects') l JOIN pragma_index_info(l.name) i WHERE l.[unique]=1 AND i.name='inquiry_id' AND (SELECT count(*) FROM pragma_index_info(l.name))=1)
 AND EXISTS(SELECT 1 FROM pragma_index_list('studio_inquiry_projects') l JOIN pragma_index_info(l.name) i WHERE l.[unique]=1 AND i.name='project_id' AND (SELECT count(*) FROM pragma_index_info(l.name))=1)
 AND (SELECT count(*)=2 FROM pragma_foreign_key_list('studio_inquiry_projects') WHERE [table] IN ('studio_inquiries','studio_projects'))) AS inquiry_handoff`;
export function nativeMigrationPlan(root = process.cwd(), env = process.env) {
  if (env.WORKERS_CI !== "1")
    return {
      run: false,
      reason: "Not Cloudflare Workers Builds; no database operation.",
    };
  if (!env.WORKERS_CI_BRANCH)
    throw Error("Native build branch is missing; refusing database changes.");
  if (env.WORKERS_CI_BRANCH !== "main")
    return {
      run: false,
      reason: "Not the approved production branch; no database operation.",
    };
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(root, "commercial/data/native-build.json"),
      "utf8",
    ),
  );
  if (!manifest.enabled)
    return { run: false, reason: "Bootstrap retired; no database operation." };
  if (
    !/^[a-f0-9]{40}$/i.test(env.WORKERS_CI_COMMIT_SHA || "") ||
    !/^[a-f0-9-]{36}$/i.test(env.WORKERS_CI_BUILD_UUID || "")
  )
    throw Error("Native build identity is missing; refusing database changes.");
  const configFile = "admin/marketing/wrangler.jsonc";
  const parsed = ts.parseConfigFileTextToJson(
    configFile,
    fs.readFileSync(path.join(root, configFile), "utf8"),
  );
  if (parsed.error) throw Error("Invalid Worker configuration.");
  const c = parsed.config,
    d = c.d1_databases?.find((d) => d.binding === "STUDIO_DB");
  if (
    c.name !== manifest.worker ||
    !d ||
    d.database_id !== manifest.databaseId ||
    d.migrations_dir !== "../../commercial/migrations"
  )
    throw Error("Unexpected Worker or database; refusing database changes.");
  if (
    c.vars?.STUDIO_ENABLED !== "false" ||
    c.vars?.PORTAL_ENABLED !== "false" ||
    c.vars?.PORTAL_EMAIL_ENABLED !== "false"
  )
    throw Error(
      "Bootstrap requires public collection and customer invitations disabled.",
    );
  const dir = path.join(root, "commercial/migrations");
  const actual = fs
    .readdirSync(dir)
    .filter((n) => n.endsWith(".sql"))
    .sort();
  if (
    JSON.stringify(actual) !==
    JSON.stringify(manifest.migrations.map((m) => m.file))
  )
    throw Error("Migration inventory differs from the approved bootstrap.");
  for (const m of manifest.migrations) {
    if (
      createHash("sha256")
        .update(fs.readFileSync(path.join(dir, m.file)))
        .digest("hex") !== m.sha256
    )
      throw Error("Migration content differs from the approved bootstrap.");
  }
  return {
    run: true,
    worker: c.name,
    databaseId: d.database_id,
    commit: env.WORKERS_CI_COMMIT_SHA,
    build: env.WORKERS_CI_BUILD_UUID,
    command: "npx",
    args: [
      "--yes",
      "wrangler@4.171.0",
      "d1",
      "migrations",
      "apply",
      "STUDIO_DB",
      "--remote",
      "--config",
      configFile,
    ],
  };
}
export function runNativeBootstrap({
  root = process.cwd(),
  env = process.env,
  execute = execFileSync,
  log = console.log,
} = {}) {
  const plan = nativeMigrationPlan(root, env);
  if (!plan.run) {
    log(plan.reason);
    return plan;
  }
  log(
    "Applying pending approved inquiry migrations in native build " +
      plan.build +
      " at source " +
      plan.commit +
      ". Public collection stays disabled.",
  );
  try {
    execute(plan.command, plan.args, {
      cwd: root,
      env: { ...env, CI: "true" },
      stdio: ["ignore", "inherit", "inherit"],
    });
  } catch {
    throw Error(
      "Inquiry migration failed; deployment stopped. Previous Worker remains live. Check native build token Account / D1 / Edit permission in Cloudflare and the underlying Wrangler error. Do not copy credentials into Codex or reset the database.",
    );
  }
  log(
    "Pending migration command succeeded. This is not proof of form activation, runtime settings, backup recovery or email receipt.",
  );
  const output = execute(
    plan.command,
    [
      "--yes",
      "wrangler@4.171.0",
      "d1",
      "execute",
      "STUDIO_DB",
      "--remote",
      "--config",
      "admin/marketing/wrangler.jsonc",
      "--command",
      readinessSchemaSql,
      "--json",
    ],
    {
      cwd: root,
      env: { ...env, CI: "true" },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let checks;
  try {
    const result = JSON.parse(output);
    checks = result[0]?.results?.[0];
    if (
      !result[0]?.success ||
      !checks ||
      [
        "customers",
        "inquiries",
        "outbox",
        "readiness_checks",
        "unique_request_id",
        "notification_recovery",
        "owner_preparation",
        "inquiry_handoff",
      ].some((k) => checks[k] !== 1)
    )
      throw Error();
  } catch {
    throw Error(
      "Remote inquiry schema verification failed; deployment stopped. No customer records were queried or changed.",
    );
  }
  log(
    "PASS remote D1 inquiry/customer/outbox tables, unique request IDs notification recovery columns and all required owner-preparation tables. Read-only schema verification; no customer data accessed. Not an end-to-end submission or delivery test.",
  );
  return plan;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
)
  runNativeBootstrap();
