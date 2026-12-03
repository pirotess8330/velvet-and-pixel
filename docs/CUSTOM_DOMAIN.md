# velvetandpixel.com migration

Status: prepared on `custom-domain/velvetandpixel-com`; not activated until DNS is verified and the main deployment succeeds. The owner authorized the migration on December 3, 2026. Cloudflare DNS changes require owner account access; no Cloudflare connector or credentials are available in this session. The connected app can read Pages settings but its direct write API returns HTTP403; the prepared GitHub Actions job uses its existing scoped pages:write permission for the authorized settings changes.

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
2. Run local check/build/test and merge this prepared branch into main only once DNS is correct. The existing one-batch Pages workflow validates the build, verifies DNS in the deploy job, then idempotently sets `cname` through the job's existing `pages:write` permission and deploys the artifact. Do not disable repository security settings.
3. If Pages settings API permissions block that step, owner sets **Repository Settings → Pages → Custom domain → velvetandpixel.com → Save**, then reruns the existing failed deployment. Do not create a new hosting project or request broad credentials in chat.
4. Inspect Pages certificate status. Wait for GitHub to provision the domain's certificate; the deployment automatically enforces HTTPS if it is ready. If still pending, inspect the read-only Pages certificate status and dispatch the same workflow with `https_only=true` once approved. This uses the job's scoped Pages permission and skips build/deploy; no duplicate build is needed. DNS and certificate provisioning can take time. Do not report HTTPS as verified before a trusted connection succeeds.
5. Run `node scripts/verify-domain.mjs --live` and `NODE_USE_ENV_PROXY=1 npm run test:email-media:live` where the execution proxy requires it. Check mobile/desktop rendering at the final hostname.
6. Verify old GitHub Pages URLs forward to the matching new paths, including every email image with matching SHA-256. Existing messages keep their original URLs. Normal permanent domain redirects are acceptable; auth/login redirects and HTML instead of images are not.
7. Update existing website Drive records and VP Marketing Strategy with the verified canonical domain and manifest URL. Preserve release history and distinguish prepared versus published.

## SEO and owner account steps

Canonicals, Open Graph/structured data, sitemap URLs, robots sitemap reference and new marketing asset URLs use the apex/root base after cutover. Retain existing Google verification files. Add a new Search Console property for https://velvetandpixel.com/ (or a DNS-verified domain property) and submit https://velvetandpixel.com/sitemap-index.xml . Keep the old property/history. Request indexing for the homepage and key product pages. Search indexing is not immediate and is not guaranteed by a domain switch.

GitHub also recommends verifying domain ownership under **Account Settings → Pages → Add a domain** using GitHub's unique TXT record. That account-only verification code must come from GitHub; do not invent it. It is separate from DNS routing and a working custom-domain repository. Keep the verification TXT after verification.

## Recovery

Keep the prior main commit and workflow deployment record. A rollback must coordinate both Pages custom-domain settings and the site's original `/velvet-and-pixel/` base; reverting only one creates broken paths. Do not delete Cloudflare email records or remove the domain from a live site casually. Keep all original email image files and approved media immutable.
