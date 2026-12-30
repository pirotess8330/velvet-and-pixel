import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
export default defineConfig({
  site: "https://velvetandpixel.com",
  base: "/",
  trailingSlash: "always",
  output: "static",
  vite: {
    build: {
      // Keep the shared menu usable under the portal's self-only script policy.
      // Preserve the normal inlining behavior for all other website assets.
      assetsInlineLimit: (filePath) =>
        /(?:^|\/)SiteNavigation\.astro_.*\.js$/.test(filePath)
          ? false
          : undefined,
    },
  },
  integrations: [
    sitemap({
      filter: (page) =>
        !page.endsWith("/404/") &&
        !new URL(page).pathname.startsWith("/portal/"),
    }),
  ],
});
