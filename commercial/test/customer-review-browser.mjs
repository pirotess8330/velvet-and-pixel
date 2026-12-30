// Real browser + production handlers, isolated SQLite and synthetic identities only.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir } from "node:fs/promises";
import { fixture, ownerFixture } from "./fixtures/portal.mjs";
import { handleStudio } from "../worker.mjs";
import { handlePortal } from "../portal/worker.mjs";
import { catalog } from "../lib/pricing.mjs";
import { portalPageHeaders } from "../portal/public-page.mjs";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    "/workspace/cursed-gem-windows-website/node_modules/playwright/index.mjs"
);
const f = fixture(),
  owner = await ownerFixture(f.env),
  tasks = [],
  options = {
    ...f.options,
    fetcher: owner.fetcher,
    waitUntil: (p) => tasks.push(p),
  },
  out = "/workspace/artifacts/customer-proposal-review";
delete f.env.STUDIO_PRIVATE_ASSETS;
f.env.PORTAL_UPLOADS_ENABLED = "false";
f.env.PORTAL_EMAIL_ENABLED = "false";
let origin,
  redemptions = 0;
const server = createServer(async (req, res) => {
  try {
    const headers = new Headers(req.headers);
    headers.set("CF-Connecting-IP", "192.0.2.125");
    let chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bytes = Buffer.concat(chunks),
      url = new URL(req.url, origin);
    if (url.pathname === "/api/portal/redeem" && req.method === "POST")
      redemptions++;
    const request = new Request(url, {
      method: req.method,
      headers,
      body: bytes.length ? bytes : undefined,
    });
    const response =
      (await handlePortal(request, f.env, options)) ||
      (await handleStudio(request, f.env, options));
    if (response) {
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    const upstream = await fetch(
      new URL(
        req.url,
        process.env.PORTAL_REVIEW_ORIGIN || "http://127.0.0.1:4321",
      ),
    );
    res.writeHead(upstream.status, {
      ...Object.fromEntries(upstream.headers),
      ...(url.pathname === "/portal/" ? portalPageHeaders : {}),
    });
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    res.writeHead(500);
    res.end("Isolated fixture failure");
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
origin = "http://127.0.0.1:" + server.address().port;
f.env.PUBLIC_ORIGIN = origin;
const admin = async (route, body) => {
  const r = await fetch(
    origin + "/admin/marketing/studio/api/portal/" + route,
    {
      method: body ? "POST" : "GET",
      headers: {
        "Cf-Access-Jwt-Assertion": owner.jwt,
        Origin: origin,
        "X-VP-Admin": "1",
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  assert.equal(
    r.status,
    200 <= r.status && r.status < 300 ? r.status : 200,
    await r.clone().text(),
  );
  return r.json();
};
const content = {
  title: "Synthetic customer proposal",
  expenses: [{description:"Domain estimate",cents:1250,frequency:"once"},{description:"Paid plugin estimate",cents:990,frequency:"monthly"}],
  summary: "Original shared project brief",
  deliverables: "Portfolio and contact pages",
  internalNotes: "PRIVATE-OWNER-NOTE",
  selection: {
    packageId: "essential-website",
    professionId: "visual-artists",
    localRequested: true,
    upgrades: [],
    recurringIds: [catalog.recurring.find(r => r.name === "Website Care").id],
  },
};
const customMode = process.env.CUSTOM_PROPOSAL_TEST === '1';
if (customMode) {
  content.customDevelopmentCents = 123456;
  content.selection = {packageId:'complex-software',professionId:'independent-businesses',localRequested:false,upgrades:[{id:'development-hours',quantity:2}],recurringIds:[]};
}
const draft = await admin("proposal-save", {
    projectId: "alice",
    revision: 0,
    content,
  }),
  shared = await admin("proposal-share", {
    projectId: "alice",
    revision: draft.revision,
  }),
  invite = await admin("invite", { projectId: "alice", customerId: "alice" });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
await mkdir(out, { recursive: true });
try {
  const context = await b.newContext({ viewport: { width: 390, height: 844 } }),
    page = await context.newPage(),
    urls = [],
    errors = [];
  page.on("request", (r) => urls.push(r.url()));
  page.on("pageerror", (e) => errors.push(e.message));
  const navigation = await page.goto(invite.url);
  assert.match(
    navigation.headers()["content-security-policy"],
    /connect-src 'self'/,
  );
  assert.match(navigation.headers()["cache-control"], /no-store/);
  await page
    .getByRole("button", { name: "Continue with invitation" })
    .waitFor();
  assert.equal(new URL(page.url()).hash, "");
  assert.equal(await page.locator("#portal-link-form").isHidden(), true);
  assert.equal(await page.locator("#portal-manual-link").isVisible(), true);
  await page.getByRole("button", { name: "Continue with invitation" }).click();
  await page.locator("#portal-projects").waitFor({ state: "visible" });
  assert.equal(await page.locator("[data-view=assets]").isHidden(), true);
  assert.match(await page.locator('#portal-milestones').innerText(), /Fill in your project requirements/);
  assert.match(await page.locator('#portal-milestones').innerText(), /studio has shared a proposal/);
  assert.ok(!(await page.locator('#portal-milestones').innerText()).includes('Awaiting action or studio review'));
  await page.getByRole('button',{name:'Fill in requirements',exact:true}).click();
  await page.locator('#portal-requirements').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Overview',exact:true}).click();
  await page.locator('#portal-overview').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Review proposal',exact:true}).click();

  await page
    .getByRole("heading", { name: "Synthetic customer proposal · revision 1" })
    .waitFor();
  if (!customMode) assert.match(await page.locator('#portal-proposals').innerText(), /Standard development: \$300.00; proposed Spokane discount: −\$50.00; proposed total: \$250.00/);
  if (!customMode) assert.match(await page.locator('#portal-proposals').innerText(), /Spokane eligibility approval pending/);
  else {assert.match(await page.locator('#portal-proposals').innerText(), /\$1,434.56/);assert.match(await page.locator('#portal-proposals').innerText(), /owner-entered estimate for individually scoped work/);}
  assert.match(await page.locator('#portal-proposals').innerText(), /Separate third-party estimates: \$12.50 one-time; \$9.90\/month/);
  assert.ok(
    !(await page.locator("#portal-proposals").innerText()).includes(
      "PRIVATE-OWNER-NOTE",
    ),
  );
  await admin("proposal-save", {
    projectId: "alice",
    revision: draft.revision,
    content: { ...content, summary: "UNSHARED-NEW-DRAFT" },
  });
  await page.reload();
  await page.locator("#portal-projects").waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Proposals", exact: true }).click();
  await page
    .getByRole("heading", { name: "Synthetic customer proposal · revision 1" })
    .waitFor();
  assert.ok(
    !(await page.locator("#portal-proposals").innerText()).includes(
      "UNSHARED-NEW-DRAFT",
    ),
  );
  assert.equal(
    await page.evaluate(() =>
      fetch("/api/portal/proposals?project=bob").then((r) => r.status),
    ),
    404,
  );
  assert.equal(
    await page.evaluate(() =>
      fetch("/admin/marketing/studio/api/portal/proposal?project=alice").then(
        (r) => r.status,
      ),
    ),
    401,
  );
  const form = page.locator("#portal-proposal-list form");
  await form.locator("select").selectOption("request-changes");
  await form.locator("textarea").fill("Please discuss an additional gallery.");
  let lost = false;
  await page.route("**/proposal-response?*", async (route) => {
    const response = await route.fetch();
    if (!lost) {
      lost = true;
      await route.abort("failed");
    } else await route.fulfill({ response });
  });
  await form.getByRole("button", { name: "Send discussion response" }).click();
  await page.waitForFunction(
    () => !document.querySelector("#portal-proposal-list form button").disabled,
  );
  await form.getByRole("button", { name: "Send discussion response" }).click();
  await form.getByRole("button", { name: "Response received ✓" }).waitFor();
  assert.equal(await form.getByRole("button").isDisabled(), true);
  assert.ok(
    await form
      .getByRole("button")
      .evaluate((e) => parseFloat(getComputedStyle(e).minHeight) >= 44),
    "dynamically generated response controls must use branded44px styling",
  );
  assert.equal(
    f.sqlite
      .prepare("SELECT count(*) AS n FROM studio_proposal_responses")
      .get().n,
    1,
  );
  const ownerData = await admin("proposal?project=alice");
  assert.equal(ownerData.responses.length, 1);
  assert.equal(
    ownerData.responses[0].message,
    "Please discuss an additional gallery.",
  );
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: out + "/proposal-response-" + width + ".png",
      fullPage: true,
    });
  }
  await page.getByRole('button',{name:'Overview',exact:true}).click();
  await page.locator('#portal-milestones').filter({hasText:'waiting for the studio to revise'}).waitFor();
  for(const width of [390,1440]) {
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:out+'/accurate-next-steps-'+width+'.png',fullPage:true});
  }
  const print = await context.newPage();
  await print.goto(origin+'/api/portal/proposal-print?project=alice&version='+shared.versionId);
  assert.match(await print.locator('tfoot').innerText(), customMode ? /Total estimated development/ : /Proposed total with Spokane discount/);
  if(customMode) {assert.match(await print.locator('tfoot').innerText(), /\$1,434.56/);assert.match(await print.locator('body').innerText(), /owner-entered development base/);}
  assert.match(await print.locator('.due-now').innerText(), /\$0/);
  if(!customMode) assert.match(await print.locator('body').innerText(), /Website Care · \$50\/month/);
  for(const width of [390,1440]){await print.setViewportSize({width,height:844});assert.ok(await print.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await print.screenshot({path:out+'/clear-proposal-pricing-'+width+'.png',fullPage:true});}
  await print.close();
  const ownerContext = await b.newContext({viewport:{width:390,height:844},permissions:['clipboard-read','clipboard-write'],extraHTTPHeaders:{'Cf-Access-Jwt-Assertion':owner.jwt}});
  const ownerPage = await ownerContext.newPage();
  await ownerPage.goto(origin+'/admin/marketing/studio/portal?project=alice');
  await ownerPage.locator('#desk').waitFor({state:'visible'});
  assert.equal(await ownerPage.locator('#proposal-template').count(),0);
  assert.equal(await ownerPage.getByText('Advanced document setup',{exact:false}).count(),0);
  await ownerPage.locator('#invite').click();
  await ownerPage.locator('#invitation-wrap').waitFor({state:'visible'});
  const privateLink = await ownerPage.locator('#invitation').inputValue();
  await ownerPage.locator('#copy-invitation').click();
  await ownerPage.getByText('Private invitation link copied.',{exact:false}).waitFor();
  assert.equal(await ownerPage.evaluate(()=>navigator.clipboard.readText()),privateLink);
  await ownerPage.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Synthetic denied clipboard');}}}));
  await ownerPage.locator('#copy-invitation').click();
  await ownerPage.getByText('Automatic copy is unavailable.',{exact:false}).waitFor();
  assert.equal(await ownerPage.locator('#invitation').evaluate(e=>e.selectionEnd-e.selectionStart),privateLink.length);
  assert.equal(await ownerPage.locator('#copy-invitation').innerText(),'Copy link');
  assert.ok(await ownerPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await ownerContext.close();
  const raw = new URL(invite.url).hash.slice(7);
  assert.ok(!urls.some((url) => url.includes(raw)));
  assert.ok(
    !(
      await page.evaluate(() =>
        JSON.stringify({
          local: { ...localStorage },
          session: { ...sessionStorage },
        }),
      )
    ).includes(raw),
  );
  await admin("proposal-withdraw", {
    projectId: "alice",
    versionId: shared.versionId,
    reason: "Synthetic withdrawal verification",
  });
  assert.equal(
    await page.evaluate(
      (version) =>
        fetch(
          "/api/portal/proposal-print?project=alice&version=" + version,
        ).then((r) => r.status),
      shared.versionId,
    ),
    404,
  );
  await page.reload();
  await page.locator("#portal-projects").waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Proposals", exact: true }).click();
  await page.getByText("The studio has not shared a proposal yet.").waitFor();
  await admin("revoke-sessions", { customerId: "alice" });
  assert.equal(
    await page.evaluate(() =>
      fetch("/api/portal/projects").then((r) => r.status),
    ),
    401,
  );
  f.env.PORTAL_ENABLED = "false";
  const fresh = await b.newContext(),
    inactive = await fresh.newPage(),
    before = redemptions;
  await inactive.goto(invite.url);
  await inactive
    .getByText("Customer onboarding is being prepared.", { exact: false })
    .waitFor();
  assert.equal(await inactive.locator("#portal-signin").isHidden(), true);
  assert.equal(new URL(inactive.url()).hash, "");
  assert.equal(redemptions, before);
  assert.deepEqual(errors, []);
  console.log(
    "PASS core customer review: one-time invitation, protected cookie, immutable shared proposal, tenant/owner isolation, no private notes, lost-response deduplication, explicit completion, owner response visibility, withdrawal/revocation, disabled upload/email, inactive public gate and responsive390/1440px. No real email/customer data.",
  );
} finally {
  await b.close();
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  await Promise.all(tasks);
}
