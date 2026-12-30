// Exercise the retired bootstrap only in a disposable synthetic configuration.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
export function nativeBuildFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vp-bootstrap-fixture-"));
  for (const dir of [
    "commercial/data",
    "commercial/migrations",
    "admin/marketing",
  ])
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  for (const file of [
    "commercial/data/native-build.json",
    "commercial/data/turnstile-alignment.json",
    "admin/marketing/wrangler.jsonc",
    ...fs
      .readdirSync("commercial/migrations")
      .map((x) => "commercial/migrations/" + x),
  ])
    fs.copyFileSync(file, path.join(root, file));
  const file = path.join(root, "commercial/data/native-build.json"),
    manifest = JSON.parse(fs.readFileSync(file));
  manifest.enabled = true;
  fs.writeFileSync(file, JSON.stringify(manifest));
  const config = path.join(root, "admin/marketing/wrangler.jsonc");
  fs.writeFileSync(
    config,
    fs
      .readFileSync(config, "utf8")
      .replace('"STUDIO_ENABLED": "true"', '"STUDIO_ENABLED": "false"')
      .replace('"PORTAL_ENABLED": "true"', '"PORTAL_ENABLED": "false"'),
  );
  return {
    root,
    cleanup: () => fs.rmSync(root, { recursive: true, force: true }),
  };
}
