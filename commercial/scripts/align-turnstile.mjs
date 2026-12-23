// One release only. Reuse the native build's existing authorization; never rotate a key.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { nativeMigrationPlan } from "./native-build.mjs";
export async function alignTurnstile({
  root = process.cwd(),
  env = process.env,
  fetcher = fetch,
  execute = execFileSync,
  log = console.log,
} = {}) {
  const plan = nativeMigrationPlan(root, env);
  if (!plan.run) return { run: false };
  const m = JSON.parse(
    fs.readFileSync(
      path.join(root, "commercial/data/turnstile-alignment.json"),
      "utf8",
    ),
  );
  const commit = execute("git", ["cat-file", "-p", env.WORKERS_CI_COMMIT_SHA], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (
    commit.split("\n\n")[0].match(/^parent ([a-f0-9]{40})$/m)?.[1] !==
    m.baseCommit
  )
    return { run: false };
  const c = ts.parseConfigFileTextToJson(
    "wrangler.jsonc",
    fs.readFileSync(path.join(root, "admin/marketing/wrangler.jsonc"), "utf8"),
  ).config;
  if (
    c.name !== m.worker ||
    c.vars.STUDIO_TURNSTILE_SITE_KEY !== m.siteKey ||
    !m.accountId.match(/^[a-f0-9]{32}$/) ||
    !env.CLOUDFLARE_API_TOKEN
  )
    throw Error(
      "Native Turnstile alignment configuration unavailable. No secret values were read or printed.",
    );
  const api = async (route, method = "GET", body) => {
    let r, v;
    try {
      r = await fetcher(
        "https://api.cloudflare.com/client/v4/accounts/" + m.accountId + route,
        {
          method,
          redirect: "manual",
          signal: AbortSignal.timeout(12000),
          headers: {
            Authorization: "Bearer " + env.CLOUDFLARE_API_TOKEN,
            "Content-Type": "application/json",
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        },
      );
      v = await r.json();
    } catch {
      throw Object.assign(Error("Provider request unavailable."), {
        status: 0,
      });
    }
    if (!r.ok || v.success !== true)
      throw Object.assign(Error("Provider operation rejected."), {
        status: r.status,
      });
    return v.result;
  };
  const query = async (sql, params = []) => {
    const result = await api(
      "/d1/database/" + plan.databaseId + "/query",
      "POST",
      { sql, params },
    );
    if (!result?.[0]?.success) throw Error("Operational receipt unavailable.");
    return result[0].results;
  };
  const now = new Date().toISOString();
  const claim = await query(
    "INSERT INTO studio_readiness_checks(id,kind,state,actor,created_at,updated_at,failure_code) VALUES(?,'turnstile','running','Cloudflare deployment',?,?,'turnstile-config-running') ON CONFLICT DO NOTHING RETURNING id",
    [m.receiptId, now, now],
  );
  if (!claim.length) {
    log(
      "Turnstile alignment already recorded for this release. No repeat key operation.",
    );
    return { run: true, replay: true };
  }
  let code = "turnstile-config-unavailable",
    state = "failed";
  try {
    let widget;
    try {
      widget = await api("/challenges/widgets/" + m.siteKey);
    } catch (e) {
      code = [401, 403].includes(e.status)
        ? "turnstile-config-widget-access-denied"
        : "turnstile-config-widget-unavailable";
      throw e;
    }
    const host = new URL(c.vars.PUBLIC_ORIGIN).hostname;
    if (
      widget?.sitekey !== m.siteKey ||
      !Array.isArray(widget.domains) ||
      !widget.domains.includes(host)
    ) {
      code = "turnstile-config-widget-mismatch";
      throw Error("Unexpected widget or domain.");
    }
    if (
      typeof widget.secret !== "string" ||
      !widget.secret ||
      widget.secret.trim() !== widget.secret
    ) {
      code = "turnstile-config-secret-unavailable";
      throw Error("Authoritative widget secret unavailable.");
    }
    try {
      await api("/workers/scripts/" + m.worker + "/secrets", "PUT", {
        name: "STUDIO_TURNSTILE_SECRET",
        type: "secret_text",
        text: widget.secret,
      });
    } catch (e) {
      code = [401, 403].includes(e.status)
        ? "turnstile-config-write-denied"
        : "turnstile-config-write-unknown";
      throw e;
    }
    code = "turnstile-config-aligned";
    state = "unknown";
  } catch {
    /* Only allowlisted outcome is retained. Never log provider bodies or credentials. */
  }
  await query(
    "UPDATE studio_readiness_checks SET state=?,failure_code=?,updated_at=? WHERE id=?",
    [state, code, new Date().toISOString(), m.receiptId],
  );
  log(
    "Turnstile configuration operation recorded privately. No challenge was marked passed and public submissions remain disabled.",
  );
  return { run: true, code };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
)
  await alignTurnstile();
