# Owner steps to activate the marketing tool

The application code is ready. Do Cloudflare first; Google Drive can wait.

## 1. Create the owner-only Access application

In Cloudflare: **Zero Trust → Access → Applications → Add an application → Self-hosted**.

- Name: **VP Marketing Admin**.
- Hostname: **velvetandpixel.com**.
- Protected path: **admin/marketing**, including all subpaths. The dashboard adds the slash.
- Session: **6 hours** is acceptable; use an available duration.
- Policy action: **Allow**.
- Include: **Emails**, containing only the owner address confirmed in this conversation.
- Login: use an identity provider actually enabled in the account; do not assume One-time PIN is configured.

Save it. Send Codex these two **non-secret** values:

1. The team domain ending in `.cloudflareaccess.com`.
2. The application's **Audience (AUD)** value.

Do not add an Everyone or Bypass rule. Do not change the DNS proxy yet.

## 2. Deploy through Cloudflare Workers Builds

Connect the existing GitHub repository in Workers & Pages. This avoids requiring
an API token in Codex. Project name: `vp-marketing-admin`; repository root: `/`.

- Build: `npm run marketing:admin:build`
- Deploy: `npx wrangler@4.171.0 deploy --config admin/marketing/wrangler.jsonc`
- Disable preview builds. Let Cloudflare manage its own build token.

Set Worker runtime text variables `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and
`OWNER_EMAILS` to the verified application and sole owner. `keep_vars` preserves
dashboard values on subsequent builds. No credentials belong in source or chat.
Set SSL/TLS to Full (strict). After deployment and Access policy setup, proxy the
four existing apex A records without changing targets or email records.

December 7 activation: owner build succeeded, runtime variables were entered,
and anonymous live requests redirect to the expected Access application. Owner
login currently reaches the Worker but token verification fails. Safe stage codes
identify the failed check without exposing tokens or claims. Actual owner access
is NOT accepted until this failure is resolved. Do not weaken verification.

## 3. Verify the first login after activation

Codex will verify anonymous denial and public-site health. Open the supplied admin
URL on Android, sign in with the confirmed owner account, select Where's My Stuff?,
and test the three downloads. This is the only live-device check needed initially.
No outreach is sent.

## Optional later: Save to Google Drive

Downloads work without Google authorization. Do not create a Google project today
unless you want automatic Drive saving. That feature needs a separate owner-approved,
server-only OAuth connection with complete visibility of existing campaign files.
Codex already has the existing WMS folder mapping; no new folder is needed.

Production Drive replacement also stays blocked until the existing Outreach HTML
importer accepts the approved footer. That is a general email-import compatibility
fix, not a request to build this private admin tool into Outreach Manager.
