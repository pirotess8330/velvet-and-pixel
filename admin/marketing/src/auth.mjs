const cache = new Map();
const decode = (s) => {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw Error('Invalid token');
  return Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
};
const json = (s) => JSON.parse(new TextDecoder().decode(decode(s)));
export async function authorize(request, env, fetcher = fetch) {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.OWNER_EMAILS)
    throw Object.assign(Error('Owner authentication is not configured.'), { status: 503 });
  if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.ACCESS_TEAM_DOMAIN))
    throw Object.assign(Error('Invalid Access configuration.'), { status: 503 });
  const owners = env.OWNER_EMAILS.split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (owners.length !== 1 || !/^\S+@\S+\.\S+$/.test(owners[0]))
    throw Object.assign(Error('Configure exactly one owner identity.'), { status: 503 });
  const raw = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!raw || raw.length > 16000)
    throw Object.assign(Error('Sign in through Cloudflare Access.'), { status: 401 });
  let stage = 'token-format';
  try {
    const parts = raw.split('.');
    if (parts.length !== 3) throw Error();
    const header = json(parts[0]),
      claims = json(parts[1]);
    stage = 'token-claims';
    const issuer = 'https://' + env.ACCESS_TEAM_DOMAIN,
      now = Math.floor(Date.now() / 1000);
    if (
      header.alg !== 'RS256' ||
      typeof header.kid !== 'string' ||
      !claims.sub ||
      typeof claims.email !== 'string' ||
      !Number.isFinite(claims.exp) ||
      claims.exp <= now ||
      (claims.nbf !== undefined && (!Number.isFinite(claims.nbf) || claims.nbf > now + 30)) ||
      (claims.iat !== undefined && (!Number.isFinite(claims.iat) || claims.iat > now + 30))
    )
      throw Error();
    stage = 'issuer-mismatch';
    if (claims.iss !== issuer) throw Error();
    stage = 'audience-mismatch';
    if (!(Array.isArray(claims.aud) ? claims.aud : [claims.aud]).includes(env.ACCESS_AUD)) throw Error();
    stage = 'signing-keys';
    let keys = cache.get(issuer);
    if (!keys || keys.until < Date.now() || !keys.keys.some((k) => k.kid === header.kid)) {
      const res = await fetcher(issuer + '/cdn-cgi/access/certs', {
        // Workers reject redirect:'error' without an opt-in compatibility flag.
        // Manual never follows redirects; the status check below rejects 3xx.
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!Array.isArray(data.keys) || data.keys.length > 20) throw Error();
      keys = { keys: data.keys, until: Date.now() + 300000 };
      cache.set(issuer, keys);
    }
    const jwk = keys.keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
    if (!jwk) throw Error();
    stage = 'key-import';
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    stage = 'signature';
    if (
      !(await crypto.subtle.verify(
        'RSASSA-PKCS1-v1_5',
        key,
        decode(parts[2]),
        new TextEncoder().encode(parts[0] + '.' + parts[1]),
      ))
    )
      throw Error();
    if (
      !owners.includes(claims.email.toLowerCase()) ||
      (env.OWNER_SUB && claims.sub !== env.OWNER_SUB)
    )
      throw Object.assign(Error('This account is not the owner.'), { status: 403 });
    return { sub: claims.sub, email: claims.email.toLowerCase() };
  } catch (error) {
    if (error.status === 403) throw error;
    throw Object.assign(Error('Owner authentication failed (' + stage + '). No session data was exposed.'), { status: 401 });
  }
}
export function requireMutation(request, origin) {
  if (
    request.headers.get('Origin') !== origin ||
    request.headers.get('X-VP-Admin') !== '1' ||
    request.headers.get('Content-Type')?.split(';')[0] !== 'application/json' ||
    ['cross-site', 'same-site'].includes(request.headers.get('Sec-Fetch-Site'))
  )
    throw Object.assign(Error('Same-origin request required.'), { status: 403 });
}
