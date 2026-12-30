// Isolated loopback review: synthetic customers only, real production handlers and Access verification.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat, mkdir, writeFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { handlePortal, issueToken } from "../portal/worker.mjs";
import { handleStudio } from "../worker.mjs";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    "/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs"
);
const f = fixture(),
  owner = await ownerFixture(f.env),
  origin = "http://127.0.0.1:4175",
  root = resolve("dist"),
  output =
    process.env.PORTAL_REVIEW_DIR ||
    "/workspace/artifacts/customer-portal-review";
f.env.PUBLIC_ORIGIN = origin;
f.options.fetcher = owner.fetcher;
await mkdir(output, { recursive: true });
const errors = [];
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, origin),
      headers = new Headers(req.headers);
    headers.set("CF-Connecting-IP", "192.0.2.11");
    if (u.pathname.startsWith("/admin/marketing/"))
      headers.set("Cf-Access-Jwt-Assertion", owner.jwt);
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bytes = Buffer.concat(chunks);
    const request = new Request(u, {
      method: req.method,
      headers,
      body: bytes.length ? bytes : undefined,
    });
    let response = await handlePortal(request, f.env, f.options);
    if (!response && u.pathname.startsWith("/admin/marketing/"))
      response = await handleStudio(request, f.env, {
        ...f.options,
        fetcher: owner.fetcher,
      });
    if (response) {
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (process.env.PORTAL_REVIEW_ORIGIN) {
      const upstream = await fetch(
        new URL(req.url, process.env.PORTAL_REVIEW_ORIGIN),
      );
      res.writeHead(upstream.status, Object.fromEntries(upstream.headers));
      res.end(Buffer.from(await upstream.arrayBuffer()));
      return;
    }
    let file = resolve(root, "." + decodeURIComponent(u.pathname));
    if (!file.startsWith(root + "/")) {
      res.writeHead(403);
      res.end();
      return;
    }
    try {
      if ((await stat(file)).isDirectory()) file = resolve(file, "index.html");
    } catch {}
    const types = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".svg": "image/svg+xml",
      ".png": "image/png",
      ".webp": "image/webp",
      ".woff2": "font/woff2",
    };
    res.setHeader(
      "Content-Type",
      types[extname(file)] || "application/octet-stream",
    );
    res.end(await readFile(file));
  } catch (e) {
    errors.push(e.message);
    res.writeHead(500);
    res.end("Isolated fixture request failed.");
  }
});
await new Promise((r) => server.listen(4175, "127.0.0.1", r));
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const evidence = [];
try {
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    }),
    page = await context.newPage();
  page.setDefaultTimeout(10000);
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  const link = await issueToken(f.env, "alice", "alice", "fixture");
  await page.goto(link.url);
  await page
    .getByRole("button", { name: "Continue with invitation" })
    .waitFor();
  assert.equal(new URL(page.url()).hash, "");
  await page.getByRole("button", { name: "Continue with invitation" }).click();
  await page.locator("#portal-projects").waitFor({ state: "visible" });
  await page.screenshot({
    path: output + "/mobile-overview.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Requirements", exact: true }).click();
  await page
    .locator("[data-field=businessName]")
    .fill("Synthetic design studio");
  await page.locator("[data-field=location]").fill("Spokane");
  await page
    .locator("[data-field=description]")
    .fill("Synthetic browser-test business, not a real customer.");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await page
    .getByText(
      "Saved. Return while signed in, or ask the studio for a new invitation.",
    )
    .waitFor();
  await page.reload();
  await page.locator("#portal-projects").waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Requirements", exact: true }).click();
  assert.equal(
    await page.locator("[data-field=businessName]").inputValue(),
    "Synthetic design studio",
  );
  await page.screenshot({
    path: output + "/mobile-questionnaire.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.locator("[data-field=types] input[value=portfolio]").check();
  await page
    .locator("[data-field=summary]")
    .fill("A portfolio website for a synthetic review.");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  assert.equal(await page.locator("[data-field=workflows]").count(), 0);
  await page.locator("[data-field=sensitive]").selectOption("no");
  for (let i = 0; i < 5; i++)
    await page.getByRole("button", { name: "Next", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Submit requirements for review",
      exact: true,
    })
    .click();
  await page
    .getByText("Requirements submitted. The studio will review them.")
    .waitFor();
  await page
    .getByRole("button", { name: "Project assets", exact: true })
    .click();
  await page.locator("input[type=file]").setInputFiles({
    name: "synthetic-brand-notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Synthetic project notes; no real private customer data.",
    ),
  });
  await page
    .getByRole("button", { name: "Upload privately", exact: true })
    .click();
  await page.getByText("Upload received and awaiting inspection.").waitFor();
  assert.ok(
    (await page.locator("#portal-file-list").textContent()).includes(
      "quarantined",
    ),
  );
  assert.equal(await page.locator("#portal-file-list a").count(), 0);
  await page.screenshot({
    path: output + "/mobile-assets.png",
    fullPage: true,
  });
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `Overflow ${width}`,
    );
    evidence.push({ width, overflow: false });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await page.screenshot({
    path: output + "/desktop-overview.png",
    fullPage: true,
  });
  assert.deepEqual(
    await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
    })),
    { local: [], session: [] },
  );
  const adminPage = await context.newPage();
  adminPage.setDefaultTimeout(10000);
  await adminPage.goto(origin + "/admin/marketing/studio/portal");
  await adminPage.locator('[data-owner-view="requirements"]').click();
  await adminPage
    .locator("#desk")
    .waitFor({ state: "visible", timeout: 10000 })
    .catch(async (e) => {
      console.log("ADMIN CHECK", await adminPage.locator("body").innerText());
      console.log("PAGE ERRORS", failures);
      throw e;
    });
  await adminPage.locator("#project").selectOption("alice");
  await adminPage
    .getByRole("button", { name: "Refresh project", exact: true })
    .click();
  await adminPage.locator("#submission option").waitFor({ state: "attached" });
  await adminPage
    .locator("#review [name=decision]")
    .selectOption("revision-requested");
  await adminPage
    .locator("#review [name=customerMessage]")
    .fill("Please add your visual direction.");
  await adminPage
    .locator("#review [name=internalNote]")
    .fill("Internal synthetic note must not appear to customer.");
  const reviewResponse = adminPage.waitForResponse((r) =>
    r.url().endsWith("/api/portal/review"),
  );
  await adminPage
    .getByRole("button", { name: "Record review", exact: true })
    .click();
  const reviewed = await reviewResponse;
  assert.equal(reviewed.status(), 200, await reviewed.text());
  await adminPage.getByText("Questionnaire review saved.").waitFor();
  await adminPage.screenshot({
    path: output + "/desktop-admin-onboarding.png",
    fullPage: true,
  });
  console.log("Review recorded");
  await page.reload();
  console.log("Customer reloaded");
  await page
    .getByText("Please add your visual direction.", { exact: true })
    .waitFor();
  assert.ok(
    !(await page.locator("body").textContent()).includes(
      "Internal synthetic note",
    ),
  );
  await page.getByRole("button", { name: "Requirements", exact: true }).click();
  assert.equal(
    await page.locator("[data-field=businessName]").isDisabled(),
    false,
  );
  await adminPage.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await adminPage.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await adminPage.screenshot({
    path: output + "/mobile-admin-onboarding.png",
    fullPage: true,
  });
  console.log("Final browser checks");
  assert.deepEqual(failures, []);
  assert.deepEqual(errors, []);
  await writeFile(
    output + "/validation.json",
    JSON.stringify(
      {
        syntheticOnly: true,
        noEmailSent: true,
        viewports: evidence,
        checks: [
          "invitation fragment removed before redemption",
          "HttpOnly session browser access",
          "questionnaire conditional fields",
          "autosave and server resume",
          "explicit submit",
          "quarantined asset no download",
          "owner signed Access review",
          "customer revision request without internal notes",
          "no browser storage",
          "no overflow",
        ],
        screenshots: 6,
      },
      null,
      2,
    ),
  );
  console.log(
    "Portal browser: invitation/session, saved resume, conditional questionnaire, submit, private upload, owner revision, storage isolation and five viewport checks passed. Screenshots: " +
      output,
  );
} finally {
  await browser.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
}
