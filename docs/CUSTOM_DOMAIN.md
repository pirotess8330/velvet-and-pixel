# velvetandpixel.com migration

Status: **live and verified** at https://velvetandpixel.com/ on December 3, 2026. DNS, apex custom domain, certificates for apex/www and HTTPS enforcement are confirmed. Source `29bb0d04a0f6e15f89f801b13c0ad59c932b5ad0` deployed successfully in run `47223197915`. The earlier settings-write HTTP403 blocker was resolved by the owner saving the domain in GitHub; the workflow now verifies those settings read-only. No credentials or broader token were requested.

## Production configuration

- Canonical URL: https://velvetandpixel.com/
- Alternate: https://www.velvetandpixel.com/ (GitHub Pages redirects to the apex).
- Hosting: existing GitHub Pages workflow and repository; no hosting purchase/backend.
- Astro site: `https://velvetandpixel.com`, base `/`.
- Artifact includes `public/CNAME` with the apex domain.
- Existing route slugs, Google verification files, email image paths and image bytes are retained.
- Child game websites keep their existing domains and repositories.

## Cloudflare DNS

Use TTL Auto and **DNS only / gray cloud** initially. Do not alter MX, mail verification TXT, SPF, DKIM or DMARC records.

| Type | Name | Target |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | pirotess8330.github.io |

No wildcard record is needed. Remove conflicting web A/AAAA/CNAME records only if present and confirmed; the initial audit found no apex A or www CNAME. Authoritative nameservers were brianna.ns.cloudflare.com and andronicus.ns.cloudflare.com. No DNS records were modified by this code change.

## Cutover

1. Owner adds DNS records. Run `node scripts/check-domain-dns.mjs` to verify resolution. Allow DNS propagation if authoritative and recursive results differ.
2. Run local check/build/test and merge this prepared branch into main only once DNS is correct. The existing one-batch Pages workflow validates the build, verifies DNS in the deploy job, then verifies the owner-saved `cname` without mutating account settings and deploys the artifact. Do not disable repository security settings.
3. The Pages settings API is confirmed blocked with HTTP403, so the owner sets **Repository Settings → Pages → Custom domain → velvetandpixel.com → Save**, then reruns the existing failed deployment. Do not create a new hosting project or request broad credentials in chat.
4. Inspect Pages certificate status. Wait for GitHub to provision the domain's certificate, then enable **Enforce HTTPS** on the same Pages settings screen. The deployment reports certificate status read-only; the integration cannot change the enforcement setting. DNS and certificate provisioning can take time. Do not report HTTPS as verified before a trusted connection succeeds.
5. Run `node scripts/verify-domain.mjs --live` and `NODE_USE_ENV_PROXY=1 npm run test:email-media:live` where the execution proxy requires it. Check mobile/desktop rendering at the final hostname.
6. Verify old GitHub Pages URLs forward to the matching new paths, including every email image with matching SHA-256. Existing messages keep their original URLs. Normal permanent domain redirects are acceptable; auth/login redirects and HTML instead of images are not.
7. Update existing website Drive records and VP Marketing Strategy with the verified canonical domain and manifest URL. Preserve release history and distinguish prepared versus published.

## SEO and owner account steps

Canonicals, Open Graph/structured data, sitemap URLs, robots sitemap reference and new marketing asset URLs use the apex/root base after cutover. Retain existing Google verification files. Add a new Search Console property for https://velvetandpixel.com/ (or a DNS-verified domain property) and submit https://velvetandpixel.com/sitemap-index.xml . Keep the old property/history. Request indexing for the homepage and key product pages. Search indexing is not immediate and is not guaranteed by a domain switch.

GitHub also recommends verifying domain ownership under **Account Settings → Pages → Add a domain** using GitHub's unique TXT record. That account-only verification code must come from GitHub; do not invent it. It is separate from DNS routing and a working custom-domain repository. Keep the verification TXT after verification.

## Recovery

Keep the prior main commit and workflow deployment record. A rollback must coordinate both Pages custom-domain settings and the site's original `/velvet-and-pixel/` base; reverting only one creates broken paths. Do not delete Cloudflare email records or remove the domain from a live site casually. Keep all original email image files and approved media immutable.

## Publication evidence

- Pages artifact 15781048699, 84,234,657 bytes, SHA-256 269da7742838599c4a9632948110f4e2967c1204a3a41cb05ae00838c179c1ea.
- All 23 live HTML routes have matching canonical URLs; sitemap, robots and retained verification HTML match the build.
- HTTP apex, HTTPS www and old GitHub homepage/catalog return permanent HTTP301 redirects to matching secure apex paths.
- All 54 new image URLs return direct anonymous image responses with matching MIME, signatures, lengths and SHA-256. All 54 legacy image URLs retain their final image paths and bytes.
- Six live mobile/desktop home/catalog/product checks pass image/font loading and no horizontal overflow. Ten local route/viewports also passed accessibility after existing entrance animations completed.
- Node's environment proxy rejected its plain-HTTP probe; Python's independent trusted HTTP client verified all four redirects and every legacy image. No TLS verification was disabled.
- The standalone Cursed Gem Windows site remains HTTP200 at its original GitHub address and canonical URL.
- Remaining owner task: add/verify the new Search Console property and submit the live sitemap. Search indexing timing is controlled by Google.

## Prepared private marketing edge (December 6, 2026)

The Campaign Asset Manager is implemented as a separate authenticated Worker at
/admin/marketing/, not a static GitHub Pages route. Activation requires owner-only
Cloudflare Access, server secrets and a narrow Worker route. The apex route also
requires proxying the existing web records; existing DNS-only defaults remain.
The Pages DNS checker now supports explicit Actions variable VP_EDGE_MODE=
cloudflare-access, verifying Cloudflare ranges, unchanged public canonical and
anonymous admin denial/login instead of blindly accepting proxy addresses. Leave
this variable unset until activation. No DNS/settings changes were performed.
See admin/marketing/README.md for complete owner setup and rollback boundaries.

December6 owner follow-up: the existing Pages workflow now explicitly sets
VP_EDGE_MODE=cloudflare-access for its guarded DNS check. The integration cannot
edit repository variables (HTTP403),so no owner GitHub-settings step is required.
Standalone checker default remains strict; Cloudflare addresses still require
verified ranges,correct public canonical and an anonymous admin login/denial.
This does not proxy DNS or activate the Worker.
