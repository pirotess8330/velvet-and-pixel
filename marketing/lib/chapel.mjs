import assert from 'node:assert/strict';
export const CHAPEL_PURPOSES=Object.freeze(['general-introduction','release-follow-up']);
export function chapelOptions(product,media){return product.slug==='cursed-gem-windows'?media.products[product.slug].media.chapels:null}
export function resolveChapel(product,media,{chapel='general',messagePurpose='general-introduction'}={}){
 assert.equal(product.slug,'cursed-gem-windows','Chapel options are only supported for Gothic Gem Windows');assert(CHAPEL_PURPOSES.includes(messagePurpose),'Unknown message purpose');
 const registry=chapelOptions(product,media),entry=chapel!=='general'?registry[chapel]:null;assert(chapel==='general'||entry,'Unknown chapel');
 const asset=id=>{const a=media.assets.find(a=>a.id===id);assert(a,'Missing chapel asset '+id);return {assetId:a.id,url:a.url,alt:a.alt,width:a.width,height:a.height,mimeType:a.mimeType}};
 const effective=structuredClone(product),copy=product.chapelEmail;
 effective.introduction=messagePurpose==='release-follow-up'?copy.releaseFollowUp:copy.generalIntroduction;
 effective.emailCopy={...effective.emailCopy,invitation:copy.invitation,subject:'Gothic Gem Windows | '+(messagePurpose==='release-follow-up'?'Now available on Google Play':entry?.displayName||'General introduction')};
 if(entry){effective.theme={...effective.theme,...entry.palette};effective.banner=asset(entry.emailHero);effective.websiteUrl=entry.themedWebsiteUrl;effective.introduction+='\n\n'+copy.chapelIntroductions[chapel];}
 return {product:effective,metadata:{chapelId:entry?.id||'general',displayName:entry?.displayName||'General Gothic Gem Windows',messagePurpose,creativeStatus:'existing-gmail-drafts-integrated',landingUrl:effective.websiteUrl,registryVersion:entry?.version||1}};
}
