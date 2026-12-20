import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import config from "../astro.config.mjs";
import { businessNetworkBusinesses } from "../commercial/lib/community.mjs";
import { legalRegistry } from "../commercial/lib/legal.mjs";

const origin = "https://velvetandpixel.com";
const legacy = "https://pirotess8330.github.io/velvet-and-pixel/";
assert.equal(config.site, origin);
assert.equal(config.base, "/");
assert.equal(
  fs.readFileSync("dist/CNAME", "utf8").trim(),
  "velvetandpixel.com",
);
const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
    );
const pages = walk("dist").filter(
  (p) =>
    p.endsWith(".html") && !/^google[a-zA-Z0-9]+\.html$/.test(path.basename(p)),
);
for (const file of pages) {
  const html = fs.readFileSync(file, "utf8");
  const route = path
    .relative("dist", file)
    .replaceAll(path.sep, "/")
    .replace(/index\.html$/, "");
  const business = businessNetworkBusinesses.find(
    (b) => route === "spokane-creative-network/" + b.slug + "/",
  );
  const policy = legalRegistry.policies.find((p) =>
    p.legacyRoutes?.includes("/" + route),
  );
  const canonicalRoute = business
    ? "spokane-local-business-network/" + business.slug + "/"
    : policy
      ? policy.route.slice(1)
      : route;
  assert(
    html.includes(`rel="canonical" href="${origin}/${canonicalRoute}"`),
    file + " canonical",
  );
  assert(
    html.includes(`property="og:url" content="${origin}/${canonicalRoute}"`),
    file + " social URL",
  );
  assert(!html.includes(legacy), file + " still uses old studio URLs");
  assert(
    !/\b(?:href|src)="\/velvet-and-pixel\//.test(html),
    file + " still uses old base path",
  );
}
const media = JSON.parse(fs.readFileSync("dist/email-media/manifest.json"));
assert.equal(media.manifestUrl, origin + "/email-media/manifest.json");
assert(
  fs
    .readFileSync("dist/robots.txt", "utf8")
    .includes(origin + "/sitemap-index.xml"),
);
assert(!fs.readFileSync("dist/sitemap-0.xml", "utf8").includes(legacy));
console.log(
  `PASS: ${pages.length} pages use the apex/root canonical, social URLs and links; CNAME, sitemap, robots and email manifest match.`,
);

if (process.argv.includes("--live")) {
  for (const file of pages) {
    const route = path
      .relative("dist", file)
      .replaceAll(path.sep, "/")
      .replace(/index\.html$/, "");
    const url = origin + "/" + route;
    const r = await fetch(url, { redirect: "manual" });
    assert.equal(r.status, 200, url);
    const html = await r.text();
    assert(
      html.includes(`rel="canonical" href="${url}"`),
      url + " live canonical",
    );
  }
  for (const name of [
    "sitemap-index.xml",
    "sitemap-0.xml",
    "robots.txt",
    ...walk("dist")
      .map((p) => path.relative("dist", p))
      .filter((p) => /^google[a-zA-Z0-9]+\.html$/.test(p)),
  ]) {
    const r = await fetch(origin + "/" + name, { redirect: "manual" });
    assert.equal(r.status, 200, name);
    assert.equal(
      await r.text(),
      fs.readFileSync("dist/" + name, "utf8"),
      name + " live content",
    );
  }
  for (const url of [
    origin.replace("https:", "http:") + "/",
    "https://www.velvetandpixel.com/apps/",
    legacy,
    legacy + "apps/",
  ]) {
    const first = await fetch(url, { redirect: "manual" });
    assert(
      [301, 308].includes(first.status),
      url + " must permanently redirect",
    );
    const final = await fetch(url);
    assert.equal(final.status, 200, url);
    assert.equal(
      final.url,
      origin + (url.endsWith("/apps/") ? "/apps/" : "/"),
      url + " destination",
    );
  }
  for (const a of media.assets) {
    const oldUrl = legacy + "email-media/" + a.path;
    const r = await fetch(oldUrl);
    assert.equal(r.status, 200, oldUrl);
    assert.equal(r.url, a.url, oldUrl + " final path");
    assert(r.headers.get("content-type")?.startsWith(a.mimeType));
    assert.equal(
      crypto
        .createHash("sha256")
        .update(Buffer.from(await r.arrayBuffer()))
        .digest("hex"),
      a.sha256,
      oldUrl + " bytes",
    );
  }
  console.log(
    `PASS: live HTTPS pages, www/HTTP/legacy redirects, indexing files and all ${media.assets.length} old email images retain expected paths and bytes.`,
  );
}
