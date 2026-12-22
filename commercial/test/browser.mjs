import assert from "node:assert/strict";
import { adminHtml, adminScript } from "../admin-ui.mjs";
import { catalog } from "../lib/pricing.mjs";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const base = process.env.STUDIO_PREVIEW_URL || "http://127.0.0.1:4173";
const out =
  process.env.STUDIO_REVIEW_DIR ||
  "/workspace/artifacts/commercial-studio-review";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});
const errors = [],
  checks = [];
const page = await browser.newPage();
page.on("pageerror", (e) => errors.push(e.message));
const routes = [
  "/",
  "/development-services/",
  "/development-services/hosting-maintenance/",
  "/development-services/search-visibility/",
  "/spokane-local-creative-program/",
  "/own-your-website/",
  "/services-for/visual-artists/",
  "/services-for/tattoo-professionals/",
  "/start-a-project/",
  "/portfolio/",
  "/about/",
  "/development-support/",
  "/apps/",
  "/support/",
];
for (const width of [360, 390, 768, 1024, 1440]) {
  await page.setViewportSize({ width, height: 900 });
  for (const route of routes) {
    const response = await page.goto(base + route);
    assert.equal(response.status(), 200, route);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images).filter(image=>image.getBoundingClientRect().top < innerHeight).map(image=>image.decode().catch(()=>{})));
      await Promise.all(document.getAnimations().filter(animation=>animation.effect?.getTiming().iterations !== Infinity).map(animation=>animation.finished.catch(()=>{})));
    });
    assert.equal(await page.locator("h1").count(), 1, route);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      width + " overflow " + route,
    );
    checks.push({ width, route, overflow: false });
  }
  if ([390, 1440].includes(width)) {
    for (const [route, name] of [
      ["/", "home"],
      ["/development-services/", "services"],
      ["/spokane-local-creative-program/", "local"],
      ["/own-your-website/", "ownership"],
      ["/start-a-project/", "inquiry"],
      ["/portfolio/", "portfolio"],
    ]) {
      await page.goto(base + route);
      await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images).filter(image=>image.getBoundingClientRect().top < innerHeight).map(image=>image.decode().catch(()=>{})));
      await Promise.all(document.getAnimations().filter(animation=>animation.effect?.getTiming().iterations !== Infinity).map(animation=>animation.finished.catch(()=>{})));
    });
      await page.screenshot({
        path: out + "/" + name + "-" + width + ".png",
        fullPage: route !== "/" && route !== "/portfolio/",
        animations: "disabled",
      });
    }
  }
}
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + "/");
const menu = page.getByRole("button", { name: /Menu/ });
await menu.click();
assert.equal(await menu.getAttribute("aria-expanded"), "true");
await page.screenshot({ path: out + "/mobile-menu-open.png" });
await page.keyboard.press("Escape");
assert.equal(await menu.getAttribute("aria-expanded"), "false");
assert(await menu.evaluate((e) => document.activeElement === e));
await menu.click();
await page
  .locator("#studio-nav")
  .getByRole("link", { name: "Development Services", exact: true })
  .click();
await page.waitForURL("**/development-services/");
assert.equal(await menu.getAttribute("aria-expanded"), "false");
await page
  .locator("[data-tool=estimate] [name=professionId]")
  .selectOption("visual-artists");
await page.locator("[name=localRequested]").check();
await page
  .getByRole("button", { name: "Calculate preliminary estimate" })
  .click();
await page
  .locator("[data-result=estimate]")
  .getByText("Selected one-time estimate: $250", { exact: true })
  .waitFor();
await page.locator("[name=packageId]").selectOption("business-website");
assert(await page.locator("[name=upgrade][value=analytics]").isDisabled());
await page.locator("[name=hosting]").selectOption("managed-domain-hosting");
await page
  .getByRole("button", { name: "Calculate preliminary estimate" })
  .click();
assert(
  (await page.locator("[data-result=estimate]").innerText()).includes(
    "$15/month",
  ),
);
await page.locator("[data-transfer]").click();
await page.waitForURL("**/start-a-project/");
assert.equal(
  await page.locator("[name=serviceId]").inputValue(),
  "business-website",
);
assert.equal(
  await page.locator("[name=professionId]").inputValue(),
  "visual-artists",
);
await page
  .getByText("Online inquiries are not active on this version.", {
    exact: false,
  })
  .waitFor();
assert(
  await page
    .getByRole("button", { name: "Submit project inquiry" })
    .isDisabled(),
);
await page.goto(base + "/own-your-website/");
await page.getByRole("button", { name: "Compare total costs" }).click();
assert(
  (await page.locator("[data-result=ownership]").innerText()).includes(
    "Year 3:",
  ),
);
await page.goto(base + "/development-services/");
await page.locator("[name=goal]").selectOption("mobile");
await page
  .getByRole("button", { name: "Find a sensible starting scope" })
  .click();
assert(
  (await page.locator("[data-result=recommend]").innerText()).includes(
    "Interactive web tool",
  ),
);
await page.emulateMedia({ reducedMotion: "reduce" });
assert.equal(
  await page.evaluate(
    () => getComputedStyle(document.documentElement).scrollBehavior,
  ),
  "auto",
);
// UI uses synthetic intercepted records; Worker authentication/persistence is tested separately.
const fixtureId = "00000000-0000-4000-8000-000000000001";
let noteBody = "";
await page.route("**/admin/marketing/studio/**", async (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path.endsWith("/app.js"))
    return route.fulfill({ contentType: "text/javascript", body: adminScript });
  if (path.endsWith("/studio/"))
    return route.fulfill({ contentType: "text/html", body: adminHtml });
  if (path.endsWith("/api/inquiries"))
    return route.fulfill({
      json: {
        inquiries: [
          {
            id: fixtureId,
            name: "Synthetic review record",
            business_name: "Test studio",
            email: "test@example.invalid",
            status: "new",
            created_at: "2026-12-19",
            notification_state: "pending",
          },
        ],
      },
    });
  if (path.endsWith("/notes")) {
    noteBody = route.request().postDataJSON().body;
    return route.fulfill({ json: { saved: true } });
  }
  if (path.endsWith("/" + fixtureId))
    return route.fulfill({
      json: {
        inquiry: {
          id: fixtureId,
          status: "new",
          payload: {
            name: "<img src=x onerror=alert(1)>",
            description: "Synthetic record, not a real customer",
            serviceId: "essential-website",
            professionId: "visual-artists",
            localRequested: false,
          },
        },
        notes: noteBody
          ? [
              {
                created_at: "2026-12-19",
                author: "test@example.invalid",
                body: noteBody,
              },
            ]
          : [],
        quotes: [],
      },
    });
  if (path.endsWith("/api/catalog"))
    return route.fulfill({ json: { catalog, enabled: false } });
  if (path.endsWith("/api/customers"))
    return route.fulfill({ json: { customers: [] } });
  return route.fulfill({
    status: 404,
    json: { error: "Unknown test fixture request" },
  });
});
await page.goto(base + "/admin/marketing/studio/#" + fixtureId);
await page
  .getByText("name: <img src=x onerror=alert(1)>", { exact: true })
  .waitFor();
assert.equal(await page.locator("#detail img").count(), 0);
await page
  .getByLabel("New internal note")
  .fill("Private synthetic note <b>literal</b>");
await page.getByRole("button", { name: "Save private note" }).click();
await page
  .getByText(
    "2026-12-19 · test@example.invalid: Private synthetic note <b>literal</b>",
    { exact: true },
  )
  .waitFor();
assert.equal(await page.locator("#detail b").count(), 0);
await page.setViewportSize({ width: 1440, height: 1000 });
await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
await page.screenshot({
  path: out + "/admin-synthetic-desktop.png",
  fullPage: true,
});
await page
  .getByRole("button", { name: "Pricing catalogue", exact: true })
  .click();
await page
  .getByLabel("Price-only catalogue proposal JSON (use a new revision)")
  .waitFor();
assert.deepEqual(errors, []);
await writeFile(
  out + "/browser-results.json",
  JSON.stringify(
    {
      passed: true,
      checks,
      errors,
      interactions: [
        "mobile menu destinations and Escape/focus",
        "local estimate and included upgrades",
        "recurring hosting total",
        "estimator inquiry transfer",
        "inactive submission gate",
        "ownership calculator",
        "web-first recommendation",
        "reduced motion",
      ],
    },
    null,
    2,
  ),
);
await browser.close();
console.log(
  "PASS " +
    checks.length +
    " route/viewport checks and interactive menu, pricing, handoff, inquiry gate, comparison, wizard and reduced-motion checks. Screenshots: " +
    out,
);
