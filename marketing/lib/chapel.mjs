import assert from 'node:assert/strict';
const INTRO_SUBJECTS=Object.freeze({
  "general": "What if a color-sort puzzle could restore a Gothic cathedral?",
  "candlelit-abbey": "A cozy gemstone puzzle by candlelight",
  "moonlit-cathedral": "Restore a Gothic cathedral, one gemstone at a time",
  "overgrown-chapel": "A stained-glass puzzle in an enchanted overgrown chapel",
  "blooming-cloister": "Where gemstone puzzles bloom into stained-glass masterpieces",
  "crimson-vespers": "A darker kind of gemstone puzzle",
  "obsidian-organum": "Dark elegance meets the art of gemstone sorting",
  "emerald-abyss": "Dive into a world of shattered glass and gemstone puzzles",
  "astral-basilica": "Restore the stars, one gemstone at a time",
  "cathedral-of-cascades": "Flowing water, gemstones and a stained-glass puzzle world"
});
export const CHAPEL_PURPOSES=Object.freeze(['general-introduction','release-follow-up']);
export function chapelOptions(product,media){return product.slug==='cursed-gem-windows'?media.products[product.slug].media.chapels:null}
export function resolveChapel(product,media,{chapel='general',messagePurpose='general-introduction'}={}){
 assert.equal(product.slug,'cursed-gem-windows','Chapel options are only supported for Gothic Gem Windows');assert(CHAPEL_PURPOSES.includes(messagePurpose),'Unknown message purpose');
 const registry=chapelOptions(product,media),entry=chapel!=='general'?registry[chapel]:null;assert(chapel==='general'||entry,'Unknown chapel');
 const asset=id=>{const a=media.assets.find(a=>a.id===id);assert(a,'Missing chapel asset '+id);return {assetId:a.id,url:a.url,alt:a.alt,width:a.width,height:a.height,mimeType:a.mimeType}};
 const effective=structuredClone(product),copy=product.chapelEmail;
 effective.introduction=messagePurpose==='release-follow-up'?copy.releaseFollowUp:copy.generalIntroduction;
 effective.emailCopy={...effective.emailCopy,invitation:copy.invitation,subject:messagePurpose==='release-follow-up'?'Gothic Gem Windows is live — nine worlds await':INTRO_SUBJECTS[chapel]};
 if(entry){effective.theme={...effective.theme,...entry.palette};effective.banner=asset(entry.emailHero);effective.websiteUrl=entry.themedWebsiteUrl;effective.introduction+='\n\n'+copy.chapelIntroductions[chapel];}
 return {product:effective,metadata:{chapelId:entry?.id||'general',displayName:entry?.displayName||'General Gothic Gem Windows',messagePurpose,creativeStatus:'existing-gmail-drafts-integrated',landingUrl:effective.websiteUrl,registryVersion:entry?.version||1}};
}
