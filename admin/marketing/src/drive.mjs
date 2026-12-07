import { FILES, digest } from './export.mjs';
const api = 'https://www.googleapis.com/drive/v3/files';
function fault(message, status = 502) {
  return Object.assign(Error(message), { status });
}
export function driveAvailable(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REFRESH_TOKEN);
}
async function accessToken(env, fetcher) {
  if (!driveAvailable(env))
    throw fault('Drive authorization is unavailable. Download the files instead.', 503);
  const r = await fetcher('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok)
    throw fault('Drive authorization expired or was denied. Download the files instead.', 503);
  const value = await r.json();
  if (!value.scope?.split(' ').includes('https://www.googleapis.com/auth/drive'))
    throw fault(
      'Complete Drive folder visibility is required before replacing existing exports. Use downloads until authorized.',
      503,
    );
  if (typeof value.access_token !== 'string') throw fault('Drive authorization failed.', 503);
  return value.access_token;
}
async function call(fetcher, token, url, options = {}) {
  const r = await fetcher(url, {
    ...options,
    redirect: 'manual',
    headers: { ...options.headers, Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok)
    throw fault(
      r.status === 412
        ? 'Drive file changed. Review a new replacement plan.'
        : 'Drive request failed (' + r.status + '). Download fallback remains available.',
      r.status === 412 ? 409 : 502,
    );
  return r;
}
async function inspect(folder, token, fetcher) {
  if (!/^[A-Za-z0-9_-]{10,150}$/.test(folder))
    throw fault('Choose the existing campaign folder first.', 400);
  const meta = await (
    await call(
      fetcher,
      token,
      api +
        '/' +
        encodeURIComponent(folder) +
        '?fields=id,mimeType,trashed,capabilities(canAddChildren)&supportsAllDrives=true',
    )
  ).json();
  if (
    meta.mimeType !== 'application/vnd.google-apps.folder' ||
    meta.trashed ||
    !meta.capabilities?.canAddChildren
  )
    throw fault('Drive folder is not writable.', 403);
  const rows = [];
  let next;
  do {
    const q = new URLSearchParams({
      q: `'${folder}' in parents and trashed=false`,
      fields: 'nextPageToken,files(id,name,mimeType,version,modifiedTime,md5Checksum)',
      pageSize: '100',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    });
    if (next) q.set('pageToken', next);
    const list = await (await call(fetcher, token, api + '?' + q)).json();
    rows.push(...list.files);
    next = list.nextPageToken;
    if (rows.length > 3000) throw fault('Campaign folder is too large to safely inspect.', 409);
  } while (next);
  return FILES.map((name) => {
    const matches = rows.filter((f) => f.name === name);
    if (matches.length > 1)
      throw fault(
        'Duplicate ' + name + ' files exist. Resolve them in Drive before replacing.',
        409,
      );
    if (matches[0]?.mimeType?.startsWith('application/vnd.google-apps.'))
      throw fault(
        'The existing ' +
          name +
          ' is a native Google file or shortcut. Preserve it and resolve the filename before replacement.',
        409,
      );
    return matches[0] || { name };
  });
}
export async function planDrive(env, folder, files, fetcher = fetch) {
  const token = await accessToken(env, fetcher),
    current = await inspect(folder, token, fetcher);
  return {
    folder,
    current,
    fingerprint: await digest(JSON.stringify(current)),
    contentHash: await digest(JSON.stringify(files)),
    actions: current.map((f) => ({
      name: f.name,
      action: f.id ? 'replace' : 'create',
      id: f.id || null,
    })),
  };
}
export async function writeDrive(env, plan, files, onProgress = async () => {}, fetcher = fetch) {
  const token = await accessToken(env, fetcher),
    current = await inspect(plan.folder, token, fetcher);
  if (
    (await digest(JSON.stringify(current))) !== plan.fingerprint ||
    (await digest(JSON.stringify(files))) !== plan.contentHash
  )
    throw fault('Exports or Drive files changed. Review a new replacement plan.', 409);
  const saved = [];
  for (const f of current) {
    const mime = f.name.endsWith('.html')
      ? 'text/html'
      : f.name.endsWith('.json')
        ? 'application/json'
        : 'text/plain';
    let result;
    if (f.id) {
      const metadata = await call(
        fetcher,
        token,
        api + '/' + encodeURIComponent(f.id) + '?fields=id,version&supportsAllDrives=true',
      );
      const meta = await metadata.json();
      if (meta.version !== f.version)
        throw fault('Drive file changed. Review a new replacement plan.', 409);
      const etag = metadata.headers.get('etag');
      if (!etag)
        throw fault('Drive did not supply a concurrency token. Nothing was overwritten.', 409);
      const r = await call(
        fetcher,
        token,
        'https://www.googleapis.com/upload/drive/v3/files/' +
          encodeURIComponent(f.id) +
          '?uploadType=media&fields=id,name,webViewLink&supportsAllDrives=true',
        {
          method: 'PATCH',
          headers: { 'Content-Type': mime + '; charset=utf-8', 'If-Match': etag },
          body: files[f.name],
        },
      );
      result = await r.json();
    } else {
      const boundary = 'vp-' + crypto.randomUUID();
      const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: f.name, mimeType: mime, parents: [plan.folder] })}\r\n--${boundary}\r\nContent-Type: ${mime}; charset=UTF-8\r\n\r\n${files[f.name]}\r\n--${boundary}--\r\n`;
      result = await (
        await call(
          fetcher,
          token,
          'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink&supportsAllDrives=true',
          {
            method: 'POST',
            headers: { 'Content-Type': 'multipart/related; boundary=' + boundary },
            body,
          },
        )
      ).json();
    }
    saved.push({
      id: result.id,
      name: f.name,
      url: result.webViewLink || 'https://drive.google.com/file/d/' + result.id + '/view',
    });
    await onProgress(saved);
  }
  return saved;
}
