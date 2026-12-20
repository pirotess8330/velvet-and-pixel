// Explicit development-only packager. No production deployment configuration is changed.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../.."),
  out = resolve(process.argv[2] || ".internal/portal-preview");
const { build } = await import(process.env.ESBUILD_MODULE || "esbuild");
const config = JSON.parse(
  await readFile(resolve(out, ".openai/hosting.json"), "utf8"),
);
if (
  !config.project_id ||
  config.static ||
  config.d1 !== "DB" ||
  config.r2 !== "BUCKET"
)
  throw Error(
    "Use the separately registered private sample Site with DB/BUCKET bindings.",
  );
const map = {},
  queue = [
    "/portal/index.html",
    "/email-media/global/velvet-and-pixel-wordmark.png",
  ];
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".webp": "image/webp",
};
while (queue.length) {
  const key = queue.shift();
  if (map[key]) continue;
  const path = resolve(root, "dist", "." + key);
  if (!path.startsWith(resolve(root, "dist") + "/"))
    throw Error("Invalid asset path.");
  const bytes = await readFile(path);
  map[key] = {
    data: bytes.toString("base64"),
    type: mime[extname(path)] || "application/octet-stream",
  };
  if ([".html", ".css", ".js"].includes(extname(path))) {
    const content = bytes.toString();
    for (const match of content.matchAll(
      /(?:src|href)=["'](\/[^"'#?]+)|url\(["']?([^"')?#]+)|["'](\.\/[A-Za-z0-9_.-]+\.(?:js|woff2?))["']/g,
    )) {
      const value = match[1] || match[2] || match[3];
      if (!value || /^https?:|^data:/.test(value)) continue;
      const asset = new URL(value, "https://assets.invalid" + key).pathname;
      if (/\.(?:css|js|png|ico|svg|woff2?|webp)$/.test(asset))
        queue.push(asset);
    }
  }
}
await mkdir(resolve(out, "dist/server"), { recursive: true });
await build({
  entryPoints: [resolve(root, "commercial/preview/worker.mjs")],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  outfile: resolve(out, "dist/server/index.js"),
  plugins: [
    {
      name: "preview-embedded-assets",
      setup(b) {
        b.onResolve({ filter: /^portal-preview-assets$/ }, () => ({
          path: "assets",
          namespace: "preview",
        }));
        b.onLoad({ filter: /.*/, namespace: "preview" }, () => ({
          contents: "export default " + JSON.stringify(map),
          loader: "js",
        }));
      },
    },
  ],
});
const migrations = [
  "0001_studio.sql",
  "0002_business_publication.sql",
  "0003_customer_portal.sql",
  "0004_commercial_conversion.sql",
  "0005_inquiry_delivery.sql",
];
await mkdir(resolve(out, "drizzle/meta"), { recursive: true });
await mkdir(resolve(out, "dist/server/drizzle/meta"), { recursive: true });
const entries = [];
for (let i = 0; i < migrations.length; i++) {
  const tag = `000${i}_portal_schema`;
  const sql = await readFile(
    resolve(root, "commercial/migrations", migrations[i]),
    "utf8",
  ); // Split only complete top-level SQL statements; retain trigger blocks.
  let pending = "",
    statements = [];
  for (const line of sql.split("\n")) {
    pending += line + "\n";
    const trimmed = pending.trim();
    if (!trimmed) continue;
    if (/^CREATE TRIGGER\b/i.test(trimmed)) {
      if (/END;\s*$/.test(trimmed)) {
        statements.push(trimmed);
        pending = "";
      }
    } else if (/;\s*$/.test(trimmed)) {
      statements.push(trimmed);
      pending = "";
    }
  }
  if (pending.trim()) throw Error("Incomplete migration statement.");
  const text = statements.join("\n--> statement-breakpoint\n") + "\n";
  await writeFile(resolve(out, "drizzle", tag + ".sql"), text);
  await writeFile(resolve(out, "dist/server/drizzle", tag + ".sql"), text);
  entries.push({
    idx: i,
    version: "6",
    when: 1797700000000 + i,
    tag,
    breakpoints: true,
  });
}
const journal = JSON.stringify(
  { version: "7", dialect: "sqlite", entries },
  null,
  2,
);
await writeFile(resolve(out, "drizzle/meta/_journal.json"), journal);
await writeFile(
  resolve(out, "dist/server/drizzle/meta/_journal.json"),
  journal,
);
await writeFile(
  resolve(out, "REVIEW.md"),
  "Owner-private interactive sample preview only.\nProduction source: " +
    root +
    "\nNo real customers, emails, payments or production bindings.\nUses actual portal handlers with an isolated synthetic identity adapter.\n",
);
console.log(
  JSON.stringify({
    output: out,
    embeddedAssets: Object.keys(map).length,
    rawAssetBytes: Object.values(map).reduce(
      (n, a) => n + Buffer.from(a.data, "base64").length,
      0,
    ),
    projectId: config.project_id,
  }),
);
