// Isolated synthetic end-to-end inquiry review. No production storage or email provider.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { approvedGovernanceFixture } from "./fixtures/governance.mjs";
import { handleStudio } from "../worker.mjs";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    "/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs"
);
const f = fixture(),
  owner = await ownerFixture(f.env),
  emails = [],
  tasks = [],
  root = resolve("dist"),
  out = "/workspace/artifacts/inquiry-direct-review";
await mkdir(out, { recursive: true });
let origin,
  ip = 1,
  emailFailure = false,
  posts = 0;
Object.assign(f.env, {
  STUDIO_ENABLED: "true",
  STUDIO_TURNSTILE_SITE_KEY: "fixture",
  STUDIO_TURNSTILE_SECRET: "fixture-only",
  STUDIO_RATE_SALT: "fixture-only-salt",
  STUDIO_NOTIFY_TRANSPORT: "cloudflare-email",
  STUDIO_NOTIFY_FROM: "projects@velvetandpixel.com",
  STUDIO_EMAIL: {
    send: async (message) => {
      if (emailFailure)
        throw Object.assign(Error("fixture-rejection"), {
          code: "E_RATE_LIMIT_EXCEEDED",
        });
      emails.push(message);
      return { messageId: "fixture-" + emails.length };
    },
  },
});
const fetcher = (url, options) =>
  String(url).includes("turnstile")
    ? Promise.resolve(
        Response.json({
          success: true,
          hostname: "127.0.0.1",
          action: "studio-inquiry",
        }),
      )
    : owner.fetcher(url, options);
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, origin),
      headers = new Headers(req.headers);
    headers.set("CF-Connecting-IP", "192.0.2." + ip);
    let chunks = [];
    for await (const c of req) chunks.push(c);
    const bytes = Buffer.concat(chunks);
    if (u.pathname === "/api/studio/inquiries") posts++;
    const response = await handleStudio(
      new Request(u, {
        method: req.method,
        headers,
        body: bytes.length ? bytes : undefined,
      }),
      f.env,
      {
        fetcher,
        governance: approvedGovernanceFixture,
        waitUntil: (task) => tasks.push(task),
      },
    );
    if (response) {
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (process.env.INQUIRY_REVIEW_ORIGIN) {
      const upstream = await fetch(
        new URL(req.url, process.env.INQUIRY_REVIEW_ORIGIN),
      );
      res.writeHead(upstream.status, Object.fromEntries(upstream.headers));
      res.end(Buffer.from(await upstream.arrayBuffer()));
      return;
    }
    let file = resolve(root, "." + decodeURIComponent(u.pathname));
    if (!file.startsWith(root + "/") && file !== root) throw Error("path");
    if ((await stat(file)).isDirectory()) file = resolve(file, "index.html");
    const types = {
      ".html": "text/html",
      ".js": "text/javascript",
      ".css": "text/css",
      ".json": "application/json",
      ".woff2": "font/woff2",
      ".png": "image/png",
      ".webp": "image/webp",
      ".ico": "image/x-icon",
    };
    res.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
    });
    res.end(await readFile(file));
  } catch {
    res.writeHead(500);
    res.end("Fixture request failed");
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
origin = "http://127.0.0.1:" + server.address().port;
f.env.PUBLIC_ORIGIN = origin;
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const width of [320, 390, 768, 1440]) {
    ip++;
    const c = await b.newContext({ viewport: { width, height: 900 } }),
      p = await c.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await c.route("https://challenges.cloudflare.com/turnstile/**", (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: 'window.turnstile={render:(e,o)=>{window.fixtureCallback=o.callback;o.callback("fixture-token");return "fixture"},remove:()=>{}};',
      }),
    );
    let lose = true;
    await c.route("**/api/studio/inquiries", async (route) => {
      const response = await route.fetch();
      if (lose) {
        lose = false;
        await route.abort("failed");
      } else await route.fulfill({ response });
    });
    await p.goto(origin + "/start-a-project/");
    await p.locator("#direct-inquiry").waitFor({ state: "visible" });
    await p
      .locator("#project-inquiry [name=name]")
      .fill("Synthetic browser reviewer");
    await p
      .locator("#project-inquiry [name=email]")
      .fill("fixture@example.invalid");
    await p.locator("#project-inquiry [name=location]").fill("Spokane");
    // Reproduce the reported mobile failure: short description and unchecked consent.
    await p.locator("#project-inquiry [name=description]").fill("Stuff");
    const validationPosts = posts;
    await p.locator("#project-inquiry button[type=submit]").click();
    await p.locator("#inquiry-description-error").waitFor({ state: "visible" });
    assert.match(
      await p.locator("#inquiry-description-error").innerText(),
      /at least 20 characters \(5 entered\)/,
    );
    assert.equal(
      await p
        .locator("#project-inquiry [name=description]")
        .getAttribute("aria-invalid"),
      "true",
    );
    assert.equal(
      await p
        .locator("#project-inquiry [name=description]")
        .evaluate((e) => e === document.activeElement),
      true,
    );
    assert.equal(await p.locator("#inquiry-errors").isVisible(), true);
    assert.equal(
      posts,
      validationPosts,
      "invalid form must not reach the backend",
    );
    if (width === 390)
      await p.screenshot({
        path: "/workspace/artifacts/inquiry-validation-390.png",
        fullPage: true,
      });
    await p
      .locator("#project-inquiry [name=description]")
      .fill("Synthetic project description; this is not a real inquiry.");
    await p.locator("#project-inquiry button[type=submit]").click();
    await p.locator("#inquiry-dataConsent-error").waitFor({ state: "visible" });
    assert.equal(
      await p
        .locator("#project-inquiry [name=dataConsent]")
        .evaluate((e) => e === document.activeElement),
      true,
    );
    assert.equal(posts, validationPosts);
    await p.locator("#project-inquiry [name=dataConsent]").check();
    assert.equal(await p.locator("#inquiry-errors").isHidden(), true);
    assert.equal(
      await p
        .locator("#project-inquiry [name=description]")
        .getAttribute("aria-invalid"),
      null,
    );
    await p.waitForFunction(
      () =>
        !document.querySelector("#project-inquiry button[type=submit]")
          .disabled,
    );
    const before = posts,
      emailBefore = emails.length;
    await p.evaluate(() => {
      const f = document.querySelector("#project-inquiry");
      f.requestSubmit();
      f.requestSubmit();
    });
    await p.waitForFunction(
      () =>
        !document.querySelector("#project-inquiry button[type=submit]")
          .disabled,
    );
    assert.equal(posts, before + 1);
    assert.equal(
      await p.locator("#project-inquiry [name=name]").inputValue(),
      "Synthetic browser reviewer",
    );
    assert(
      !(await p.locator("#inquiry-status").innerText()).includes(
        "has been received",
      ),
    );
    await p.locator("#project-inquiry button[type=submit]").click();
    await p
      .locator("#inquiry-status")
      .getByText("Your inquiry has been received.", { exact: false })
      .waitFor();
    await Promise.all(tasks);
    assert.equal(posts, before + 2);
    assert.equal(emails.length, emailBefore + 1);
    assert(await p.locator("#project-inquiry [name=name]").isDisabled());
    assert.equal(
      await p.locator("#project-inquiry button[type=submit]").innerText(),
      "Inquiry received ✓",
    );
    assert(
      await p.locator("#project-inquiry button[type=submit]").isDisabled(),
    );
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width === 390 || width === 1440)
      await p.screenshot({
        path: out + "/stored-" + width + ".png",
        fullPage: true,
      });
    assert.deepEqual(errors, []);
    await c.close();
  }
  // Provider failure does not change durable acceptance or expose private records publicly.
  ip++;
  emailFailure = true;
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }),
    p = await c.newPage();
  await c.route("https://challenges.cloudflare.com/turnstile/**", (r) =>
    r.fulfill({
      contentType: "text/javascript",
      body: 'window.turnstile={render:(e,o)=>{o.callback("fixture");return "widget"},remove:()=>{}};',
    }),
  );
  await p.goto(origin + "/start-a-project/");
  await p.locator("#direct-inquiry").waitFor({ state: "visible" });
  for (const [name, value] of Object.entries({
    name: "Failure-path reviewer",
    email: "failure@example.invalid",
    location: "Spokane",
    description:
      "Synthetic failure-path inquiry stored despite notification rejection.",
  }))
    await p.locator("#project-inquiry [name=" + name + "]").fill(value);
  await p.locator("#project-inquiry [name=dataConsent]").check();
  await p.locator("#project-inquiry button[type=submit]").click();
  await p
    .locator("#inquiry-status")
    .getByText("Your inquiry has been received.", { exact: false })
    .waitFor();
  await Promise.all(tasks);
  assert(
    f.sqlite
      .prepare("SELECT count(*) n FROM studio_outbox WHERE state='failed'")
      .get().n >= 1,
  );
  assert.equal(
    (await fetch(origin + "/admin/marketing/studio/api/inquiries")).status,
    401,
  );
  const admin = await fetch(origin + "/admin/marketing/studio/api/inquiries", {
    headers: { "Cf-Access-Jwt-Assertion": owner.jwt },
  });
  assert.equal(admin.status, 200);
  assert(
    (await admin.json()).inquiries.some(
      (i) => i.notification_state === "failed",
    ),
  );
  const ownerContext = await b.newContext({
    viewport: { width: 390, height: 844 },
    extraHTTPHeaders: { "Cf-Access-Jwt-Assertion": owner.jwt },
  });
  const ownerPage = await ownerContext.newPage();
  await ownerPage.goto(origin + "/admin/marketing/studio/");
  await ownerPage
    .getByRole("button", {
      name: "Failure-path reviewer · New inquiry",
      exact: true,
    })
    .click();
  await ownerPage
    .getByRole("heading", {
      name: "What they would like to build",
      exact: true,
    })
    .waitFor();
  assert(
    (await ownerPage.locator("#detail").innerText()).includes(
      "The inquiry is saved. Its email notification needs attention.",
    ),
  );
  assert(
    await ownerPage.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await ownerPage.screenshot({
    path: out + "/owner-inquiry-390.png",
    fullPage: true,
  });
  await ownerPage
    .getByRole("button", {
      name: "Create project and prepare proposal",
      exact: true,
    })
    .click();
  await ownerPage.waitForURL(/\/portal\?project=.+&view=proposal/);
  await ownerPage.locator("#proposal-desk").waitFor({ state: "visible" });
  await ownerPage
    .locator("#proposal-desk details > summary")
    .filter({ hasText: "Read the original inquiry" })
    .click();
  assert(
    (await ownerPage.locator("#proposal-request").innerText()).includes(
      "Synthetic failure-path inquiry stored despite notification rejection.",
    ),
  );
  assert.equal(
    f.sqlite.prepare("SELECT count(*) AS n FROM studio_inquiry_projects").get()
      .n,
    1,
  );
  await ownerContext.close();
  console.log(
    "PASS actual browser-to-handler-to-SQLite/outbox flow at320/390/768/1440, lost-response retry, one durable inquiry/email, in-flight protection, retained fields, durable provider-failure confirmation and owner-only HQ → linked project/proposal with original web brief. All data synthetic; no real email sent.",
  );
} finally {
  await b.close();
  await new Promise((r) => server.close(r));
}
