import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import source from '../src/data/design-concepts/catalog.json' with {type:'json'};
import sources from './design-concept-sources.json' with {type:'json'};
import {concepts,categories,conceptsFor,conceptPath,collectionPath,inquiryPath,functionalityTags} from '../src/data/design-concepts/index.mjs';
assert.equal(new Set(source.concepts.map(c=>c.id)).size,source.concepts.length,'Unique durable concept IDs');
assert.equal(new Set(source.categories.map(c=>c.id)).size,source.categories.length);
assert.deepEqual(concepts.map(c=>c.id),source.concepts.filter(c=>c.status==='approved'&&c.kind==='illustrative-design-concept').map(c=>c.id));
for(const c of concepts){
 assert.match(c.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);assert(c.description.length>30);assert(c.professionIds.length);assert(c.professionIds.every(id=>categories.some(p=>p.id===id)));assert(c.functionalityTags.length);assert(c.functionalityTags.every(tag=>Object.hasOwn(functionalityTags,tag)));
 const provenance=sources.assets.find(a=>a.conceptId===c.id);assert(provenance);assert.match(provenance.master.sha256,/^[a-f0-9]{64}$/);assert(provenance.approvalBasis);
 for(const image of provenance.webDerivatives){const bytes=fs.readFileSync('public'+image.path);assert.equal(bytes.length,image.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),image.sha256);if(image.format==='jpeg'){assert.equal(bytes.subarray(0,3).toString('hex'),'ffd8ff');assert.equal(bytes.subarray(-2).toString('hex'),'ffd9');}else assert.equal(bytes.toString('ascii',8,12),'WEBP');}
 const full=provenance.webDerivatives.find(v=>v.lossless);assert.equal(full.path,c.image.src);assert.equal(full.width,provenance.master.width);assert.equal(full.height,provenance.master.height);assert.equal(c.image.width,full.width);assert.equal(c.image.height,full.height);
 const url=new URL(inquiryPath(c),'https://velvetandpixel.com');assert.equal(url.searchParams.get('concept'),c.id);assert.equal(url.searchParams.get('profession'),c.professionIds[0]);
 const page=fs.readFileSync('dist'+conceptPath(c.id)+'index.html','utf8');assert(page.includes('not completed client projects'));assert(page.includes('Illustrative website design concept'));assert(!page.includes('drive.google.com'));assert.equal((page.match(/<main\b/g)||[]).length,1);
}
for(const category of categories){const page=fs.readFileSync('dist'+collectionPath(category.id)+'index.html','utf8');assert.equal((page.match(/data-concept-id=/g)||[]).length,conceptsFor(category.id).length);const profession=fs.readFileSync('dist/services-for/'+category.id+'/index.html','utf8');for(const concept of conceptsFor(category.id))assert(profession.includes(conceptPath(concept.id)));}
const gallery=fs.readFileSync('dist/portfolio/design-concepts/index.html','utf8');assert.equal((gallery.match(/data-concept-id=/g)||[]).length,concepts.length);assert(gallery.includes('Filter concepts by profession'));assert(fs.readFileSync('dist/portfolio/index.html','utf8').includes('/portfolio/design-concepts/'));
for(const route of ['spokane-local-business-program','spokane-local-creative-program','spokane-local-small-business-program']){const page=fs.readFileSync('dist/'+route+'/index.html','utf8');assert(page.includes('manual'));assert(!page.includes('data-tool="estimate"'),'Unreleased estimator must not be activated in the scoped public release');}
console.log('PASS approved catalog identities/tags/provenance, immutable image hashes, full-size dimensions, explicit concept disclosure/schema, profession reuse, collections and scoped local-program links.');

const emailManifest=JSON.parse(fs.readFileSync('public/images/design-concepts/email-thumbnails.json'));
assert.equal(emailManifest.concepts.length,concepts.length);
for(const c of concepts){const thumbnail=emailManifest.concepts.find(t=>t.id===c.id);assert(thumbnail);assert.equal(thumbnail.imageUrl,'https://velvetandpixel.com'+c.image.emailThumbnail);assert.equal(thumbnail.width,640);assert.equal(thumbnail.conceptUrl,'https://velvetandpixel.com'+conceptPath(c.id));assert(!thumbnail.imageUrl.includes('?'));assert(sources.assets.find(a=>a.conceptId===c.id).webDerivatives.some(v=>v.path===c.image.emailThumbnail&&v.format==='jpeg'));}
console.log('PASS generic approved JPEG email thumbnails, stable public URLs and shared catalog correspondence.');

// Published discovery graph: collection cards, related concepts, services and sitemap.
assert.deepEqual(categories.map(c=>c.id), ['visual-artists','beauty-professionals','photographers','barbers-hairstylists','jewelry-makers','food-beverage']);
assert.equal(concepts.length,18);
assert.equal((gallery.match(/data-collection-id=/g)||[]).length,6);
const sitemap=fs.readFileSync('dist/sitemap-0.xml','utf8');
for(const category of categories){
 assert(gallery.includes('data-collection-id="'+category.id+'"'));
 assert(gallery.includes(collectionPath(category.id)));
 assert.equal(conceptsFor(category.id).length,3);
 for(const path of [collectionPath(category.id),'/services-for/'+category.id+'/'])assert(sitemap.includes('https://velvetandpixel.com'+path));
}
for(const c of concepts){
 const page=fs.readFileSync('dist'+conceptPath(c.id)+'index.html','utf8');
 assert(page.includes('id="related-concepts"'));
 assert(page.includes('/services-for/'+c.professionIds[0]+'/'));
 assert(page.includes(inquiryPath(c).replaceAll('&','&amp;')));
 assert(sitemap.includes('https://velvetandpixel.com'+conceptPath(c.id)));
 for(const related of conceptsFor(c.professionIds[0]).filter(r=>r.id!==c.id))assert(page.includes('data-concept-id="'+related.id+'"'));
}
assert(conceptsFor('visual-artists').some(c=>c.id==='ceramics'));
console.log('PASS all six collection cards, eighteen concepts including ceramics, related profession links, precise inquiry context and existing sitemap coverage.');

const food=JSON.parse(fs.readFileSync('src/data/commercial/catalog.json')).professions.find(p=>p.id==='food-beverage');
assert(food && !food.creative && food.publicLocalPrices);
const foodService=fs.readFileSync('dist/services-for/food-beverage/index.html','utf8');
for(const term of ['Accessible digital menus','Online ordering and payment integrations','Reservations and booking integrations','Catering and private event inquiries','Seasonal specials and event calendars','Food truck location schedules','Loyalty programs and custom business software','Hosting and maintenance are optional','/spokane-local-business-program/'])assert(foodService.includes(term),term);
for(const concept of conceptsFor('food-beverage')){
 const thumbnail=emailManifest.concepts.find(t=>t.id===concept.id);
 const derivative=sources.assets.find(a=>a.conceptId===concept.id).webDerivatives.find(d=>d.format==='jpeg');
 assert.equal(thumbnail.bytes,derivative.bytes);assert.equal(thumbnail.height,derivative.height);assert.equal(thumbnail.alt,concept.image.alt);
 assert.equal(thumbnail.collectionUrl,'https://velvetandpixel.com'+collectionPath('food-beverage'));
 assert.equal(thumbnail.inquiryUrl,'https://velvetandpixel.com'+inquiryPath(concept));
}
console.log('PASS Food & Beverage shared-catalog pricing/local eligibility, all requested services and complete email thumbnail metadata.');
