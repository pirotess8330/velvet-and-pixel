# Standalone product websites

## December 2, 2026 — Verified public game website; studio links activated

The official game website is verified at https://pirotess8330.github.io/cursed-gem-windows-website/ after successful production deployment 46816472884 from source 5253b4f. Live checks pass for all 21 sitemap routes and 298 media/script references, robots/sitemap and public browser navigation/interactions. Registry now records verified-live / HTTP200 / matching final URL. Catalog, product and portfolio links are active; portfolio copy now accurately says Live. Android app status remains In Google Play review, with no download CTA. Three authentic production-build captures remain accurate. Policy correction 6f3f98d is included in this candidate and already live. Main studio publication is authorized; release outcome is recorded by the GitHub deployment run and canonical VP Drive records. Earlier preparation notes below are historical.


`src/data/product-websites.ts` is the shared registry for apps, games and professional software suites. It is independent of the Android-only app catalog and of Play Store availability. `ProductWebsiteLink.astro` renders a public destination only when the registry says `verified-live`, the recorded HTTP result is 200 and the final URL matches the intended production URL. Otherwise it renders an honest launch note, never a disabled or fake button.

## Current prepared integration

Cursed Gem Windows website is complete as a production-build project, but its expected GitHub Pages URL returned 404 on December 2, 2026. Registry status remains `awaiting-publication`; catalog, product and portfolio links are inactive. A separate app status records the owner's confirmation that the Android listing is in Google Play review. There is no game download CTA and no claim that the app or website is publicly released.

The new portfolio case presents an in-house commercial website, not commissioned client work. It highlights the gothic/Art Nouveau identity, responsive layouts, themed chapel templates, restoration comparisons, galleries, limited customization preview and static SEO architecture. The parent studio keeps its existing pink/black typography and layout system.

Three authentic screenshots under `src/assets/portfolio/cursed-gem-website-*` show the actual desktop and mobile homepage and real Abbey comparison. Captured December 2 from the owner-approved production build (standalone source 7c7a97b); viewport captures at 1440×1000 and 390×844, plus an element capture from the 1100×900 restoration page. These are locally rendered website screenshots, not live-site screenshots, mockups or generated game art. Original PNG captures are retained outside this repository; WebP files are optimized for the portfolio and further resized by Astro.

## Activate after public launch

1. Fetch the real public HTTPS homepage and major routes. Confirm a 200 response displays the expected game website, not a login, generic error or unrelated page; check mobile media, restoration interactions, sitemap and robots. Follow any redirect only after verifying the final production address.
2. Record the actual check date, 200 result and verified final URL in the registry; set `publication` to `verified-live`. The shared component then activates all three website links and portfolio copy changes from prepared-for-launch to live.
3. Run check/build/test and responsive review. The test checker permits the exact verified standalone destination under the same GitHub host while still rejecting accidental base-path escapes. Inactive destinations are prohibited in generated anchor hrefs.
4. Merge/publish the studio update deliberately. This repository automatically deploys main pushes, so the prepared branch must not be merged just to preview it.
5. Update the existing VP Drive roadmap/handoff in place and record the successful studio deployment separately from the game's app publication.

## Add future websites

Add a stable product ID, name, HTTPS URL, publication state and real verification result to the registry. Catalog products whose slug matches the ID use the shared link automatically. Professional software-suite pages can use `<ProductWebsiteLink id="suite-id" prominent />` without adding an Android app or fake store listing. Add a factual own-project/client-project portfolio case with authentic website media; do not imply client work, metrics or public availability without evidence.
