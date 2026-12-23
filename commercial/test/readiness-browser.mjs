// Loopback-only UI test: production handlers, synthetic owner/provider, no real email/challenge.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, writeFile } from "node:fs/promises";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { handleStudio } from "../worker.mjs";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    "/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs"
);
const f = fixture(),
  owner = await ownerFixture(f.env),
  origin = "http://127.0.0.1:4176",
  sent = [],
  requests = [],
  errors = [];
Object.assign(f.env, {
  PUBLIC_ORIGIN: origin,
  PORTAL_ENABLED: "false",
  STUDIO_ENABLED: "false",
  STUDIO_TURNSTILE_SITE_KEY: "synthetic-site-key",
  STUDIO_TURNSTILE_SECRET: "synthetic-secret",
  STUDIO_RATE_SALT: "synthetic-rate-salt".repeat(3),
  STUDIO_NOTIFY_TRANSPORT: "cloudflare-email",
  STUDIO_NOTIFY_FROM: "projects@velvetandpixel.com",
  STUDIO_EMAIL: {
    send: async (message) => {
      sent.push(message);
      return { messageId: "synthetic-provider-message" };
    },
  },
});
let rejectChallenge = false;
const fetcher = async (u, opts) =>
  String(u).includes("/turnstile/")
    ? Response.json(
        rejectChallenge
          ? { success: false, "error-codes": ["invalid-input-secret"] }
          : {
              success: true,
              hostname: "127.0.0.1",
              action: "studio-inquiry",
            },
        { status: rejectChallenge ? 400 : 200 },
      )
    : owner.fetcher(u, opts);
const server = createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const headers = new Headers(req.headers);
    headers.set("Cf-Access-Jwt-Assertion", owner.jwt);
    const request = new Request(origin + req.url, {
      method: req.method,
      headers,
      ...(!["GET", "HEAD"].includes(req.method)
        ? { body: Buffer.concat(chunks) }
        : {}),
    });
    const response = await handleStudio(request, f.env, { fetcher });
    res.writeHead(
      response?.status || 404,
      Object.fromEntries(response?.headers || []),
    );
    res.end(response ? Buffer.from(await response.arrayBuffer()) : "Not found");
  } catch (e) {
    errors.push(e.message);
    res.writeHead(500);
    res.end("Test server error");
  }
});
await new Promise((resolve) => server.listen(4176, "127.0.0.1", resolve));
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const results = [];
await mkdir("/workspace/artifacts/inquiry-readiness", { recursive: true });
try {
  for (const width of [320, 390, 768, 1440]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => requests.push(r.url()));
    const beforeLoad = sent.length;
    await p.goto(origin + "/admin/marketing/studio/readiness");
    await p.waitForFunction(() =>
      document
        .getElementById("status")
        .textContent.includes("Private setup loaded"),
    );
    assert.equal(
      sent.length,
      beforeLoad,
      "Loading must never send a notification",
    );
    assert(
      !requests.some((u) => u.includes("challenges.cloudflare.com")),
      "Turnstile must not load before explicit action",
    );
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(await p.locator("h1").innerText(), "Can inquiries reach you?");
    if (width === 390) {
      await p
        .getByRole("button", { name: "Check database storage", exact: true })
        .click();
      await p.waitForFunction(() =>
        document
          .getElementById("database-result")
          .textContent.includes("Passed"),
      );
      await p.waitForFunction(() => !document.getElementById("email").disabled);
      p.on("dialog", (dialog) => dialog.accept());
      await p
        .getByRole("button", { name: "Send notification test", exact: true })
        .click();
      await p.waitForFunction(() =>
        document
          .getElementById("email-result")
          .textContent.includes("Accepted by email service"),
      );
      assert.equal(sent.length, 1);
      await p
        .getByRole("button", {
          name: "Record that I received this test",
          exact: true,
        })
        .click();
      await p.waitForFunction(() =>
        document
          .getElementById("history")
          .textContent.includes("Inbox receipt manually confirmed by owner"),
      );
      await p.route(
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
        (route) =>
          route.fulfill({
            contentType: "text/javascript",
            body: "window.turnstile={remove(){},render(selector,options){if(options.sitekey!=='synthetic-site-key'||options.action!=='studio-inquiry')throw Error('Wrong widget configuration');setTimeout(()=>options.callback('synthetic-token'),0);return 'fixture-widget';}};",
          }),
      );
      await p
        .getByRole("button", {
          name: "Start spam-prevention check",
          exact: true,
        })
        .click();
      await p.waitForFunction(() =>
        document
          .getElementById("turnstile-result")
          .textContent.includes("Passed"),
      );
      assert(await p.locator("#challenge").isHidden());
      rejectChallenge = true;
      await p
        .getByRole("button", {
          name: "Start spam-prevention check",
          exact: true,
        })
        .click();
      await p.waitForFunction(() =>
        document
          .getElementById("turnstile-result")
          .textContent.includes("Cloudflare rejected the server secret"),
      );
      assert(
        await p.locator("#challenge").isHidden(),
        "A successful browser badge must not remain visible after a failed server verification",
      );
      await p.waitForFunction(() =>
        document
          .getElementById("status")
          .textContent.includes("needs attention"),
      );
      assert(
        (await p.locator("#release-state").innerText()).includes(
          "Public submissions switch: off",
        ),
      );
      await p.screenshot({
        path: "/workspace/artifacts/inquiry-readiness/mobile.png",
        fullPage: true,
      });
    }
    results.push({ width, overflow: false });
    await p.close();
    // The next viewport must also remain free of real provider requests; reset synthetic observations.
    requests.length = 0;
  }
  assert.equal(errors.length, 0, errors.join("\n"));
  assert.equal(sent.length, 1);
  await writeFile(
    "/workspace/artifacts/inquiry-readiness/browser.json",
    JSON.stringify(results, null, 2),
  );
  console.log(
    "PASS four responsive owner-check views, explicit database/email actions, manual inbox confirmation, lazy Turnstile with exact key/action, no load-time email or external challenge, and unchanged intake switch. All providers synthetic.",
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
