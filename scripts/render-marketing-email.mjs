import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {renderEmail} from '../marketing/lib/render.mjs';
const [slug,...args]=process.argv.slice(2);
assert(slug&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),'Usage: npm run marketing:render -- <slug> --out <ignored/private directory> [--no-footer | --footer <html> --footer-text <txt>]');
const options={};
for(let i=0;i<args.length;i++){
  const key=args[i];assert(['--out','--footer','--footer-text','--no-footer','--variant'].includes(key)&&!Object.hasOwn(options,key),'Unknown or duplicate option');
  if(key==='--no-footer')options[key]=true;
  else{assert(args[i+1]&&!args[i+1].startsWith('--'),`Missing value for ${key}`);options[key]=args[++i];}
}
assert(options['--out'],'Output directory required; never commit generated or personalized emails');
assert(!(options['--no-footer']&&(options['--footer']||options['--footer-text'])),'Choose footer override or omission');
assert(Boolean(options['--footer'])===Boolean(options['--footer-text']),'Custom footer requires both --footer and --footer-text');
const out=path.resolve(options['--out']);
assert(!['marketing','public','src','docs'].some(d=>out===path.resolve(d)||out.startsWith(path.resolve(d)+path.sep)),'Do not write generated email into public/source directories');
if(out===process.cwd()||out.startsWith(process.cwd()+path.sep))assert.equal(spawnSync('git',['check-ignore','-q','--no-index','--',path.join(out,`${slug}.html`)]).status,0,'Output inside the repository must be git-ignored; use .marketing-preview or a private external directory');
const product=JSON.parse(fs.readFileSync(`marketing/products/${slug}.json`));
const footerOptions=options['--no-footer']?{footer:false}:options['--footer']?{footer:fs.readFileSync(options['--footer'],'utf8'),footerText:fs.readFileSync(options['--footer-text'],'utf8')}:{};
const selectedVariant=options['--variant'] || product.defaultCampaignVariant;
const result=renderEmail(product,{...footerOptions,variant:selectedVariant,media:JSON.parse(fs.readFileSync('public/email-media/manifest.json'))});
const destination=product.defaultCampaignVariant ? path.join(out,selectedVariant) : out;
fs.mkdirSync(destination,{recursive:true,mode:0o700});
for(const [ext,body]of [['html',result.html],['txt',result.plainText]])fs.writeFileSync(path.join(destination,`${slug}${options['--variant']?'-'+options['--variant']:''}.${ext}`),body,{mode:0o600});
console.log(`Rendered HTML and plain text: ${destination}/${slug}${options['--variant']?'-'+options['--variant']:''}.{html,txt}. No email sent.`);
