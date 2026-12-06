# Owner steps to activate the marketing tool

The application code is ready. Do Cloudflare first; Google Drive can wait.

## 1. Create the owner-only Access application

In Cloudflare: **Zero Trust → Access → Applications → Add an application → Self-hosted**.

- Name: **VP Marketing Admin**.
- Hostname: **velvetandpixel.com**.
- Protected path: **/admin/marketing**, including all subpaths.
- Session: **1 hour**.
- Policy action: **Allow**.
- Include: **Emails**, containing only the owner address confirmed in this conversation.
- Login: **One-time PIN** is sufficient; a Google login integration is not required.

Save it. Send Codex these two **non-secret** values:

1. The team domain ending in `.cloudflareaccess.com`.
2. The application's **Audience (AUD)** value.

Do not add an Everyone or Bypass rule. Do not change the DNS proxy yet.

## 2. Provide secure deployment access

Create a custom Cloudflare API token restricted to the existing account and the
**velvetandpixel.com** zone. Permissions:

- Account → Workers Scripts → Edit.
- Account → Account Settings → Read.
- Zone → Workers Routes → Edit.
- Zone → Zone → Read.
- Zone → DNS → Edit (for the four existing apex web records only).

Add the token to this Codex environment's **secret settings** as
`CLOUDFLARE_API_TOKEN`. Do not paste the token into chat, GitHub or a website form.
Add the account ID as `CLOUDFLARE_ACCOUNT_ID`; it is not a secret. The account ID is
shown in Cloudflare's account/domain overview.

If the environment secret UI is unavailable, tell Codex; do not put credentials in
a public file. The alternative is owner-run Wrangler login/deployment from a trusted
computer using the detailed commands in README.md.

Set Cloudflare **SSL/TLS encryption mode → Full (strict)**. Tell Codex when ready.
Codex can then install the application secrets, deploy the Worker, verify the Access
gate and coordinate the apex proxy switch. Existing GitHub A record values and email
records must be preserved. You do not need to edit product JSON or campaign templates.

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
