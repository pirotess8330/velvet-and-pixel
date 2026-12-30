import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
export default defineConfig({
  site: "https://velvetandpixel.com",
  base: "/",
  trailingSlash: "always",
  output: "static",
  integrations: [
    sitemap({
      filter: (page) =>
        !page.endsWith("/404/") &&
        !new URL(page).pathname.startsWith("/portal/"),
    }),
  ],
});
