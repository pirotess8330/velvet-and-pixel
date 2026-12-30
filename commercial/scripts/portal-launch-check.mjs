// One-time, owner-authorized production verification via the existing native
// deployment connection. No public test endpoint, real customer or email.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { randomBytes, createHash, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { catalog } from "../lib/pricing.mjs";
import { validateProposal, pricingFor, customerSnapshot } from "../conversion/model.mjs";
import { schemaVersion } from "../portal/questionnaire.mjs";

const origin = "https://velvetandpixel.com";
const quote = (value) => value === null ? "NULL" : typeof value === "number" ? String(value) : "'" + String(value).replaceAll("'", "''") + "'";
export function launchCheckPlan(root, env) {
  if (env.WORKERS_CI !== "1" || env.WORKERS_CI_BRANCH !== "main") return null;
  const m = JSON.parse(fs.readFileSync(path.join(root, "commercial/data/portal-launch-check.json")));
  if (!m.enabled) return null;
  const config = ts.parseConfigFileTextToJson("wrangler.jsonc", fs.readFileSync(path.join(root, "admin/marketing/wrangler.jsonc"), "utf8"));
  const c = config.config;
  if (config.error || c.name !== "vp-marketing-admin" || c.d1_databases?.find(d => d.binding === "STUDIO_DB")?.database_id !== "8a167656-e56a-4ec3-9ded-b9634d24d458" || c.vars.PUBLIC_ORIGIN !== origin || c.vars.PORTAL_ENABLED !== "true" || c.vars.PORTAL_UPLOADS_ENABLED !== "false" || c.vars.PORTAL_EMAIL_ENABLED !== "false" || !/^[a-f0-9]{40}$/i.test(env.WORKERS_CI_COMMIT_SHA || "") || !/^[a-f0-9-]{36}$/i.test(env.WORKERS_CI_BUILD_UUID || "") || !/^portal-launch-[a-z0-9-]{1,60}$/.test(m.id)) throw Error("Unexpected production verification target.");
  return m;
}
export async function runLaunchCheck({root = process.cwd(), env = process.env, execute = execFileSync, fetcher = fetch, log = console.log} = {}) {
  const plan = launchCheckPlan(root, env);
  if (!plan) { log("Live customer verification retired or outside approved native main build."); return {run:false}; }
  const fixture = plan.id, project = fixture + "-project", version = fixture + "-version", passed = fixture + "-passed", actor = "owner-authorized-technical-verification";
  let seeded = false, stage = "preflight", cookie = "";
  function sql(command) {
    const raw = execute("npx", ["--yes", "wrangler@4.171.0", "d1", "execute", "STUDIO_DB", "--remote", "--config", "admin/marketing/wrangler.jsonc", "--command", command, "--json"], {cwd:root, env:{...env,CI:"true"}, encoding:"utf8", stdio:["ignore","pipe","pipe"]});
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows) || !rows.length || rows.some(r => r.success !== true)) throw Error();
    return rows;
  }
  async function request(route, method = "GET", data, expected = 200, useCookie = true) {
    const r = await fetcher(origin + "/api/portal/" + route, {method,redirect:"manual",signal:AbortSignal.timeout(20000),headers:{Origin:origin,"X-VP-Portal":"1","Content-Type":"application/json",...(useCookie && cookie ? {Cookie:cookie}:{})},body:data === undefined ? undefined:JSON.stringify(data)});
    if (r.status !== expected) throw Error();
    return r;
  }
  function cleanup(target = fixture) {
    const stamp = Math.floor(Date.now()/1000);
    sql(`UPDATE studio_portal_memberships SET state='revoked' WHERE project_id=${quote(target + "-project")} AND customer_id=${quote(target)};
UPDATE studio_portal_tokens SET revoked_at=${stamp} WHERE customer_id=${quote(target)};
UPDATE studio_portal_sessions SET revoked_at=${stamp} WHERE customer_id=${quote(target)};
UPDATE studio_proposal_publications SET state='withdrawn',withdrawn_at=${stamp},withdrawal_reason='Synthetic launch verification complete; not a customer proposal' WHERE version_id=${quote(target + "-version")};`);
  }
  try {
    const config = await (await request("config")).json();
    if (!config.enabled || config.uploadsEnabled || config.emailEnabled) throw Error();
    const policy = await fetcher(origin + "/privacy/website/", {signal:AbortSignal.timeout(20000)});
    if (!policy.ok || !(await policy.text()).includes("Version 1.2")) throw Error();
    const previous = sql(`SELECT count(*) n FROM studio_portal_events WHERE id=${quote(passed)} AND kind='launch-verification-passed'`)[0].results[0].n;
    if (![0,1].includes(previous)) throw Error();
    if (previous === 1) { log("PASS prior durable live customer verification; no repeat fixture created."); return {run:true,previouslyPassed:true}; }
    // Safely revoke only the earlier technical attempt, if any rows were created.
    cleanup("portal-launch-v12-20261230");
    stage = "synthetic-fixture";
    const stamp = Math.floor(Date.now()/1000), date = new Date().toISOString(), raw = randomBytes(32).toString("base64url"), digest = createHash("sha256").update(raw).digest("hex");
    const content = validateProposal({title:"Technical launch check — not a customer proposal",summary:"Synthetic verification only",deliverables:"No commissioned work",internalNotes:"PRIVATE-LAUNCH-NOTE",selection:{packageId:"essential-website",professionId:"visual-artists",localRequested:false,upgrades:[],recurringIds:[]}});
    // Use the canonical pricing function with the known synthetic association.
    const fixturePricing = await pricingFor({prepare:sql=>({bind:()=>({first:async()=>sql.includes("studio_projects") ? {id:fixture,customer_id:fixture,profile:"{}"}:null})})},project,content);
    const snapshot = customerSnapshot(content, fixturePricing);
    const insert = (table, values) => "INSERT INTO " + table + " VALUES(" + values.map(quote).join(",") + ");";
    seeded = true;
    sql(insert("studio_customers",[fixture,fixture+"@example.invalid","Technical launch check — not a customer","Synthetic launch verification",date])+
      insert("studio_businesses",[fixture,fixture,"",JSON.stringify({name:"Technical launch check — not a customer"}),1,actor,date,date])+
      insert("studio_projects",[project,fixture,JSON.stringify({title:"Technical launch check — not a customer project",privateNote:"PRIVATE-LAUNCH-NOTE",publication:{status:"draft"}}),1,actor,date,date])+
      insert("studio_portal_memberships",[project,fixture,"active",actor,stamp])+
      insert("studio_portal_questionnaires",[project,schemaVersion,0,"{}","draft",stamp,actor])+
      `INSERT INTO studio_portal_tokens(digest,customer_id,project_id,purpose,created_by,created_at,expires_at) VALUES(${[digest,fixture,project,"invitation",actor,stamp,stamp+900].map(quote).join(",")});`+
      `INSERT OR IGNORE INTO studio_catalog_snapshots VALUES(${[fixturePricing.catalogHash,catalog.revision,JSON.stringify(catalog),stamp].map(quote).join(",")});`+
      insert("studio_proposal_versions",[version,project,1,JSON.stringify(snapshot),JSON.stringify({internalNotes:"PRIVATE-LAUNCH-NOTE"}),fixturePricing.catalogHash,actor,stamp])+
      insert("studio_proposal_publications",[version,"shared",stamp,actor,null,null]));
    stage = "invitation-session";
    await request("projects","GET",undefined,401,false);
    const signed = await request("redeem","POST",{token:raw});
    const setCookie = signed.headers.get("Set-Cookie") || "";
    if (!setCookie.includes("Secure; HttpOnly; SameSite=Lax")) throw Error();
    cookie = setCookie.split(";")[0];
    await request("redeem","POST",{token:raw},401);
    const projects = await (await request("projects")).json();
    if (projects.projects.length !== 1 || projects.projects[0].id !== project || JSON.stringify(projects).includes("PRIVATE-LAUNCH-NOTE")) throw Error();
    await request("overview?project=" + fixture + "-unassociated","GET",undefined,404);
    stage = "requirements-persistence";
    const answers = {businessName:"Synthetic launch verification",location:"Spokane",types:["portfolio"],summary:"Technical check only",sensitive:"no"};
    await request("questionnaire?project="+project,"PUT",{schemaVersion,revision:0,answers});
    const overview = await (await request("overview?project="+project)).json();
    if (overview.questionnaire.revision !== 1 || JSON.parse(overview.questionnaire.answers).summary !== answers.summary) throw Error();
    await request("submit?project="+project,"POST",{revision:1});
    await request("submit?project="+project,"POST",{revision:1});
    stage = "proposal-review-response";
    const shared = await (await request("proposals?project="+project)).json();
    if (shared.versions.length !== 1 || shared.versions[0].id !== version || JSON.stringify(shared).includes("PRIVATE-LAUNCH-NOTE")) throw Error();
    const printed = await (await request("proposal-print?project="+project+"&version="+version)).text();
    if (!printed.includes(content.title) || printed.includes("PRIVATE-LAUNCH-NOTE")) throw Error();
    const response = {versionId:version,action:"request-changes",message:"Synthetic launch response — no customer action",requestId:randomUUID()};
    await request("proposal-response?project="+project,"POST",response);
    await request("proposal-response?project="+project,"POST",response);
    const counts = sql(`SELECT (SELECT count(*) FROM studio_portal_submissions WHERE project_id=${quote(project)}) submissions,(SELECT count(*) FROM studio_proposal_responses WHERE version_id=${quote(version)} AND customer_id=${quote(fixture)}) responses`)[0].results[0];
    if (counts.submissions !== 1 || counts.responses !== 1) throw Error();
    await request("assets?project="+project,"GET",undefined,503);
    stage = "revocation-cleanup";
    cleanup();
    await request("projects","GET",undefined,401);
    const receipt = {source:env.WORKERS_CI_COMMIT_SHA,policy:"1.2",invitation:true,persistence:true,proposalReview:true,responseReplay:true,privateNotesIsolated:true,accessRevoked:true,uploads:false,customerEmail:false};
    sql(insert("studio_portal_events",[passed,project,fixture,"launch-verification-passed",actor,JSON.stringify(receipt),Math.floor(Date.now()/1000)]));
    log("PASS LIVE customer invitation/session, requirements persistence/submission, shared proposal/print, response replay, private-note isolation and revocation. Synthetic records retained privately with access revoked and proposal withdrawn. No customer email, upload, payment or real customer accessed.");
    return {run:true,passed:true};
  } catch {
    throw Error("Live customer verification failed at " + stage + "; no token, cookie, customer payload or provider output is logged. Inspect the scoped synthetic fixture.");
  } finally {
    try { if (seeded) cleanup(); }
    catch { throw Error("Synthetic verification cleanup could not be confirmed; inspect its scoped membership/session revocation. Provider output is withheld."); }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await runLaunchCheck();
