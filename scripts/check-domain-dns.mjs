import assert from 'node:assert/strict';
import {resolve4,resolveCname} from 'node:dns/promises';
import fs from 'node:fs';
import {inCidr} from './domain-edge.mjs';

const domain = fs.readFileSync('public/CNAME','utf8').trim();
assert.equal(domain, 'velvetandpixel.com');
const expected = ['185.199.108.153','185.199.109.153','185.199.110.153','185.199.111.153'];
const addresses = await resolve4(domain);
const direct=[...addresses].sort().join(',')===[...expected].sort().join(',');
if(!direct){
 assert.equal(process.env.VP_EDGE_MODE,'cloudflare-access','DNS changed: explicitly configure VP_EDGE_MODE=cloudflare-access before enabling the protected admin edge');
 const rangesResponse=await fetch('https://api.cloudflare.com/client/v4/ips',{signal:AbortSignal.timeout(8000)});assert.equal(rangesResponse.status,200,'Cannot verify Cloudflare edge ranges');
 const ranges=await rangesResponse.json();assert(ranges.success&&Array.isArray(ranges.result?.ipv4_cidrs));assert(addresses.length&&addresses.every(a=>ranges.result.ipv4_cidrs.some(c=>inCidr(a,c))),'Every apex address must belong to verified Cloudflare edge ranges');
 const site=await fetch('https://'+domain+'/',{redirect:'manual',signal:AbortSignal.timeout(10000)});assert.equal(site.status,200,'Public studio origin must remain live');assert((await site.text()).includes('rel="canonical" href="https://'+domain+'/"'),'Public studio canonical changed');
 const admin=await fetch('https://'+domain+'/admin/marketing/',{redirect:'manual',signal:AbortSignal.timeout(10000)});assert([302,303,401,403,503].includes(admin.status),'Admin route must reject or authenticate anonymous requests, never expose the UI');
 if([302,303].includes(admin.status))assert(new URL(admin.headers.get('location')).hostname.endsWith('.cloudflareaccess.com'),'Admin authentication must redirect to Cloudflare Access');
 console.log('Verified explicit Cloudflare Access edge mode; public origin and anonymous admin protection checked.');
}
const aliases = await resolveCname(`www.${domain}`).catch(async () => {
  // Some managed resolvers support A lookups but not CNAME. Verify independently.
  const r = await fetch(`https://dns.google/resolve?name=www.${domain}&type=CNAME`);
  assert.equal(r.status,200,'Cannot independently verify www DNS');
  const result = await r.json();
  assert.equal(result.Status,0,'www DNS has not propagated');
  return (result.Answer || []).filter(record => record.type === 5).map(record => record.data);
});
assert(aliases.some(value => value.replace(/\.$/,'') === 'pirotess8330.github.io'), 'www must CNAME to pirotess8330.github.io, DNS only');
console.log(`PASS: ${domain} uses ${direct?'direct GitHub Pages DNS':'verified Cloudflare edge with GitHub Pages origin'}; www retains its GitHub alias. No DNS records changed.`);
