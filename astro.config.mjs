import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { businessNetworkBusinesses } from "./commercial/lib/community.mjs";
import { legalPageIndexable } from "./commercial/lib/legal.mjs";
export default defineConfig({
  site: "https://velvetandpixel.com",
  base: "/",
  trailingSlash: "always",
  output: "static",
  integrations: [
    sitemap({
      filter: (page) =>
        !businessNetworkBusinesses.some(
          (b) =>
            new URL(page).pathname ===
            "/spokane-creative-network/" + b.slug + "/",
        ) &&
        !page.endsWith("/404/") &&
        !page.endsWith("/portal/") &&
        legalPageIndexable(new URL(page).pathname),
    }),
  ],
});
