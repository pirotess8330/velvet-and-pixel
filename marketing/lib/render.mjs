import fs from 'node:fs';
import {resolveChapel} from './chapel.mjs';
import assert from 'node:assert/strict';
import {validateProduct,validateConsumerVariables} from './validate.mjs';

export const escapeHtml = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const safeFragment = html => {
  assert(!/<\s*(script|iframe|video|audio|form|input|link|style|object|embed)\b|\son\w+\s*=|javascript:|@font-face|\{\{/.test(html.toLowerCase()), 'Footer must be a fully rendered, email-safe fragment');
  return html;
};

function resolveFooter(footer, footerText, signatureEmail) {
  if (footer === false || footer === '') {
    assert(footerText === undefined || footerText === '', 'An omitted footer cannot have plain-text content');
    return {html:'',text:''};
  }
  if (footer === undefined) {
    assert(footerText === undefined, 'Override both footer HTML and plain text together');
    let html=safeFragment(fs.readFileSync(new URL('../templates/shared-footer.html',import.meta.url),'utf8'));
    let text=fs.readFileSync(new URL('../templates/shared-footer.txt',import.meta.url),'utf8').trim();
    if(signatureEmail){
      assert(html.includes('href="mailto:velvetandpixel@gmail.com" style="color:#4ccfc9">velvetandpixel@gmail.com') && text.includes('velvetandpixel@gmail.com'),'Canonical signature slot changed; update renderer before overriding');
      html=html.replace('href="mailto:velvetandpixel@gmail.com" style="color:#4ccfc9">velvetandpixel@gmail.com',`href="mailto:${escapeHtml(signatureEmail)}" style="color:#4ccfc9;overflow-wrap:anywhere;word-wrap:break-word;word-break:break-all;">${escapeHtml(signatureEmail)}`);
      text=text.replace('velvetandpixel@gmail.com',signatureEmail);
    }
    return {html,text};
  }
  assert(typeof footer === 'string' && typeof footerText === 'string' && footerText.trim(), 'A custom footer requires corresponding footerText');
  return {html:safeFragment(footer),text:footerText.trim()};
}

// Presentation overrides cannot change product identity, release or shared assets.
export function resolveCampaign(product, variant) {
  if (!variant) return {product, campaign:null};
  const campaign=product.campaignVariants && Object.hasOwn(product.campaignVariants,variant) ? product.campaignVariants[variant] : undefined;
  assert(campaign, `Unknown campaign variant: ${variant}`);
  assert.equal(product.category,'game','Campaign variants require a game product');
  if(campaign.learningDestination){
    const host=new URL(campaign.learningDestination.url).hostname;
    assert(!/(?:localhost|\.chatgpt\.site|\.local)$/.test(host) && !/^[\d.]+$/.test(host),'Learning destination must be a verified public website');
  }
  const effective={...product};
  for(const key of ['theme','tagline','introduction','banner','features','emailCopy']) if(campaign[key]) effective[key]=campaign[key];
  delete effective.campaignVariants;
  return {product:effective,campaign};
}

// Public product data only. Personalized text and custom footer pairs remain private arguments.
export function renderEmail(product, {footer, footerText, greeting, opening, collaboration, signatureEmail, variables = {}, media, variant, chapel, messagePurpose, attachments = [], releasePreview = false} = {}) {
  const gothic=product.slug==='cursed-gem-windows' && Boolean(chapel||messagePurpose);
  if(gothic)product=resolveChapel(product,media,{chapel,messagePurpose}).product;
  validateProduct(product, media);
  const resolved=resolveCampaign(product,variant);
  product=resolved.product;
  const campaign=resolved.campaign;
  validateProduct(product,media);
  validateConsumerVariables(variables);
  // Existing Outreach variables adapt into this renderer; canonical links/media stay authoritative.
  greeting = greeting === undefined && variables.recipient_name?.trim() ? `Hello ${variables.recipient_name.trim()},` : greeting;
  opening = opening ?? variables.intro_paragraph;
  collaboration = collaboration ?? variables.collaboration_paragraph;
  const canonical = {product_url:product.release.status === 'released' ? product.googlePlayUrl : product.websiteUrl,website_url:product.websiteUrl,trailer_url:product.demonstration?.url,logo_url:product.shared.wordmark.url,artwork_url:product.banner?.url};
  for(const key of Object.keys(canonical)) if(variables[key]?.trim()) assert.equal(variables[key],canonical[key],`${key} must match the approved product manifest`);
  assert(signatureEmail === undefined || signatureEmail === null || typeof signatureEmail === 'string','signatureEmail must be a plain email address');
  signatureEmail = signatureEmail?.trim() || (footer===undefined ? product.supportEmail : '') || '';
  if(signatureEmail) assert(signatureEmail.length<=254 && /^[A-Za-z0-9._+-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$/.test(signatureEmail),'signatureEmail must be a plain email address');
  if(signatureEmail) assert(footer === undefined || footer === false || footer === '', 'signatureEmail applies to the canonical footer only');
  for (const value of [greeting,opening,collaboration]) assert(value === undefined || value === null || typeof value === 'string', 'Personalization must be plain text');
  const normalize = value => value?.replace(/\r\n?/g,'\n').trim() || '';
  const paragraphs = value => normalize(value).split(/\n[ \t]*\n+/).filter(Boolean);
  const lines = value => escapeHtml(value).replaceAll('\n','<br />');
  const openingCopy = normalize(opening);
  const introduction = normalize(product.introduction);
  const sharedFooter = resolveFooter(footer,footerText,signatureEmail);
  const e = escapeHtml, t = product.theme;
  const image = (a, width, href, centered=false) => {
    const w = Math.min(width,a.width), h = Math.round(w*a.height/a.width);
    const tag = `<img src="${e(a.url)}" alt="${e(a.alt)}" width="${w}" height="${h}" border="0" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;${centered?'margin:0 auto;':''}" />`;
    return href ? `<a href="${e(href)}">${tag}</a>` : tag;
  };
  const centered = (a,width,href) => image(a,width,href,true);
  const paragraph = (s,color=t.text) => `<p style="margin:0 0 16px;color:${color};font-size:16px;line-height:1.6;overflow-wrap:anywhere;">${lines(s)}</p>`;
  const row = html => `<tr><td style="padding:0 24px 24px;">${html}</td></tr>`;
  const link = (url,label) => `<a href="${e(url)}" style="color:${t.accent};text-decoration:underline;overflow-wrap:anywhere;">${e(label)}</a>`;
  assert(!releasePreview || product.slug==='cursed-potion-lab', 'Released preview is restricted to the owner-prepared Potion Lab drafts');
  const released = releasePreview || product.release.status === 'released';
  const examples = product.outputExamples || [];
  const exampleDisclosures = examples.map(o=>o.disclosure).filter(Boolean);
  const entitlementCopy = product.entitlements?.summary || [product.entitlements?.free,product.entitlements?.pro].filter(Boolean).join(' ');
  const sharedFooterRow = sharedFooter.html ? `<tr><td bgcolor="#17141b" style="background:#17141b;">${sharedFooter.html}</td></tr>` : '';
  const copy = product.emailCopy || {};
  const personalizedInvitation = normalize(collaboration) || normalize(copy.invitation);
  const invitation = [normalize(copy.invitationPrefix),personalizedInvitation].filter(Boolean).join(' ');
  const contactText = copy.contactBefore && copy.contactAfter ? copy.contactBefore + product.supportEmail + copy.contactAfter : '';
  const introMarkup = (s,i) => { const lead=campaign?.introductionLead; if(i===0&&lead){assert(s.startsWith(lead),'Approved introduction lead must match its text');return '<strong>'+e(lead)+'</strong>'+lines(s.slice(lead.length));}return lines(s); };
  const resource=campaign?.printableResources || product.printableResources;
  assert(Array.isArray(attachments),'attachments must be an array of supplied file metadata');
  const attached=resource?.attachment && attachments.some(a=>a.filename===resource.attachment.filename && a.mimeType===resource.attachment.mimeType && a.bytes===resource.attachment.bytes);
  const resourceText=resource ? [resource.heading,resource.description,`${resource.pageCount} printable pages`,resource.ctaLabel+': '+resource.destination,...(attached?[`Attached PDF: ${resource.attachment.filename}`]:[])].join('\n\n') : '';
  let resourceRow='';
  if(resource){
    let previews='';for(let i=0;i<resource.previews.length;i+=2){const pair=resource.previews.slice(i,i+2);previews+=`<tr>${pair.map(p=>`<td width="${pair.length===1?'100':'50'}%" valign="top" style="padding:6px;overflow-wrap:anywhere">${centered(p.image,250,resource.destination)}<p style="font:14px/1.4 Arial,Helvetica,sans-serif;color:${t.text};margin:10px 0">${e(p.heading)}</p></td>`).join('')}</tr>`;}
    resourceRow=row(`<h2 style="font:normal 26px/1.3 Georgia,serif;margin:12px 0;color:${t.text}">${e(resource.heading)}</h2>`+paragraph(resource.description)+`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed;width:100%">${previews}</table>`+`<p style="font-size:14px;color:${t.muted}">${resource.pageCount} printable pages</p>`+`<p style="font-size:16px;line-height:1.5">${link(resource.destination,resource.ctaLabel)}</p>`+(attached?paragraph('Attached PDF: '+resource.attachment.filename):''));
  }
  const productDestination = released ? product.googlePlayUrl : product.websiteUrl;
  const productCta = productDestination ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td bgcolor="${t.accent}" align="center"><a href="${e(productDestination)}" style="display:block;padding:14px;color:${t.ink};text-decoration:none;font-weight:bold;overflow-wrap:anywhere;">${e(product.category === 'utility' && released ? (copy.primaryCta || 'Explore '+product.name) : 'Explore '+product.name)}</a></td></tr></table>` : '';
  const utilityGreeting = greeting === undefined ? 'Hi there,' : greeting;
  let content;
  if(product.category === 'utility') {
    let outputTable = '';
    for(let i=0;i<examples.length;i+=2){
      const pair=examples.slice(i,i+2);
      outputTable += `<tr>${pair.map(o=>`<td width="${pair.length===2?'50':'100'}%" valign="top" style="padding:4px">${centered(o.image,260)}<p style="font-size:12px;line-height:1.4;color:${t.muted};overflow-wrap:anywhere;">${e(o.heading)}</p></td>`).join('')}</tr>`;
    }
    const video = product.demonstration ? `<a href="${e(product.demonstration.url)}">${centered(product.demonstration.thumbnail,564)}</a><p style="text-align:center"><a href="${e(product.demonstration.url)}" style="color:${t.accent};font-size:14px">Watch the demonstration on YouTube</a></p>` : '';
    const outputs = outputTable ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed">${outputTable}</table>`+exampleDisclosures.map(s=>`<p style="font-size:11px;color:${t.muted}">${e(s)}</p>`).join('') : '';
    content = {
      ...t,name:product.name,tagline:product.tagline,featuresHeading:copy.featuresHeading || 'Designed around your workflow.',
      wordmark:centered(product.shared.wordmark,180),appIcon:centered(product.appIcon,72),
      productTitle:product.titleArtwork ? centered(product.titleArtwork,300) : `<span style="font:normal 30px Georgia,serif">${e(product.name)}</span>`,
      bannerRow:product.banner ? `<tr><td>${centered(product.banner,600)}</td></tr>` : '',
      personalizedCopy:(utilityGreeting?`<p style="margin:0 0 10px;overflow-wrap:anywhere;">${e(utilityGreeting)}</p>`:'')+[...paragraphs(openingCopy),...paragraphs(introduction)].map((s,i,all)=>`<p style="margin:${i===all.length-1?'0':'0 0 10px'};overflow-wrap:anywhere;">${lines(s)}</p>`).join(''),
      primaryCtaRow:`<tr><td align="center" style="padding:0 18px 22px">${released ? (product.shared.googlePlayBadge ? centered(product.shared.googlePlayBadge,180,product.googlePlayUrl) : '')+(entitlementCopy?`<p style="font-size:12px;color:${t.muted}">${e(entitlementCopy)}</p>`:'')+`<a href="${e(product.googlePlayUrl)}" style="font-size:13px;color:${t.accent}">${e(copy.primaryCta || 'View on Google Play')}</a>` : `<p style="font-size:12px;color:${t.muted}">${e(product.release.label)}</p>`}</td></tr>`,
      showcaseRow:video||outputs ? `<tr><td style="padding:18px;border-top:1px solid #39313a"><h2 style="font:normal 26px Georgia,serif;margin:0 0 14px">${e(copy.demoHeading || 'See the difference.')}</h2>${video}${outputs}</td></tr>` : '',
      featureRows:product.features.map((f,i)=>`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed;margin-bottom:16px"><tr><td width="36%" valign="middle">${centered(f.screenshot,150)}</td><td valign="middle" style="padding-left:12px;font-size:14px;line-height:1.5;overflow-wrap:anywhere;">${f.icon?centered(f.icon,36):''}<strong style="color:${i%2===0?t.accent:'#4ccfc9'};font-size:16px">${e(f.heading)}</strong><p>${e(f.description)}</p></td></tr></table>`).join(''),
      disclosures:product.disclosures?.map(s=>`<p style="font-size:11px;color:${t.muted}">${e(s)}</p>`).join('') || '',
      invitation:paragraphs(invitation).map(s=>`<p style="font-size:14px;line-height:1.5;overflow-wrap:anywhere;">${lines(s)}</p>`).join(''),
      productCta,
      pressLink:product.pressKitUrl ? `<p style="font-size:14px">${link(product.pressKitUrl,'Browse press resources')}</p>` : '',
      sharedFooterRow
    };
  } else {
    // Retain game presentation while sharing additive-copy and invitation semantics.
    content = {
      ...t,name:product.name,tagline:product.tagline,introduction:paragraphs(introduction).map((s,i)=>`<p style="margin:0 0 12px;font-size:16px;line-height:1.6;">${introMarkup(s,i)}</p>`).join(''),releaseLabel:product.release.label,
      wordmark:image(product.shared.wordmark,236,product.websiteUrl),appIcon:image(product.appIcon,72,product.websiteUrl),
      productTitle:product.titleArtwork?image(product.titleArtwork,344):e(product.name),
      personalizedCopy:[greeting,openingCopy].flatMap(paragraphs).map(s=>paragraph(s)).join(''),
      primaryCta:released?(product.shared.googlePlayBadge?image(product.shared.googlePlayBadge,180,product.googlePlayUrl):'')+link(product.googlePlayUrl,'View on Google Play'):paragraph(product.release.label,t.accent),
      bannerRow:product.banner?row(image(product.banner,552,product.websiteUrl)):'',
      featureRows:product.features.map(f=>row((f.icon?image(f.icon,36):'')+`<h3 style="margin:0 0 8px;font:normal 23px/1.3 Georgia,serif;">${e(f.heading)}</h3>`+paragraph(f.description)+image(f.screenshot,f.screenshot.width>f.screenshot.height?552:280))).join(''),
      outputRows:examples.map(o=>row(`<h2 style="margin:0 0 12px;font:normal 24px/1.3 Georgia,serif;">${e(o.heading)}</h2>`+(o.description?paragraph(o.description):'')+image(o.image,552)+(o.disclosure?paragraph(o.disclosure,t.muted):''))).join(''),
      videoRow:product.demonstration?row(`<h2 style="margin:0 0 12px;font:normal 24px/1.3 Georgia,serif;">See it in motion</h2>`+image(product.demonstration.thumbnail,552,product.demonstration.url)+`<p style="margin:12px 0 0;font-size:16px;line-height:1.5;">${link(product.demonstration.url,'Watch the demonstration on YouTube')}</p>`):'',
      entitlementRow:product.entitlements?.free||product.entitlements?.pro?row(['free','pro'].filter(k=>product.entitlements[k]).map(key=>`<h2 style="margin:0 0 8px;font:normal 23px/1.3 Georgia,serif;">${key==='free'?'Start free':'Pro, one time'}</h2>`+paragraph(product.entitlements[key])).join('')):product.entitlements?.summary?row(paragraph(product.entitlements.summary)):'',
      invitation:paragraphs(invitation).map(s=>paragraph(s)).join('')+(contactText?`<p style="margin:0 0 16px;color:${t.text};font-size:16px;line-height:1.6;">${e(copy.contactBefore)}<a style="color:${t.accent}" href="mailto:${e(product.supportEmail)}">${e(product.supportEmail)}</a>${e(copy.contactAfter)}</p>`:''),
      resourceLinks:[product.websiteUrl?link(product.websiteUrl,'Explore the product website'):'',product.pressKitUrl?link(product.pressKitUrl,'Browse press resources'):''].filter(Boolean).map(s=>`<p style="margin:0 0 12px;">${s}</p>`).join(''),
      disclosures:product.disclosures?.map(s=>`<p style="margin:0 0 12px;">${e(s)}</p>`).join('')||'',
      sharedFooterRow
    };
  }
  if(product.category==='game') {
    content.educationalBody='';
    if(campaign?.presentation==='creative-learning'){
      const h=(label)=>`<h2 style="font:normal 26px/1.3 Georgia,serif;margin:0 0 12px;color:${t.text};">${e(label)}</h2>`;
      content.wordmark=`<table role="presentation" width="100%" cellspacing="0" cellpadding="12" bgcolor="#281724"><tr><td>${content.wordmark}</td></tr></table>`;
      content.educationalBody=
        row(image(product.banner,552))+row(`<h1 style="font:normal 30px/1.2 Georgia,serif;margin:0 0 12px;">${e(product.tagline)}</h1>`+paragraph(campaign.supportingMessage,t.accent))+
        row(content.personalizedCopy+paragraphs(introduction).map(s=>paragraph(s)).join(''))+resourceRow+
        row(h(campaign.guideHeading)+image(campaign.guideArtwork,552)+paragraph(campaign.guideCopy))+
        content.featureRows+
        row(h('A sprinkle of something unexpected.')+image(campaign.ingredientArtwork,552))+
        row(h(campaign.companionHeading)+image(campaign.companionArtwork,552)+paragraph(campaign.companionCopy))+
        content.videoRow+
        row(content.invitation+(campaign.learningDestination?link(campaign.learningDestination.url,'Explore Learning Through Magic'):'')+content.primaryCta+content.resourceLinks+content.disclosures);
    }
  }
  // CPL V2 is an opt-in product composition; every other product retains its layout.
  const potionV2=product.category==='game' && product.slug==='cursed-potion-lab';
  if(potionV2){
    const education=campaign?.presentation==='creative-learning';
    const caption=(heading,description)=>`<h2 style="margin:12px 0 8px;font:normal 21px/1.3 Georgia,serif;color:${t.accent};">${e(heading)}</h2>`+paragraph(description);
    const plate=(art,heading,description)=>row((art.width>art.height?image(art,552):centered(art,280))+caption(heading,description));
    content.wordmark=centered(product.shared.wordmark,144,'https://velvetandpixel.com/');
    const platformReleased=released && (releasePreview || Boolean(product.release.verifiedAt));
    const phone=product.shared.serviceIcons?.find(a=>a.assetId==='service-custom-apps');
    const platform=platformReleased
      ? (product.shared.googlePlayBadge?centered(product.shared.googlePlayBadge,144,product.googlePlayUrl):link(product.googlePlayUrl,'Available on Google Play'))
      : `<span style="font:12px/20px Arial,Helvetica,sans-serif;color:${t.accent};">${phone?`<img src="${e(phone.url)}" alt="" width="16" height="16" border="0" style="display:inline-block;width:16px;height:16px;vertical-align:-3px;margin-right:6px;border:0;" />`:''}Coming soon to Android</span>`;
    const platformRow=`<tr><td align="center" style="padding:0 16px 10px;color:${t.accent};">${platform}</td></tr>`;
    // Banner follows compact platform information; no icon/title stack or trailer fallback.
    content.educationalBody=platformRow+(product.banner?`<tr><td>${image(product.banner,600)}</td></tr>`:row(paragraph(product.name)))+
      `<tr><td style="padding:18px 24px 8px;">${content.personalizedCopy}${content.introduction}</td></tr>`+
      resourceRow+
      (education?plate(campaign.guideArtwork,campaign.guideHeading,campaign.guideCopy):'')+
      product.features.map(f=>plate(f.screenshot,f.heading,f.description)).join('')+
      (education?row(image(campaign.ingredientArtwork,552))+plate(campaign.companionArtwork,campaign.companionHeading,campaign.companionCopy):'')+
      // Optional verified destination only; unset video remains completely omitted.
      content.videoRow+row(content.invitation+content.primaryCta+(education&&campaign.learningDestination?`<p style="margin:12px 0;font-size:16px;line-height:1.5">${link(campaign.learningDestination.url,'Explore Learning Through Magic')}</p>`:'')+content.resourceLinks+content.disclosures);
  }
  content.printableResourcesRow=potionV2?'':resourceRow;
  if(gothic){
    const record=chapel&&chapel!=='general'?media.products[product.slug].media.chapels[chapel]:null;
    const round=record?media.assets.find(a=>a.id===record.roundWindow):null;
    content.chapelEyebrow=record?'DISCOVER '+record.displayName.toUpperCase():messagePurpose==='release-follow-up'?'OFFICIAL LAUNCH':'DISCOVER NINE EXTRAORDINARY WORLDS';
    content.bannerUrl=product.banner.url;content.websiteUrl=product.websiteUrl;
    content.selectedChapel=round?`<h2 style="font:normal 25px Georgia;color:${t.accent};text-align:center">${e(record.displayName)}</h2>`+centered(round,400,product.websiteUrl)+paragraph(record.availability.completeFree?'One of four complete free chapel worlds.':'An optional premium chapel, with six introductory levels available free.'):'';
    content.gothicSharedFooter=sharedFooter.html;
    content.gothicTrailer=product.demonstration?`<p style="text-align:center">${link(product.demonstration.url,'Watch the official trailer')}</p>`:'';
  }
  let template=fs.readFileSync(new URL(`../templates/${gothic?'gothic-chapel':product.category+'-product'}.html`,import.meta.url),'utf8');
  if(potionV2){template=template.replace('<title>{{name}}</title>','<title>{{name}}</title>\n<meta name="color-scheme" content="dark">\n<meta name="supported-color-schemes" content="dark">').replace('border-collapse:collapse;table-layout:fixed;', 'border-collapse:collapse;table-layout:fixed;background-color:{{panel}};color:{{text}};').replace('padding:16px 0;','padding:0;').replace('<tr><td style="padding:24px;">{{{wordmark}}}</td></tr>','<tr><td align="center" style="padding:12px 16px;">{{{wordmark}}}</td></tr>');}
  if(potionV2 || campaign?.presentation==='creative-learning') template=template.replace(/<!-- VP_GAME_DEFAULT_START -->[\s\S]*?<!-- VP_GAME_DEFAULT_END -->/,'');
  const html=template.replace(/\{\{\{(\w+)\}\}\}|\{\{(\w+)\}\}/g,(_,raw,escaped)=>{
    const key=raw||escaped;assert(Object.hasOwn(content,key),`Unknown template token ${key}`);return raw?content[key]:e(content[key]);
  });
  assert(!/\{\{/.test(html),'Unresolved email token');
  if(gothic){
    const decode=s=>s.replace(/&#(x[0-9a-f]+|[0-9]+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&(amp|lt|gt|quot|apos|nbsp);/g,(_,n)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '})[n]);
    let text=html.replace(sharedFooter.html||'THIS_FOOTER_IS_OMITTED','').replace(/<head[\s\S]*?<\/head>/gi,'');
    text=text.replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,(_,href,body)=>body+' ('+href+')').replace(/<img\b[^>]*alt="([^"]*)"[^>]*>/gi,(_,alt)=>alt?' ['+alt+'] ':'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(?:p|h[1-6]|tr|table|div)>/gi,'\n\n').replace(/<[^>]+>/g,'');
    text=decode(text).replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
    return {html,plainText:text+(sharedFooter.text?'\n\n'+sharedFooter.text:'')+'\n'};
  }
  const heading = product.category==='utility'?utilityGreeting:greeting;
  const plainText = [heading,product.category==='game'?openingCopy:null,product.name,potionV2&&!released?'Coming soon to Android':null,product.tagline,campaign?.supportingMessage,product.category==='utility'?openingCopy:null,introduction,resourceText,(releasePreview?'Available on Google Play':product.release.label),
    ...(product.category==='utility'&&entitlementCopy?[entitlementCopy]:[]),
    ...(released?[`Google Play: ${product.googlePlayUrl}`]:[]),
    ...(product.category==='utility' && copy.primaryCta && released ? [copy.primaryCta] : []),
    ...(product.category==='utility' && copy.demoHeading && product.demonstration ? [copy.demoHeading] : []),
    ...(product.demonstration?[`Watch: ${product.demonstration.url}`]:[]),
    ...examples.flatMap(o=>[o.heading,o.disclosure]),
    ...(campaign?.presentation==='creative-learning'?[campaign.guideHeading,campaign.guideCopy,campaign.companionHeading,campaign.companionCopy,campaign.learningDestination?.url]:[]),
    ...(product.category==='utility' && copy.featuresHeading ? [copy.featuresHeading] : []),
    ...product.features.map(f=>`${f.heading}: ${f.description}`),
    ...(product.category==='game'&&product.entitlements?[product.entitlements.free,product.entitlements.pro]:[]),
    invitation,contactText,product.websiteUrl,product.pressKitUrl,...(product.disclosures||[]),sharedFooter.text
  ].filter(Boolean).join('\n\n')+'\n';
  if(campaign?.presentation==='creative-learning'){
    const educationalText=[product.name,!released?'Coming soon to Android':null,product.tagline,campaign.supportingMessage,heading,openingCopy,introduction,resourceText,campaign.guideHeading,campaign.guideCopy,
      ...product.features.map(f=>`${f.heading}: ${f.description}`),'A sprinkle of something unexpected.',campaign.companionHeading,campaign.companionCopy,
      ...(product.demonstration?[`Watch: ${product.demonstration.url}`]:[]),invitation,contactText,campaign.learningDestination?.url,(releasePreview?'Available on Google Play':product.release.label),
      ...(released?[`Google Play: ${product.googlePlayUrl}`]:[]),product.websiteUrl,product.pressKitUrl,...(product.disclosures||[]),sharedFooter.text].filter(Boolean).join('\n\n')+'\n';
    return {html,plainText:educationalText};
  }
  return {html,plainText};
}
