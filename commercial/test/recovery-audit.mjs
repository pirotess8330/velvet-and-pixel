import assert from "node:assert/strict";
import { runRecoveryAudit as runNativeOperation } from "../scripts/recovery-audit.mjs";
import { nativeBuildFixture } from "./fixtures/native-build.mjs";
const bootstrapFixture = nativeBuildFixture();
const runRecoveryAudit = (options) =>
  runNativeOperation({ root: bootstrapFixture.root, ...options });
const native = {
  WORKERS_CI: "1",
  WORKERS_CI_BRANCH: "main",
  WORKERS_CI_BUILD_UUID: "11111111-1111-4111-8111-111111111111",
  WORKERS_CI_COMMIT_SHA: "a".repeat(40),
};
let calls = [],
  logs = [];
assert.equal(
  runRecoveryAudit({
    env: {},
    execute: () => {
      throw Error("No local calls allowed");
    },
    log: () => {},
  }).run,
  false,
);
const result = runRecoveryAudit({
  env: native,
  at: new Date("2026-12-29T00:00:00Z"),
  execute: (cmd, args) => {
    calls.push({ cmd, args });
    return args.includes("time-travel")
      ? JSON.stringify({ bookmark: "SYNTHETIC-RECOVERY-POINT" })
      : JSON.stringify([{ success: true }]);
  },
  log: (s) => logs.push(s),
});
assert.equal(result.currentRecoveryPoint, true);
assert.equal(calls.length, 3);
assert.ok(calls[1].args.includes("2026-12-28T00:00:00.000Z"));
assert.ok(
  calls.every((c) => !c.args.some((a) => a === "restore" || a === "export")),
);
assert.ok(!logs.join("").includes("SYNTHETIC-RECOVERY-POINT"));
assert.throws(
  () =>
    runRecoveryAudit({
      env: native,
      execute: () => JSON.stringify({ bookmark: "" }),
      log: () => {},
    }),
  /could not be verified/,
);
assert.throws(
  () =>
    runRecoveryAudit({
      env: native,
      execute: () => {
        throw Error("SECRET-PROVIDER-ERROR");
      },
      log: () => {},
    }),
  (e) =>
    e.message.includes("could not be verified") &&
    !e.message.includes("SECRET-PROVIDER-ERROR"),
);
console.log(
  "PASS native-only read-only recovery-point inspection, previous-day timestamp, redacted metadata receipt, no restores/customer export and fail-closed provider errors.",
);

bootstrapFixture.cleanup();
