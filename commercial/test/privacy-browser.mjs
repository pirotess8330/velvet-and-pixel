import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const base = process.env.STUDIO_PREVIEW_URL || "http://127.0.0.1:4173",
  out = process.env.STUDIO_REVIEW_DIR || "/workspace/artifacts/privacy-review";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const errors = [],
  requests = [],
  checks = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => requests.push({ url: r.url(), method: r.method() }));
for (const width of [360, 390, 768, 1024, 1440]) {
  await page.setViewportSize({ width, height: 900 });
  for (const route of [
    "/privacy/",
    "/terms/",
    "/spokane-local-creative-program/terms/",
    "/start-a-project/",
    "/development-services/",
    "/spokane-creative-network/",
  ]) {
    assert.equal((await page.goto(base + route)).status(), 200);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator("h1").count(), 1);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      route + " overflow " + width,
    );
    for (const section of ["Explore", "Community", "Support", "Legal"])
      assert.equal(
        await page
          .locator("footer")
          .getByRole("navigation", {
            name: section + " footer links",
            exact: true,
          })
          .count(),
        1,
      );
    checks.push({ route, width });
  }
  if ([390, 1440].includes(width)) {
    await page.goto(base + "/privacy/");
    await page
      .locator("footer")
      .screenshot({ path: out + "/footer-" + width + ".png" });
    await page
      .locator("#website-privacy")
      .screenshot({ path: out + "/policy-status-" + width + ".png" });
  }
}
await page.goto(base + "/spokane-local-creative-program/terms/");
assert.equal(
  await page.locator("meta[name=robots]").getAttribute("content"),
  "noindex",
);
assert.equal(
  await page.locator("[data-policy-status]").getAttribute("data-policy-status"),
  "awaiting-approval",
);
requests.length = 0;
await page.goto(base + "/development-services/");
await page
  .getByRole("button", { name: "Calculate preliminary estimate" })
  .click();
await page
  .getByRole("button", { name: "Find a sensible starting scope" })
  .click();
assert.equal(
  await page.evaluate(() => sessionStorage.getItem("vp-project-selection")),
  null,
);
assert.equal(await page.evaluate(() => localStorage.length), 0);
await page.goto(base + "/own-your-website/");
await page.getByRole("button", { name: "Compare total costs" }).click();
assert.equal(
  requests.filter(
    (r) =>
      r.method !== "GET" ||
      new URL(r.url).origin !== new URL(base).origin ||
      r.url.includes("/api/studio/"),
  ).length,
  0,
  "ordinary calculators must not create records or contact external services",
);
await page.goto(base + "/development-services/");
await page
  .getByRole("button", { name: "Clear calculator selections", exact: true })
  .click();
await page.locator("[data-transfer]").click();
await page.waitForURL("**/start-a-project/");
assert.equal(await page.locator("[name=selectionConsent]").isChecked(), false);
assert.equal(
  await page.evaluate(() => sessionStorage.getItem("vp-project-selection")),
  null,
);
assert.equal(
  await page.locator('script[src*="challenges.cloudflare.com"]').count(),
  0,
);
await page
  .getByRole("button", { name: "Discard calculator selections" })
  .click();
assert(await page.locator("#selection-controls").isHidden());
// Synthetic approved config/SDK/POST responses test the UI only. No provider or real inquiry is contacted.
await page.route("**/api/studio/config", (route) =>
  route.fulfill({
    json: {
      enabled: true,
      siteKey: "synthetic-site-key",
      privacyVersion: "synthetic-test-v1",
    },
  }),
);
let challengeLoads = 0;
await page.route(
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
  (route) => {
    challengeLoads++;
    return route.fulfill({
      contentType: "text/javascript",
      body: 'window.turnstile={render:function(el,options){options.callback("synthetic-token");return "synthetic-widget";},reset:function(){}};',
    });
  },
);
const submitted = [];
await page.route("**/api/studio/inquiries", async (route) => {
  submitted.push(route.request().postDataJSON());
  await route.fulfill({
    status: 201,
    json: { accepted: true, reference: "11111111-1111-4111-8111-111111111111" },
  });
});
async function fill() {
  await page.locator("[name=name]").fill("Synthetic privacy test");
  await page.locator("[name=email]").fill("test@example.invalid");
  await page.locator("[name=location]").fill("Spokane, WA");
  await page
    .locator("#project-inquiry [name=description]")
    .fill("Synthetic inquiry description for UI verification only.");
  await page.locator("[name=dataConsent]").check();
}
for (const attach of [false, true]) {
  await page.goto(base + "/development-services/");
  await page.locator("[data-transfer]").click();
  await page.waitForURL("**/start-a-project/");
  await page
    .getByRole("button", { name: "Enable secure online submission" })
    .waitFor({ state: "visible" });
  const before = challengeLoads;
  await fill();
  assert.equal(challengeLoads, before);
  assert.equal(
    await page.locator("[name=selectionConsent]").isChecked(),
    false,
  );
  if (attach) await page.locator("[name=selectionConsent]").check();
  await page
    .getByRole("button", { name: "Enable secure online submission" })
    .click();
  await page
    .getByRole("button", { name: "Submit project inquiry", exact: true })
    .click();
  await page
    .getByRole("status")
    .getByText("Your inquiry has been stored.", { exact: false })
    .waitFor();
  assert.equal(challengeLoads, before + 1);
  const body = submitted.at(-1);
  assert.equal(body.selectionConsent, attach);
  assert.equal("selection" in body, attach);
  assert.equal(body.privacyVersion, "synthetic-test-v1");
  assert.equal(await page.locator("[name=email]").inputValue(), "");
}
assert.deepEqual(errors, []);
await writeFile(
  out + "/browser-results.json",
  JSON.stringify(
    {
      passed: true,
      routeViewportChecks: checks,
      errors,
      ordinaryCalculatorEgress:
        "first-party GET assets only; no records, analytics, API writes or browser identity storage",
      syntheticInquiryCases: submitted.map((v) => ({
        selectionConsent: v.selectionConsent,
        selectionIncluded: "selection" in v,
        privacyVersion: v.privacyVersion,
      })),
      challengeLoads,
    },
    null,
    2,
  ),
);
await browser.close();
console.log(
  "PASS " +
    checks.length +
    " responsive/footer/legal checks, calculator network/storage minimization, one-time transfer/discard, explicit selection attachment, deliberate spam-SDK loading and versioned privacy acknowledgment. All active-inquiry/provider cases are synthetic.",
);
