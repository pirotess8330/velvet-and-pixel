// Reproduce the approved production package through the existing canonical builder.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {pathToFileURL} from 'node:url';
import catalog from '../admin/marketing/.generated/catalog.mjs';
import {assemble} from '../admin/marketing/src/export.mjs';
const [outArg,sourceArg]=process.argv.slice(2);assert(outArg&&sourceArg,'Supply a private output directory and actual Outreach source checkout');
const out=path.resolve(outArg);assert(!out.startsWith(process.cwd()+path.sep),'Outputs must remain outside public source');
const root=path.resolve(sourceArg,'dist/server'),{cleanEmailHtml,emailMarkupModel}=await import(pathToFileURL(root+'/custom-email-html.js')),{readTemplatePackage}=await import(pathToFileURL(root+'/template-package.js'));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),summary=[];
for(const variant of ['gaming','creative-learning']){
 const entry=catalog.entries.find(e=>e.id==='cursed-potion-lab:'+variant);assert(entry?.release.status==='released'&&entry.reviewStatus==='approved','Verified release and owner-approved content required');
 const bundle=assemble(entry,{campaignName:entry.name+' — '+(variant==='gaming'?'Gaming':'Creative Learning'),subject:entry.defaultSubject,signatureEmail:entry.productConfig.supportEmail},catalog);
 assert(bundle.ready,'Fresh passing importer audit required');
 const html=bundle.files['OUTREACH_TEMPLATE.html'],text=bundle.files['OUTREACH_TEMPLATE.txt'];assert(html.length<=20000&&text.length<=4000,'Current importer character limits');assert.deepEqual(emailMarkupModel(html),emailMarkupModel(cleanEmailHtml(html,true)));readTemplatePackage(bundle.files['CAMPAIGN_CONFIG.json']);
 const config=JSON.parse(bundle.files['CAMPAIGN_CONFIG.json']);config.vpExport.sendingEnabled=false;config.vpExport.releaseVerificationPending=false;config.vpExport.senderIdentification={name:'Ilia Standish · Velvet & Pixel',email:'support@velvetandpixel.com',postalAddressSource:'Existing Outreach Manager sender settings and enforced dispatch footer'};bundle.files['CAMPAIGN_CONFIG.json']=JSON.stringify(config,null,2)+'\n';readTemplatePackage(bundle.files['CAMPAIGN_CONFIG.json']);
 const dir=path.join(out,variant);fs.mkdirSync(dir,{recursive:true});for(const [name,body]of Object.entries(bundle.files))fs.writeFileSync(path.join(dir,name),body);summary.push({variant,productionReady:bundle.ready,sendingEnabled:false,htmlCharacters:html.length,textCharacters:text.length,importer:bundle.validation.importer,files:Object.fromEntries(Object.entries(bundle.files).map(([name,body])=>[name,{bytes:Buffer.byteLength(body),sha256:sha(body)}]))});
}
fs.writeFileSync(path.join(out,'validation.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary.map(({variant,productionReady,sendingEnabled,htmlCharacters,textCharacters})=>({variant,productionReady,sendingEnabled,htmlCharacters,textCharacters})),null,2));
