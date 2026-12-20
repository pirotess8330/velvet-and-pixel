import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { inCidr } from '../../../scripts/domain-edge.mjs';
import { authorize, requireMutation } from '../src/auth.mjs';
import { handle, CampaignState } from '../src/worker.mjs';
import catalog from '../.generated/catalog.mjs';
import { assemble, validSettings, escapeHtml } from '../src/export.mjs';
import { planDrive, writeDrive } from '../src/drive.mjs';
import { canonicalJson } from '../src/batch.mjs';
import { digest } from '../src/export.mjs';
const env = {
  PUBLIC_ORIGIN: 'https://velvetandpixel.com',
  ACCESS_TEAM_DOMAIN: 'vp-test.cloudflareaccess.com',
  ACCESS_AUD: 'test-audience',
  OWNER_EMAILS: 'owner@example.invalid',
};
const keys = await crypto.subtle.generateKey(
  {
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  },
  true,
  ['sign', 'verify'],
);
const jwk = { ...(await crypto.subtle.exportKey('jwk', keys.publicKey)), kid: 'test-key' };
const b64 = (b) => Buffer.from(b).toString('base64url');
async function token(overrides = {}) {
  const head = b64(JSON.stringify({ alg: 'RS256', kid: jwk.kid }));
  const body = b64(
    JSON.stringify({
      iss: 'https://' + env.ACCESS_TEAM_DOMAIN,
      aud: [env.ACCESS_AUD],
      sub: 'owner-subject',
      email: 'owner@example.invalid',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 600,
      ...overrides,
    }),
  );
  return (
    head +
    '.' +
    body +
    '.' +
    b64(
      await crypto.subtle.sign(
        'RSASSA-PKCS1-v1_5',
        keys.privateKey,
        Buffer.from(head + '.' + body),
      ),
    )
  );
}
const fetcher = async (_url, options) => {
  assert.equal(options.redirect, 'manual');
  return Response.json({ keys: [jwk] });
};
const jwt = await token();
const req = (path = '', options = {}) =>
  new Request(env.PUBLIC_ORIGIN + '/admin/marketing/' + path, {
    ...options,
    headers: { 'Cf-Access-Jwt-Assertion': jwt, ...options.headers },
  });
const map = new Map();
const storage = {
  get: async (k) => map.get(k),
  put: async (k, v) => {
    map.set(k, structuredClone(v));
  },
  delete: async (k) => map.delete(k),
  list: async () => map,
  setAlarm: async () => {},
};
const state = new CampaignState({ storage }, env);
env.CAMPAIGN_STATE = { idFromName: (s) => s, get: () => state };
assert.equal(
  (await handle(new Request(env.PUBLIC_ORIGIN + '/admin/marketing/'), env, { fetcher })).status,
  401,
);
assert.equal(
  (
    await handle(
      req('app.js', {
        headers: {
          'Cf-Access-Jwt-Assertion': 'fake',
          'Cf-Access-Authenticated-User-Email': env.OWNER_EMAILS,
        },
      }),
      env,
      { fetcher },
    )
  ).status,
  401,
);
for (const path of ['', 'app.js', 'api/products', 'api/settings/wheres-my-stuff:default'])
  assert.equal((await handle(req(path), env, { fetcher })).status, 200, path);
assert.equal((await authorize(req(), env, fetcher)).sub, 'owner-subject');
for (const overrides of [
  { aud: ['wrong'] },
  { iss: 'https://evil.example' },
  { exp: 1 },
  { nbf: 9999999999 },
]) {
  const signed = await token(overrides);
  await assert.rejects(() =>
    authorize(req('', { headers: { 'Cf-Access-Jwt-Assertion': signed } }), env, fetcher),
  );
}
await assert.rejects(() =>
  authorize(
    req('', { headers: { 'Cf-Access-Jwt-Assertion': jwt.slice(0, -8) + 'tampered' } }),
    env,
    fetcher,
  ),
);
for (const [overrides, code] of [
  [{ aud: ['wrong'] }, 'audience-mismatch'],
  [{ iss: 'https://evil.example' }, 'issuer-mismatch'],
]) {
  const signed = await token(overrides);
  await assert.rejects(
    () => authorize(req('', { headers: { 'Cf-Access-Jwt-Assertion': signed } }), env, fetcher),
    (e) => e.status === 401 && e.message.includes(code) && !e.message.includes(signed),
  );
}
const stranger = await token({ email: 'other@example.invalid' });
await assert.rejects(
  () => authorize(req('', { headers: { 'Cf-Access-Jwt-Assertion': stranger } }), env, fetcher),
  (e) => e.status === 403,
);
assert.equal((await handle(req(), { ...env, ACCESS_AUD: '' }, { fetcher })).status, 503);
const mutationHeaders = {
  Origin: env.PUBLIC_ORIGIN,
  'Content-Type': 'application/json',
  'X-VP-Admin': '1',
};
assert.throws(() =>
  requireMutation(
    req('', { method: 'POST', headers: { ...mutationHeaders, Origin: 'https://evil.example' } }),
    env.PUBLIC_ORIGIN,
  ),
);
assert.equal(
  (
    await handle(
      req('api/export/wheres-my-stuff:default', {
        method: 'POST',
        headers: { Origin: 'https://evil.example' },
        body: '{}',
      }),
      env,
      { fetcher },
    )
  ).status,
  403,
);
const current = await state.settings('wheres-my-stuff:default');
const value = {
  campaignName: 'Inventory campaign',
  subject: 'An inventory for your community',
  signatureEmail: 'long-campaign-signature@outreach.example.invalid',
  folderId: 'folder_1234567890',
};
await state.update('wheres-my-stuff:default', { revision: current.revision, value });
await assert.rejects(
  () => state.update('wheres-my-stuff:default', { revision: current.revision, value }),
  (e) => e.status === 409,
);
const result = assemble(
  catalog.entries.find((e) => e.slug === 'wheres-my-stuff'),
  value,
  catalog,
);
assert(result.files['OUTREACH_TEMPLATE.html'].includes('{{intro_paragraph}}'));
assert(result.files['OUTREACH_TEMPLATE.html'].includes('Remembering where everything went six months later'));
assert(result.files['OUTREACH_TEMPLATE.txt'].includes('{{collaboration_paragraph}}'));
assert(!result.files['OUTREACH_TEMPLATE.html'].includes('vp-export-signature@example.invalid'));
assert(result.files['OUTREACH_TEMPLATE.html'].includes(value.signatureEmail));
assert.equal(result.ready,true,'Existing approved WMS becomes ready only after exact actual importer acceptance');
// Batch export is an owner-only read snapshot: exact legacy packages, never a settings update.
const batchRequest = data => req('api/template-batch', {method:'POST',headers:mutationHeaders,body:JSON.stringify(data)});
const batchInput = {catalogRevision:catalog.revision,templateIds:['wheres-my-stuff:default',catalog.entries.find(e=>e.chapel==='general'&&e.messagePurpose==='release-follow-up').id]};
assert.equal((await handle(new Request(env.PUBLIC_ORIGIN+'/admin/marketing/api/template-batch',{method:'POST',headers:mutationHeaders,body:JSON.stringify(batchInput)}),env,{fetcher})).status,401);
assert.equal((await handle(batchRequest(batchInput),env,{fetcher})).status,200);
const beforeBatch=JSON.stringify([...map]);
const batch = await (await handle(batchRequest(batchInput),env,{fetcher})).json();
assert.equal(JSON.stringify([...map]),beforeBatch,'Batch generation must not change private settings/storage');
assert.equal(batch.templates.length,2);
const validateBatch=new Ajv2020().compile(JSON.parse(fs.readFileSync('marketing/template-batch.schema.json')));
assert(validateBatch(batch),JSON.stringify(validateBatch.errors));
const fullBatch=await (await handle(batchRequest({catalogRevision:catalog.revision,templateIds:catalog.entries.filter(e=>e.html).map(e=>e.id)}),env,{fetcher})).json();
assert(validateBatch(fullBatch),JSON.stringify(validateBatch.errors));
assert.equal(fullBatch.templates.length,catalog.entries.filter(e=>e.html).length);
assert.equal(new Set(fullBatch.templates.map(t=>t.templateId)).size,fullBatch.templates.length);
const selectedBatch=batch.templates.find(t=>t.templateId==='wheres-my-stuff:default');
assert.deepEqual(selectedBatch.files,result.files,'Single and batch exports must contain byte-identical legacy files');
assert.equal(selectedBatch.revisions.settings,(await state.settings('wheres-my-stuff:default')).revision);
assert.ok(!JSON.stringify(batch).includes(value.folderId),'Do not include private Drive folder IDs');
assert.equal(batch.producer.sharedComponents.footer.htmlSha256,catalog.revisions['marketing/templates/shared-footer.html']);
for(const t of batch.templates)for(const [name,body]of Object.entries(t.files))assert.equal(t.fileHashes[name],await digest(body));
const {batchRevision,...snapshot}=batch;
assert.equal(batchRevision,await digest(canonicalJson(snapshot)));
assert.equal((await (await handle(batchRequest({...batchInput,templateIds:[...batchInput.templateIds].reverse()}),env,{fetcher})).json()).batchRevision,batchRevision,'Selection ordering must not create a new batch');
for(const invalid of [{...batchInput,catalogRevision:'stale'},{...batchInput,templateIds:[]},{...batchInput,templateIds:['missing:default']},{...batchInput,templateIds:['wheres-my-stuff:default','wheres-my-stuff:default']},{...batchInput,recipient_name:'Do not accept recipients'},{...batchInput,templateIds:Array(101).fill('wheres-my-stuff:default')}])assert.ok([400,409].includes((await handle(batchRequest(invalid),env,{fetcher})).status));
assert.equal((await handle(req('api/template-batch'),env,{fetcher})).status,405);
assert.equal((await handle(req('api/template-batch',{method:'POST',headers:{...mutationHeaders,Origin:'https://evil.example'},body:JSON.stringify(batchInput)}),env,{fetcher})).status,403);
console.log('PASS private deterministic batch, exact legacy packages, stable purpose IDs, hashes, immutable settings, stale/duplicate/unknown input rejection and owner/origin protection.');
const knownIssue=structuredClone(catalog.entries.find(e=>e.slug==='wheres-my-stuff'));knownIssue.validation.importer.status='changed';assert.equal(assemble(knownIssue,value,catalog).ready,false,'An actual importer fidelity issue must still block readiness');
await assert.rejects(
  () => state.plan('wheres-my-stuff:default'),
  (e) => e.status === 503,
);
const html = await handle(req(), env, { fetcher });
assert.equal(html.headers.get('Cache-Control'), 'private, no-store');
assert(html.headers.get('Content-Security-Policy').includes("frame-ancestors 'none'"));
assert((await html.text()).includes('sandbox=""'));
assert.throws(() =>
  validSettings({ ...value, signatureEmail: 'x@example.invalid\r\nBcc: victim@example.invalid' }),
);
assert.throws(() => validSettings({ ...value, recipient: 'private' }));
// Google Drive fixture: exact folder, duplicates, stale revisions, conditional replacement.
const driveEnv = {
  GOOGLE_CLIENT_ID: 'test-id',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  GOOGLE_REFRESH_TOKEN: 'test-refresh',
};
let changed = false,
  duplicates = false,
  writes = [],
  oauth = true;
const files = {
  'OUTREACH_TEMPLATE.html': '<p>approved fixture</p>',
  'OUTREACH_TEMPLATE.txt': 'approved fixture',
  'CAMPAIGN_CONFIG.json': '{}',
};
const mock = async (url, options = {}) => {
  if (url.includes('oauth2.googleapis.com')) {
    if (!oauth) return new Response('', { status: 400 });
    return Response.json({
      access_token: 'private-test-token',
      scope: 'https://www.googleapis.com/auth/drive',
    });
  }
  assert(options.headers.Authorization === 'Bearer private-test-token');
  if (url.includes('upload/drive')) {
    writes.push({ url, ...options });
    return Response.json({
      id: 'saved-' + writes.length,
      name: 'saved',
      webViewLink: 'https://drive.google.com/file/d/saved/view',
    });
  }
  if (url.includes('files/folder_'))
    return Response.json({
      id: value.folderId,
      mimeType: 'application/vnd.google-apps.folder',
      capabilities: { canAddChildren: true },
    });
  if (url.includes('files?')) {
    const row = {
      id: 'existing-file',
      name: 'OUTREACH_TEMPLATE.html',
      version: changed ? '2' : '1',
    };
    return Response.json({ files: duplicates ? [row, { ...row, id: 'duplicate' }] : [row] });
  }
  if (url.includes('files/existing-file'))
    return Response.json(
      { id: 'existing-file', version: '1' },
      { headers: { etag: '"original-etag"' } },
    );
  throw Error('Unexpected URL ' + url);
};
const plan = await planDrive(driveEnv, value.folderId, files, mock);
assert.deepEqual(
  plan.actions.map((a) => a.action),
  ['replace', 'create', 'create'],
);
changed = true;
await assert.rejects(
  () => writeDrive(driveEnv, plan, files, () => {}, mock),
  (e) => e.status === 409,
);
assert.equal(writes.length, 0);
changed = false;
await writeDrive(driveEnv, plan, files, () => {}, mock);
assert.equal(writes.length, 3);
assert.equal(writes[0].method, 'PATCH');
assert.equal(writes[0].headers['If-Match'], '"original-etag"');
assert(writes.slice(1).every((w) => w.method === 'POST' && w.body.includes(value.folderId)));
duplicates = true;
await assert.rejects(
  () => planDrive(driveEnv, value.folderId, files, mock),
  (e) => e.status === 409,
);
duplicates = false;
oauth = false;
await assert.rejects(
  () => planDrive(driveEnv, value.folderId, files, mock),
  (e) => e.status === 503,
);
console.log(
  'PASS: owner JWT/issuer/audience/signature/expiry, origin-CSRF, private responses, settings conflicts, unchanged placeholders/pitch, import blockers, Drive plan/revisions/conditional writes/duplicate refusal and download fallback.',
);

assert(inCidr('104.16.20.1', '104.16.0.0/13'));
assert(!inCidr('185.199.108.153', '104.16.0.0/13'));
assert(!inCidr('999.1.1.1', '104.16.0.0/13'));
console.log('PASS: explicit edge address validation rejects unrelated/invalid addresses.');

// Exercise one-use confirmation and same-owner serialization with an explicitly
// synthetic future-compatible importer fixture. The real audit stays blocked.
const entry = catalog.entries.find((e) => e.slug === 'wheres-my-stuff');
const auditedImporter = entry.validation.importer,
  originalFetch = globalThis.fetch;
try {
  entry.validation.importer = { status: 'passed', message: 'Synthetic test fixture only' };
  state.env = { ...env, ...driveEnv };
  oauth = true;
  duplicates = false;
  changed = false;
  globalThis.fetch = mock;
  const confirmation = await state.plan(entry.id);
  const outcomes = await Promise.allSettled([
    state.save(entry.id, confirmation.planId),
    state.save(entry.id, confirmation.planId),
  ]);
  assert.equal(outcomes.filter((o) => o.status === 'fulfilled').length, 1);
  assert.equal(
    outcomes.filter((o) => o.status === 'rejected' && o.reason.status === 409).length,
    1,
  );
  const second = await state.plan(entry.id);
  const currentSettings = await state.settings(entry.id);
  await state.update(entry.id, {
    revision: currentSettings.revision,
    value: { ...value, subject: 'Changed after confirmation' },
  });
  await assert.rejects(
    () => state.save(entry.id, second.planId),
    (e) => e.status === 409,
  );
  const expires = await state.plan(entry.id);
  map.get('plan:' + expires.planId).expires = 1;
  await assert.rejects(
    () => state.save(entry.id, expires.planId),
    (e) => e.status === 409,
  );
  console.log(
    'PASS: synthetic future-compatible Drive confirmation is single-use, serialized and invalidated by settings/expiry.',
  );
} finally {
  entry.validation.importer = auditedImporter;
  globalThis.fetch = originalFetch;
}

assert.equal((await handle(req(), { ...env, OWNER_EMAILS: ',' }, { fetcher })).status, 503);
assert.equal(
  (
    await handle(
      req(),
      { ...env, OWNER_EMAILS: 'owner@example.invalid,other@example.invalid' },
      { fetcher },
    )
  ).status,
  503,
);
await assert.rejects(
  () =>
    planDrive(driveEnv, value.folderId, files, async (url, options) =>
      url.includes('oauth2.googleapis.com')
        ? Response.json({
            access_token: 'limited',
            scope: 'https://www.googleapis.com/auth/drive.file',
          })
        : mock(url, options),
    ),
  (e) => e.status === 503,
);
console.log('PASS: misconfigured/multiple owners and partial Drive visibility fail closed.');

// A redirected certificate endpoint must never grant access or be followed.
const redirectEnv = { ...env, ACCESS_TEAM_DOMAIN: 'redirect-test.cloudflareaccess.com' };
const redirectJwt = await token({ iss: 'https://' + redirectEnv.ACCESS_TEAM_DOMAIN });
let certRequests = 0;
await assert.rejects(
  () => authorize(req('', { headers: { 'Cf-Access-Jwt-Assertion': redirectJwt } }), redirectEnv,
    async (_url, options) => {
      certRequests++;
      assert.equal(options.redirect, 'manual');
      return new Response(null, { status: 302, headers: { Location: 'https://untrusted.example/' } });
    }),
  (e) => e.status === 401 && e.message.includes('signing-keys'),
);
assert.equal(certRequests, 1);
console.log('PASS: Worker-compatible certificate fetch refuses redirects and stays fail-closed.');

const manifestResponse = await handle(req('manifest.webmanifest'), env, { fetcher });
assert.equal(manifestResponse.status, 200);
assert.match(manifestResponse.headers.get('Content-Type'), /application\/manifest\+json/);
const appManifest = await manifestResponse.json();
assert.equal(appManifest.start_url, '/admin/marketing/');
assert.equal(appManifest.scope, '/admin/marketing/');
assert.equal(appManifest.display, 'standalone');
assert.equal((await handle(new Request(env.PUBLIC_ORIGIN + '/admin/marketing/manifest.webmanifest'), env, { fetcher })).status, 401);
console.log('PASS: home-screen manifest launches the protected admin and requires authentication.');

// Approved product defaults migrate only subject; private contact/folder stay intact.
const entryDefaults = catalog.entries.find(e => e.id === 'wheres-my-stuff:default');
assert.equal(entryDefaults.defaultSubject, 'A little less searching, a lot more organizing');
const oldSettings = { revision: 'old-revision', value: { campaignName:'Private campaign', subject:'Old campaign subject', signatureEmail:'wheresmystuff@outreach.velvetandpixel.com', folderId:'existing_folder_123' } };
const migratedValues = new Map([['settings:wheres-my-stuff:default', oldSettings]]);
const migratedState = new CampaignState({storage:{ get:async k=>migratedValues.get(k), put:async(k,v)=>migratedValues.set(k,v) }},env);
const migrated = await migratedState.settings('wheres-my-stuff:default');
assert.equal(migrated.value.subject, entryDefaults.defaultSubject);
assert.equal(migrated.value.signatureEmail, oldSettings.value.signatureEmail);
assert.equal(migrated.value.folderId, oldSettings.value.folderId);
assert.notEqual(migrated.revision, oldSettings.revision);
await migratedState.update('wheres-my-stuff:default', {revision:migrated.revision, value:{...migrated.value,subject:'Owner-edited subject after migration'}});
assert.equal((await migratedState.settings('wheres-my-stuff:default')).value.subject,'Owner-edited subject after migration');
for(const text of ['See how simple it is.','Everything in its place.','Try Where’s My Stuff? for free']) {
  assert(result.files['OUTREACH_TEMPLATE.txt'].includes(text));
  assert(result.files['OUTREACH_TEMPLATE.html'].includes(escapeHtml(text)));
}
assert(!result.files['OUTREACH_TEMPLATE.html'].includes('pirotess8330.github.io/velvet-and-pixel/'));
console.log('PASS: approved WMS subject migration preserves signature/folder and later owner edits; HTML/text copy overrides agree.');

for (const suffix of ['/','/chapels/astral-basilica/','/press/?source=email&x=1','//untrusted.example/path']) {
  const legacy = new Request('https://cursedgemwindows.velvetandpixel.com' + suffix);
  const moved = await handle(legacy,{...env,GAME_SITE_REDIRECT_ENABLED:'true'},{fetcher});
  assert.equal(moved.status,301);
  const target = new URL(moved.headers.get('Location'));
  assert.equal(target.origin,'https://gothicgemwindows.velvetandpixel.com');
  assert.equal(target.pathname,new URL(legacy.url).pathname);
  assert.equal(target.search,new URL(legacy.url).search);
}
let passthrough = false;
const unchanged = await handle(new Request('https://cursedgemwindows.velvetandpixel.com/chapels/'),env,{fetcher:async()=>{passthrough=true;return new Response('Legacy public site');}});
assert(passthrough && (await unchanged.text())==='Legacy public site');
assert.equal((await handle(new Request(env.PUBLIC_ORIGIN+'/admin/marketing/'),{...env,GAME_SITE_REDIRECT_ENABLED:'true'},{fetcher})).status,401);
console.log('PASS: staged public game redirect preserves paths/query and cannot bypass private admin or redirect to an injected host.');

const rebranded = catalog.entries.find(e=>e.id==='cursed-gem-windows:default');
assert.equal(rebranded.name,'Gothic Gem Windows');
assert.equal(rebranded.links.product_url,'https://play.google.com/store/apps/details?id=com.velvetandpixel.cursedgemwindows');
const oldIdentity = {revision:'old-brand',value:{campaignName:'Cursed Gem Windows',subject:'Cursed Gem Windows — Velvet & Pixel',signatureEmail:'legacy-campaign@example.invalid',folderId:'existing_folder_123'}};
const identityMap = new Map([['settings:cursed-gem-windows:default',oldIdentity]]);
const identityState = new CampaignState({storage:{get:async k=>identityMap.get(k),put:async(k,v)=>identityMap.set(k,v)}},env);
const currentIdentity = await identityState.settings('cursed-gem-windows:default');
assert.equal(currentIdentity.value.campaignName,'Gothic Gem Windows');
assert.equal(currentIdentity.value.subject,rebranded.defaultSubject);
assert.equal(currentIdentity.value.signatureEmail,oldIdentity.value.signatureEmail);
assert.equal(currentIdentity.value.folderId,oldIdentity.value.folderId);
console.log('PASS: rebrand retains stable product/package IDs and private signature/folder while migrating exact legacy default names.');

// Renames use manifest identity while package filenames and consumer variables stay stable.
const { productConfiguration, EXPORT_FILES } = await import('../../../marketing/lib/product-config.mjs');
const identityProduct = JSON.parse((await import('node:fs')).readFileSync('marketing/products/cursed-gem-windows.json'));
const identityConfig = productConfiguration(identityProduct);
assert.equal(identityConfig.id, 'cursed-gem-windows');
assert.equal(identityConfig.fullTitle, 'Gothic Gem Windows: Color Sort');
assert.equal(identityConfig.developer, 'Velvet & Pixel');
assert.deepEqual(EXPORT_FILES, ['OUTREACH_TEMPLATE.html','OUTREACH_TEMPLATE.txt','CAMPAIGN_CONFIG.json']);
assert.equal(productConfiguration({...identityProduct, name:'Future name', fullTitle:undefined, emailCopy:{}}).defaults.subject, 'Future name — Velvet & Pixel');
assert.equal(rebranded.productConfig.fullTitle, identityConfig.fullTitle);
assert.equal(rebranded.productConfig.migration.targetUrl,'https://gothicgemwindows.velvetandpixel.com/');
console.log('PASS: centralized editable identity/defaults, full title and planned domain preserve stable IDs/export names and legacy manifest fallbacks.');

const potionEntry = catalog.entries.find(e=>e.id==='cursed-potion-lab:gaming');
assert.equal(potionEntry.name,'Enchanted Potion Lab');
assert.equal(potionEntry.productConfig.canonicalWebsiteUrl,'https://potionlab.velvetandpixel.com/');
assert.equal(potionEntry.productConfig.websitePublication,'verified-live');
for(const variant of ['gaming','creative-learning']){
 const item=catalog.entries.find(e=>e.id==='cursed-potion-lab:'+variant);
 const pack=assemble(item,{campaignName:item.name,subject:item.productConfig.defaults.subject,signatureEmail:'',folderId:''},catalog);
 assert.deepEqual(Object.keys(pack.files),EXPORT_FILES);
 assert(pack.files[EXPORT_FILES[0]].includes('Enchanted Potion Lab'));
 assert(pack.files[EXPORT_FILES[1]].includes('Enchanted Potion Lab'));
 assert(!pack.files[EXPORT_FILES[0]].includes('youtube.com'));
 assert(!pack.ready);
 assert.equal(JSON.parse(pack.files[EXPORT_FILES[2]]).releaseState,'unreleased');
}
const oldPotionState = new CampaignState({storage:{get:async()=>({revision:'old-potion',value:{campaignName:'Cursed Potion Lab',subject:'Cursed Potion Lab — Velvet & Pixel',signatureEmail:'campaign@example.invalid',folderId:'existing_folder_123'}})}},env);
const newPotionSettings=await oldPotionState.settings('cursed-potion-lab:gaming');
assert.equal(newPotionSettings.value.campaignName,'Enchanted Potion Lab');
assert.equal(newPotionSettings.value.subject,'Enchanted Potion Lab — Velvet & Pixel');
assert.equal(newPotionSettings.value.folderId,'existing_folder_123');
console.log('PASS: Enchanted identity, two unchanged export variants, verified canonical destination, old defaults and Drive folder compatibility, unset trailer and unreleased gate.');
