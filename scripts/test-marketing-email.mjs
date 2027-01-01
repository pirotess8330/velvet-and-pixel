import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateProduct,imageReferences} from '../marketing/lib/validate.mjs';
import {renderEmail,escapeHtml} from '../marketing/lib/render.mjs';
import {spawnSync} from 'node:child_process';
const canonicalFooter=fs.readFileSync('marketing/templates/shared-footer.html','utf8');
const canonicalFooterText=fs.readFileSync('marketing/templates/shared-footer.txt','utf8').trim();
for(const label of ['Your vision. Our expertise.','Custom games','Custom apps','Web development','Automation','Over 15 years of professional software development experience.','To opt out of future outreach, reply with “unsubscribe”.']){
  assert(canonicalFooter.includes(label)&&canonicalFooterText.includes(label),'Shared HTML/plain footer content diverged: '+label);
}
for(const match of canonicalFooter.matchAll(/href="([^"]+)"/g))assert(canonicalFooterText.includes(match[1].replace(/^mailto:/,'')),'Plain footer must retain the corresponding destination');

const media=JSON.parse(fs.readFileSync('public/email-media/manifest.json'));
const files=fs.readdirSync('marketing/products').filter(f=>f.endsWith('.json'));
for(const file of files){
  const product=JSON.parse(fs.readFileSync(`marketing/products/${file}`));
  validateProduct(product,media);
  if(product.category==='game'){
    const rendered=renderEmail(product,{media});
    for(const f of product.features){const expected=Math.min(f.screenshot.width,f.screenshot.width>f.screenshot.height?552:280);assert(rendered.html.includes(`src="${f.screenshot.url}" alt="${f.screenshot.alt.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'",'&#39;')}" width="${expected}"`),'Game images fit their native orientation in the existing column');}
  }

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
  const badSupport=structuredClone(product);badSupport.supportEmail='bad@example.invalid\r\nBcc: other@example.invalid';assert.throws(()=>validateProduct(badSupport));
  const unknown=structuredClone(product);unknown.recipientEmail='private@example.invalid';
  assert.throws(()=>validateProduct(unknown),'Recipient fields must not enter public manifests');
  const badDate=structuredClone(product);badDate.release.verifiedAt='2026-99-99';
  assert.throws(()=>validateProduct(badDate));
  const unsafe=structuredClone(product);unsafe.introduction='<script>alert(1)</script>';
  assert(renderEmail(unsafe).html.includes('&lt;script&gt;'));
  assert.throws(()=>renderEmail(product,{footer:'<script>alert(1)</script>',footerText:'Bad footer'}));
  const footer='<table role="presentation" width="100%"><tr><td>Approved independent footer</td></tr></table>';
  assert.equal(renderEmail(product,{footer,footerText:'Independent plain footer'}).html.split(footer).length-1,1,'Footer inserted exactly once, unchanged');
  assert(!html.includes('Approved independent footer'));
  if(product.supportEmail){
    assert.equal(html,renderEmail(product,{media,signatureEmail:product.supportEmail}).html,'Product support contact reuses existing footer substitution');
    assert.equal(html.split('mailto:'+product.supportEmail).length-1,1);
    assert(plainText.includes(product.supportEmail));
    assert(!html.includes('velvetandpixel@gmail.com'));
  }else{
    assert.equal(html.split(canonicalFooter).length-1,1,'Canonical HTML footer is default, exactly once');
    assert.equal(plainText.split(canonicalFooterText).length-1,1,'Canonical plain footer is default, exactly once');
  }
  assert(!plainText.includes('Shared footer HTML supplied separately'));
  assert(!renderEmail(product,{footer:false}).html.includes(canonicalFooter));
  assert(!renderEmail(product,{footer:false}).plainText.includes(canonicalFooterText));
  assert.throws(()=>renderEmail(product,{footer}),/footerText/);
  assert.throws(()=>renderEmail(product,{footer:false,footerText:'orphan'}));
  const custom=renderEmail(product,{footer,footerText:'Independent plain footer'});
  assert(!custom.html.includes(canonicalFooter));assert(custom.plainText.includes('Independent plain footer'));
  for(const category of ['utility','game']){
    const p={...product,category};
    const signatureEmail='long-campaign-address-for-mobile-wrapping@outreach.example.invalid';
    const options={signatureEmail,variables:{recipient_name:'<Team> & friends',company_name:'Example',intro_paragraph:'Private <opening>.',collaboration_paragraph:'Private <collaboration>.',product_url:p.release.status==='released'?p.googlePlayUrl:p.websiteUrl,website_url:p.websiteUrl,logo_url:p.shared.wordmark.url,artwork_url:p.banner?.url,trailer_url:p.demonstration?.url}};
    for(const key of Object.keys(options.variables))if(options.variables[key]===undefined)delete options.variables[key];
    const result=renderEmail(p,options);
    assert(result.html.includes('Hello &lt;Team&gt; &amp; friends,'));
    assert(result.html.includes('Private &lt;opening&gt;.')&&result.html.includes('Private &lt;collaboration&gt;.'));
    assert(result.plainText.includes('Private <opening>.')&&result.plainText.includes('Private <collaboration>.'));
    assert(result.html.includes('mailto:'+signatureEmail)&&result.plainText.includes(signatureEmail));
    assert(!result.html.includes('velvetandpixel@gmail.com')&&!result.plainText.includes('velvetandpixel@gmail.com'));
    assert(result.html.includes('word-break:break-all'));
    assert(result.plainText.includes(p.introduction));
    assert(result.html.indexOf('Private &lt;opening&gt;.')<result.html.indexOf(p.introduction.split('\n')[0].replaceAll('&','&amp;').replaceAll("'",'&#39;')));
    for(const value of [undefined,null,'','  ']) assert.equal(renderEmail(p,{signatureEmail:value}).html,renderEmail(p).html);
    for(const value of ['bad@example.invalid\r\nBcc: other@example.invalid','javascript:alert(1)','a%0abcc@example.invalid','a?subject=bad@example.invalid','<test>@example.invalid',{},'a@b']) assert.throws(()=>renderEmail(p,{signatureEmail:value}),/email address/);
    assert.throws(()=>renderEmail(p,{variables:{intro_paragraph:{html:'unsafe'}}}));
    assert.throws(()=>renderEmail(p,{variables:{product_url:'https://unapproved.example.invalid'}}));
    assert.throws(()=>renderEmail(p,{variables:{unknown:'private'}}));
    const blank=renderEmail(p,{variables:{intro_paragraph:'  ',collaboration_paragraph:''}});
    assert.equal(blank.html,renderEmail(p).html);
    assert(!renderEmail(p,{signatureEmail,footer:false}).html.includes(signatureEmail));
  }
  const personalized=renderEmail(product,{greeting:'Hello <team> & friends,',opening:'A <script> is text.'});
  assert(personalized.html.includes('Hello &lt;team&gt; &amp; friends,'));
  assert(!personalized.html.includes('<script>'));
  assert(personalized.plainText.includes('Hello <team> & friends,'));
  for(const category of ['utility','game']){
    const p=structuredClone(product);p.category=category;
    p.introduction='Canonical first paragraph & pitch.\r\n\r\nCanonical second paragraph.\r\nA continued line.';
    p.emailCopy={...p.emailCopy,invitation:'Canonical invitation.'};
    for(const collaboration of [undefined,null,'','  \n ','A personal <collaboration>.']){
      const result=renderEmail(p,{opening:'A recipient-specific <opening>.',collaboration});
      for(const output of [result.html,result.plainText]){
        assert(output.indexOf('recipient-specific')<output.indexOf('Canonical first'),'Opening must precede standard pitch');
        assert.equal(output.split('Canonical first').length-1,1,'Personalization must retain standard pitch exactly once');
        assert.equal(output.split('Canonical second').length-1,1);
      }
      assert(result.html.includes('pitch.</p><p '),'Canonical paragraph boundary must survive');
      assert(result.html.includes('paragraph.<br />A continued line.'));
      assert(result.plainText.includes('pitch.\n\nCanonical second paragraph.\nA continued line.'));
      assert(result.html.includes('&lt;opening&gt;'));
      if(collaboration?.trim()){
        assert(result.html.includes('A personal &lt;collaboration&gt;.'));
        assert(result.plainText.includes(collaboration));
        assert(!result.html.includes('Canonical invitation.')&&!result.plainText.includes('Canonical invitation.'));
      }else assert(result.html.includes('Canonical invitation.')&&result.plainText.includes('Canonical invitation.'));
    }
    for(const opening of [undefined,null,'','  ']){
      const result=renderEmail(p,{opening});
      assert(result.html.includes('Canonical first')&&result.plainText.includes('Canonical first'));
    }
    assert.throws(()=>renderEmail(p,{collaboration:{html:'unsafe'}}),/plain text/);
    delete p.emailCopy;assert(!renderEmail(p).html.includes('undefined'));
  }
  for(const category of ['utility','game']) for(const status of ['development','coming-soon','in-review']){
    const p=structuredClone(product);p.category=category;p.release={status,label:'Coming soon for Android'};
    for(const key of ['banner','titleArtwork','demonstration','entitlements','outputExamples','websiteUrl','pressKitUrl','screenshots','disclosures','emailCopy','supportEmail'])delete p[key];
    const result=renderEmail(p);
    assert(!result.html.includes('href="'+p.googlePlayUrl+'"'),'No pre-release download link');
    assert(!result.html.includes('Get it on Google Play'));
    assert(!result.html.includes('See it in motion')&&!result.html.includes('undefined')&&!result.html.includes('{{'));
    assert(!result.plainText.includes(p.googlePlayUrl));
    assert(result.html.includes(canonicalFooter)&&result.plainText.includes(canonicalFooterText),'Both categories default to the canonical footer');
    const noFooter=renderEmail(p,{footer:false});assert(!noFooter.html.includes(canonicalFooter));
    if(category==='utility')assert(!result.html.includes('See the difference.'));
    const optional=structuredClone(p);if(product.outputExamples?.length)optional.outputExamples=product.outputExamples.slice(0,1);optional.titleArtwork=product.titleArtwork;optional.websiteUrl=product.websiteUrl;
    assert(!renderEmail(optional).html.includes(p.googlePlayUrl));
  }
  if(product.slug==='wheres-my-stuff'){
    assert(!Object.hasOwn(product,'outputExamples'));
    assert(!/comparison-tattoo|comparison-automotive|Automotive example/.test(html));
    assert(html.includes(product.entitlements.summary.replaceAll('&','&amp;').replaceAll("'",'&#39;')));
    for (const text of [product.emailCopy.demoHeading, product.emailCopy.featuresHeading, product.emailCopy.primaryCta]) {
      assert(html.includes(text.replaceAll('&','&amp;').replaceAll("'",'&#39;')));
      assert(plainText.includes(text));
    }
    assert.equal(product.emailCopy.subject, 'A little less searching, a lot more organizing');
  }
  if(product.release.status==='released'){
    assert(html.includes(product.googlePlayUrl));assert(plainText.includes(product.googlePlayUrl));
    const unverified=structuredClone(product);delete unverified.release.verifiedAt;assert.throws(()=>validateProduct(unverified));
  }
}
console.log(`PASS: ${files.length} schema-validated product; media dimensions/MIME/URLs, privacy fields, escaping, independent footer, both templates, optional sections and pre-release download gates.`);

fs.mkdirSync('.marketing-preview',{recursive:true});
const temp=fs.mkdtempSync('.marketing-preview/cli-test-');
try{
  for(const flags of [[],['--no-footer']]){
    const r=spawnSync(process.execPath,['scripts/render-marketing-email.mjs','before-after-studio','--out',temp,...flags],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);
    const h=fs.readFileSync(temp+'/before-after-studio.html','utf8');const t=fs.readFileSync(temp+'/before-after-studio.txt','utf8');assert.equal(h.includes(canonicalFooter),flags.length===0);assert.equal(t.includes(canonicalFooterText),flags.length===0);
  }
  fs.writeFileSync(temp+'/override.html','<table role="presentation"><tr><td>Custom footer</td></tr></table>');fs.writeFileSync(temp+'/override.txt','Custom plain footer');
  const pair=spawnSync(process.execPath,['scripts/render-marketing-email.mjs','before-after-studio','--out',temp,'--footer',temp+'/override.html','--footer-text',temp+'/override.txt'],{encoding:'utf8'});assert.equal(pair.status,0,pair.stderr);assert(fs.readFileSync(temp+'/before-after-studio.txt','utf8').includes('Custom plain footer'));
  for(const flags of [['--footer',temp+'/override.html'],['--no-footer','--footer',temp+'/override.html','--footer-text',temp+'/override.txt'],['--out',temp]]){
    assert.notEqual(spawnSync(process.execPath,['scripts/render-marketing-email.mjs','before-after-studio','--out',temp,...flags],{encoding:'utf8'}).status,0);
  }
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log('PASS: default/omitted/paired override CLI footer modes, no unresolved plain-text footer and no ambiguous arguments.');

// Distinct campaign presentation, unchanged product identity/release gates and V6 copy semantics.
{
 const p=JSON.parse(fs.readFileSync('marketing/products/cursed-potion-lab.json'));
 const edu=renderEmail(p,{variant:'creative-learning',opening:'Private opening <script>',collaboration:'Private invitation & more'});
 const gaming=renderEmail(p,{variant:'gaming'});
 assert.deepEqual(gaming,renderEmail(p),'Explicit gaming must preserve existing composition');
 assert.throws(()=>renderEmail(p,{variant:'__proto__'}));
 assert(edu.html.includes('Little experiments. Big discoveries.') && !gaming.html.includes('Learning is a little more magical with a friend.'));
 assert(edu.html.includes('&lt;script&gt;') && !edu.html.includes('Private opening <script>'));
 for(const output of [edu.html,edu.plainText]){
  assert(output.indexOf('Private opening')<output.indexOf(p.campaignVariants['creative-learning'].introductionLead));
  assert(output.includes('ASMR-style sounds') && output.includes(p.campaignVariants['creative-learning'].emailCopy.invitationPrefix));
  assert(output.includes('Private invitation') && output.includes('support@velvetandpixel.com'));
  assert(output.includes(p.googlePlayUrl) && !output.includes('chatgpt.site'));
 }
 assert.throws(()=>renderEmail(p,{variant:'unknown'}));
 const invalid=structuredClone(p);invalid.campaignVariants['creative-learning'].release={status:'released'};
 assert.throws(()=>renderEmail(invalid,{variant:'creative-learning'}));
 const privateLink=structuredClone(p);privateLink.campaignVariants['creative-learning'].learningDestination={url:'https://private.chatgpt.site/learning/',verifiedAt:'2026-12-04'};
 assert.throws(()=>renderEmail(privateLink,{variant:'creative-learning'}));
 console.log('PASS: gaming/creative-learning composition, escaped additive pitch, collaboration and immutable release identity.');
}

// CPL V2: hero precedes private copy, compact centered branding, no disconnected icon/trailer.
{
 const p=JSON.parse(fs.readFileSync('marketing/products/cursed-potion-lab.json'));
 for(const variant of ['gaming','creative-learning']){
  const result=renderEmail(p,{variant,opening:'Private V2 opening'});
  const hero=variant==='gaming'?p.banner:p.campaignVariants[variant].banner;
  assert(result.html.indexOf(hero.url)<result.html.indexOf('Private V2 opening'));
  assert(!result.html.includes(p.appIcon.url));
  assert(!result.html.includes('youtube.com')&&!result.html.includes('youtu.be')&&!result.html.includes('#demo-title'));
  assert(!result.html.includes('max-width:236px')&&!result.html.includes('cellpadding="12"'));
  assert(result.html.includes('max-width:144px')&&result.html.includes('align="center" style="padding:12px 16px;"'));
  assert(!result.html.includes('<h1')&&!result.html.includes('bgcolor="#f5e7cb"'));
 }
 console.log('PASS: CPL V2 hero-first compositions, compact logo, no icon stack, duplicate hero heading or historical trailer.');
}

// Platform cue is visible before the hero, and a Play badge requires verified release state.
{
 const p=JSON.parse(fs.readFileSync('marketing/products/cursed-potion-lab.json'));
 p.release={status:'development',label:'Coming soon to Android'};
 for(const variant of ['gaming','creative-learning']){
  const hero=variant==='gaming'?p.banner:p.campaignVariants[variant].banner;
  const draft=renderEmail(p,{variant});
  assert(draft.html.indexOf('Coming soon to Android')<draft.html.indexOf(hero.url));
  assert(draft.plainText.includes('Coming soon to Android'));
  assert(!draft.html.includes(p.shared.googlePlayBadge.url));
  const unverified=structuredClone(p);unverified.release={status:'released',label:'Available on Google Play'};
  assert.throws(()=>renderEmail(unverified,{variant}));
  const verified=structuredClone(unverified);verified.release.verifiedAt='2026-12-04';
  const live=renderEmail(verified,{variant});
  assert(!live.html.includes('Coming soon to Android')&&!live.plainText.includes('Coming soon to Android'));
  assert(live.html.indexOf(p.shared.googlePlayBadge.url)<live.html.indexOf(hero.url));
  assert(live.html.includes(`href="${p.googlePlayUrl}"`));
 }
 console.log('PASS: both platform indicators precede hero; official linked badge requires verified release date.');
}

// Optional reusable printables, configured only for the creative-learning presentation.
{
 const p=JSON.parse(fs.readFileSync('marketing/products/cursed-potion-lab.json'));
 const resource=p.campaignVariants['creative-learning'].printableResources;
 assert.equal(resource.pageCount,17);assert.equal(resource.previews.length,4);
 const r=renderEmail(p,{variant:'creative-learning',variables:{recipient_name:'<Family>',intro_paragraph:'Private <hello>',collaboration_paragraph:'Private <invitation>'}});
 assert(r.html.includes('Private &lt;hello&gt;'));assert(r.html.indexOf('Private &lt;hello&gt;')<r.html.indexOf(resource.heading));
 assert(r.html.indexOf(resource.heading)<r.html.indexOf(p.campaignVariants['creative-learning'].guideArtwork.url));
 for(const art of resource.previews){assert(r.html.includes(art.image.url));assert(r.html.includes(escapeHtml(art.image.alt)));}
 assert(r.plainText.includes(resource.heading)&&r.plainText.includes(resource.destination));assert(!r.html.includes('Attached PDF:'));
 const game=renderEmail(p,{variant:'gaming'});assert(!game.html.includes(resource.heading)&&!game.plainText.includes(resource.heading));
 const a=structuredClone(p);a.campaignVariants['creative-learning'].printableResources.attachment={filename:'activities.pdf',mimeType:'application/pdf',bytes:123};
 assert(!renderEmail(a,{variant:'creative-learning'}).html.includes('Attached PDF:'));
 const attached=renderEmail(a,{variant:'creative-learning',attachments:[{filename:'activities.pdf',mimeType:'application/pdf',bytes:123}]});assert(attached.html.includes('Attached PDF: activities.pdf')&&attached.plainText.includes('Attached PDF: activities.pdf'));
 const released=structuredClone(p);released.release={status:'released',label:'Available on Google Play',verifiedAt:'2026-12-14'};
 for(const variant of ['gaming','creative-learning']){const html=renderEmail(released,{variant}).html;assert(html.includes(p.shared.googlePlayBadge.url));assert(!html.includes('Coming soon to Android'));assert(!html.includes('Watch the demonstration'));}
 const video=structuredClone(p);video.demonstration={url:'https://www.youtube.com/watch?v=verified-fixture',verifiedAt:'2026-12-14',thumbnail:p.banner};
 assert(renderEmail(video,{variant:'gaming'}).html.includes('Watch the demonstration on YouTube'));assert(!renderEmail(p,{variant:'gaming'}).html.includes('Watch the demonstration on YouTube'));
 console.log('PASS: optional 17-page showcase order/media/plain-text parity, additive escaped copy, attachment evidence, unchanged gaming omission and existing release/video gates.');
}
