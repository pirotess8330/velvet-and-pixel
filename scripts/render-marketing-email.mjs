import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {renderEmail} from '../marketing/lib/render.mjs';
const [slug,...args]=process.argv.slice(2);
assert(slug&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),'Usage: npm run marketing:render -- <slug> --out <ignored/private directory> [--footer <approved fragment>]');
const option=key=>{const i=args.indexOf(key);return i<0?undefined:args[i+1];};
assert(args.every((a,i)=>i%2===0?['--out','--footer'].includes(a):Boolean(a)),'Unknown or incomplete option');
assert(option('--out'),'Output directory required; never commit generated or personalized emails');
const out=path.resolve(option('--out'));
assert(!['marketing','public','src','docs'].some(d=>out===path.resolve(d)||out.startsWith(path.resolve(d)+path.sep)),'Do not write generated email into public/source directories');
if(out===process.cwd()||out.startsWith(process.cwd()+path.sep)){
  assert.equal(spawnSync('git',['check-ignore','-q','--no-index','--',path.join(out,`${slug}.html`)]).status,0,'Output inside the repository must be git-ignored; use .marketing-preview or a private external directory');
}
const p=JSON.parse(fs.readFileSync(`marketing/products/${slug}.json`));
const footerPath=option('--footer')||'marketing/templates/shared-footer.html';
const result=renderEmail(p,{footer:fs.readFileSync(footerPath,'utf8'),media:JSON.parse(fs.readFileSync('public/email-media/manifest.json'))});
fs.mkdirSync(out,{recursive:true,mode:0o700});
for(const [ext,body]of [['html',result.html],['txt',result.plainText]])fs.writeFileSync(path.join(out,`${slug}.${ext}`),body,{mode:0o600});
console.log(`Rendered review only: ${out}/${slug}.{html,txt}. Not approved or sent.`);
