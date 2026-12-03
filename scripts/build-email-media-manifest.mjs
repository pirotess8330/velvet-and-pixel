import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import config from '../astro.config.mjs';
const catalog=JSON.parse(fs.readFileSync('scripts/email-media-catalog.json'));const site=new URL((config.base||'/').replace(/\/+$/,'')+'/',config.site).href;const base=new URL('email-media/',site).href;
const rewrite=u=>u?.startsWith('https://pirotess8330.github.io/velvet-and-pixel/')?new URL(u.slice('https://pirotess8330.github.io/velvet-and-pixel/'.length),site).href:u;
function metadata(b){if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return {width:b.readUInt32BE(16),height:b.readUInt32BE(20),mimeType:'image/png',format:'PNG',transparent:b[25]===6||b[25]===4||b.includes(Buffer.from('tRNS'))};assert(b[0]===255&&b[1]===216,'Only PNG/JPEG email images are supported');let p=2;while(p<b.length){while(b[p]===255)p++;const marker=b[p++];if(marker===216||marker===217)continue;const size=b.readUInt16BE(p);if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return {width:b.readUInt16BE(p+5),height:b.readUInt16BE(p+3),mimeType:'image/jpeg',format:'JPEG',transparent:false};assert(size>=2);p+=size;}throw Error('JPEG dimensions missing');}
const assets=catalog.assets.map(a=>{assert(!a.path.includes('..'));const b=fs.readFileSync('public/email-media/'+a.path);const m=metadata(b);return {...a,clickUrl:rewrite(a.clickUrl),url:new URL(a.path,base).href,...m,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex'),displayHeight:Math.round(a.displayWidth*m.height/m.width)};});
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');const html=(a,href)=>`<a href="${escape(href)}"><img src="${a.url}" width="${a.displayWidth}" height="${a.displayHeight}" alt="${escape(a.alt)}" style="display:block;max-width:100%;height:auto;border:0;" /></a>`;
const products = Object.fromEntries(Object.entries(catalog.products).map(([id, entry]) => {
  const source = entry.productSourcePath ? JSON.parse(fs.readFileSync(entry.productSourcePath)) : null;
  const video = source?.demonstration?.url;
  const p = { ...entry, ...(source ? {
    name: source.name, release: source.release, websiteUrl: source.websiteUrl,
    googlePlayUrl: source.googlePlayUrl, youtubeUrl: video,
    youtubeVideoId: video ? (new URL(video).searchParams.get('v') || new URL(video).pathname.split('/').filter(Boolean).pop()) : undefined
  } : {}) };
  const demo = assets.find(a => a.id === p.media?.demoThumbnail);
  const badge = assets.find(a => a.id === p.sharedAssets.googlePlayBadge);
  const downloadAllowed = source ? source.release.status === 'released' : p.releaseStatus?.allowGooglePlayCTA === true;
  return [id, { ...p,
    ...(p.manifestPath ? { manifestUrl: new URL(p.manifestPath, base).href } : {}),
    ...(p.assetUrlsPath ? { assetUrlsUrl: new URL(p.assetUrlsPath, base).href } : {}),
    websiteUrl: rewrite(p.websiteUrl), emailHtml: {
      ...(demo && p.youtubeUrl ? { demo: html(demo, p.youtubeUrl) } : {}),
      ...(badge && p.googlePlayUrl && downloadAllowed ? { googlePlayBadge: html(badge, p.googlePlayUrl) } : {})
    }
  }];
}));
const manifest={schemaVersion:catalog.schemaVersion,updatedAt:catalog.updatedAt,baseUrl:base,manifestUrl:new URL('manifest.json',base).href,usage:{delivery:'Use HTTPS PNG/JPEG URLs in linked HTML img elements; no Drive links, embedded players, scripts or authentication.',sharedAssets:'Reference global assets by ID; do not copy the logo/badge/icons into product directories.',permanence:'Never remove or repurpose an existing image URL. Use a versioned new filename for future replacements; keep old campaign images available.',background:'The approved light wordmark and studio-pink service icons are intended for a dark solid panel.',googlePlayBadge:'Preserve the full-color artwork and clear space. Render the visible badge at least28px high; link to the relevant product Google Play URL.',emailBudget:'Choose the relevant few assets for each message; the manifest is a library, not an instruction to embed every image. Include meaningful alt text and ordinary text links.'},products,assets};
fs.writeFileSync('public/email-media/manifest.json',JSON.stringify(manifest,null,2)+'\n');console.log(`Email manifest: ${assets.length} images; ${base}`);

// Product manifests are filtered views of this same catalog/schema, not registries.
for (const [id, product] of Object.entries(products)) {
  if (!product.manifestPath) continue;
  assert(product.manifestPath === `products/${id}/manifest.json`);
  const refs = new Set([...product.assets, ...Object.values(product.sharedAssets).flat()]);
  const selected = assets.filter(a => refs.has(a.id));
  assert.equal(selected.length, refs.size, `${id}: unresolved asset reference`);
  const output = { ...manifest, manifestUrl: product.manifestUrl, parentManifestUrl: manifest.manifestUrl, products: { [id]: product }, assets: selected };
  fs.writeFileSync('public/email-media/' + product.manifestPath, JSON.stringify(output, null, 2) + '\n');
  if (product.assetUrlsPath) {
    assert(product.assetUrlsPath === `products/${id}/asset-urls-v1.txt`);
    fs.writeFileSync('public/email-media/' + product.assetUrlsPath, selected.map(a => `${a.id}\t${a.url}`).join('\n') + '\n');
  }
}
