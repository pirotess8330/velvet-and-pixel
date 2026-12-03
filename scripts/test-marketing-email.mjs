import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateProduct,imageReferences} from '../marketing/lib/validate.mjs';
import {renderEmail} from '../marketing/lib/render.mjs';

const media=JSON.parse(fs.readFileSync('public/email-media/manifest.json'));
const files=fs.readdirSync('marketing/products').filter(f=>f.endsWith('.json'));
for(const file of files){
  const product=JSON.parse(fs.readFileSync(`marketing/products/${file}`));
  validateProduct(product,media);
  assert.equal(file,product.slug+'.json','Filename must match stable slug');
  const {html,plainText}=renderEmail(product,{media});
  assert(!/<\s*(script|iframe|video|audio|link|style|form)\b|\bmin-width\s*:|@font-face|\{\{/.test(html),'Email-unsafe HTML');
  assert(!/src="(?!https:\/\/)/.test(html),'Images require HTTPS');
  assert(html.includes('role="presentation"'));
  assert(Buffer.byteLength(html)<80000,'Keep HTML below Gmail clipping threshold with room for final footer');
  for(const image of imageReferences(product)) assert(image.alt.trim());
  const mutated=structuredClone(product);mutated.appIcon.width++;
  assert.throws(()=>validateProduct(mutated,media),/differs from hosted media/);
  const invalid=structuredClone(product);invalid.appIcon.url='https://user:secret@example.com/image.png';
  assert.throws(()=>validateProduct(invalid));
  const unknown=structuredClone(product);unknown.recipientEmail='private@example.invalid';
  assert.throws(()=>validateProduct(unknown),'Recipient fields must not enter public manifests');
  const badDate=structuredClone(product);badDate.release.verifiedAt='2026-99-99';
  assert.throws(()=>validateProduct(badDate));
  const unsafe=structuredClone(product);unsafe.tagline='<script>alert(1)</script>';
  assert(renderEmail(unsafe).html.includes('&lt;script&gt;'));
  assert.throws(()=>renderEmail(product,{footer:'<script>alert(1)</script>'}));
  const footer='<table role="presentation" width="100%"><tr><td>Approved independent footer</td></tr></table>';
  assert.equal(renderEmail(product,{footer}).html.split(footer).length-1,1,'Footer inserted exactly once, unchanged');
  assert(!html.includes('Approved independent footer'));
  for(const category of ['utility','game']) for(const status of ['development','coming-soon','in-review']){
    const p=structuredClone(product);p.category=category;p.release={status,label:'Coming soon for Android'};
    for(const key of ['banner','titleArtwork','demonstration','entitlements','outputExamples','websiteUrl','pressKitUrl','screenshots','disclosures'])delete p[key];
    const result=renderEmail(p);
    assert(!result.html.includes('href="'+p.googlePlayUrl+'"'),'No pre-release download link');
    assert(!result.html.includes('Get it on Google Play'));
    assert(!result.html.includes('See it in motion')&&!result.html.includes('undefined')&&!result.html.includes('{{'));
    assert(!result.plainText.includes(p.googlePlayUrl));
  }
  if(product.release.status==='released'){
    assert(html.includes(product.googlePlayUrl));assert(plainText.includes(product.googlePlayUrl));
    const unverified=structuredClone(product);delete unverified.release.verifiedAt;assert.throws(()=>validateProduct(unverified));
  }
}
console.log(`PASS: ${files.length} schema-validated product; media dimensions/MIME/URLs, privacy fields, escaping, independent footer, both templates, optional sections and pre-release download gates.`);
