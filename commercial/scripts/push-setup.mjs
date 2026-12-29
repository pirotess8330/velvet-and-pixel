// Provision studio-only keys through the existing Workers Builds connection.
// Never print secrets, rotate existing keys, or modify Social HQ configuration.
import path from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { nativeMigrationPlan } from "./native-build.mjs";
export async function runPushSetup({
  root = process.cwd(),
  env = process.env,
  execute = execFileSync,
  log = console.log,
} = {}) {
  const plan = nativeMigrationPlan(root, env);
  if (!plan.run) {
    log("Studio push provisioning skipped outside the approved native build.");
    return { run: false };
  }
  const prefix = ["--yes", "wrangler@4.171.0", "secret"],
    config = ["--config", "admin/marketing/wrangler.jsonc"];
  const options = {
    cwd: root,
    env: { ...env, CI: "true" },
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  };
  try {
    const listed = JSON.parse(
      execute("npx", [...prefix, "list", ...config], options),
    );
    if (
      !Array.isArray(listed) ||
      listed.some((x) => typeof x.name !== "string")
    )
      throw Error();
    const names = new Set(listed.map((x) => x.name)),
      privateName = "STUDIO_PUSH_PRIVATE_JWK",
      storageName = "STUDIO_PUSH_STORAGE_KEY";
    if (!names.has(privateName) || !names.has(storageName)) {
      const raw = execute(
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
          "SELECT count(*) AS devices FROM studio_push_devices",
          "--json",
        ],
        options,
      );
      const result = JSON.parse(raw);
      if (
        !Array.isArray(result) ||
        result.length !== 1 ||
        result[0].success !== true ||
        result[0].results?.[0]?.devices !== 0
      )
        throw Error(
          "Existing devices require key recovery, never silent rotation.",
        );
    }
    if (!names.has(privateName)) {
      const pair = await crypto.subtle.generateKey(
        { name: "ECDSA", namedCurve: "P-256" },
        true,
        ["sign", "verify"],
      );
      const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
      execute("npx", [...prefix, "put", privateName, ...config], {
        ...options,
        input: JSON.stringify(jwk),
      });
    }
    if (!names.has(storageName)) {
      const key = Buffer.from(
        crypto.getRandomValues(new Uint8Array(32)),
      ).toString("base64url");
      execute("npx", [...prefix, "put", storageName, ...config], {
        ...options,
        input: key,
      });
    }
    log(
      "Studio-only push keys present in Worker secrets. Existing keys preserved; no device enrollment or message sent.",
    );
    return { run: true, configured: true };
  } catch {
    throw Error(
      "Studio push keys could not be verified/provisioned through the native deployment connection. Existing keys and Social HQ are unchanged; inspect Worker secret permissions. Secret values are not logged.",
    );
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
)
  await runPushSetup();
