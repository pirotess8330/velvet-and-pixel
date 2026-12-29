import activation from "../data/activation.json" with { type: "json" };
import assert from "node:assert/strict";
import { approvedGovernanceFixture } from "./fixtures/governance.mjs";
import vm from "node:vm";
import { adminScript } from "../admin-ui.mjs";
new vm.Script(adminScript);
import nativeBuild from "../data/native-build.json" with { type: "json" };
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { handleStudio, deliverNotification } from "../worker.mjs";
import { validateInquiry } from "../lib/inquiry.mjs";
import { catalog } from "../lib/pricing.mjs";
const sqlite = new DatabaseSync(":memory:");
for (const { file } of nativeBuild.migrations)
  sqlite.exec(
    readFileSync(new URL("../migrations/" + file, import.meta.url), "utf8"),
  );
sqlite
  .prepare("INSERT INTO studio_release_audits VALUES(?,?,?,?,?)")
  .run(
    "synthetic-release-assessment",
    activation.recoveryAssessmentSource,
    new Date().toISOString(),
    1,
    1,
  );
class Statement {
  constructor(sql, args = []) {
    this.sql = sql;
    this.args = args;
  }
  bind(...args) {
    return new Statement(this.sql, args);
  }
  async first() {
    return sqlite.prepare(this.sql).get(...this.args) || null;
  }
  async all() {
    return { results: sqlite.prepare(this.sql).all(...this.args) };
  }
  async run() {
    return sqlite.prepare(this.sql).run(...this.args);
  }
}
const db = {
  prepare: (sql) => new Statement(sql),
  batch: async (statements) => {
    sqlite.exec("BEGIN");
    try {
      const result = [];
      for (const s of statements) result.push(await s.run());
      sqlite.exec("COMMIT");
      return result;
    } catch (e) {
      sqlite.exec("ROLLBACK");
      throw e;
    }
  },
};
const origin = "https://velvetandpixel.com",
  base = "/admin/marketing/studio";
const env = {
  PUBLIC_ORIGIN: origin,
  STUDIO_ENABLED: "true",
  STUDIO_DB: db,
  STUDIO_TURNSTILE_SITE_KEY: "test-site",
  STUDIO_TURNSTILE_SECRET: "test-secret",
  STUDIO_RATE_SALT: "test-long-private-rate-key",
  STUDIO_NOTIFY_URL: "https://notification.example.invalid/inquiry",
  STUDIO_NOTIFY_TOKEN: "test-only",
  ACCESS_TEAM_DOMAIN: "studio-test.cloudflareaccess.com",
  ACCESS_AUD: "studio-test",
  OWNER_EMAILS: "owner@example.invalid",
};
const keys = await crypto.subtle.generateKey(
  {
    name: "RSASSA-PKCS1-v1_5",
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: "SHA-256",
  },
  true,
  ["sign", "verify"],
);
const jwk = {
  ...(await crypto.subtle.exportKey("jwk", keys.publicKey)),
  kid: "studio-fixture",
};
const b64 = (value) => Buffer.from(value).toString("base64url");
const head = b64(JSON.stringify({ alg: "RS256", kid: jwk.kid })),
  claims = b64(
    JSON.stringify({
      iss: "https://" + env.ACCESS_TEAM_DOMAIN,
      aud: [env.ACCESS_AUD],
      sub: "studio-owner",
      email: env.OWNER_EMAILS,
      exp: Math.floor(Date.now() / 1000) + 600,
      iat: Math.floor(Date.now() / 1000),
    }),
  );
const jwt =
  head +
  "." +
  claims +
  "." +
  b64(
    await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      keys.privateKey,
      Buffer.from(head + "." + claims),
    ),
  );
let captchaCalls = 0,
  notifications = 0,
  notifyOkay = true,
  captchaOkay = true;
const notificationKeys = [];
const fetcher = async (url, options) => {
  if (String(url).includes("/cdn-cgi/access/certs"))
    return Response.json({ keys: [jwk] });
  if (String(url).includes("turnstile/v0/siteverify")) {
    captchaCalls++;
    return Response.json({
      success: captchaOkay,
      hostname: "velvetandpixel.com",
      action: "studio-inquiry",
    });
  }
  assert.equal(String(url), env.STUDIO_NOTIFY_URL);
  assert.equal(options.redirect, "error");
  assert.equal(options.headers.Authorization, "Bearer test-only");
  notifications++;
  notificationKeys.push(options.headers["Idempotency-Key"]);
  const body = JSON.parse(options.body);
  assert.equal(body.type, "studio-inquiry");
  assert(!JSON.stringify(body).includes("@"));
  return new Response("", { status: notifyOkay ? 200 : 503 });
};
function request(path, method = "GET", body, extra = {}) {
  return new Request(origin + path, {
    method,
    headers: {
      ...(method !== "GET"
        ? {
            "Content-Type": "application/json",
            Origin: origin,
            "Sec-Fetch-Site": "same-origin",
            "X-VP-Admin": "1",
          }
        : {}),
      "CF-Connecting-IP": "192.0.2.1",
      ...extra,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const run = (req, e = env) =>
  handleStudio(req, e, { fetcher, governance: approvedGovernanceFixture });
const owner = (path, method = "GET", body) =>
  request(base + path, method, body, { "Cf-Access-Jwt-Assertion": jwt });
const inquiry = () => ({
  name: "Test <script>name</script>",
  businessName: "Test studio",
  email: "hello@example.invalid",
  phone: "",
  professionId: "visual-artists",
  location: "Spokane, WA",
  website: "https://example.invalid/",
  serviceId: "essential-website",
  description: "A real project description for a small portfolio website.",
  objectives: "Present artwork",
  functionality: "Gallery",
  budget: "USD 500",
  timeline: "Flexible",
  interests: "Independent hosting",
  localRequested: true,
  dataConsent: true,
  websiteConfirm: "",
  requestId: crypto.randomUUID(),
  turnstileToken: "fixture-token",
  privacyVersion: "synthetic-test-v1",
});
assert.equal(await run(request("/other/")), null);
assert.equal(
  (await run(request("/api/studio/config"), { PUBLIC_ORIGIN: origin })).status,
  200,
);
assert.equal(
  (
    await (
      await run(request("/api/studio/config"), { PUBLIC_ORIGIN: origin })
    ).json()
  ).enabled,
  false,
);
assert.equal(
  (
    await run(request("/api/studio/inquiries", "POST", inquiry()), {
      PUBLIC_ORIGIN: origin,
    })
  ).status,
  503,
);
assert.equal(
  (
    await run(
      request("/api/studio/inquiries", "POST", inquiry(), {
        Origin: "https://other.invalid",
      }),
    )
  ).status,
  403,
);
assert.equal((await run(request(base + "/api/inquiries"))).status, 401);
assert.equal((await run(owner("/"))).status, 200);
assert.equal((await run(owner("/api/catalog"))).status, 200);
for (const change of [
  { dataConsent: false },
  { professionId: "unknown" },
  { serviceId: "unknown" },
  { website: "javascript:alert(1)" },
  { description: "tiny" },
  { websiteConfirm: "bot" },
  { localRequested: "yes" },
  { unexpected: "field" },
  { selection: { packageId: "business-website" } },
])
  assert.throws(() => validateInquiry({ ...inquiry(), ...change }));
assert.equal(
  (
    await run(
      request("/api/studio/inquiries", "POST", {
        ...inquiry(),
        description: "x".repeat(21000),
      }),
    )
  ).status,
  413,
);
captchaOkay = false;
assert.equal(
  (await run(request("/api/studio/inquiries", "POST", inquiry()))).status,
  400,
);
assert.equal(
  sqlite.prepare("SELECT count(*) AS n FROM studio_inquiries").get().n,
  0,
);
captchaOkay = true;
// The public collection switch remains independent from approved policy review.
assert.equal(
  (
    await (
      await handleStudio(
        request("/api/studio/config"),
        { ...env, STUDIO_ENABLED: "false" },
        { fetcher },
      )
    ).json()
  ).enabled,
  false,
);
assert.equal(
  (
    await run(
      request("/api/studio/inquiries", "POST", {
        ...inquiry(),
        privacyVersion: "stale-policy",
      }),
    )
  ).status,
  409,
);
const first = inquiry();
const response = await run(request("/api/studio/inquiries", "POST", first));
assert.equal(response.status, 201);
const accepted = await response.json();
assert.equal(accepted.accepted, true);
assert.equal(
  sqlite.prepare("SELECT count(*) AS n FROM studio_customers").get().n,
  1,
);
assert.equal(notifications, 1);
assert.equal(
  (await run(request("/api/studio/inquiries", "POST", first))).status,
  200,
);
assert.equal(notifications, 1);
assert.equal(captchaCalls, 2);
const list = await (await run(owner("/api/inquiries"))).json();
assert.equal(list.inquiries.length, 1);
assert.equal(list.inquiries[0].notification_state, "sent");
const id = accepted.reference;
assert.equal(
  (await run(owner("/api/inquiries/" + id, "PUT", { status: "reviewing" })))
    .status,
  200,
);
assert.equal(
  (await run(owner("/api/inquiries/" + id, "PUT", { status: "sent" }))).status,
  400,
);
assert.equal(
  (
    await run(
      owner("/api/inquiries/" + id + "/notes", "POST", {
        body: "Private <img src=x> note",
      }),
    )
  ).status,
  201,
);
const estimate = await run(
  owner("/api/inquiries/" + id + "/estimate", "POST", {
    packageId: "essential-website",
    professionId: "visual-artists",
    localRequested: true,
    upgrades: [],
    recurringIds: [],
  }),
);
assert.equal(estimate.status, 201);
const quote = await estimate.json();
assert.equal(quote.oneTimeCents, 25000);
assert.equal(quote.binding, false);
assert.equal(quote.milestones.status, "proposed-not-contractual");
const detail = await (await run(owner("/api/inquiries/" + id))).json();
assert.equal(detail.notes[0].body, "Private <img src=x> note");
assert.equal(detail.quotes.length, 1);
const csrf = request(
  base + "/api/inquiries/" + id,
  "PUT",
  { status: "closed" },
  { "Cf-Access-Jwt-Assertion": jwt, "X-VP-Admin": "0" },
);
assert.equal((await run(csrf)).status, 403);
const draft = structuredClone(catalog);
draft.revision = "test-private-2";
draft.packages[0].standardCents = 35000;
assert.equal(
  (await run(owner("/api/catalog-drafts", "POST", draft))).status,
  201,
);
assert.equal(
  (await (await run(owner("/api/catalog"))).json()).catalog.packages[0]
    .standardCents,
  30000,
);
const extra = structuredClone(draft);
extra.hidden = "bad";
assert.equal(
  (await run(owner("/api/catalog-drafts", "POST", extra))).status,
  400,
);
notifyOkay = false;
const second = inquiry();
second.email = "other@example.invalid";
const accepted2 = await run(request("/api/studio/inquiries", "POST", second));
assert.equal(accepted2.status, 201);
const outbox = sqlite
  .prepare("SELECT id FROM studio_outbox WHERE state='failed'")
  .get();
assert(outbox);
await deliverNotification(env, outbox.id, fetcher, approvedGovernanceFixture);
await deliverNotification(env, outbox.id, fetcher, approvedGovernanceFixture);
const before = notifications;
assert.equal(
  await deliverNotification(env, outbox.id, fetcher, approvedGovernanceFixture),
  false,
);
assert.equal(notifications, before);
assert.equal(new Set(notificationKeys.slice(1)).size, 1);
assert.equal(
  (await run(request("/api/studio/inquiries", "POST", first))).status,
  200,
);
assert.equal(
  (await run(request("/api/studio/inquiries", "POST", inquiry()))).status,
  429,
);
assert.equal(
  sqlite.prepare("SELECT count(*) AS n FROM studio_inquiries").get().n,
  2,
);
assert.equal(
  sqlite
    .prepare(
      "SELECT count(*) AS n FROM studio_rate_limits WHERE key LIKE '%192.0.2.1%'",
    )
    .get().n,
  0,
);
// Business/publication and eligibility decisions are private, versioned and separate.
assert.equal((await run(request(base + "/api/community"))).status, 401);
assert.equal(
  (await run(owner("/api/community/initialize", "POST", {}))).status,
  200,
);
assert.equal(
  (await run(owner("/api/community/initialize", "POST", {}))).status,
  200,
);
let community = await (await run(owner("/api/community"))).json();
assert.equal(community.businesses.length, 1);
assert.equal(community.projects.length, 1);
const businessRow = community.businesses[0],
  businessRecord = JSON.parse(businessRow.profile);
assert.equal(businessRecord.publication.status, "approved");
assert.equal(
  sqlite.prepare("SELECT count(*) AS n FROM studio_record_history").get().n,
  2,
);
let exported = await (
  await run(
    owner("/api/community/export", "POST", { revision: "public-test-1" }),
  )
).json();
assert.equal(exported.snapshot.businesses[0].id, "heartbreaker-tattoo");
assert.equal(
  (
    await run(
      owner("/api/businesses/heartbreaker-tattoo", "PUT", {
        expectedVersion: 0,
        record: businessRecord,
      }),
    )
  ).status,
  409,
);
businessRecord.description += " Owner-reviewed draft change.";
assert.equal(
  (
    await run(
      owner("/api/businesses/heartbreaker-tattoo", "PUT", {
        expectedVersion: 1,
        record: businessRecord,
        legalName: "PRIVATE LEGAL BUSINESS NAME",
      }),
    )
  ).status,
  200,
);
exported = await (
  await run(
    owner("/api/community/export", "POST", { revision: "public-test-2" }),
  )
).json();
assert.equal(exported.snapshot.businesses.length, 0);
assert.equal(exported.snapshot.projects.length, 0);
assert.equal(
  (
    await run(
      owner("/api/businesses/heartbreaker-tattoo/review", "POST", {
        expectedVersion: 2,
        state: "published",
        authorizationReference: "test-owner",
      }),
    )
  ).status,
  400,
);
assert.equal(
  (
    await run(
      owner("/api/businesses/heartbreaker-tattoo/review", "POST", {
        expectedVersion: 2,
        state: "ready-for-review",
      }),
    )
  ).status,
  200,
);
assert.equal(
  (
    await run(
      owner("/api/businesses/heartbreaker-tattoo/review", "POST", {
        expectedVersion: 3,
        state: "approved",
      }),
    )
  ).status,
  400,
);
assert.equal(
  (
    await run(
      owner("/api/businesses/heartbreaker-tattoo/review", "POST", {
        expectedVersion: 3,
        state: "approved",
        authorizationReference: "test-owner-explicit-approval",
      }),
    )
  ).status,
  200,
);
assert.equal(
  (
    await run(
      owner("/api/businesses/heartbreaker-tattoo/review", "POST", {
        expectedVersion: 4,
        state: "published",
        authorizationReference: "test-owner-explicit-approval",
      }),
    )
  ).status,
  400,
);
const eligibility = {
  businessId: "heartbreaker-tattoo",
  professionId: "tattoo-professionals",
  location: "Spokane, Washington",
  state: "approved",
  verificationMethod: "owner-manual-review",
  verifiedAt: "2026-12-19",
  locationQualifies: true,
  independentCreative: true,
  notes: "PRIVATE VERIFICATION NOTES",
};
const savedQuote = sqlite
  .prepare("SELECT estimate FROM studio_preliminary_quotes LIMIT 1")
  .get().estimate;
assert.equal(
  (
    await run(
      owner("/api/eligibility", "POST", {
        ...eligibility,
        professionId: "independent-businesses",
        independentBusiness: true,
      }),
    )
  ).status,
  200,
);
assert.equal(
  (
    await run(
      owner("/api/eligibility", "POST", {
        ...eligibility,
        locationQualifies: false,
      }),
    )
  ).status,
  400,
);
assert.equal(
  (await run(owner("/api/eligibility", "POST", eligibility))).status,
  200,
);
assert.equal(
  sqlite.prepare("SELECT estimate FROM studio_preliminary_quotes LIMIT 1").get()
    .estimate,
  savedQuote,
);
assert.throws(
  () =>
    sqlite.exec("UPDATE studio_eligibility_reviews SET state='not-eligible'"),
  /immutable/,
);
exported = await (
  await run(
    owner("/api/community/export", "POST", { revision: "public-test-3" }),
  )
).json();
assert.equal(exported.snapshot.businesses.length, 1);
assert(!JSON.stringify(exported).includes("PRIVATE"));
assert(!JSON.stringify(exported).includes("studio-owner"));
const history = await (
  await run(owner("/api/businesses/heartbreaker-tattoo/history"))
).json();
assert.equal(history.history.length, 4);
const wrongKey = await run(
  owner("/api/community/export", "POST", {
    revision: "public-test-4",
    includePrivate: true,
  }),
);
assert.equal(wrongKey.status, 400);
console.log(
  "PASS independent publication/material/permission gates, explicit owner review, optimistic conflicts, atomic record history, private legal/eligibility data, immutable eligibility history and unchanged stored estimates.",
);

// A storage outage never produces acceptance or a notification.
assert.equal(
  (
    await run(
      request("/api/studio/inquiries", "POST", inquiry(), {
        "CF-Connecting-IP": "192.0.2.2",
      }),
      {
        ...env,
        STUDIO_DB: {
          prepare() {
            throw Error("private database failure");
          },
        },
      },
    )
  ).status,
  503,
);
console.log(
  "PASS studio inquiry validation, Access protection, origin/CSRF, spam/rate limits, durable acceptance, idempotency, customer/status/notes/draft estimates/catalogue, private notification references and bounded retries. No real emails or external calls.",
);
