import assert from "node:assert/strict";
import fs from "node:fs";
import { fixture } from "./fixtures/portal.mjs";
import { alignTurnstile } from "../scripts/align-turnstile.mjs";
import { nativeBuildFixture } from "./fixtures/native-build.mjs";
const bootstrapFixture = nativeBuildFixture();
const root = bootstrapFixture.root,
  manifest = JSON.parse(
    fs.readFileSync("commercial/data/turnstile-alignment.json"),
  );
const env = {
  WORKERS_CI: "1",
  WORKERS_CI_BRANCH: "main",
  WORKERS_CI_BUILD_UUID: "11111111-1111-4111-8111-111111111111",
  WORKERS_CI_COMMIT_SHA: "a".repeat(40),
  CLOUDFLARE_API_TOKEN: "PRIVATE-BUILD-TOKEN",
};
const execute = () =>
  `tree ${"b".repeat(40)}\nparent ${manifest.baseCommit}\n\nSynthetic commit`;
assert.equal(
  (
    await alignTurnstile({
      env: {},
      fetcher: () => {
        throw Error("No external call expected");
      },
    })
  ).run,
  false,
);
assert.equal(
  (
    await alignTurnstile({
      root,
      env,
      execute: () => `parent ${"c".repeat(40)}\n`,
      fetcher: () => {
        throw Error("No external call expected");
      },
    })
  ).run,
  false,
);
for (const mode of ["success", "read-denied", "wrong-widget", "write-denied"]) {
  const f = fixture(),
    calls = [],
    logs = [];
  const fetcher = async (url, opts) => {
    assert(
      url.startsWith(
        "https://api.cloudflare.com/client/v4/accounts/" +
          manifest.accountId +
          "/",
      ),
    );
    assert.equal(opts.redirect, "manual");
    assert.equal(opts.headers.Authorization, "Bearer PRIVATE-BUILD-TOKEN");
    calls.push({ url, opts });
    if (url.includes("/d1/database/")) {
      const { sql, params } = JSON.parse(opts.body);
      assert(!JSON.stringify(params).includes("PRIVATE-"));
      const results = f.sqlite.prepare(sql).all(...params);
      return Response.json({
        success: true,
        result: [{ success: true, results }],
      });
    }
    if (url.endsWith("/challenges/widgets/" + manifest.siteKey)) {
      if (mode === "read-denied")
        return Response.json(
          { success: false, errors: ["PRIVATE-provider-detail"] },
          { status: 403 },
        );
      return Response.json({
        success: true,
        result: {
          sitekey: mode === "wrong-widget" ? "other" : manifest.siteKey,
          domains: ["velvetandpixel.com"],
          secret: "PRIVATE-EXISTING-WIDGET-SECRET",
        },
      });
    }
    assert(url.endsWith("/workers/scripts/vp-marketing-admin/secrets"));
    const body = JSON.parse(opts.body);
    assert.deepEqual(body, {
      name: "STUDIO_TURNSTILE_SECRET",
      type: "secret_text",
      text: "PRIVATE-EXISTING-WIDGET-SECRET",
    });
    return Response.json(
      { success: mode !== "write-denied", result: {} },
      { status: mode === "write-denied" ? 403 : 200 },
    );
  };
  const result = await alignTurnstile({
    root,
    env,
    execute,
    fetcher,
    log: (s) => logs.push(s),
  });
  const expected = {
    success: "turnstile-config-aligned",
    "read-denied": "turnstile-config-widget-access-denied",
    "wrong-widget": "turnstile-config-widget-mismatch",
    "write-denied": "turnstile-config-write-denied",
  }[mode];
  assert.equal(result.code, expected);
  const row = f.sqlite
    .prepare("SELECT * FROM studio_readiness_checks WHERE id=?")
    .get(manifest.receiptId);
  assert.equal(row.failure_code, expected);
  assert.notEqual(row.state, "passed");
  assert(!JSON.stringify(row).includes("PRIVATE-"));
  assert(!logs.join("").includes("PRIVATE-"));
  const operations = calls.length;
  assert.equal(
    (await alignTurnstile({ root, env, execute, fetcher, log: () => {} }))
      .replay,
    true,
  );
  assert.equal(
    calls.length,
    operations + 1,
    "Replay must only attempt the idempotent claim, never read or rewrite a secret",
  );
  if (["read-denied", "wrong-widget"].includes(mode))
    assert(!calls.some((c) => c.opts.method === "PUT"));
}
console.log(
  "PASS native main/one-release guards, official fixed account/widget/worker, domain checks, existing-secret-only alignment, restricted-permission outcomes, durable replay prevention and no secret/provider detail in receipts or logs. Synthetic APIs only.",
);

bootstrapFixture.cleanup();
