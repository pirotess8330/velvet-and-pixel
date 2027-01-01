const base = '/admin/marketing';
const $ = (id) => document.getElementById(id);
let entries = [],
  selected,
  settings,
  bundle,
  planId,
  urls = [],
  busy = false;
function notice(message, error = false) {
  $('notice').textContent = message;
  $('notice').classList.toggle('error', error);
}
async function api(path, method = 'GET', body) {
  let r;
  try {
    r = await fetch(base + '/api/' + path, {
      signal: AbortSignal.timeout(30000),
      method,
      headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-VP-Admin': '1' },
      ...(method === 'GET' ? {} : { body: JSON.stringify(body || {}) }),
    });
  } catch (error) {
    throw Error(error.name === 'TimeoutError'
      ? 'The request timed out. Check your connection and try again.'
      : 'The request could not connect. Check your connection and try again.');
  }
  if (r.redirected || r.status === 401 || r.status === 403)
    throw Error('Your owner session needs refreshing. Close and reopen this app, then sign in again.');
  if (!r.headers.get('content-type')?.includes('application/json'))
    throw Error('The server did not return a valid response. Reopen the app and try again.');
  const value = await r.json();
  if (!r.ok) throw Error(value.error || 'Request failed');
  return value;
}
function warning() {
  if (!selected.validation.canonical) return selected.validation.importer.message;
  return selected.validation.importer.status === 'passed'
    ? 'Importer check passed. Review the final email before use.'
    : (selected.validation.importer.status === 'changed'
        ? 'Package accepted; HTML fidelity review required: '
        : 'Importer verification required: ') +
        selected.validation.importer.message +
        (selected.reviewStatus === 'approved'
          ? ''
          : ' Product copy/visual approval is also required.');
}
function clear({ keepFeedback = false } = {}) {
  for (const u of urls) URL.revokeObjectURL(u);
  urls = [];
  bundle = null;
  planId = null;
  $('downloads').replaceChildren();
  if (!keepFeedback) $('exportStatus').textContent = '';
  $('plain').textContent = '';
  $('preview').srcdoc = '';
  $('confirmation').hidden = true;
  $('savedFiles').replaceChildren();
}
function fields() {
  return Object.fromEntries(
    ['campaignName', 'subject', 'signatureEmail', 'folderId'].map((k) => [k, $(k).value]),
  );
}
function dirty() {
  const current = fields();
  return Object.keys(current).some(key => current[key] !== settings.value[key]);
}
async function select(entryId) {
  clear();
  settings = null;
  $('workspace').hidden = true;
  selected = entries.find((e) => e.id === (entryId || $('campaign').value));
  const chapel = selected.slug === 'cursed-gem-windows';
  $('chapelControls').hidden = !chapel;
  if (chapel) {
    $('chapelTheme').replaceChildren(
      ...[
        {
          id: 'general',
          name: 'General/default Gothic Gem Windows',
          enabled: true,
        },
        ...(selected.chapelChoices || []),
      ].map((c) => {
        const o = document.createElement('option');
        o.value = c.id;
        o.textContent = c.name;
        o.disabled = !c.enabled;
        return o;
      }),
    );
    $('chapelTheme').value = selected.chapel || 'general';
    $('messagePurpose').value = selected.messagePurpose || 'general-introduction';
    $('chapelArtwork').hidden = !selected.themePreview;
    if (selected.themePreview) $('chapelArtwork').src = selected.themePreview.url;
    const palette = selected.chapelChoices?.find((c) => c.id === selected.chapel)?.palette || {};
    $('chapelPalette').replaceChildren(
      ...Object.entries(palette).map(([name, color]) => {
        const span = document.createElement('span');
        span.textContent = name + ' ' + color;
        span.style.borderLeft = '14px solid ' + color;
        span.style.padding = '4px';
        span.style.display = 'inline-block';
        return span;
      }),
    );
  }
  settings = await api('settings/' + selected.id);
  $('workspace').hidden = false;
  $('name').textContent = selected.name;
  $('personalizationContract').textContent =
    selected.sourceType === 'approved-html'
      ? 'This approved commercial template uses recipient_name and intro_paragraph only. Write a genuine, individualized opening in the existing Intro Paragraph field in Outreach Manager, referring to specific work or a conversation. A generic business description is not a personalized introduction. A collaboration paragraph is intentionally omitted; no extra CSV column is required.'
      : 'HTML retains recipient_name, intro_paragraph and collaboration_paragraph variables. The full permanent product pitch is always included. Other supported canonical URL bindings are fixed to approved destinations.';
  $('signatureEmail').disabled = selected.signatureEditable === false;
  $('signatureHelp').textContent =
    selected.signatureEditable === false
      ? 'The approved commercial signature, mailing address and opt-out instructions stay unchanged. Select the sending account and Reply-To through the existing Outreach Manager controls. This tool does not change either identity.'
      : 'This changes the visible footer contact only. It does not configure From, Reply-To or a mailbox. Folder mappings stay in private server storage.';
  const identity = selected.productConfig;
  $('identity').textContent = identity
    ? identity.fullTitle +
      ' · ' +
      identity.developer +
      (identity.websitePublication === 'awaiting-publication'
        ? ' · Dedicated website not yet published; exports retain the verified studio product page.'
        : identity.migration?.status === 'pending-dns'
          ? ' · New domain pending DNS; exports retain the working website URL.'
          : '')
    : '';
  $('identity').hidden = !identity;
  $('icon').hidden = !selected.icon;
  if (selected.icon) $('icon').src = selected.icon.url;
  $('release').textContent = selected.validation.canonical
    ? selected.release?.label
    : 'Canonical product registration required';
  $('validation').textContent = warning();
  $('revisions').replaceChildren();
  for (const [label, text] of Object.entries({
    Template: selected.templateRevision || 'Not registered',
    Manifest: selected.manifestRevision || 'Not registered',
    Approval: selected.reviewStatus,
    Importer: selected.validation.importer.status,
  })) {
    const dt = document.createElement('dt'),
      dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = text;
    $('revisions').append(dt, dd);
  }
  for (const k of ['campaignName', 'subject', 'signatureEmail', 'folderId'])
    $(k).value = settings.value[k];
  $('generate').disabled = !selected.validation.canonical;
  notice('Campaign loaded. Private settings are owner-only.');
}
async function saveSettings() {
  settings = await api('settings/' + selected.id, 'PUT', {
    revision: settings.revision,
    value: fields(),
  });
}
async function generate() {
  if (dirty()) await saveSettings();
  clear({ keepFeedback: true });
  bundle = await api('export/' + selected.id, 'POST', {});
  $('preview').srcdoc = bundle.files['OUTREACH_TEMPLATE.html'];
  $('plain').textContent = bundle.files['OUTREACH_TEMPLATE.txt'];
  for (const [name, body] of Object.entries(bundle.files)) {
    const a = document.createElement('a');
    const type = name.endsWith('.html')
      ? 'text/html'
      : name.endsWith('.json')
        ? 'application/json'
        : 'text/plain';
    a.href = URL.createObjectURL(new Blob([body], { type: type + ';charset=utf-8' }));
    urls.push(a.href);
    a.download = name;
    a.textContent = 'Download ' + name;
    $('downloads').append(a);
  }
  notice(
    bundle.ready
      ? 'Files generated; no message was sent.'
      : bundle.validation.importer.status === 'passed'
        ? 'Files generated. Importer compatibility passed; review the final email before use. No message was sent.'
        : 'Files generated for review. Import validation is blocked/unverified; do not treat this as production acceptance.',
  );
}
function action(fn, { exportFeedback = false } = {}) {
  return async () => {
    if (busy) return;
    busy = true;
    $('controls').disabled = true;
    const buttonLabel = $('generate').textContent;
    if (exportFeedback) {
      $('generate').textContent = 'Generating preview…';
      $('exportStatus').textContent = 'Generating your preview and three export files…';
      $('exportStatus').classList.remove('error');
      $('preview').setAttribute('aria-busy', 'true');
    }
    try {
      await fn();
      if (exportFeedback) {
        $('exportStatus').textContent = $('notice').textContent;
        $('exportStatus').scrollIntoView({ block: 'nearest' });
      }
    } catch (e) {
      notice(e.message, true);
      const feedback = exportFeedback ? $('exportStatus') : $('notice');
      if (exportFeedback) { feedback.textContent = e.message; feedback.classList.add('error'); }
      feedback.scrollIntoView({ block: 'nearest' });
    } finally {
      $('controls').disabled = false;
      if (exportFeedback) {
        $('generate').textContent = buttonLabel;
        $('preview').removeAttribute('aria-busy');
      }
      busy = false;
    }
  };
}
$('campaign').addEventListener('change', action(select));
$('generate').addEventListener('click', action(generate, { exportFeedback: true }));
$('settings').addEventListener('submit', (event) => {
  event.preventDefault();
  action(async () => {
    await saveSettings();
    clear();
    notice('Private campaign settings saved. Generate fresh files.');
  })();
});
$('narrow').onclick = () => {
  $('preview').classList.remove('wide');
  $('narrow').setAttribute('aria-pressed', 'true');
  $('wide').setAttribute('aria-pressed', 'false');
};
$('wide').onclick = () => {
  $('preview').classList.add('wide');
  $('narrow').setAttribute('aria-pressed', 'false');
  $('wide').setAttribute('aria-pressed', 'true');
};
$('plan').addEventListener(
  'click',
  action(async () => {
    if (dirty()) throw Error('Save your settings first.');
    const plan = await api('drive-plan/' + selected.id, 'POST', {});
    planId = plan.planId;
    $('planActions').replaceChildren(
      ...plan.actions.map((a) => {
        const li = document.createElement('li');
        li.textContent =
          a.action.toUpperCase() + ' ' + a.name + (a.id ? ' · existing file ' + a.id : '');
        return li;
      }),
    );
    $('confirmCheck').checked = false;
    $('commit').disabled = true;
    $('confirmation').hidden = false;
    notice(
      'Review every file change before confirming. Saving review files does not clear importer blockers.',
    );
  }),
);
$('confirmCheck').onchange = () => {
  $('commit').disabled = !$('confirmCheck').checked;
};
$('cancel').onclick = () => {
  $('confirmation').hidden = true;
  planId = null;
};
$('commit').addEventListener(
  'click',
  action(async () => {
    if (!planId || !$('confirmCheck').checked)
      throw Error('Review and confirm the replacement plan first.');
    $('commit').disabled = true;
    const id = planId;
    planId = null;
    const result = await api('drive-save/' + selected.id, 'POST', {
      planId: id,
    });
    $('confirmation').hidden = true;
    $('savedFiles').replaceChildren(
      ...result.saved.map((f) => {
        const li = document.createElement('li'),
          a = document.createElement('a');
        a.href = f.url;
        a.textContent = f.name;
        a.rel = 'noopener';
        a.target = '_blank';
        li.append(a);
        return li;
      }),
    );
    notice('Drive exports saved. No email was sent.');
  }),
);
action(async () => {
  const data = await api('products');
  entries = data.entries;
  $('identity').textContent = 'Signed in as ' + data.owner;
  $('driveSection').hidden = !data.drive;
  $('driveFolder').hidden = !data.drive;
  $('driveStatus').textContent = data.drive
    ? 'Drive credentials configured. Access and file revisions are checked before replacement.'
    : 'Drive authorization unavailable. Individual downloads remain available.';
  $('plan').disabled = !data.drive;
  $('campaign').replaceChildren(
    ...entries
      .filter((e) => e.slug !== 'cursed-gem-windows' || e.variant === 'default')
      .map((e) => {
        const o = document.createElement('option');
        o.value = e.id;
        o.textContent =
          e.name +
          (e.variant === 'default' ? '' : ' · ' + (e.variantLabel || e.variant)) +
          (e.validation.canonical ? '' : ' · registration needed');
        return o;
      }),
  );
  $('campaign').value = entries.find((e) => e.slug === 'wheres-my-stuff')?.id || entries[0]?.id;
  await select();
})();

for (const id of ['chapelTheme', 'messagePurpose'])
  $(id).addEventListener(
    'change',
    action(async () => {
      if (settings && dirty()) {
        $('chapelTheme').value = selected.chapel;
        $('messagePurpose').value = selected.messagePurpose;
        throw Error('Save your private settings before changing presentations.');
      }
      const entry = entries.find(
        (e) =>
          e.slug === 'cursed-gem-windows' &&
          e.chapel === $('chapelTheme').value &&
          e.messagePurpose === $('messagePurpose').value,
      );
      if (!entry) throw Error('This presentation is unavailable. Refresh the tool.');
      await select(entry.id);
    }),
  );
