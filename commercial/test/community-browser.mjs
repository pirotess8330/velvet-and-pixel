import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const base = process.env.STUDIO_PREVIEW_URL || "http://127.0.0.1:4173",
  out =
    process.env.STUDIO_REVIEW_DIR ||
    "/workspace/artifacts/creative-network-review";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const errors = [],
  checks = [];
page.on("pageerror", (e) => errors.push(e.message));
const routes = [
  ["/spokane-creative-network/", "network"],
  ["/spokane-creative-network/heartbreaker-tattoo/", "business"],
  ["/portfolio/", "portfolio"],
  ["/portfolio/heartbreaker-tattoo/", "project"],
];
for (const width of [360, 390, 768, 1440]) {
  await page.setViewportSize({ width, height: 900 });
  for (const [route, name] of routes) {
    const response = await page.goto(base + route);
    assert.equal(response.status(), 200);
    await page.evaluate(async () => {
      await document.fonts.ready;
      Array.from(document.images).forEach((image) => (image.loading = "eager"));
      await Promise.all(
        Array.from(document.images).map((i) => i.decode().catch(() => {})),
      );
    });
    assert.equal(await page.locator("h1").count(), 1);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      route + " " + width + " overflow",
    );
    assert(
      (await page.locator("link[rel=canonical]").getAttribute("href")) ===
        "https://velvetandpixel.com" + route,
    );
    assert(
      await page.evaluate(() =>
        Array.from(document.images)
          .filter((i) => i.getBoundingClientRect().top < innerHeight)
          .every((i) => i.complete && i.naturalWidth > 0),
      ),
    );
    if ([390, 1440].includes(width))
      await page.screenshot({
        path: out + "/" + name + "-" + width + ".png",
        animations: "disabled",
        fullPage: true,
      });
    checks.push({ route, width, passed: true });
  }
}
await page.goto(base + "/spokane-creative-network/");
assert.equal(await page.locator("[data-network-filters]").count(), 0);
assert.equal(await page.locator("[data-network-business]").count(), 1);
await page
  .getByRole("link", { name: "Meet Heartbreaker Tattoo", exact: true })
  .click();
await page.waitForURL("**/spokane-creative-network/heartbreaker-tattoo/");
assert(
  (await page.locator("main").innerText()).includes("La Rompe Corazones LLC"),
);
await page
  .getByRole("link", { name: "The development project", exact: true })
  .click();
await page.waitForURL("**/portfolio/heartbreaker-tattoo/");
assert(
  (await page.locator("main").innerText()).includes("affiliated business"),
);
const official = page.getByRole("link", {
  name: "Visit the live website",
  exact: true,
});
assert.equal(
  await official.getAttribute("href"),
  "https://www.heartbreakerspokane.com/",
);
await official.focus();
assert(await official.evaluate((e) => document.activeElement === e));
await page.goto(base + "/");
await page
  .getByRole("link", { name: "Explore the Creative Network", exact: true })
  .click();
await page.waitForURL("**/spokane-creative-network/");
assert.deepEqual(errors, []);
await writeFile(
  out + "/browser-results.json",
  JSON.stringify(
    {
      passed: true,
      checks,
      errors,
      checksDescription:
        "Four public destinations at four widths; real image decoding, canonicals, no overflow, no single-entry filters, affiliation, cross-links and keyboard focus.",
    },
    null,
    2,
  ),
);
await browser.close();
console.log(
  "PASS network and portfolio responsive/metadata/media checks, authorized single entry, affiliate disclosure, functional exploration links and keyboard focus.",
);
