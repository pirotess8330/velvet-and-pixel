// Isolated synthetic owner session; no live requests or email.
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
  origin = "http://127.0.0.1:4182";
f.env.PUBLIC_ORIGIN = origin;
f.env.STUDIO_ENABLED = "false";
f.env.PORTAL_ENABLED = "false";
delete f.env.STUDIO_PRIVATE_ASSETS;
delete f.env.PORTAL_RATE_SALT;
f.sqlite.exec(
  "DELETE FROM studio_portal_questionnaires; DELETE FROM studio_portal_memberships; DELETE FROM studio_projects; DELETE FROM studio_businesses; DELETE FROM studio_customers;",
);
const output =
  process.env.OWNER_PREPARATION_REVIEW_DIR ||
  "/workspace/artifacts/owner-preparation-review";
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
        : await handleStudio(request, f.env, {
            fetcher: owner.fetcher,
          });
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
    res.end("Fixture error");
  }
});
await new Promise((r) => server.listen(4182, "127.0.0.1", r));
const browser = await chromium.launch({
  headless: true,
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const evidence = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") failures.push(msg.text());
  });
  await page.goto(origin + "/admin/marketing/studio/portal");
  await page.locator("#desk").waitFor({ state: "visible" });
  assert.match(
    await page.locator("#project-summary").textContent(),
    /No project selected/,
  );
  assert.equal(await page.locator("#record-setup").getAttribute("open"), "");
  assert.equal(await page.locator("#customer-access").isVisible(), false);
  assert.equal(
    await page.locator('[data-owner-view="proposal"]').isDisabled(),
    true,
  );
  await page
    .locator('#create-customer [name="name"]')
    .fill("Synthetic browser customer");
  await page
    .locator('#create-customer [name="email"]')
    .fill("browser@example.invalid");
  await page
    .locator('#create-customer [name="businessName"]')
    .fill("Synthetic studio");
  await page.locator("#create-customer button").click();
  await page
    .getByText("Customer recorded privately. No invitation sent.", {
      exact: true,
    })
    .waitFor();
  await page
    .locator('#create-project [name="businessName"]')
    .fill("Synthetic studio");
  await page
    .locator('#create-project [name="title"]')
    .fill("Synthetic portfolio website");
  await page.locator("#create-project button").click();
  await page
    .getByText(
      "Private project created. Open Proposal to prepare its scope and pricing.",
      { exact: true },
    )
    .waitFor();
  assert.equal(
    await page.locator("#next-title").textContent(),
    "Prepare the proposal",
  );
  await page.locator("#next-action").click();
  assert.match(
    await page.locator("#proposal-request-help").textContent(),
    /inquiry you received by email/,
  );
  await page.locator('[data-proposal-step="1"]').click();
  await page
    .locator('#proposal-form [name="summary"]')
    .fill("A synthetic portfolio based on the email inquiry.");
  await page
    .locator('#proposal-form [name="deliverables"]')
    .fill("Gallery, about and inquiry pages.");
  await page.getByText("Private notes for you", { exact: true }).click();
  await page
    .locator('#proposal-form [name="internalNotes"]')
    .fill("OWNER-PRIVATE-BROWSER-NOTE");
  await page.locator('#proposal-form button[type="submit"]').click();
  await page
    .locator("#proposal-status")
    .filter({ hasText: /Saved privately/ })
    .waitFor();
  await page.reload();
  await page.locator("#desk").waitFor({ state: "visible" });
  await page.locator('[data-owner-view="proposal"]').click();
  await page.locator('[data-proposal-step="1"]').click();
  assert.equal(
    await page.locator('#proposal-form [name="summary"]').inputValue(),
    "A synthetic portfolio based on the email inquiry.",
  );
  await page.locator('[data-proposal-step="3"]').click();
  const popupPromise = page.waitForEvent("popup");
  await page.locator("#proposal-preview").click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  assert.ok(
    !(await popup.locator("body").textContent()).includes(
      "OWNER-PRIVATE-BROWSER-NOTE",
    ),
  );
  assert.match(
    await popup.locator("body").textContent(),
    /synthetic portfolio based on the email inquiry/,
  );
  await popup.close();
  await page.locator('[data-proposal-step="4"]').click();
  assert.equal(await page.locator("#proposal-share").isDisabled(), true);
  assert.match(
    await page.locator("#proposal-share-notice").textContent(),
    /not active/,
  );
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const panel of ["overview", "proposal", "checks"]) {
      await page.locator('[data-owner-view="' + panel + '"]').click();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        width + " " + panel + " overflow",
      );
      if (panel === "overview")
        assert.equal(
          await page
            .locator(".brand")
            .evaluate((img) => img.complete && img.naturalWidth > 0),
          true,
        );
      await page.screenshot({
        path: output + "/" + panel + "-" + width + ".png",
        fullPage: true,
      });
    }
    evidence.push({
      width,
      panels: ["overview", "proposal", "checks"],
      overflow: false,
    });
  }
  assert.equal(
    f.sqlite.prepare("SELECT count(*) n FROM studio_portal_tokens").get().n,
    0,
  );
  assert.equal(
    f.sqlite.prepare("SELECT count(*) n FROM studio_outbox").get().n,
    0,
  );
  assert.deepEqual(failures, []);
  await writeFile(
    output + "/results.json",
    JSON.stringify(
      {
        evidence,
        failures,
        syntheticOnly: true,
        publicIntake: false,
        portal: false,
      },
      null,
      2,
    ),
  );
  console.log(
    "PASS owner preparation browser: empty workspace → customer/project → saved draft reload → safe preview; disabled sharing; 360/390/768/1440px, no overflow or script/CSP errors.",
  );
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
  f.sqlite.close();
}
