import assert from "node:assert/strict";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    "/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs"
);
const config = process.argv.includes("--hosted")
  ? JSON.parse(readFileSync(0, "utf8"))
  : { origin: process.env.REVIEW_URL || "http://127.0.0.1:4174" };
const { origin, token } = config,
  out =
    process.env.REVIEW_OUTPUT || "/workspace/artifacts/parent-program-review";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
async function authorize(context) {
  if (token)
    await context.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin
        ? route.continue({
            headers: {
              ...route.request().headers(),
              "OAI-Sites-Authorization": "Bearer " + token,
            },
          })
        : route.continue(),
    );
}
async function choose(page, form, name, value) {
  const text = await form
    .locator('select[name="' + name + '"] option[value="' + value + '"]')
    .textContent();
  await form.locator('button[data-select-for="' + name + '"]').click();
  await page.getByRole("option", { name: text, exact: true }).click();
}
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  await authorize(context);
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(origin + "/spokane-local-business-program/");
  assert.equal(await page.locator("header.commercial-head a").count(), 0);
  assert.ok(
    !(await page.locator("body").innerText()).includes("Two ways to explore"),
  );
  assert.equal(
    await page
      .getByRole("link", { name: "Creative work →", exact: true })
      .count(),
    1,
  );
  await page.evaluate(() =>
    sessionStorage.setItem(
      "vp-project-selection",
      JSON.stringify({
        version: 1,
        savedAt: Date.now(),
        selection: {
          packageId: "essential-website",
          professionId: "visual-artists",
          localRequested: true,
          upgrades: [],
          recurringIds: [],
        },
      }),
    ),
  );
  await page.goto(origin + "/start-a-project/");
  const form = page.locator("#project-inquiry");
  await form.locator("[data-select-for=serviceId]").waitFor();
  assert.equal(await page.locator("#selection-controls").isVisible(), false);
  assert.equal(await page.locator("#discard-selection").count(), 0);
  assert.ok(!(await page.locator("body").innerText()).includes("Cloudflare"));
  assert.equal(await form.locator("button[type=submit]").isDisabled(), true);
  assert.equal(
    await form.locator("label.checkbox-row input[name=dataConsent]").count(),
    1,
  );
  const trigger = form.locator("[data-select-for=serviceId]");
  await trigger.click();
  await page.locator("dialog[open]").waitFor();
  await page.screenshot({
    path: out + "/" + (token ? "hosted-" : "local-") + "selector-mobile.png",
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  assert.equal(
    await trigger.evaluate((n) => n === document.activeElement),
    true,
  );
  await trigger.press("ArrowDown");
  await page.keyboard.press("End");
  assert.ok(
    (await page.evaluate(() => document.activeElement.textContent)).includes(
      "Complex",
    ),
  );
  await page.keyboard.press("Home");
  await page.keyboard.type("prof");
  await page.keyboard.press("Enter");
  assert.equal(
    await form.locator("select[name=serviceId]").inputValue(),
    "professional-portfolio",
  );
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await page.screenshot({
    path:
      out + "/" + (token ? "hosted-" : "local-") + "inquiry-no-estimate.png",
    fullPage: true,
  });
  await page.goto(origin + "/spokane-local-business-program/");
  const calculator = page.locator("[data-tool=estimate]");
  await choose(page, calculator, "packageId", "business-website");
  await choose(page, calculator, "professionId", "restaurants-cafes");
  await calculator.locator("[name=localRequested]").check();
  await calculator
    .getByRole("button", {
      name: "Calculate preliminary estimate",
      exact: true,
    })
    .click();
  await page
    .locator("[data-result=estimate]")
    .getByText("Selected one-time estimate: $850", { exact: true })
    .waitFor();
  await page.locator("[data-transfer]").click();
  await page.waitForURL("**/start-a-project/?estimate=1");
  await page.locator("#selection-controls").waitFor();
  assert.equal(
    await page.locator("[name=selectionConsent]").isChecked(),
    false,
  );
  assert.equal(
    await page.locator("#project-inquiry select[name=serviceId]").inputValue(),
    "business-website",
  );
  await page.screenshot({
    path:
      out + "/" + (token ? "hosted-" : "local-") + "inquiry-with-estimate.png",
    fullPage: true,
  });
  await page.locator("#project-inquiry [data-select-for=serviceId]").waitFor();
  await choose(
    page,
    page.locator("#project-inquiry"),
    "serviceId",
    "essential-website",
  );
  assert.equal(await page.locator("#selection-controls").isVisible(), false);
  for (const width of [360, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page
      .locator("#project-inquiry [data-select-for=professionId]")
      .click();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.keyboard.press("Escape");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/spokane-local-business-program/");
  await page.locator("[data-clear-calculator]").click();
  assert.equal(
    await page
      .locator("[data-tool=estimate] select[name=packageId]")
      .inputValue(),
    "essential-website",
  );
  assert.ok(
    (
      await page
        .locator("[data-tool=estimate] [data-select-for=packageId]")
        .innerText()
    ).includes("Essential"),
  );
  await page.screenshot({
    path: out + "/" + (token ? "hosted-" : "local-") + "parent-mobile.png",
    fullPage: true,
  });
  const native = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  await authorize(native);
  const fallback = await native.newPage();
  await fallback.goto(origin + "/start-a-project/");
  assert.equal(
    await fallback.locator("select[name=serviceId]").isVisible(),
    true,
  );
  assert.equal(
    await fallback
      .locator(
        '#project-inquiry + aside a[href^="mailto:velvetandpixel@gmail.com"]',
      )
      .count(),
    1,
  );
  await native.close();
  assert.deepEqual(errors, []);
  const report = {
    origin,
    checks: [
      "one program with contextual audience guides",
      "branded selector mouse/keyboard/typeahead/Escape/focus return",
      "stale tab selections ignored on ordinary inquiry",
      "explicit estimate transfer only with unchecked opt-in",
      "grouped consent controls and no discard in inquiry",
      "provider detail removed from main flow",
      "calculator clear resets labels and selections",
      "native no-JS fallback",
      "mobile/tablet/desktop overflow checks",
    ],
    emailsSent: false,
    contactAliasesActivated: false,
    productionChanged: false,
  };
  writeFileSync(
    out + "/" + (token ? "hosted" : "local") + "-verification.json",
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
