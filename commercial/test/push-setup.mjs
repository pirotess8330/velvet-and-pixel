import assert from "node:assert/strict";
import { runPushSetup as runNativeOperation } from "../scripts/push-setup.mjs";
import { nativeBuildFixture } from "./fixtures/native-build.mjs";
const bootstrapFixture = nativeBuildFixture();
const runPushSetup = (options) =>
  runNativeOperation({ root: bootstrapFixture.root, ...options });
const env = {
  WORKERS_CI: "1",
  WORKERS_CI_BRANCH: "main",
  WORKERS_CI_BUILD_UUID: "11111111-1111-4111-8111-111111111111",
  WORKERS_CI_COMMIT_SHA: "a".repeat(40),
};
assert.equal(
  (
    await runPushSetup({
      env: {},
      execute: () => {
        throw Error("No local mutation");
      },
      log() {},
    })
  ).run,
  false,
);
let calls = [],
  logs = [];
await runPushSetup({
  env,
  execute: (cmd, args, options) => {
    calls.push({ args, input: options.input });
    if (args.includes("list")) return JSON.stringify([]);
    if (args.includes("execute"))
      return JSON.stringify([{ success: true, results: [{ devices: 0 }] }]);
    return "";
  },
  log: (x) => logs.push(x),
});
assert.equal(calls.length, 4);
const privateKey = JSON.parse(calls[2].input);
assert.equal(privateKey.crv, "P-256");
assert.ok(privateKey.d);
assert.equal(Buffer.from(calls[3].input, "base64url").length, 32);
assert.ok(!logs.join("").includes(privateKey.d));
calls = [];
await runPushSetup({
  env,
  execute: (cmd, args) => {
    calls.push(args);
    return JSON.stringify([
      { name: "STUDIO_PUSH_PRIVATE_JWK" },
      { name: "STUDIO_PUSH_STORAGE_KEY" },
    ]);
  },
  log() {},
});
assert.equal(calls.length, 1, "existing secrets are never rotated");
await assert.rejects(
  runPushSetup({
    env,
    execute: (cmd, args) =>
      args.includes("list")
        ? "[]"
        : JSON.stringify([{ success: true, results: [{ devices: 1 }] }]),
    log() {},
  }),
  /could not be verified/,
);
console.log(
  "PASS native-only provisioning, independently generated keys, stdin-only secrets, existing-key preservation, no rotation over enrolled devices.",
);

bootstrapFixture.cleanup();
