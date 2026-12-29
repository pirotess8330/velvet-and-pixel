import { catalog, upgradeAvailability } from "../lib/pricing.mjs";
// Full owner workflow against isolated SQLite and signed synthetic Access only.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { handleStudio } from "../worker.mjs";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    "/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs"
);
const f = fixture(),
  owner = await ownerFixture(f.env),
  origin = "http://127.0.0.1:4183";
f.env.PUBLIC_ORIGIN = origin;
f.env.STUDIO_ENABLED = "false";
f.env.PORTAL_ENABLED = "false";
delete f.env.STUDIO_PRIVATE_ASSETS;
delete f.env.PORTAL_RATE_SALT;
f.sqlite
  .prepare(
    "UPDATE studio_projects SET updated_at='2099-01-01' WHERE id='alice'",
  )
  .run();
const output =
  process.env.INQUIRY_HANDOFF_REVIEW_DIR ||
  "/workspace/artifacts/inquiry-handoff-review";
await mkdir(output, { recursive: true });
const failures = [];
const server = createServer(async (req, res) => {
  try {
    const headers = new Headers(req.headers);
    headers.set("Cf-Access-Jwt-Assertion", owner.jwt);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bytes = Buffer.concat(chunks);
    const request = new Request(new URL(req.url, origin), {
      method: req.method,
      headers,
      body: bytes.length ? bytes : undefined,
    });
    let response =
      req.url === "/favicon.ico"
        ? new Response(null, { status: 204 })
        : await handleStudio(request, f.env, { fetcher: owner.fetcher });
    if (
      !response &&
      req.url === "/email-media/global/velvet-and-pixel-wordmark.png"
    )
      response = new Response(await readFile("public" + req.url), {
        headers: { "Content-Type": "image/png" },
      });
    response ||= new Response("Not found", { status: 404 });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    failures.push(e.message);
    res.writeHead(500);
    res.end("Isolated fixture error");
  }
});
await new Promise((r) => server.listen(4183, "127.0.0.1", r));
const browser = await chromium.launch({
  headless: true,
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const evidence = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => failures.push(e.message));
  await page.goto(origin + "/admin/marketing/studio/");
  await page.locator("#record-email-fields").waitFor({ state: "attached" });
  await page.waitForFunction(
    () => !document.getElementById("record-email-fields").disabled,
  );
  await page.locator("#record-email summary").click();
  const description =
    'A synthetic emailed portfolio request. <img src=x onerror="globalThis.__xss=true">';
  await page
    .locator('#record-email-form [name="name"]')
    .fill("Synthetic received lead");
  await page
    .locator('#record-email-form [name="email"]')
    .fill("received@example.invalid");
  await page
    .locator('#record-email-form [name="businessName"]')
    .fill("Synthetic received business");
  await page
    .locator('#record-email-form [name="description"]')
    .fill(description);
  let lost = false;
  await page.route("**/api/email-inquiries", async (route) => {
    const response = await route.fetch();
    assert.equal(response.status(), 201);
    lost = true;
    await route.abort("failed");
  });
  await page.locator('#record-email-form [type="submit"]').click();
  await page.locator("#status").filter({ hasText: /fetch/i }).waitFor();
  assert.equal(lost, true);
  assert.equal(
    await page.locator('#record-email-form [name="description"]').inputValue(),
    description,
  );
  assert.equal(
    f.sqlite.prepare("SELECT count(*) n FROM studio_inquiries").get().n,
    1,
  );
  await page.unroute("**/api/email-inquiries");
  await page.locator('#record-email-form [type="submit"]').click();
  await page.locator("#inquiry-project-form").waitFor({ state: "visible" });
  assert.equal(
    f.sqlite.prepare("SELECT count(*) n FROM studio_inquiries").get().n,
    1,
  );
  assert.match(
    await page.locator("#list").textContent(),
    /Recorded from email/,
  );
  assert.equal(await page.locator("#detail img").count(), 0);
  assert.equal(await page.evaluate(() => globalThis.__xss), undefined);
  const inquiryId = page.url().split("#")[1];
  await page
    .locator('#inquiry-project-form [name="title"]')
    .fill("Synthetic linked proposal project");
  await page.locator("#inquiry-project-form button").click();
  await page.waitForURL(/portal\?project=.*view=proposal/);
  await page.locator("#desk").waitFor({ state: "visible" });
  const projectId = new URL(page.url()).searchParams.get("project");
  assert.equal(
    await page.locator("#proposal-profession").inputValue(),
    "independent-businesses",
  );
  assert.equal(await page.locator("#project").inputValue(), projectId);
  assert.equal(
    await page.locator('[data-owner-panel="proposal"]').isVisible(),
    true,
  );
  assert.match(
    await page.locator("#proposal-request-help").textContent(),
    /original inquiry linked/,
  );
  await page
    .locator("#proposal-desk details > summary")
    .filter({ hasText: "Read the original inquiry" })
    .click();
  assert.match(
    await page.locator("#proposal-request").textContent(),
    /synthetic emailed portfolio/,
  );
  assert.equal(await page.locator("#proposal-request img").count(), 0);
  await page.locator("#proposal-use-request").click();
  assert.equal(
    await page.locator('#proposal-form [name="summary"]').inputValue(),
    description,
  );
  await page
    .locator('#proposal-form [name="deliverables"]')
    .fill("Portfolio gallery and contact pages.");
  await page.getByText("Private notes for you", { exact: true }).click();
  await page
    .locator('#proposal-form [name="internalNotes"]')
    .fill("PRIVATE-HANDOFF-NOTE");
  await page.locator('#proposal-form [type="submit"]').click();
  await page
    .locator("#proposal-status")
    .filter({ hasText: /Saved privately/ })
    .waitFor();
  await page.reload();
  await page.locator("#desk").waitFor({ state: "visible" });
  assert.equal(await page.locator("#project").inputValue(), projectId);
  await page.locator('[data-proposal-step="1"]').click();
  assert.equal(
    await page.locator('#proposal-form [name="summary"]').inputValue(),
    description,
  );
  // Reproduce the owner's screenshot selection and verify every charge.
  await page.locator('[data-proposal-step="2"]').click();
  await page.locator("#proposal-package").selectOption("essential-website");
  await page
    .locator("#proposal-upgrades")
    .locator("..")
    .locator("summary")
    .click();
  for (const [id, quantity] of Object.entries({
    "gallery-images": 3,
    map: 1,
    booking: 1,
  }))
    await page
      .locator('[data-proposal-upgrade="' + id + '"]')
      .fill(String(quantity));
  assert.equal(
    await page.locator('[data-proposal-upgrade="authentication"]').isDisabled(),
    true,
  );
  assert.match(
    await page
      .locator('[data-proposal-upgrade="authentication"]')
      .locator("..")
      .innerText(),
    /Not available/,
  );
  await page
    .locator("#proposal-recurring")
    .locator("..")
    .locator("summary")
    .click();
  await page
    .locator('[data-proposal-recurring][value="website-maintenance"]')
    .check();
  await page.locator('#proposal-form [type="submit"]').click();
  await page.waitForFunction(
    () =>
      document.getElementById("proposal-pricing").dataset.state === "current",
  );
  let pricing = await page.locator("#proposal-pricing").innerText();
  for (const text of [
    "base price: $300.00",
    "3 × $50.00 = $150.00",
    "1 × $25.00 = $25.00",
    "1 × $50.00 = $50.00",
    "One-time total: $525.00",
    "Monthly total: $50.00/month",
  ])
    assert.ok(pricing.includes(text), pricing);
  // An invalid retained selection must replace the old total with an error.
  await page
    .locator('[data-proposal-upgrade="authentication"]')
    .evaluate((e) => {
      e.disabled = false;
      e.value = "1";
      e.dispatchEvent(new Event("input", { bubbles: true }));
    });
  assert.equal(
    await page.locator("#proposal-pricing").getAttribute("data-state"),
    "pending",
  );
  assert.ok(
    !(await page.locator("#proposal-pricing").innerText()).includes("$525"),
  );
  await page.waitForFunction(
    () => document.getElementById("proposal-pricing").dataset.state === "error",
  );
  assert.match(
    await page.locator("#proposal-pricing").innerText(),
    /Authentication and accounts is not compatible/,
  );
  await page
    .locator('[data-proposal-upgrade="authentication"]')
    .locator("..")
    .getByRole("button", { name: "Remove unavailable selection" })
    .click();
  await page.waitForFunction(
    () =>
      document.getElementById("proposal-pricing").dataset.state === "current",
  );
  assert.match(
    await page.locator("#proposal-pricing").innerText(),
    /Monthly total: \$50.00/,
  );
  // Do not paint an older completed save over newer selections.
  await page.evaluate(() => {
    globalThis.__pricingDisplays = [];
    new MutationObserver(() => {
      const box = document.getElementById("proposal-pricing");
      if (box.dataset.state === "current")
        globalThis.__pricingDisplays.push(box.textContent);
    }).observe(document.getElementById("proposal-pricing"), {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
  });
  let releaseSave;
  const gate = new Promise((resolve) => (releaseSave = resolve));
  let intercepted = false;
  await page.route("**/proposal-save", async (route) => {
    const response = await route.fetch();
    if (!intercepted) {
      intercepted = true;
      await gate;
    }
    await route.fulfill({ response });
  });
  await page.locator('[data-proposal-upgrade="gallery-images"]').fill("4");
  await page.waitForFunction(() =>
    document.getElementById("proposal-status").textContent.includes("Saving"),
  );
  await page.locator('[data-proposal-upgrade="gallery-images"]').fill("5");
  releaseSave();
  await page.waitForFunction(
    () =>
      document.getElementById("proposal-pricing").dataset.state === "current" &&
      document
        .getElementById("proposal-pricing")
        .textContent.includes("One-time total: $625.00"),
  );
  assert.equal(
    await page.evaluate(() =>
      globalThis.__pricingDisplays.some((text) =>
        text.includes("One-time total: $575.00"),
      ),
    ),
    false,
    "older saved selection must never be presented as current",
  );
  await page.unroute("**/proposal-save");
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: output + "/pricing-" + width + ".png",
      fullPage: true,
    });
  }
  // Every package enables only catalog-compatible, separately chargeable options.
  await page
    .locator("#proposal-package")
    .selectOption("professional-portfolio");
  assert.equal(
    await page.locator('[data-proposal-upgrade="gallery-images"]').inputValue(),
    "5",
    "compatible quantities survive package changes",
  );
  await page.locator("#proposal-package").selectOption("interactive-web-tool");
  assert.equal(
    await page.locator('[data-proposal-upgrade="gallery-images"]').inputValue(),
    "0",
  );
  assert.equal(
    await page
      .locator('[data-proposal-recurring][value="website-maintenance"]')
      .isChecked(),
    true,
  );
  assert.equal(
    await page.locator("#proposal-package-notice").isVisible(),
    true,
  );
  assert.match(
    await page.locator("#proposal-package-notice").innerText(),
    /gallery images/,
  );
  await page.locator('[data-proposal-upgrade="authentication"]').fill("1");
  await page
    .locator('[data-proposal-recurring][value="app-maintenance"]')
    .check();
  await page.locator("#proposal-package").selectOption("connected-application");
  assert.equal(
    await page.locator('[data-proposal-upgrade="authentication"]').inputValue(),
    "0",
  );
  assert.equal(
    await page.locator('[data-proposal-upgrade="authentication"]').isDisabled(),
    true,
  );
  assert.equal(
    await page
      .locator('[data-proposal-recurring][value="website-maintenance"]')
      .isChecked(),
    false,
  );
  assert.match(
    await page.locator("#proposal-package-notice").innerText(),
    /Website Care/,
  );

  assert.equal(
    await page
      .locator('[data-proposal-recurring][value="app-maintenance"]')
      .isChecked(),
    true,
  );
  for (const pkg of catalog.packages) {
    await page.locator("#proposal-package").selectOption(pkg.id);
    const states = await page.evaluate(() => ({
      upgrades: [...document.querySelectorAll("[data-proposal-upgrade]")].map(
        (e) => ({ id: e.dataset.proposalUpgrade, disabled: e.disabled }),
      ),
      recurring: [
        ...document.querySelectorAll("[data-proposal-recurring]"),
      ].map((e) => ({ id: e.value, disabled: e.disabled })),
    }));
    for (const option of states.upgrades) {
      const state = upgradeAvailability(pkg.id, option.id).state;
      assert.equal(
        option.disabled,
        state === "included" || state === "incompatible",
        pkg.id + "/" + option.id,
      );
    }
    for (const option of states.recurring)
      assert.equal(
        option.disabled,
        !catalog.recurring
          .find((x) => x.id === option.id)
          .kinds.includes(pkg.kind),
        pkg.id + "/" + option.id,
      );
  }
  await page.locator("#proposal-package").selectOption("essential-website");
  await page.locator('#proposal-form [type="submit"]').click();
  await page.waitForFunction(
    () =>
      document.getElementById("proposal-pricing").dataset.state === "current",
  );
  await page.locator('[data-proposal-step="3"]').click();
  const popupPromise = page.waitForEvent("popup");
  await page.locator("#proposal-preview").click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  const printed = await popup.locator("body").textContent();
  assert.ok(printed.includes(description));
  assert.ok(!printed.includes("PRIVATE-HANDOFF-NOTE"));
  assert.equal(await popup.locator('img[src="x"]').count(), 0);
  await popup.close();
  await page.locator('[data-proposal-step="4"]').click();
  assert.equal(await page.locator("#proposal-share").isDisabled(), true);
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator('[data-owner-view="overview"]').click();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: output + "/project-" + width + ".png",
      fullPage: true,
    });
    await page.locator("#source-inquiry a").click();
    await page
      .locator("#detail")
      .getByRole("link", { name: "Open linked project and proposal" })
      .waitFor();
    assert.equal(new URL(page.url()).hash, "#" + inquiryId);
    assert.equal(await page.locator("#inquiry-project-form").count(), 0);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: output + "/inquiry-" + width + ".png",
      fullPage: true,
    });
    await page
      .getByRole("link", { name: "Open linked project and proposal" })
      .click();
    await page.locator("#desk").waitFor({ state: "visible" });
    assert.equal(await page.locator("#project").inputValue(), projectId);
    evidence.push({
      width,
      inquiry: true,
      linkedProject: true,
      overflow: false,
    });
  }
  assert.equal(
    f.sqlite.prepare("SELECT count(*) n FROM studio_inquiry_projects").get().n,
    1,
  );
  for (const table of [
    "studio_outbox",
    "studio_portal_tokens",
    "studio_proposal_versions",
  ])
    assert.equal(
      f.sqlite.prepare("SELECT count(*) n FROM " + table).get().n,
      0,
    );
  assert.deepEqual(failures, []);
  await writeFile(
    output + "/results.json",
    JSON.stringify(
      {
        evidence,
        failures,
        lostResponseReplay: true,
        syntheticOnly: true,
        noEmails: true,
      },
      null,
      2,
    ),
  );
  console.log(
    "PASS browser: emailed inquiry recording with lost-response replay → one linked project → exact project deep link → original brief copy → persisted proposal/safe preview; owner back-links, no XSS, disabled sharing, 360/390/768/1440px without overflow.",
  );
} finally {
  await browser.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  f.sqlite.close();
}
