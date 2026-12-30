import activation from "../../data/activation.json" with { type: "json" };
import nativeBuild from "../../data/native-build.json" with { type: "json" };
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { schemaVersion } from "../../portal/questionnaire.mjs";
import { handlePortal } from "../../portal/worker.mjs";
import { approvedGovernanceFixture } from "./governance.mjs";
export function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  for (const { file } of nativeBuild.migrations)
    sqlite.exec(
      readFileSync(
        new URL("../../migrations/" + file, import.meta.url),
        "utf8",
      ),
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
  let batchTail = Promise.resolve();
  const db = {
    prepare: (sql) => new Statement(sql),
    batch: (ss) => {
      const task = batchTail.then(async () => {
        sqlite.exec("BEGIN");
        try {
          const rs = [];
          for (const s of ss) rs.push(await s.run());
          sqlite.exec("COMMIT");
          return rs;
        } catch (e) {
          sqlite.exec("ROLLBACK");
          throw e;
        }
      });
      batchTail = task.catch(() => {});
      return task;
    },
  };
  const time = Math.floor(Date.now() / 1000);
  for (const c of ["alice", "bob"]) {
    sqlite
      .prepare("INSERT INTO studio_customers VALUES(?,?,?,?,?)")
      .run(c, c + "@example.invalid", c, c + " business", "2026-12-19");
    sqlite
      .prepare("INSERT INTO studio_businesses VALUES(?,?,?,?,?,?,?,?)")
      .run(
        c,
        c,
        "",
        JSON.stringify({ name: c }),
        1,
        "fixture",
        "2026-12-19",
        "2026-12-19",
      );
    sqlite
      .prepare("INSERT INTO studio_projects VALUES(?,?,?,?,?,?,?)")
      .run(
        c,
        c,
        JSON.stringify({ title: c + " project", privateNote: "DO-NOT-EXPOSE" }),
        1,
        "fixture",
        "2026-12-19",
        "2026-12-19",
      );
    sqlite
      .prepare("INSERT INTO studio_portal_memberships VALUES(?,?,?,?,?)")
      .run(c, c, "active", "fixture", time);
    sqlite
      .prepare("INSERT INTO studio_portal_questionnaires VALUES(?,?,0,?,?,?,?)")
      .run(c, schemaVersion, "{}", "draft", time, c);
  }
  const objects = new Map(),
    bucket = {
      put: async (k, b) => objects.set(k, b),
      get: async (k) => (objects.has(k) ? { body: objects.get(k) } : null),
      delete: async (k) => objects.delete(k),
    };
  const env = {
    PUBLIC_ORIGIN: "https://portal.example.invalid",
    STUDIO_DB: db,
    STUDIO_PRIVATE_ASSETS: bucket,
    PORTAL_RATE_SALT: "synthetic-test-only",
    PORTAL_ENABLED: "true",
    PORTAL_EMAIL_ENABLED: "false",
    PORTAL_UPLOADS_ENABLED: "true",
    PORTAL_EMAIL_URL: "",
    PORTAL_EMAIL_TOKEN: "",
  };
  const portalReview = {
    status: "approved",
    privacyPolicyVersion: "synthetic-test-v1",
    approvedCapabilities: { core: true, uploads: true, customerEmail: true },
    ...Object.fromEntries(
      [
        "approvalReference",
        "authenticationReviewReference",
        "transactionalEmailProvider",
        "processorReviewReference",
        "retentionAndDeletionReference",
        "privateStorageReviewReference",
        "recoveryProcedureReference",
      ].map((k) => [k, "synthetic-fixture-only"]),
    ),
  };
  const options = { governance: approvedGovernanceFixture, portalReview };
  let cookie = "";
  async function request(path, method = "GET", b, extra = {}) {
    const r = new Request(env.PUBLIC_ORIGIN + "/api/portal/" + path, {
      method,
      headers: {
        Origin: env.PUBLIC_ORIGIN,
        "Content-Type": "application/json",
        "X-VP-Portal": "1",
        "CF-Connecting-IP": "192.0.2.1",
        Cookie: cookie,
        ...extra,
      },
      body: b === undefined ? undefined : JSON.stringify(b),
    });
    return handlePortal(r, env, options);
  }
  return {
    sqlite,
    env,
    options,
    objects,
    request,
    setCookie: (v) => (cookie = v),
  };
}

export async function ownerFixture(env) {
  env.ACCESS_TEAM_DOMAIN = "portal-fixture.cloudflareaccess.com";
  env.ACCESS_AUD = "portal-test-only";
  env.OWNER_EMAILS = "owner@example.invalid";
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
    kid: "portal-owner-fixture",
  };
  const enc = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const head = enc({ alg: "RS256", kid: jwk.kid }),
    claims = enc({
      iss: "https://" + env.ACCESS_TEAM_DOMAIN,
      aud: [env.ACCESS_AUD],
      sub: "portal-owner",
      email: env.OWNER_EMAILS,
      exp: Math.floor(Date.now() / 1000) + 3600,
      iat: Math.floor(Date.now() / 1000),
    });
  const jwt =
    head +
    "." +
    claims +
    "." +
    Buffer.from(
      await crypto.subtle.sign(
        "RSASSA-PKCS1-v1_5",
        keys.privateKey,
        Buffer.from(head + "." + claims),
      ),
    ).toString("base64url");
  const fetcher = async (u) => {
    if (
      String(u) ===
      "https://" + env.ACCESS_TEAM_DOMAIN + "/cdn-cgi/access/certs"
    )
      return Response.json({ keys: [jwk] });
    throw Error("Unexpected external request in isolated portal fixture.");
  };
  return { jwt, fetcher };
}
