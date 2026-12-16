// Release-day state change only. Never called by builds or email export preparation.
import fs from 'node:fs';import assert from 'node:assert/strict';
assert(process.argv[2]==='--verify-and-stage' && process.argv.includes('--owner-confirmed-public-release'),'Usage: node scripts/release-potion-lab.mjs --verify-and-stage --owner-confirmed-public-release (only after the owner confirms the actual public launch)');
const file='marketing/products/cursed-potion-lab.json';const p=JSON.parse(fs.readFileSync(file));
assert.equal(p.googlePlayUrl,'https://play.google.com/store/apps/details?id=com.velvetandpixel.cursedpotionlab');
const r=await fetch(p.googlePlayUrl,{redirect:'follow'});assert(r.ok,'Google Play listing is not publicly available');const body=await r.text();
assert(new URL(r.url).hostname==='play.google.com','Unexpected listing host');assert(body.includes('Enchanted Potion Lab')&&body.includes('com.velvetandpixel.cursedpotionlab'),'Product identity not verified');
p.release={status:'released',label:'Available on Google Play',verifiedAt:new Date().toISOString().slice(0,10)};fs.writeFileSync(file,JSON.stringify(p,null,2)+'\n');
console.log('Verified public Play listing; staged canonical release state. Run normal validation and publish the studio site, then dispatch the existing Potion Lab deploy workflow. No campaign sending was enabled.');
