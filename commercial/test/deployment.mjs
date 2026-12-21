import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
function run(env) {
  const r = spawnSync(
    process.execPath,
    ["commercial/scripts/inquiry-preflight.mjs"],
    { encoding: "utf8", env },
  );
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
const clean = { ...process.env };
for (const k of [
  "CLOUDFLARE_API_TOKEN",
  "CLOUDFLARE_ACCOUNT_ID",
  "STUDIO_TURNSTILE_SECRET",
  "STUDIO_RATE_SALT",
  "STUDIO_NOTIFY_TOKEN",
])
  delete clean[k];
const absent = run(clean),
  sentinel = "synthetic-secret-must-never-appear";
const present = run({
  ...clean,
  CLOUDFLARE_API_TOKEN: sentinel,
  CLOUDFLARE_ACCOUNT_ID: sentinel,
  STUDIO_RATE_SALT: sentinel,
  STUDIO_TURNSTILE_SECRET: sentinel,
  STUDIO_NOTIFY_TOKEN: sentinel,
});
assert.deepEqual(
  absent,
  present,
  "Local environment must not masquerade as remote Worker configuration",
);
assert.equal(absent.deployment.provider, "cloudflare-workers-builds");
assert.equal(absent.deployment.localEnvironmentCredentialsRequired, false);
assert.equal(absent.deployment.remoteConfigurationVerified, false);
assert.equal(absent.ready, false);
assert(absent.remoteChecks.some((x) => x.includes("STUDIO_TURNSTILE_SECRET")));
assert(absent.missing.some((x) => x.includes("STUDIO_DB")));
assert(absent.missing.some((x) => x.includes("Approval/readiness:")));
assert(!JSON.stringify(present).includes(sentinel));
assert(
  !absent.missing.some((x) =>
    /CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID/.test(x),
  ),
);
const config = fs.readFileSync("admin/marketing/wrangler.jsonc", "utf8");
assert(config.includes('"CAMPAIGN_STATE"'));
assert(config.includes('"keep_vars": true'));
assert(!config.includes("RETURNED_BY_OWNER_ACCOUNT_PROVISIONING"));
assert(!config.includes('"STUDIO_ENABLED": "true"'));
console.log(
  "PASS native Workers Builds readiness: no local credential requirement or secret leakage; remote configuration remains unverified, D1/governance gates and existing campaign configuration preserved.",
);
