import { readdir, readFile, stat } from "node:fs/promises";
import assert from "node:assert/strict";
import path from "node:path";
import config from "../astro.config.mjs";
import {
  productWebsites,
  isPublicWebsite,
} from "../src/data/product-websites.ts";
const publicProductURLs = new Set(
  productWebsites.filter(isPublicWebsite).map((site) => site.url),
);
const root = path.resolve("dist");
const portalShell = await readFile(path.join(root, "portal/index.html"), "utf8");
const portalScripts = [...portalShell.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
assert.ok(portalScripts.some((script) => /src="[^" ]*SiteNavigation\.astro_[^"]+\.js"/.test(script[1])), "Portal mobile menu must be an external same-origin script allowed by its CSP");
assert.ok(portalScripts.every((script) => !script[2].trim()), "Portal must not rely on inline scripts blocked by its CSP");
const base = `${(config.base || "/").replace(/\/+$/, "")}/`;
const origin = new URL(config.site).origin;
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((e) =>
        e.isDirectory() ? walk(path.join(dir, e.name)) : path.join(dir, e.name),
      ),
    )
  ).flat();
}
const files = await walk(root);
const htmlFiles = files.filter(
  (f) =>
    f.endsWith(".html") && !/^google[a-zA-Z0-9]+\.html$/.test(path.basename(f)),
);
let checked = 0;
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  assert.match(html, /<html lang="en"/);
  for (const website of productWebsites.filter(
    (site) => !isPublicWebsite(site),
  ))
    assert.ok(
      !html.includes(`href="${website.url}"`),
      `${file}: unverified standalone website link`,
    );
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]+"/);
  assert.equal(
    (html.match(/<h1[\s>]/g) || []).length,
    1,
    `${file}: exactly one H1`,
  );
  const route = path
    .relative(root, file)
    .replaceAll(path.sep, "/")
    .replace(/index\.html$/, "");
  for (const match of html.matchAll(/\b(href|src|srcset)="([^"]+)"/g)) {
    const links =
      match[1] === "srcset"
        ? match[2].split(",").map((v) => v.trim().split(/\s+/)[0])
        : [match[2]];
    for (const link of links) {
      if (/^(mailto:|data:|tel:)/.test(link)) continue;
      const target = new URL(link, `${origin}${base}${route}`);
      if (target.origin !== origin) continue;
      if (publicProductURLs.has(target.href)) continue;
      assert.ok(
        target.pathname.startsWith(base),
        `${file}: escaped base path: ${link}`,
      );
      const rel = decodeURIComponent(target.pathname.slice(base.length));
      let dest = path.join(root, rel);
      try {
        if ((await stat(dest)).isDirectory())
          dest = path.join(dest, "index.html");
        await stat(dest);
      } catch {
        assert.fail(`${file}: missing target ${link}`);
      }
      if (target.hash && dest.endsWith(".html")) {
        const content = await readFile(dest, "utf8");
        assert.ok(
          content.includes(`id="${decodeURIComponent(target.hash.slice(1))}"`),
          `${file}: missing anchor ${link}`,
        );
      }
      checked++;
    }
  }
  assert.doesNotMatch(
    html,
    /<script[^>]+src="https?:/,
    "No third-party runtime scripts",
  );
}
for (const route of [
  "index.html",
  "apps/index.html",
  "apps/before-after-studio/index.html",
  "privacy/before-after-studio/index.html",
  "privacy/tattoo-flash-organizer/index.html",
  "privacy/wheres-my-stuff/index.html",
  "support/index.html",
  "404.html",
  "robots.txt",
  "sitemap-index.xml",
])
  assert.ok(files.includes(path.join(root, route)), `Missing ${route}`);
const policy = await readFile(
  path.join(root, "privacy/before-after-studio/index.html"),
  "utf8",
);
for (const text of [
  "November 6, 2026",
  "velvetandpixel@gmail.com",
  "crash-reporting",
  "Google Play",
  "Velvet & Pixel",
])
  assert.ok(policy.includes(text));
console.log(
  `Passed: ${htmlFiles.length} pages, ${checked} local links/assets, required routes, metadata and policy checks.`,
);

// Verify discoverable static content and the generated SEO contract.
const titles = new Set();
const descriptions = new Set();
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const description = html.match(
    /<meta name="description" content="([^"]+)"/,
  )[1];
  assert.ok(!titles.has(title), `Duplicate title: ${file}`);
  assert.ok(!descriptions.has(description), `Duplicate description: ${file}`);
  titles.add(title);
  descriptions.add(description);
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(canonical?.startsWith(`${origin}${base}`), `${file}: canonical must use configured production origin/base`);
  for (const property of ["og:title", "og:description", "og:url", "og:image"])
    assert.ok(
      html.includes(`property="${property}"`),
      `${file}: missing ${property}`,
    );
}
const product = await readFile(
  path.join(root, "apps/before-after-studio/index.html"),
  "utf8",
);
const data = JSON.parse(
  product.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
);
assert.equal(data["@type"], "SoftwareApplication");
assert.equal(data.operatingSystem, "Android");
assert.ok(!data.offers && !data.aggregateRating);
assert.equal(
  data.downloadUrl,
  "https://play.google.com/store/apps/details?id=com.velvetandpixel.beforeafterstudio",
);
assert.ok(product.includes(`href="${data.downloadUrl}"`));
assert.ok(
  !product.includes("In review on Google Play") &&
    !product.includes("Available when the app launches"),
);
const staticProduct = product.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
for (const text of [
  "Before &amp; After Studio",
  "Inside the studio.",
  "Unlimited exports",
  "Privacy policy",
])
  assert.ok(
    staticProduct.includes(text),
    `Missing static product content: ${text}`,
  );
const sitemap = await readFile(path.join(root, "sitemap-0.xml"), "utf8");
for (const route of ["", "apps/before-after-studio/"])
  assert.ok(sitemap.includes(`<loc>${origin}${base}${route}</loc>`));
assert.ok(!sitemap.includes("404"));
const robots = await readFile(path.join(root, "robots.txt"), "utf8");
assert.ok(
  robots.includes("Allow: /") &&
    robots.includes(`${origin}${base}sitemap-index.xml`),
);
console.log(
  "Passed: unique metadata, canonical/OG tags, software schema, sitemap, robots and static content.",
);

const directory = await readFile(path.join(root, "privacy/index.html"), "utf8");
const potionPrivacyUrl = "https://potionlab.velvetandpixel.com/privacy/";
assert.ok(directory.includes(`href="${potionPrivacyUrl}"`), "Enchanted Potion Lab must link directly to its existing canonical policy");
assert.ok((await readFile(path.join(root, "apps/cursed-potion-lab/index.html"), "utf8")).includes(`href="${potionPrivacyUrl}"`), "Game product page must expose its privacy policy");
for (const file of htmlFiles) {
  const relative = path.relative(root, file).replaceAll(path.sep, "/");
  if (
    (relative.startsWith("privacy/") || relative.includes("/privacy/")) &&
    relative !== "privacy/index.html"
  ) {
    const route = relative.replace(/index\.html$/, "");
    assert.ok(
      directory.includes(`href="${base}${route}"`),
      `Policy missing from directory: ${route}`,
    );
  }
  const html = await readFile(file, "utf8");
  const footer = html.match(/<footer[\s\S]*?<\/footer>/)[0];
  assert.ok(footer.includes(`href="${base}privacy/"`));
  assert.ok(footer.includes(`href="${base}privacy/website/"`), "Footer must link the approved website policy");
  assert.equal(
    (footer.match(/href="[^\"]*privacy\/"/g) || []).length,
    1,
    "Footer must retain one app privacy directory link",
  );
}
console.log(
  "Passed: policy directory covers every policy and all footers use one directory link.",
);

const gameWebsitePage = await readFile(
  path.join(root, "apps/cursed-gem-windows/index.html"),
  "utf8",
);
assert.ok(gameWebsitePage.includes('alt="Get it on Google Play"'), "Released game uses the official Google Play badge");
assert.ok(gameWebsitePage.includes("app-store-link"), "Released game retains the pink Google Play action");
assert.ok(
  gameWebsitePage.includes(
    "play.google.com/store/apps/details?id=com.velvetandpixel.cursedgemwindows",
  ),
);
assert.ok(
  (await readFile(path.join(root, "index.html"), "utf8")).includes(
    'id="cursed-gem-website-case-study"',
  ),
);
console.log(
  "Standalone website links are publication-gated; verified game availability and portfolio remain distinct.",
);

const windowsPolicy = await readFile(path.join(root, "privacy/cursed-gem-windows/index.html"), "utf8");
for (const text of ["Firebase Authentication", "Cloud Firestore", "complimentary-access", "December 2, 2026"])
  assert.ok(windowsPolicy.includes(text), `Missing current game policy disclosure: ${text}`);
assert.ok(!windowsPolicy.includes("The app has no Velvet &amp; Pixel account"));

assert.ok(gameWebsitePage.includes("https://www.youtube.com/watch?v=VG_yh284hEc"));
assert.ok(gameWebsitePage.includes("https://www.youtube-nocookie.com/embed/VG_yh284hEc"));
assert.ok(gameWebsitePage.includes("Watch the official trailer on YouTube"));
assert.ok(!gameWebsitePage.includes("93B7MufBgNo"));

// Catch visible headings split across source lines, which simple name replacement misses.
{
 const html=await readFile('dist/apps/cursed-gem-windows/index.html','utf8');
 const heading=html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
 assert(heading?.includes('Gothic Gem') && !heading.includes('Cursed Gem'),'Visible Gothic product heading must use the current brand');
}
