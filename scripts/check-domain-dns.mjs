import assert from 'node:assert/strict';
import {resolve4,resolveCname} from 'node:dns/promises';
import fs from 'node:fs';

const domain = fs.readFileSync('public/CNAME','utf8').trim();
assert.equal(domain, 'velvetandpixel.com');
const expected = ['185.199.108.153','185.199.109.153','185.199.110.153','185.199.111.153'];
const addresses = await resolve4(domain);
assert.deepEqual([...addresses].sort(), expected.sort(), 'Cloudflare apex must have all four GitHub Pages A records, DNS only');
const aliases = await resolveCname(`www.${domain}`).catch(async () => {
  // Some managed resolvers support A lookups but not CNAME. Verify independently.
  const r = await fetch(`https://dns.google/resolve?name=www.${domain}&type=CNAME`);
  assert.equal(r.status,200,'Cannot independently verify www DNS');
  const result = await r.json();
  assert.equal(result.Status,0,'www DNS has not propagated');
  return (result.Answer || []).filter(record => record.type === 5).map(record => record.data);
});
assert(aliases.some(value => value.replace(/\.$/,'') === 'pirotess8330.github.io'), 'www must CNAME to pirotess8330.github.io, DNS only');
console.log(`PASS: ${domain} and www DNS point to GitHub Pages. No DNS records changed by this check.`);
