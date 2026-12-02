# Studio website release roadmap

## Current prepared milestone — December 2, 2026

Standalone product websites and Cursed Gem Windows portfolio case are implemented for review on `prepare/cursed-gem-website-portfolio`, based on current production source 50e7c7d. Not merged or deployed. Existing studio production release remains unchanged; package version remains 1.0.0. Source provenance is this branch's Git history. Detailed maintenance and activation instructions: [standalone websites](STANDALONE_WEBSITES.md).

Implemented: reusable website registry and gated shared CTA, product/catalog integration, commercial own-business case study with three real website captures, feature/SEO summary, and explicit distinction between website launch and Android availability. Cursed Gem Windows app status is in Google Play review per owner. No release/store link invented. Studio visual identity preserved.

Public game website returned 404; live links remain inactive. Next milestone is verified standalone deployment, registry activation, then deliberate studio release. No additional game functionality, privacy or infrastructure changes are included. The parent's main push workflow auto-deploys, so work stays on a prepared branch until release is intended.

Current stack verified against lockfile: Astro 7.4.5, @astrojs/sitemap 3.7.4, TypeScript 5.9.3, @astrojs/check 0.9.12, self-hosted Fontsource fonts, static HTML/CSS and existing browser scripts. No new runtime dependency or backend. Native Node 24 type stripping supports the small registry imported by static checks.

Tested/verified: 39-file Astro check with no diagnostics; 23-page build/static checks, 933 references; twelve responsive route checks and scoped new-portfolio axe checks pass. Public standalone accessibility remains pending actual deployment; the registry will not activate its URL before a successful real check.
