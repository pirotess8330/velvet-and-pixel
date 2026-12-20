// Isolated browser QA for the same Worker bundle published to the owner-private sample Site.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { fixture } from "./fixtures/portal.mjs";
const { default: worker } = await import(
  process.env.PORTAL_WORKER_MODULE ||
    "/workspace/sites/vp-customer-portal-review/dist/server/index.js"
);
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    "/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs"
);
const f = fixture(),
  origin = "http://127.0.0.1:4176",
  out = "/workspace/artifacts/customer-portal-review";
const env = { DB: f.env.STUDIO_DB, BUCKET: f.env.STUDIO_PRIVATE_ASSETS };
const server = createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const bytes = Buffer.concat(chunks);
    const r = await worker.fetch(
      new Request(new URL(req.url, origin), {
        method: req.method,
        headers: req.headers,
        body: bytes.length ? bytes : undefined,
      }),
      env,
      { waitUntil: (p) => p.catch(() => {}) },
    );
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    res.writeHead(500);
    res.end(e.message);
  }
});
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(4176, "127.0.0.1", resolve);
});
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(origin + "/review/");
  await page
    .getByRole("link", { name: "Open sample customer portal", exact: true })
    .waitFor();
  await page.screenshot({
    path: out + "/interactive-review-home.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Load a completed example questionnaire" })
    .click();
  await page
    .getByRole("button", { name: "Continue with invitation" })
    .waitFor({ state: "visible", timeout: 5000 })
    .catch(async (e) => {
      console.log(
        "Preview page status:",
        await page.locator("body").innerText(),
      );
      console.log("Browser errors:", errors);
      throw e;
    });
  let releaseOverview;
  const overviewGate = new Promise((resolve) => {
    releaseOverview = resolve;
  });
  let firstOverview = true;
  await page.route("**/api/portal/overview?*", async (route) => {
    if (!firstOverview) return route.continue();
    firstOverview = false;
    const response = await route.fetch();
    await overviewGate;
    await route.fulfill({ response });
  });
  const overviewRequested = page.waitForRequest(
    (r) => new URL(r.url()).pathname === "/api/portal/overview",
  );
  await page.getByRole("button", { name: "Continue with invitation" }).click();
  await overviewRequested;
  try {
    assert.equal(
      await page.locator("#portal-projects").isVisible(),
      false,
      "The workspace must not accept actions before its draft/revision loads.",
    );
  } finally {
    releaseOverview();
  }

  await page.locator("#portal-projects").waitFor({ state: "visible" });
  assert.equal(new URL(page.url()).hash, "");
  await page.getByRole("button", { name: "Requirements", exact: true }).click();
  assert.equal(
    await page.locator("[data-field=businessName]").inputValue(),
    "Sample Creative Studio",
  );
  await page
    .locator("[data-field=description]")
    .fill("Changed sample description saved from the interactive review.");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await page
    .getByText("Saved. You can return using a fresh sign-in link.")
    .waitFor();
  await page.reload();
  await page.locator("#portal-projects").waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Requirements", exact: true }).click();
  assert.equal(
    await page.locator("[data-field=description]").inputValue(),
    "Changed sample description saved from the interactive review.",
  );
  for (let i = 0; i < 9; i++)
    await page.getByRole("button", { name: "Next", exact: true }).click();
  await page
    .getByRole("button", { name: "Submit requirements for review" })
    .click();
  await page
    .getByText("Requirements submitted. The studio will review them.")
    .waitFor();
  await page
    .getByRole("button", { name: "Project assets", exact: true })
    .click();
  await page.locator("input[type=file]").setInputFiles({
    name: "sample-notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Harmless private sample upload for preview verification.",
    ),
  });
  await page.getByRole("button", { name: "Upload privately" }).click();
  await page.getByText("Upload received and awaiting inspection.").waitFor();
  const admin = await page.context().newPage();
  await admin.goto(origin + "/admin/marketing/studio/portal");
  await admin.locator("#desk").waitFor({ state: "visible" });
  await admin.locator("#project").selectOption("alice");
  await admin
    .getByRole("button", { name: "Refresh project", exact: true })
    .click();
  await admin
    .getByRole("button", { name: "Requirements", exact: true })
    .click();
  assert.equal(await admin.locator("#review").isVisible(), false);
  await admin.getByRole("button", { name: "Files", exact: true }).click();
  assert.equal(await admin.locator("#asset-review").isVisible(), false);
  await admin.getByRole("button", { name: "Overview", exact: true }).click();
  assert.equal(await admin.locator("#invitations").isVisible(), false);
  await admin.screenshot({
    path: out + "/ux-overview-mobile.png",
    fullPage: true,
  });
  await admin.locator("#project").selectOption("sample-portfolio");
  await admin
    .getByRole("button", { name: "Refresh project", exact: true })
    .click();
  await admin
    .getByRole("button", { name: "Requirements", exact: true })
    .click();
  assert.ok(
    !(await admin.locator("#questionnaire").innerText()).includes(
      '"schema_version"',
    ),
  );
  await admin.locator("#submission option").waitFor({ state: "attached" });
  await admin
    .locator("#review [name=decision]")
    .selectOption("revision-requested");
  await admin
    .locator("#review [name=customerMessage]")
    .fill("Sample feedback: please update your project goals.");
  await admin
    .locator("#review [name=internalNote]")
    .fill("INTERNAL-PREVIEW-NOTE");
  const reviewed = admin.waitForResponse((r) =>
    r.url().endsWith("/api/portal/review"),
  );
  await admin.getByRole("button", { name: "Record review" }).click();
  assert.equal((await reviewed).status(), 200);
  await admin.getByRole("button", { name: "Files", exact: true }).click();
  await admin.locator("#asset option").waitFor({ state: "attached" });
  await admin
    .locator("#asset-review [name=note]")
    .fill("Harmless text fixture inspected for the private review.");
  const approved = admin.waitForResponse((r) =>
    r.url().endsWith("/api/portal/asset-review"),
  );
  await admin
    .getByRole("button", { name: "Record inspection decision" })
    .click();
  assert.equal((await approved).status(), 200);
  await admin
    .getByText("No files need your review.", { exact: true })
    .waitFor();
  assert.equal(await admin.locator("#asset-review").isVisible(), false);
  await admin.screenshot({
    path: out + "/ux-files-mobile.png",
    fullPage: true,
  });
  await admin
    .getByRole("button", { name: "Setup checks", exact: true })
    .click();
  await admin.getByRole("button", { name: "Next stage", exact: true }).click();
  await admin.locator("#checklist [name=item]").selectOption("brand-assets");
  await admin.locator("#checklist [name=state]").selectOption("complete");
  await admin
    .locator("#checklist [name=evidence]")
    .fill("Sample file reviewed.");
  const updated = admin.waitForResponse((r) =>
    r.url().endsWith("/api/portal/checklist"),
  );
  await admin.getByRole("button", { name: "Record checklist update" }).click();
  assert.equal((await updated).status(), 200);
  await page.reload();
  await page
    .getByText("Sample feedback: please update your project goals.", {
      exact: true,
    })
    .waitFor();
  assert.ok(
    !(await page.locator("body").textContent()).includes(
      "INTERNAL-PREVIEW-NOTE",
    ),
  );
  await page
    .getByRole("button", { name: "Project assets", exact: true })
    .click();
  await page.locator("#portal-file-list a").waitFor();
  const download = await page.evaluate(
    async (href) => {
      const response = await fetch(href);
      return {
        status: response.status,
        text: await response.text(),
        disposition: response.headers.get("Content-Disposition"),
      };
    },
    await page.locator("#portal-file-list a").getAttribute("href"),
  );
  assert.equal(download.status, 200);
  assert.equal(
    download.text,
    "Harmless private sample upload for preview verification.",
  );
  assert.match(download.disposition, /attachment/);
  // Stage B uses the same authenticated UI and actual database-backed bundle.
  await admin.getByRole("button", { name: "Proposal", exact: true }).click();
  await admin
    .getByRole("button", { name: "2. Define the work", exact: true })
    .click();
  await admin
    .locator("#proposal-form details")
    .filter({ hasText: "Private notes for you" })
    .evaluate((n) => (n.open = true));
  await admin
    .locator("#proposal-form [name=title]")
    .fill("Sample portfolio proposal");
  await admin
    .locator("#proposal-form [name=summary]")
    .fill("A private, nonbinding project discussion.");
  await admin
    .locator("#proposal-form [name=internalNotes]")
    .fill("PRIVATE-PROPOSAL-NOTE");
  await admin
    .getByRole("button", { name: "3. Review pricing", exact: true })
    .click();
  await admin
    .locator("#proposal-package")
    .selectOption("professional-portfolio");
  await admin
    .locator("#proposal-status")
    .filter({ hasText: "Saved privately" })
    .waitFor();
  assert.equal(
    JSON.parse(
      f.sqlite
        .prepare(
          "SELECT pricing FROM studio_proposal_drafts WHERE project_id='sample-portfolio'",
        )
        .get().pricing,
    ).estimate.oneTimeCents,
    50000,
  );
  await admin.reload();
  await admin.getByRole("button", { name: "Proposal", exact: true }).click();
  await admin
    .getByRole("button", { name: "2. Define the work", exact: true })
    .click();
  await admin
    .locator("#proposal-form [name=title]")
    .filter({ visible: true })
    .waitFor();
  assert.equal(
    await admin.locator("#proposal-form [name=title]").inputValue(),
    "Sample portfolio proposal",
  );
  await admin.getByRole("button", { name: "4. Preview", exact: true }).click();
  const previewTab = context.waitForEvent("page");
  await admin
    .getByRole("button", {
      name: "Open customer-view draft preview",
      exact: true,
    })
    .click();
  const draftTab = await previewTab;
  await draftTab.waitForLoadState();
  assert.ok(
    !(await draftTab.locator("body").innerText()).includes(
      "PRIVATE-PROPOSAL-NOTE",
    ),
  );
  await draftTab.close();
  await admin.screenshot({
    path: out + "/ux-proposal-preview.png",
    fullPage: true,
  });
  assert.equal(
    f.sqlite.prepare("SELECT count(*) n FROM studio_proposal_versions").get().n,
    0,
  );
  await admin.getByRole("button", { name: "5. Share", exact: true }).click();
  admin.once("dialog", (d) => d.accept());
  const share = admin.waitForResponse((r) =>
    r.url().endsWith("/api/portal/proposal-share"),
  );
  await admin
    .getByRole("button", { name: "Share proposal in customer portal" })
    .click();
  assert.equal((await share).status(), 200);
  await page.getByRole("button", { name: "Proposals", exact: true }).click();
  await page
    .getByRole("heading", { name: "Sample portfolio proposal · revision 1" })
    .waitFor();
  assert.ok(
    !(await page.locator("#portal-proposals").innerText()).includes(
      "PRIVATE-PROPOSAL-NOTE",
    ),
  );
  await page
    .locator("#portal-proposals textarea")
    .fill("Please clarify the content handoff.");
  await page.getByRole("button", { name: "Send discussion response" }).click();
  await page
    .getByText("Response saved. No agreement accepted or payment made.", {
      exact: true,
    })
    .waitFor();
  await page.screenshot({
    path: out + "/stage-b-mobile-proposal.png",
    fullPage: true,
  });
  const printUrl = await page
    .getByRole("link", { name: "Read the full discussion record" })
    .getAttribute("href");
  const stationery = await context.newPage();
  await stationery.goto(origin + printUrl);
  assert.equal(
    await stationery
      .locator(".brand img")
      .evaluate((n) => n.complete && n.naturalWidth > 0),
    true,
  );
  assert.ok(
    !(await stationery.locator("body").innerText()).includes(
      "PRIVATE-PROPOSAL-NOTE",
    ),
  );
  await stationery.screenshot({
    path: out + "/stage-b-stationery.png",
    fullPage: true,
  });
  await stationery.pdf({
    path: out + "/stage-b-discussion-draft.pdf",
    format: "Letter",
    printBackground: true,
  });
  await stationery.close();
  await admin.reload();
  await admin.getByRole("button", { name: "Proposal", exact: true }).click();
  await admin.locator("#proposal-history").evaluate((n) => (n.open = true));
  await admin
    .getByText("Customer question · Please clarify the content handoff.")
    .waitFor();
  await admin
    .locator("#proposal-desk")
    .screenshot({ path: out + "/stage-b-owner-proposal.png" });
  for (const width of [360, 390, 768, 1440]) {
    await admin.setViewportSize({ width, height: 900 });
    assert.ok(
      await admin.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: out + "/interactive-review-customer.png",
    fullPage: true,
  });
  await admin.setViewportSize({ width: 1440, height: 1000 });
  await admin.screenshot({
    path: out + "/interactive-review-owner.png",
    fullPage: true,
  });
  assert.deepEqual(errors, []);
  await writeFile(
    out + "/hosted-preview-validation.json",
    JSON.stringify(
      {
        bundle: "actual-private-site-worker",
        sampleDataOnly: true,
        checks: [
          "review hub",
          "prefilled example",
          "real session redemption",
          "database autosave and resume",
          "explicit submit",
          "private upload",
          "owner revision",
          "asset inspection approval",
          "checklist evidence",
          "internal note isolation",
          "proposal autosave/reload and frozen sharing",
          "guided owner sections and readable questionnaire",
          "empty file review hidden after approval",
          "customer-view draft preview before sharing",
          "customer nonbinding discussion",
          "official-wordmark print stationery",
          "authorized download",
          "responsive widths360/390/768/1440",
        ],
        outboundEmailEnabled: false,
      },
      null,
      2,
    ),
  );
  console.log(
    "PASS private preview bundle: customer and owner round trip, durable draft, submit/revision, quarantine/approval/download, checklist, private notes and responsive checks.",
  );
} finally {
  await browser.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
}
