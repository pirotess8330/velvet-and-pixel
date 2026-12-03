import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateProduct} from './validate.mjs';

export const escapeHtml = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const safeFragment = html => {
  assert(!/<\s*(script|iframe|video|audio|form|input|link|style|object|embed)\b|\son\w+\s*=|javascript:|@font-face|\{\{/.test(html.toLowerCase()), 'Footer must be a fully rendered, email-safe fragment');
  return html;
};

// Only product content is public. Greeting/opening are transient private arguments, never manifest fields.
export function renderEmail(product, {footer, greeting, opening, media} = {}) {
  validateProduct(product, media);
  const e = escapeHtml, t = product.theme;
  const image = (a, width, href) => {
    const w = Math.min(width, a.width), h = Math.round(w * a.height / a.width);
    const tag = `<img src="${e(a.url)}" width="${w}" height="${h}" alt="${e(a.alt)}" border="0" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;color:${t.text};font:16px/1.4 Arial,Helvetica,sans-serif;" />`;
    return href ? `<a href="${e(href)}">${tag}</a>` : tag;
  };
  const paragraph = (s, color=t.text) => `<p style="margin:0 0 16px;color:${color};font-size:16px;line-height:1.6;">${e(s)}</p>`;
  const row = html => `<tr><td style="padding:0 24px 24px;">${html}</td></tr>`;
  const link = (url, label) => `<a href="${e(url)}" style="color:${t.accent};text-decoration:underline;overflow-wrap:anywhere;">${e(label)}</a>`;
  const released = product.release.status === 'released';
  const primaryCta = released ? (product.shared.googlePlayBadge ? image(product.shared.googlePlayBadge,180,product.googlePlayUrl) : '') + link(product.googlePlayUrl,'View on Google Play') : paragraph(product.release.label, t.accent);
  const content = {
    ...t, name:product.name, tagline:product.tagline, introduction:product.introduction, releaseLabel:product.release.label,
    wordmark:image(product.shared.wordmark,236,product.websiteUrl),
    appIcon:image(product.appIcon,72,product.websiteUrl),
    productTitle:product.titleArtwork ? image(product.titleArtwork,344) : e(product.name),
    personalizedCopy:[greeting,opening].filter(Boolean).map(s=>paragraph(s)).join(''),
    primaryCta,
    bannerRow:product.banner ? row(image(product.banner,552,product.websiteUrl)) : '',
    featureRows:product.features.map(f=>row((f.icon?image(f.icon,36):'')+`<h3 style="margin:0 0 8px;font:normal 23px/1.3 Georgia,serif;">${e(f.heading)}</h3>`+paragraph(f.description)+image(f.screenshot,280))).join(''),
    outputRows:product.outputExamples?.map(o=>row(`<h2 style="margin:0 0 12px;font:normal 24px/1.3 Georgia,serif;">${e(o.heading)}</h2>`+(o.description?paragraph(o.description):'')+image(o.image,552))).join('') || '',
    videoRow:product.demonstration ? row(`<h2 style="margin:0 0 12px;font:normal 24px/1.3 Georgia,serif;">See it in motion</h2>`+image(product.demonstration.thumbnail,552,product.demonstration.url)+`<p style="margin:12px 0 0;font-size:16px;line-height:1.5;">${link(product.demonstration.url,'Watch the demonstration on YouTube')}</p>`) : '',
    entitlementRow:product.entitlements ? row(Object.entries(product.entitlements).map(([key,value])=>`<h2 style="margin:0 0 8px;font:normal 23px/1.3 Georgia,serif;">${key==='free'?'Start free':'Pro, one time'}</h2>`+paragraph(value)).join('')) : '',
    resourceLinks:[product.websiteUrl?link(product.websiteUrl,'Explore the product website'):'',product.pressKitUrl?link(product.pressKitUrl,'Browse press resources'):''].filter(Boolean).map(s=>`<p style="margin:0 0 12px;">${s}</p>`).join(''),
    disclosures:product.disclosures?.map(s=>`<p style="margin:0 0 12px;">${e(s)}</p>`).join('') || '',
    sharedFooterRow:footer && footer.replace(/<!--[\s\S]*?-->/g,'').trim() ? `<tr><td style="padding:0 24px 24px;">${safeFragment(footer)}</td></tr>` : ''
  };
  const template = fs.readFileSync(new URL(`../templates/${product.category}-product.html`,import.meta.url),'utf8');
  const html = template.replace(/\{\{\{(\w+)\}\}\}|\{\{(\w+)\}\}/g,(_,raw,escaped)=>{
    const key=raw||escaped; assert(Object.hasOwn(content,key),`Unknown template token ${key}`); return raw?content[key]:e(content[key]);
  });
  assert(!/\{\{/.test(html),'Unresolved email token');
  const plainText = [greeting,opening,product.name,product.tagline,product.introduction,product.release.label,...product.features.map(f=>`${f.heading}: ${f.description}`),...(product.outputExamples?.map(o=>`${o.heading}${o.description?': '+o.description:''}`)||[]),...(product.entitlements?Object.values(product.entitlements):[]),...(product.demonstration?[`Watch: ${product.demonstration.url}`]:[]),...(released?[`Google Play: ${product.googlePlayUrl}`]:[]),product.websiteUrl,product.pressKitUrl,...(product.disclosures||[]),...(footer&&content.sharedFooterRow?['[Shared footer HTML supplied separately; final sender must provide its corresponding plain-text version.]']:[])].filter(Boolean).join('\n\n')+'\n';
  return {html,plainText};
}
