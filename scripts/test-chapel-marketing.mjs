import fs from 'node:fs';import assert from 'node:assert/strict';import Ajv from 'ajv/dist/2020.js';import {renderEmail} from '../marketing/lib/render.mjs';import {resolveChapel} from '../marketing/lib/chapel.mjs';
const media=JSON.parse(fs.readFileSync('public/email-media/manifest.json')),product=JSON.parse(fs.readFileSync('marketing/products/cursed-gem-windows.json')),p=media.products[product.slug];
const validate=new Ajv({strict:false}).compile(JSON.parse(fs.readFileSync('marketing/chapel-registry.schema.json')));assert(validate(p.media.chapels),JSON.stringify(validate.errors));
const ids=Object.keys(p.media.chapels);assert.equal(new Set(ids).size,9);
for(const[id,c]of Object.entries(p.media.chapels)){assert.equal(c.id,id);assert.equal(new URL(c.themedWebsiteUrl).searchParams.get('chapel'),id);assert(c.availability.freeLevels===(c.availability.completeFree?30:6));for(const role of ['roundWindow','emailHero','gameplay','gemstone','frame','divider'])if(c[role])assert(media.assets.some(a=>a.id===c[role]&&/^https:\/\/velvetandpixel.com\//.test(a.url)),id+' '+role);assert.equal(c.restoration.before,null);assert(!c.roundWindow.includes('grand'));}
let n=0;
for(const chapel of['general',...ids])for(const messagePurpose of['general-introduction','release-follow-up']){
 const resolved=resolveChapel(product,media,{chapel,messagePurpose});const r=renderEmail(product,{media,chapel,messagePurpose,greeting:'Hello <review>',opening:'Synthetic <script> & opening',collaboration:'Optional <reply>'});
 assert(r.html.includes('&lt;script&gt;')&&!r.html.includes('<script>'));assert(r.html.includes(product.googlePlayUrl));assert(r.plainText.includes(resolved.product.introduction));assert(r.plainText.includes('Optional <reply>'));assert(r.html.includes(resolved.product.websiteUrl.replaceAll('&','&amp;')));assert(!r.html.includes('{{'));assert.equal((r.html.match(/mailto:velvetandpixel@gmail.com/g)||[]).length,1);n++;
}
assert.throws(()=>resolveChapel(product,media,{chapel:'unknown'}));assert.throws(()=>resolveChapel(product,media,{chapel:'moonlit-cathedral',messagePurpose:'bad'}));
console.log('PASS: nine canonical chapel records/asset roles and twenty shared-renderer combinations, additive escaping, one footer, release URL and actual Gmail purpose copy.');
