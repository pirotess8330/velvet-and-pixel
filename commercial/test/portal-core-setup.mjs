import assert from "node:assert/strict";
import {
  runPortalSetup,
  corePortalTables,
} from "../scripts/portal-core-setup.mjs";
const env = {
  WORKERS_CI: "1",
  WORKERS_CI_BRANCH: "main",
  WORKERS_CI_COMMIT_SHA: "a".repeat(40),
  WORKERS_CI_BUILD_UUID: "11111111-1111-4111-8111-111111111111",
};
assert.equal(
  runPortalSetup({
    env: {},
    execute: () => {
      throw Error("No local calls");
    },
    log() {},
  }).run,
  false,
);
assert.equal(
  runPortalSetup({
    env: { ...env, WORKERS_CI_BRANCH: "preview" },
    execute: () => {
      throw Error("No preview changes");
    },
    log() {},
  }).run,
  false,
);
const calls = [],
  logs = [];
runPortalSetup({
  env,
  execute: (cmd, args, options) => {
    calls.push({ args, input: options.input });
    return args.includes("execute")
      ? JSON.stringify([
          { success: true, results: [{ core: corePortalTables.length }] },
        ])
      : args.includes("list")
        ? "[]"
        : "";
  },
  log: (x) => logs.push(x),
});
assert.equal(calls.length, 3);
assert.equal(Buffer.from(calls[2].input, "base64url").length, 48);
assert.ok(!logs.join("").includes(calls[2].input));
assert.ok(calls[0].args.find((a) => a.startsWith("SELECT count(*)")));
assert.ok(
  !calls[0].args.some((x) =>
    /\b(INSERT|UPDATE|DELETE|CREATE|ALTER|DROP)\b/.test(x),
  ),
);
let count = 0;
runPortalSetup({
  env,
  execute: (cmd, args) => {
    count++;
    return args.includes("execute")
      ? JSON.stringify([
          { success: true, results: [{ core: corePortalTables.length }] },
        ])
      : JSON.stringify([{ name: "PORTAL_RATE_SALT" }]);
  },
  log() {},
});
assert.equal(count, 2, "existing salt must not be rotated");
assert.throws(
  () =>
    runPortalSetup({
      env,
      execute: () =>
        JSON.stringify([{ success: true, results: [{ core: 0 }] }]),
      log() {},
    }),
  /could not be verified/,
);
console.log(
  "PASS staged native-only core portal schema check and missing-salt provisioning, no local/preview writes, customer reads, migrations, secret logging or existing-secret rotation.",
);
