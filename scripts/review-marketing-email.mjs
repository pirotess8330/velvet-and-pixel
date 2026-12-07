// Optional browser review; not an extra CI job or runtime dependency.
// Set PLAYWRIGHT_MODULE to an existing Playwright installation and CHROMIUM_PATH if needed.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {renderEmail,resolveCampaign} from '../marketing/lib/render.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const widths=[280,320,390,600,768,1024,1440];
const slug=process.argv[2]||'before-after-studio';
assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),'Invalid product slug');
const canonical=JSON.parse(fs.readFileSync(`marketing/products/${slug}.json`));
const variant=process.argv[3];
const product=resolveCampaign(canonical,variant).product;
const render=(p,options={})=>renderEmail(p,{...options,variant});
if(variant) product.campaignVariants=canonical.campaignVariants;
const compareReference=slug==='before-after-studio';
const categories=compareReference?['utility','game']:[product.category];
const footer=fs.readFileSync('marketing/templates/shared-footer.html','utf8');
const reference=fs.readFileSync('marketing/templates/utility-approved-reference.html','utf8').replace('<!-- Insert shared-footer.html here -->',footer);
const referenceDoc='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"></head><body style="margin:0;padding:0">'+reference+'</body></html>';
const game=structuredClone(product);game.category='game'; // Layout-only fixture, never published as a product.
// Freeze only the historical copy for the unchanged V5 pixel-baseline check.
const baseline=structuredClone(product);
if(compareReference)baseline.introduction='Turn your own before and after photos into polished comparisons for your portfolio, website and social media. Choose a layout, add your branding and share your work.';
const documents={'/reference':referenceDoc,'/utility':render(baseline).html,'/game':render(game).html};
for(const category of categories){const p=structuredClone(product);p.category=category;p.introduction+='\n\nA second canonical product paragraph.';if(variant&&p.campaignVariants[variant].introduction)p.campaignVariants[variant].introduction=p.introduction;documents['/personalized-'+category]=render(p,{signatureEmail:'long-campaign-address-for-mobile-wrapping@outreach.example.invalid',variables:{recipient_name:'Review team',intro_paragraph:'A recipient-specific opening.',collaboration_paragraph:'A recipient-specific collaboration.'}}).html;}
const server=http.createServer((req,res)=>{const doc=documents[req.url];res.writeHead(doc?200:404,{'Content-Type':'text/html; charset=utf-8'});res.end(doc||'Not found');});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}`;
const out=process.env.EMAIL_REVIEW_OUT||`.marketing-preview/browser-review/${slug}`;
assert(out.startsWith('.marketing-preview/')||path.isAbsolute(out),'Use ignored or private output');fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
const report=[];
async function context(width,colorScheme,blocked=false){
 const c=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,colorScheme});
 await c.route('**/email-media/**',async route=>{
  if(blocked){await route.abort();return;}
  const request=new URL(route.request().url());const suffix=request.pathname.split('/email-media/')[1];
  assert(!suffix.includes('..'));await route.fulfill({path:path.resolve('public/email-media',suffix)});
 });
 return c;
}
async function measure(page){return page.evaluate(()=>{
 const inner=document.querySelectorAll('table')[1].getBoundingClientRect();
 const images=[...document.images].map(i=>{const r=i.getBoundingClientRect();return {source:new URL(i.src).pathname.split('/email-media/')[1],x:r.x,y:r.y,width:r.width,height:r.height,naturalWidth:i.naturalWidth,naturalHeight:i.naturalHeight};});
 return {scroll:document.documentElement.scrollWidth,viewport:innerWidth,innerWidth:inner.width,height:document.documentElement.scrollHeight,images};
});}
try{
 for(const width of widths)for(const colorScheme of ['light','dark']){
  const c=await context(width,colorScheme);const page=await c.newPage();let approved,approvedPixels;
  if(compareReference){await page.goto(base+'/reference');await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));approved=await measure(page);approvedPixels=await page.screenshot({path:`${out}/reference-${width}-${colorScheme}.png`,fullPage:true});}
  for(const category of categories){
   await page.goto(base+'/'+category);await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
   const m=await measure(page);assert(m.scroll<=width,category+' overflow at '+width);assert(m.innerWidth<=Math.min(width,600)+1,'Desktop expansion');
   for(const i of m.images){assert(i.naturalWidth>0,'Broken image');assert(i.x>=-1&&i.x+i.width<=width+1,'Image outside viewport');assert(Math.abs(i.height-i.width*i.naturalHeight/i.naturalWidth)<1,'Distorted artwork');}
   if(compareReference&&category==='utility'){
    assert.equal(m.images.length,approved.images.length,'V5 image count');
    const differences=[];
    for(let n=0;n<m.images.length;n++)for(const key of ['x','y','width','height'])if(Math.abs(m.images[n][key]-approved.images[n][key])>1)differences.push({image:n,key,actual:m.images[n][key],approved:approved.images[n][key]});
    if(Math.abs(m.height-approved.height)>1)differences.push({pageHeight:m.height,approvedHeight:approved.height});
    assert.equal(differences.length,0,'V5 geometry differs at '+width+': '+JSON.stringify(differences));
   }
   // Let decoded progressive JPEGs finish painting before pixel comparison.
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const pixels=await page.screenshot({path:`${out}/${category}-${width}-${colorScheme}.png`,fullPage:true});
   if(compareReference&&category==='utility')assert(pixels.equals(approvedPixels),'V5 pixels differ from approved reference at '+width+' '+colorScheme);
   report.push({category,width,colorScheme,overflow:false,images:m.images.length,distortedImages:0,contentWidth:m.innerWidth,height:m.height,v5Geometry:compareReference&&category==='utility'?'matches approved reference':undefined});
  }
  await c.close();
 }
 for(const width of widths)for(const category of categories){
  const c=await context(width,'dark',true);const page=await c.newPage();await page.goto(base+'/'+category);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert(await page.getByText(product.features[0].heading,{exact:true}).isVisible());if(product.release.status==='released')assert(await page.getByRole('link',{name:category==='utility'?(product.emailCopy?.primaryCta||'View on Google Play'):'View on Google Play',exact:true}).first().isVisible());if(product.demonstration)assert(await page.getByRole('link',{name:'Watch the demonstration on YouTube',exact:true}).isVisible());assert(await page.getByText('Your vision. Our expertise.',{exact:true}).isVisible());
  report.push({category,width,imagesBlocked:true,overflow:false,liveCopyAndLinks:true});await c.close();
 }
 for(const width of widths)for(const category of categories){
  const c=await context(width,'dark');const page=await c.newPage();await page.goto(base+'/personalized-'+category);
  await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
  const m=await measure(page);assert(m.scroll<=width&&m.innerWidth<=600,'Personalized layout overflow');
  const signature=page.locator('a[href="mailto:long-campaign-address-for-mobile-wrapping@outreach.example.invalid"]');assert(await signature.isVisible());
  const bounds=await signature.boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=width+1,'Signature exceeds viewport');
  const text=await page.locator('body').innerText();assert(text.indexOf('recipient-specific opening')<text.indexOf(product.introduction.split('\n')[0]));
  assert(text.includes('A second canonical product paragraph.')&&text.includes('A recipient-specific collaboration.'));
  await page.screenshot({path:`${out}/personalized-${category}-${width}.png`,fullPage:true});
  report.push({category,width,personalized:true,canonicalPitchRetained:true,overflow:false});await c.close();
 }
 fs.writeFileSync(`${out}/report.json`,JSON.stringify(report,null,2));console.log(`PASS: ${report.length} browser cases; all seven widths, light/dark preference, image-blocked fallbacks, artwork proportions and 600px cap. ${compareReference?'Utility pixels match the approved V5 composition.':'Product uses the unchanged approved renderer and default footer.'}`);
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
