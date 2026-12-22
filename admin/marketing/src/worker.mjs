import { handleStudio } from '../../../commercial/worker.mjs';
import catalog from '../.generated/catalog.mjs';
import html from '../.generated/ui-html.mjs';
import script from '../.generated/ui-js.mjs';
import css from '../.generated/ui-css.mjs';
import { authorize, requireMutation } from './auth.mjs';
import { assemble, validSettings } from './export.mjs';
import { assembleBatch, batchSelection } from './batch.mjs';
import { driveAvailable, planDrive, writeDrive } from './drive.mjs';
const base = '/admin/marketing';
const headers = {
  'Cache-Control': 'private, no-store',
  Pragma: 'no-cache',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy':
    "default-src 'none'; manifest-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; frame-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};
const response = (body, status = 200, type = 'application/json') =>
  new Response(type === 'application/json' ? JSON.stringify(body) : body, {
    status,
    headers: { ...headers, 'Content-Type': type + '; charset=utf-8' },
  });
const error = (text, status) => Object.assign(Error(text), { status });
async function readJson(request) {
  const reader = request.body?.getReader();
  let count = 0,
    text = '';
  const decoder = new TextDecoder();
  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      count += value.byteLength;
      if (count > 8192) {
        await reader.cancel();
        throw error('Request too large.', 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  }
  try {
    return JSON.parse(text);
  } catch {
    throw error('Invalid JSON.', 400);
  }
}
export async function handle(request, env, { fetcher = fetch, waitUntil } = {}) {
  if (new URL(request.url).origin === env.PUBLIC_ORIGIN) {
    const studio = await handleStudio(request, env, { fetcher, waitUntil });
    if (studio) return studio;
  }
  try {
    const url = new URL(request.url);
    // Public legacy game host only. Authentication below still protects every admin route.
    if (url.hostname === 'cursedgemwindows.velvetandpixel.com') {
      if (env.GAME_SITE_REDIRECT_ENABLED !== 'true') return fetcher(request);
      const target = new URL('https://gothicgemwindows.velvetandpixel.com/');
      target.pathname = url.pathname;
      target.search = url.search;
      return new Response(null, {status:301, headers:{Location:target.href,'Cache-Control':'public, max-age=3600'}});
    }
    if (!env.PUBLIC_ORIGIN || url.origin !== env.PUBLIC_ORIGIN)
      throw error('Invalid administration origin.', 403);
    if (url.pathname !== base && !url.pathname.startsWith(base + '/'))
      return response({ error: 'Not found' }, 404);
    const owner = await authorize(request, env, fetcher); // Never trust the unauthenticated email header.
    if (!['GET', 'POST', 'PUT'].includes(request.method))
      return response({ error: 'Method not allowed' }, 405);
    if (request.method !== 'GET') requireMutation(request, env.PUBLIC_ORIGIN);
    if (request.method === 'GET' && [base, base + '/'].includes(url.pathname))
      return response(html, 200, 'text/html');
    if (request.method === 'GET' && url.pathname === base + '/manifest.webmanifest')
      return response(JSON.stringify({
        id: base + '/',
        name: 'Velvet & Pixel Marketing',
        short_name: 'VP Marketing',
        start_url: base + '/',
        scope: base + '/',
        display: 'standalone',
        background_color: '#171021',
        theme_color: '#171021',
        icons: [
          { src: '/neon-logo-v2-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/marketing-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        ],
      }), 200, 'application/manifest+json');
    if (request.method === 'GET' && url.pathname === base + '/app.js')
      return response(script, 200, 'text/javascript');
    if (request.method === 'GET' && url.pathname === base + '/app.css')
      return response(css, 200, 'text/css');
    if (request.method === 'GET' && url.pathname === base + '/api/products')
      return response({
        owner: owner.email,
        revision: catalog.revision,
        drive: driveAvailable(env),
        entries: catalog.entries.map(({ html, plainText, signatureSlot, ...entry }) => entry),
      });
    if (url.pathname === base + '/api/template-batch') {
      if (request.method !== 'POST') throw error('Method not allowed.', 405);
      const body = await readJson(request);
      batchSelection(body, catalog);
      if (!env.CAMPAIGN_STATE) throw error('Private campaign storage is not configured.', 503);
      const stub = env.CAMPAIGN_STATE.get(env.CAMPAIGN_STATE.idFromName(owner.sub));
      return stub.fetch(new Request('https://private/template-batch/catalog', { method: 'POST', body: JSON.stringify(body) }));
    }
    const match = new RegExp(
      '^' + base + '/api/(settings|export|drive-plan|drive-save)/([a-z0-9-]+:[a-z0-9-]+)$',
    ).exec(url.pathname);
    if (!match) throw error('Not found.', 404);
    const entry = catalog.entries.find((e) => e.id === match[2]);
    if (!entry) throw error('Unknown campaign.', 404);
    if (!env.CAMPAIGN_STATE) throw error('Private campaign storage is not configured.', 503);
    const stub = env.CAMPAIGN_STATE.get(env.CAMPAIGN_STATE.idFromName(owner.sub));
    const operation = match[1];
    if (
      (operation === 'settings' && ['GET', 'PUT'].includes(request.method)) ||
      (operation !== 'settings' && request.method === 'POST')
    ) {
      const body = request.method === 'GET' ? undefined : await readJson(request);
      if (body !== undefined && (!body || Array.isArray(body) || typeof body !== 'object'))
        throw error('Object body required.', 400);
      if (['export', 'drive-plan'].includes(operation) && Object.keys(body).length)
        throw error('Recipient data and export overrides are not accepted.', 400);
      if (operation === 'drive-save' && Object.keys(body).some((k) => k !== 'planId'))
        throw error('Invalid Drive confirmation.', 400);
      return stub.fetch(
        new Request('https://private/' + operation + '/' + entry.id, {
          method: request.method,
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        }),
      );
    }
    throw error('Method not allowed.', 405);
  } catch (e) {
    return response(
      {
        error: e.status
          ? e.message
          : 'Request could not be completed. No credentials were returned.',
      },
      e.status || 500,
    );
  }
}
export default { fetch(request, env, ctx) { return handle(request, env, { waitUntil: ctx.waitUntil.bind(ctx) }); } };
export class CampaignState {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.queue = Promise.resolve();
  }
  lock(task) {
    const next = this.queue.then(task);
    this.queue = next.catch(() => {});
    return next;
  }
  entry(id) {
    const entry = catalog.entries.find((e) => e.id === id);
    if (!entry) throw error('Unknown campaign.', 404);
    return entry;
  }
  async settings(id) {
    const entry = this.entry(id);
    const saved = await this.ctx.storage.get('settings:' + id);
    if (saved) {
      const productEmail=entry.productConfig?.supportEmail;
      if(productEmail && (!saved.value.signatureEmail || saved.value.signatureEmail==='velvetandpixel@gmail.com')) return {...saved,revision:saved.revision+'~contact-'+entry.manifestRevision.slice(0,12),value:{...saved.value,signatureEmail:productEmail}};
      const formerNames = entry.formerNames || [];
      const oldName = formerNames.includes(saved.value.campaignName);
      const oldSubject = formerNames.some(name => saved.value.subject === name || saved.value.subject === name + ' — Velvet & Pixel');
      if (oldName || oldSubject) return {...saved,
        revision: saved.revision + '~identity-' + entry.manifestRevision.slice(0,12),
        value: {...saved.value,
          ...(oldName ? {campaignName:entry.name} : {}),
          ...(oldSubject ? {subject:entry.defaultSubject || entry.name + ' — Velvet & Pixel'} : {})}};
      // Apply a newly approved subject once; retain private signature/folder settings.
      // Subsequent owner edits remain editable after Save private settings.
      if (entry.defaultSubject && saved.defaultSubject !== entry.defaultSubject)
        return { ...saved, revision: saved.revision + '~copy-' + entry.manifestRevision.slice(0, 12),
          defaultSubject: entry.defaultSubject, value: { ...saved.value, subject: entry.defaultSubject } };
      return saved;
    }
    let defaults = {};
    try {
      defaults = JSON.parse(this.env.PRIVATE_CAMPAIGNS_JSON || '{}')[id] || {};
    } catch {
      throw error('Private campaign defaults are invalid.', 503);
    }
    // Same signature inheritance hook used by the approved copy-variant implementation.
    let inheritedSignature = '';
    if (entry.settingsParentId) inheritedSignature = (await this.settings(entry.settingsParentId)).value.signatureEmail;
    const value = validSettings({
      // The existing package importer uses campaignName as the saved-template name.
      // Chapel IDs use the current existing Template Variant routing.
      campaignName: entry.slug === 'cursed-gem-windows' && entry.chapel && entry.chapel !== 'general'
        ? entry.chapel : entry.name,
      subject: entry.productConfig?.defaults.subject || entry.name + ' — Velvet & Pixel',
      signatureEmail: entry.productConfig?.supportEmail || inheritedSignature,
      folderId: '',
      ...defaults,
      ...(entry.defaultSubject ? { subject: entry.defaultSubject } : {}),
    });
    return { revision: 'initial', value };
  }
  async update(id, body) {
    return this.lock(async () => {
      if (!body || Object.keys(body).some((k) => !['revision', 'value'].includes(k)))
        throw error('Invalid settings request.', 400);
      const old = await this.settings(id);
      if (body.revision !== old.revision)
        throw error('Campaign settings changed. Reload before saving.', 409);
      let value;
      try {
        value = validSettings(body.value);
      } catch (e) {
        throw error(e.message, 400);
      }
      const saved = { revision: crypto.randomUUID(), value, ...(this.entry(id).defaultSubject ? { defaultSubject: this.entry(id).defaultSubject } : {}) };
      await this.ctx.storage.put('settings:' + id, saved);
      return saved;
    });
  }
  async fetch(request) {
    try {
      const [, operation, id] = new URL(request.url).pathname.split('/');
      if (operation === 'template-batch' && request.method === 'POST') {
        const input = await readJson(request);
        return response(await this.lock(async () => {
          const ids = batchSelection(input, catalog);
          const snapshots = [];
          for (const id of ids) snapshots.push({ id, settings: await this.settings(id) });
          return assembleBatch(catalog, snapshots);
        }));
      }
      this.entry(id);
      if (operation === 'settings' && request.method === 'GET')
        return response(await this.settings(id));
      const body = await readJson(request);
      if (operation === 'settings' && request.method === 'PUT')
        return response(await this.update(id, body));
      if (operation === 'export' && request.method === 'POST') {
        const { value } = await this.settings(id);
        return response(assemble(this.entry(id), value, catalog));
      }
      if (operation === 'drive-plan' && request.method === 'POST')
        return response(await this.plan(id));
      if (operation === 'drive-save' && request.method === 'POST')
        return response(await this.save(id, body.planId));
      throw error('Method not allowed.', 405);
    } catch (e) {
      return response(
        { error: e.status ? e.message : 'Private campaign operation failed.' },
        e.status || 500,
      );
    }
  }
  async plan(id) {
    return this.lock(async () => {
      const settings = await this.settings(id),
        bundle = assemble(this.entry(id), settings.value, catalog);
      if (!bundle.ready)
        throw error(
          'Production export is not import-ready. Resolve validation first; downloads remain available.',
          409,
        );
      if (!settings.value.folderId)
        throw error('Set this campaign’s existing Drive folder first.', 400);
      const plan = await planDrive(this.env, settings.value.folderId, bundle.files);
      const planId = crypto.randomUUID();
      await this.ctx.storage.put('plan:' + planId, {
        ...plan,
        id,
        revision: settings.revision,
        expires: Date.now() + 300000,
      });
      await this.ctx.storage.setAlarm(Date.now() + 600000);
      return {
        planId,
        actions: plan.actions,
        expiresIn: 300,
        validation: bundle.validation,
        productionReady: bundle.ready,
      };
    });
  }
  async save(id, planId) {
    return this.lock(async () => {
      if (typeof planId !== 'string' || !/^[a-f0-9-]{36}$/.test(planId))
        throw error('Invalid confirmation.', 400);
      const key = 'plan:' + planId,
        plan = await this.ctx.storage.get(key),
        settings = await this.settings(id);
      if (
        !plan ||
        plan.id !== id ||
        plan.expires < Date.now() ||
        settings.revision !== plan.revision ||
        settings.value.folderId !== plan.folder
      )
        throw error('Confirmation expired or campaign changed. Review a new plan.', 409);
      const { files } = assemble(this.entry(id), settings.value, catalog);
      await this.ctx.storage.delete(key);
      let completed = [];
      try {
        const saved = await writeDrive(this.env, plan, files, async (progress) => {
          completed = progress;
          await this.ctx.storage.put('last-save:' + id, {
            at: new Date().toISOString(),
            files: progress,
            complete: false,
          });
        });
        await this.ctx.storage.put('last-save:' + id, {
          at: new Date().toISOString(),
          files: saved,
          complete: true,
        });
        return { saved };
      } catch (e) {
        throw error(
          (e.status ? e.message : 'Drive save failed.') +
            (completed.length
              ? ' ' + completed.length + ' file(s) saved; request a fresh plan to safely retry.'
              : ''),
          e.status || 502,
        );
      }
    });
  }
  async alarm() {
    for (const [key, value] of await this.ctx.storage.list({ prefix: 'plan:' }))
      if (value.expires < Date.now()) await this.ctx.storage.delete(key);
  }
}
