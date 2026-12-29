import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { nativeMigrationPlan } from "./native-build.mjs";

// Uses only the existing native deployment connection. Never restores/exports a
// database, reads customer rows, sends email, or prints recovery bookmarks.
export function runRecoveryAudit({
  root = process.cwd(),
  env = process.env,
  execute = execFileSync,
  log = console.log,
  at = new Date(),
} = {}) {
  const plan = nativeMigrationPlan(root, env);
  if (!plan.run) {
    log("Recovery inspection skipped outside the approved native build.");
    return { run: false };
  }
  const common = ["--yes", "wrangler@4.171.0", "d1"];
  const options = {
    cwd: root,
    env: { ...env, CI: "true" },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  };
  const inspect = (timestamp) => {
    const raw = execute(
      "npx",
      [
        ...common,
        "time-travel",
        "info",
        "STUDIO_DB",
        "--config",
        "admin/marketing/wrangler.jsonc",
        "--json",
        ...(timestamp ? ["--timestamp", timestamp] : []),
      ],
      options,
    );
    const value = JSON.parse(raw);
    if (
      typeof value?.bookmark !== "string" ||
      !value.bookmark.length ||
      value.bookmark.length > 500
    )
      throw Error("Invalid recovery inspection.");
    return true;
  };
  try {
    const current = inspect();
    const previous = inspect(new Date(at.getTime() - 86400000).toISOString());
    const sql =
      "INSERT INTO studio_release_audits(id,source_commit,checked_at,current_recovery_point,previous_day_recovery_point) VALUES('" +
      plan.build +
      "','" +
      plan.commit +
      "','" +
      at.toISOString() +
      "',1,1) ON CONFLICT(id) DO NOTHING";
    const raw = execute(
      "npx",
      [
        ...common,
        "execute",
        "STUDIO_DB",
        "--remote",
        "--config",
        "admin/marketing/wrangler.jsonc",
        "--command",
        sql,
        "--json",
      ],
      options,
    );
    const result = JSON.parse(raw);
    if (
      !Array.isArray(result) ||
      !result.length ||
      result.some((r) => !r.success)
    )
      throw Error("Audit receipt unavailable.");
    log(
      "PASS current and previous-day D1 Time Travel point inspection; metadata receipt recorded. No customer data read, database restore, retention-period guarantee or production restore test claimed.",
    );
    return {
      run: true,
      currentRecoveryPoint: current,
      previousDayRecoveryPoint: previous,
    };
  } catch {
    throw Error(
      "D1 recovery inspection could not be verified through the existing deployment connection. Public submission settings are unchanged. Inspect the account recovery permissions/settings; no restore or customer-data operation was attempted.",
    );
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
)
  runRecoveryAudit();
