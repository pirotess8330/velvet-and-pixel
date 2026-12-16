// A generated public projection of the existing canonical product, never a second registry.
import fs from 'node:fs';
const p=JSON.parse(fs.readFileSync('marketing/products/cursed-potion-lab.json'));
const data={schemaVersion:1,product:p.slug,name:p.name,fullTitle:p.fullTitle,tagline:p.tagline,supportEmail:p.supportEmail,websiteUrl:p.websiteUrl,googlePlayUrl:p.googlePlayUrl,release:p.release,trailer:p.demonstration?{url:p.demonstration.url,thumbnail:p.demonstration.thumbnail}:null};
fs.mkdirSync('public/product-config',{recursive:true});
fs.writeFileSync('public/product-config/cursed-potion-lab.json',JSON.stringify(data,null,2)+'\n');
console.log('Potion Lab public release projection matches canonical product configuration.');
