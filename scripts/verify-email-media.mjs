import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const live=process.argv.includes('--live');let m=JSON.parse(fs.readFileSync('public/email-media/manifest.json'));
if(live){const r=await fetch(m.manifestUrl,{redirect:'manual'});assert.equal(r.status,200,'Public manifest must be directly accessible');assert(r.headers.get('content-type')?.includes('json'));m=await r.json();}
const ids=new Set(),paths=new Set();for(const a of m.assets){assert(!ids.has(a.id)&&!paths.has(a.path),'Duplicate asset');ids.add(a.id);paths.add(a.path);assert(a.url.startsWith(m.baseUrl));assert(a.width>0&&a.height>0&&a.displayWidth<=600);const b=live?await(async()=>{const r=await fetch(a.url,{redirect:'manual'});assert.equal(r.status,200,a.url);assert(r.headers.get('content-type')?.startsWith(a.mimeType),a.url+' MIME');return Buffer.from(await r.arrayBuffer())})():fs.readFileSync('dist/email-media/'+a.path);assert.equal(b.length,a.bytes,a.id);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256,a.id);assert(a.format==='PNG'?b.subarray(1,4).toString()==='PNG':b[0]===255&&b[1]===216,'Actual image bytes required');}
for(const p of Object.values(m.products)){for(const id of p.assets)assert(ids.has(id));for(const [role,ref]of Object.entries(p.sharedAssets)){for(const id of Array.isArray(ref)?ref:[ref]){assert(ids.has(id));assert(m.assets.find(a=>a.id===id).scope==='global',role+' must reuse global asset');}}if(p.googlePlayUrl)assert(p.googlePlayUrl.startsWith('https://play.google.com/store/apps/details?id='));
  if(p.release){
    if(p.release.status !== 'released')assert(!p.emailHtml.googlePlayBadge,'No pre-release badge snippet');
  }else if(p.releaseStatus){
    if(p.googlePlayUrl)assert(p.releaseStatus.allowGooglePlayCTA!==false,'Unconfirmed product must not have a Play CTA');
    else{assert.equal(p.releaseStatus.state,'pre-release');assert.equal(p.releaseStatus.publicGooglePlayVerified,false);assert.equal(p.releaseStatus.allowGooglePlayCTA,false);assert(!p.emailHtml.googlePlayBadge,'Pre-release product must not get a Play badge link');}
  }
  if(p.youtubeUrl){assert(/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(p.youtubeUrl));if(p.emailHtml.demo)assert(p.emailHtml.demo.includes(p.youtubeUrl));}
}
assert.equal(m.assets.filter(a=>a.id==='studio-wordmark').length,1);console.log(`PASS: ${m.assets.length} ${live?'live unauthenticated':'built'} image URLs, bytes/MIME signatures/hashes, shared references and product links.`);

for (const [id,p] of Object.entries(m.products)) {
  if(!p.manifestPath) continue;
  const subset=live?await(async()=>{const r=await fetch(p.manifestUrl,{redirect:'manual'});assert.equal(r.status,200);assert(r.headers.get('content-type')?.includes('json'));return r.json();})():JSON.parse(fs.readFileSync('dist/email-media/'+p.manifestPath));
  assert.equal(subset.manifestUrl,p.manifestUrl);assert.equal(subset.parentManifestUrl,m.manifestUrl);assert.equal(subset.schemaVersion,m.schemaVersion);assert.deepEqual(Object.keys(subset.products),[id]);
  const refs=new Set([...p.assets,...Object.values(p.sharedAssets).flat()]);assert.deepEqual(new Set(subset.assets.map(a=>a.id)),refs);
  for(const a of subset.assets)assert.deepEqual(a,m.assets.find(global=>global.id===a.id));
  if(p.releaseStatus?.allowGooglePlayCTA===false)assert(!('googlePlayUrl'in subset.products[id]));
  for(const a of subset.assets.filter(a=>a.scope===id)){assert(Number.isInteger(a.version)&&a.version>=1,'Positive asset version required');assert(new RegExp('-v'+a.version+'\\.(?:png|jpg)$').test(a.path),'Filename must match asset version');assert(a.intendedEmailPlacement);assert(a.description);}
  console.log(`PASS: ${id} product manifest uses shared schema/catalog, versioned image filenames and referenced globals.`);
}
