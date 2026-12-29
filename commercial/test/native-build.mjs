import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  nativeMigrationPlan,
  runNativeBootstrap,
  readinessSchemaSql,
} from "../scripts/native-build.mjs";
import { nativeBuildFixture } from "./fixtures/native-build.mjs";
const bootstrapFixture = nativeBuildFixture(),
  root = bootstrapFixture.root;
const native = {
  WORKERS_CI: "1",
  WORKERS_CI_BRANCH: "main",
  WORKERS_CI_BUILD_UUID: "11111111-1111-4111-8111-111111111111",
  WORKERS_CI_COMMIT_SHA: "a".repeat(40),
};
assert.equal(nativeMigrationPlan(root, {}).run, false);
assert.equal(
  nativeMigrationPlan(root, { CI: "true", GITHUB_ACTIONS: "true" }).run,
  false,
);
assert.equal(
  nativeMigrationPlan(root, { ...native, WORKERS_CI_BRANCH: "preview" }).run,
  false,
);
assert.throws(
  () => nativeMigrationPlan(root, { ...native, WORKERS_CI_BRANCH: "" }),
  /branch is missing/,
);
assert.throws(
  () => nativeMigrationPlan(root, { ...native, WORKERS_CI_COMMIT_SHA: "" }),
  /identity/,
);
const commands = [],
  logs = [];
runNativeBootstrap({
  root,
  env: { ...native, CLOUDFLARE_API_TOKEN: "synthetic-secret" },
  execute: (cmd, args, options) => {
    commands.push({ cmd, args, options });
    return JSON.stringify([
      {
        success: true,
        results: [
          {
            customers: 1,
            inquiries: 1,
            outbox: 1,
            readiness_checks: 1,
            unique_request_id: 1,
            notification_recovery: 1,
            owner_preparation: 1,
            inquiry_handoff: 1,
          },
        ],
      },
    ]);
  },
  log: (s) => logs.push(s),
});
assert.equal(commands.length, 2);
assert(commands[1].args.includes(readinessSchemaSql));
assert(/^SELECT\b/.test(readinessSchemaSql));
assert(
  !/\b(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER)\b/i.test(readinessSchemaSql),
);
assert.equal(commands[1].options.stdio[1], "pipe");
assert.deepEqual(commands[0].args.slice(2, 7), [
  "d1",
  "migrations",
  "apply",
  "STUDIO_DB",
  "--remote",
]);
assert(!commands[0].args.some((a) => /reset|delete|execute/.test(a)));
assert.equal(commands[0].options.env.CI, "true");
assert(!logs.join("").includes("synthetic-secret"));
assert.throws(
  () =>
    runNativeBootstrap({
      root,
      env: native,
      execute: () =>
        JSON.stringify([{ success: true, results: [{ customers: 0 }] }]),
      log: () => {},
    }),
  /schema verification failed/,
);
assert.throws(
  () =>
    runNativeBootstrap({
      root,
      env: native,
      execute: () => {
        throw Error("Provider denied");
      },
      log: () => {},
    }),
  /deployment stopped/,
);
const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "vp-native-"));
try {
  for (const dir of [
    "commercial/data",
    "commercial/migrations",
    "admin/marketing",
  ])
    fs.mkdirSync(path.join(fixture, dir), { recursive: true });
  for (const file of [
    "commercial/data/native-build.json",
    "admin/marketing/wrangler.jsonc",
    ...fs
      .readdirSync("commercial/migrations")
      .map((n) => "commercial/migrations/" + n),
  ])
    fs.copyFileSync(path.join(root, file), path.join(fixture, file));
  const conf = path.join(fixture, "admin/marketing/wrangler.jsonc"),
    original = fs.readFileSync(conf, "utf8");
  fs.writeFileSync(
    conf,
    original.replace(
      "8a167656-e56a-4ec3-9ded-b9634d24d458",
      "22222222-2222-4222-8222-222222222222",
    ),
  );
  assert.throws(() => nativeMigrationPlan(fixture, native), /Unexpected/);
  fs.writeFileSync(
    conf,
    original.replace('"STUDIO_ENABLED": "false"', '"STUDIO_ENABLED": "true"'),
  );
  assert.throws(() => nativeMigrationPlan(fixture, native), /disabled/);
  fs.writeFileSync(conf, original);
  fs.appendFileSync(
    path.join(fixture, "commercial/migrations/0001_studio.sql"),
    "\n-- modified",
  );
  assert.throws(() => nativeMigrationPlan(fixture, native), /content/);
  const planFile = path.join(fixture, "commercial/data/native-build.json"),
    m = JSON.parse(fs.readFileSync(planFile));
  m.enabled = false;
  fs.writeFileSync(planFile, JSON.stringify(m));
  assert.equal(nativeMigrationPlan(fixture, native).run, false);
} finally {
  fs.rmSync(fixture, { recursive: true, force: true });
}
console.log(
  "PASS native-only main-branch migration bootstrap, exact database and hash inventory, disabled gates, no local/GitHub operations, no destructive commands or leaked credentials, failure stops deployment and explicit retirement.",
);

bootstrapFixture.cleanup();
