// Development-only entry. Deploy exclusively to the confirmed owner-private sample Site.
// This is never imported by the production marketing Worker or public static build.
import assets from "portal-preview-assets";
import { handlePortal, issueToken } from "../portal/worker.mjs";
import { portalAdminHtml, portalAdminScript } from "../portal/admin-ui.mjs";
import { approvedGovernanceFixture } from "../test/fixtures/governance.mjs";
const project = "sample-portfolio",
  customer = "sample-customer",
  business = "sample-business";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};
const html = (body) =>
  new Response(body, {
    headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
  });
const banner = `<aside style="position:relative;z-index:10;background:#2a1022;border-bottom:1px solid #dd5a9e;padding:12px 18px;color:#fff;font:14px/1.5 system-ui"><strong>Private interactive review · Sample data only</strong><br>No invitations, emails, binding acceptance or payments. Please use harmless sample files. <a style="color:#ffb5d8" href="/review/">Review home</a> · <a style="color:#ffb5d8" href="/preview/customer">Customer view</a> · <a style="color:#ffb5d8" href="/admin/marketing/studio/portal">Owner HQ</a></aside>`;
const hub = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Interactive customer portal review · Velvet & Pixel</title><style>body{margin:0;background:#09090b;color:#f6f0f3;font:17px/1.65 system-ui}main{max-width:880px;padding:30px 22px 60px;margin:auto}h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.15}h1{font-size:clamp(2.5rem,7vw,4rem)}em,a{color:#ff7db8}section{border-top:1px solid #4c3444;padding:22px 0;margin-top:24px}.actions{display:flex;flex-wrap:wrap;gap:14px}.button,button{display:inline-block;text-decoration:none;border:1px solid #ff5ba3;background:#191018;color:white;padding:13px 18px;font:inherit;min-height:44px;box-sizing:border-box;cursor:pointer}a:focus-visible,button:focus-visible{outline:3px solid #ffbad9;outline-offset:4px}li{margin:10px 0}small{font-size:14px;color:#d1c3cb}</style></head><body>${banner}<main><p>VELVET & PIXEL · OWNER WORKSPACE</p><h1>Let's build <em>something.</em></h1><p>Try the actual onboarding screens with a separate sample database. Switch between the customer's workspace and the owner's administrative view.</p><div class="actions"><a class="button" href="/preview/customer">Open sample customer portal</a><a class="button" href="/admin/marketing/studio/portal">Open owner onboarding HQ</a></div><section><h2>Start here—no long checklist required.</h2><ol><li>Open Owner HQ and begin with Overview. It explains what is waiting and where to go next.</li><li>Choose Requirements, Files or Proposal to explore one task at a time. Setup checks are grouped preparation notes; you do not need to complete them all to review this demo.</li><li>Open the customer view when you want to see what the customer receives. Your private notes are kept separate.</li></ol><p>This is a fictional customer and project. Earlier testing activity and your sample edits are saved, so old invitation links, files and proposal versions may already be present.</p><p>You can first review whether the wording and steps make sense. Optional functional testing can follow. The example button below fills only an untouched questionnaire; it never replaces your existing answers.</p><form id="example-form" method="post" action="/preview/example"><button>Load a completed example questionnaire</button></form><small>This fills only an untouched sample draft, so you can quickly test submission and review. It never replaces answers you have started.</small></section><section><h2>Available in this review</h2><p>Readable questionnaire answers, clear file-review states, a next-action overview, guided proposal writing with private autosave and customer-view preview before sharing, customer feedback, private uploads, grouped preparation checks and preserved history.</p><h2>Later stages</h2><p>Formal agreements, quote acceptance, invoicing, payments, ownership handoff and recurring-service reports are not implemented in this preview. No PDF editing is required for the operational screens.</p><p><a href="https://velvet-pixel-studio-expansion-review.mightycoil1.chatgpt.site/">Open the full studio website design review</a></p></section></main><script>document.getElementById("example-form").addEventListener("submit",async e=>{e.preventDefault();const button=e.currentTarget.querySelector("button");button.disabled=true;try{const response=await fetch("/preview/example",{method:"POST",headers:{"X-VP-Preview":"1","Content-Type":"application/json"},body:"{}"});if(!response.ok)throw Error("Unable to load the example. Please refresh and try again.");location.assign("/preview/customer");}catch(error){button.disabled=false;button.textContent=error.message;}});</script></body></html>`;
let identityPromise;
async function identity() {
  if (!identityPromise)
    identityPromise = (async () => {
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
        kid: crypto.randomUUID(),
      };
      const enc = (v) =>
        btoa(JSON.stringify(v))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
          .replaceAll("=", "");
      const head = enc({ alg: "RS256", kid: jwk.kid }),
        time = Math.floor(Date.now() / 1000),
        claims = enc({
          iss: "https://portal-review.cloudflareaccess.com",
          aud: ["sample-review"],
          sub: "sample-owner",
          email: "owner@example.invalid",
          iat: time,
          exp: time + 3600,
        });
      const signature = new Uint8Array(
        await crypto.subtle.sign(
          "RSASSA-PKCS1-v1_5",
          keys.privateKey,
          new TextEncoder().encode(head + "." + claims),
        ),
      );
      const jwt =
        head +
        "." +
        claims +
        "." +
        btoa(String.fromCharCode(...signature))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
          .replaceAll("=", "");
      return { jwt, jwk, expires: time + 3500 };
    })();
  const data = await identityPromise;
  if (data.expires < Date.now() / 1000) {
    identityPromise = null;
    return identity();
  }
  return data;
}
async function seed(db) {
  const date = "2026-12-19T00:00:00Z",
    permission = {
      arrangement: "confidential",
      basis: null,
      reference: null,
      effectiveDate: null,
      agreementVersion: null,
      channels: [],
      approvedMaterials: [],
      exceptions: [],
      testimonialAuthorized: false,
      nonpublicCaseStudyAuthorized: false,
    },
    publication = {
      status: "draft",
      reviewedBy: null,
      authorizationReference: null,
      restrictions: ["Synthetic private review only."],
    };
  const profile = {
    id: business,
    name: "Sample Creative Studio",
    slug: business,
    categories: [
      {
        id: "visual-artists",
        name: "Visual artist",
        professionId: "visual-artists",
      },
    ],
    city: "Spokane",
    region: "Washington",
    description: "Synthetic review business, not a real customer.",
    websiteUrl: "",
    socials: [],
    logo: null,
    promotionalImages: [],
    relationship: "sample-only",
    relationshipDisclosure: "Sample review data only.",
    projectIds: [project],
    permission,
    publication,
    createdAt: date,
    updatedAt: date,
  };
  const p = {
    id: project,
    businessId: business,
    title: "Sample portfolio website",
    slug: project,
    serviceCategory: "website-development",
    description: "Synthetic onboarding and nonbinding proposal review.",
    deliverables: [],
    publicUrl: "",
    screenshots: [],
    completionDate: null,
    agreementVersion: null,
    confidentiality: "confidential",
    permission,
    publication,
    evidence: [],
    createdAt: date,
    updatedAt: date,
  };
  await db.batch([
    db
      .prepare(
        "INSERT INTO studio_customers VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      )
      .bind(
        customer,
        "sample@example.invalid",
        "Sample Customer",
        "Sample Creative Studio",
        date,
      ),
    db
      .prepare(
        "INSERT INTO studio_businesses VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      )
      .bind(
        business,
        customer,
        "",
        JSON.stringify(profile),
        1,
        "sample-owner",
        date,
        date,
      ),
    db
      .prepare(
        "INSERT INTO studio_projects VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      )
      .bind(
        project,
        business,
        JSON.stringify(p),
        1,
        "sample-owner",
        date,
        date,
      ),
    db
      .prepare(
        "INSERT INTO studio_portal_memberships VALUES(?,?,'active','sample-owner',0) ON CONFLICT(project_id,customer_id) DO NOTHING",
      )
      .bind(project, customer),
    db
      .prepare(
        "INSERT INTO studio_portal_questionnaires VALUES(?,1,0,'{}','draft',0,'sample-owner') ON CONFLICT(project_id) DO NOTHING",
      )
      .bind(project),
  ]);
}
const portalReview = {
  status: "approved",
  ...Object.fromEntries(
    [
      "approvalReference",
      "authenticationReviewReference",
      "transactionalEmailProvider",
      "processorReviewReference",
      "retentionAndDeletionReference",
      "privateStorageReviewReference",
      "recoveryProcedureReference",
    ].map((k) => [k, "synthetic-private-preview-only"]),
  ),
};
function mutation(request) {
  const u = new URL(request.url);
  return (
    request.headers.get("Origin") === u.origin &&
    !["cross-site", "same-site"].includes(request.headers.get("Sec-Fetch-Site"))
  );
}
export default {
  async fetch(request, bindings, ctx) {
    try {
      const u = new URL(request.url),
        path = u.pathname;
      const asset = assets[path];
      if (asset) {
        const bytes = Uint8Array.from(atob(asset.data), (c) => c.charCodeAt(0));
        return new Response(bytes, {
          headers: { ...headers, "Content-Type": asset.type },
        });
      }
      if (path === "/robots.txt")
        return new Response("User-agent: *\nDisallow: /\n", { headers });
      if (path === "/" || path === "/review/" || path === "/review")
        return html(hub);
      if (!bindings.DB || !bindings.BUCKET)
        return html(
          "<h1>Preparing private review storage</h1><p>Database or file storage binding is not available.</p>",
        );
      const env = {
        PUBLIC_ORIGIN: u.origin,
        STUDIO_DB: bindings.DB,
        STUDIO_PRIVATE_ASSETS: bindings.BUCKET,
        PORTAL_ENABLED: "true",
        PORTAL_EMAIL_ENABLED: "false",
        PORTAL_RATE_SALT: "isolated-sample-review-rate-keys-only",
        ACCESS_TEAM_DOMAIN: "portal-review.cloudflareaccess.com",
        ACCESS_AUD: "sample-review",
        OWNER_EMAILS: "owner@example.invalid",
      };
      await seed(bindings.DB);
      const signed = await identity();
      const fetcher = async (url) => {
        if (
          String(url) ===
          "https://portal-review.cloudflareaccess.com/cdn-cgi/access/certs"
        )
          return Response.json({ keys: [signed.jwk] });
        throw Error("External delivery is disabled in the sample preview.");
      };
      if (path === "/preview/customer") {
        await env.STUDIO_DB.prepare(
          "UPDATE studio_portal_memberships SET state='active' WHERE project_id=? AND customer_id=?",
        )
          .bind(project, customer)
          .run();
        const link = await issueToken(env, customer, project, "sample-preview");
        return new Response(null, {
          status: 303,
          headers: { ...headers, Location: link.url },
        });
      }
      if (path === "/preview/example" && request.method === "POST") {
        if (!mutation(request) || request.headers.get("X-VP-Preview") !== "1")
          return new Response("Same-origin request required.", {
            status: 403,
            headers,
          });
        const answers = {
          businessName: "Sample Creative Studio",
          profession: "Visual artist",
          location: "Spokane, Washington",
          description:
            "A synthetic creative studio used only to review the portal.",
          types: ["portfolio"],
          summary:
            "A portfolio with a gallery and commission inquiry information.",
          goals: ["visibility", "portfolio"],
          style: "Editorial typography, rich artwork and simple navigation.",
          pages: "Home, portfolio, about and contact.",
          galleries: "Three categories with around 25 images.",
          sensitive: "no",
          hosting: "recommendation",
          seo: ["technical-readiness"],
          budget: "Around $500",
          eligibility: "request-review",
        };
        await env.STUDIO_DB.prepare(
          "UPDATE studio_portal_questionnaires SET answers=?,revision=revision+1,updated_at=?,updated_by='sample-owner' WHERE project_id=? AND revision=0 AND state='draft'",
        )
          .bind(JSON.stringify(answers), Math.floor(Date.now() / 1000), project)
          .run();
        return Response.json({ ready: true }, { headers });
      }
      if (path === "/portal" || path === "/portal/")
        return html(
          assets["/portal/index.html"]
            ? new TextDecoder()
                .decode(
                  Uint8Array.from(
                    atob(assets["/portal/index.html"].data),
                    (c) => c.charCodeAt(0),
                  ),
                )
                .replace("<body>", "<body>" + banner)
            : "<h1>Portal shell missing</h1>",
        );
      if (
        path === "/admin/marketing/studio" ||
        path === "/admin/marketing/studio/"
      )
        return new Response(null, {
          status: 303,
          headers: { ...headers, Location: "/admin/marketing/studio/portal" },
        });
      if (path === "/admin/marketing/studio/portal")
        return html(portalAdminHtml.replace("<body>", "<body>" + banner));
      if (path === "/admin/marketing/studio/portal/app.js")
        return new Response(portalAdminScript, {
          headers: {
            ...headers,
            "Content-Type": "text/javascript; charset=utf-8",
          },
        });
      const requestHeaders = new Headers(request.headers);
      if (!requestHeaders.has("CF-Connecting-IP"))
        requestHeaders.set("CF-Connecting-IP", "192.0.2.1");
      if (path.startsWith("/admin/marketing/"))
        requestHeaders.set("Cf-Access-Jwt-Assertion", signed.jwt);
      const internal = new Request(request, { headers: requestHeaders });
      const response = await handlePortal(internal, env, {
        fetcher,
        waitUntil: (p) => ctx.waitUntil(p),
        governance: approvedGovernanceFixture,
        portalReview,
      });
      if (response) {
        const h = new Headers(response.headers);
        h.set("X-Robots-Tag", "noindex, nofollow");
        return new Response(response.body, {
          status: response.status,
          headers: h,
        });
      }
      return new Response(null, {
        status: 303,
        headers: {
          ...headers,
          Location:
            "https://velvet-pixel-studio-expansion-review.mightycoil1.chatgpt.site" +
            path +
            u.search,
        },
      });
    } catch {
      return new Response(
        "The sample workspace could not complete this request. Return to /review/ and try again.",
        { status: 503, headers },
      );
    }
  },
};
