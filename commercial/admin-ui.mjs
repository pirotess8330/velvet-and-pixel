export const adminHtml =
  '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    <meta name="viewport" content="width=device-width,initial-scale=1" />\n    <meta name="robots" content="noindex,nofollow" />\n    <title>Studio inquiries · Velvet & Pixel</title>\n    <style>\n      body {\n        margin: 0;\n        background: #09090b;\n        color: #f6f0f3;\n        font: 16px/1.6 system-ui;\n      }\n      main {\n        max-width: 1100px;\n        margin: auto;\n        padding: 28px;\n      }\n      h1,\n      h2 {\n        font-family: Georgia, serif;\n        font-weight: 400;\n      }\n      a {\n        color: #ff65ad;\n      }\n      button,\n      input,\n      textarea,\n      select {\n        font: inherit;\n        color: inherit;\n        background: #171017;\n        border: 1px solid #705666;\n        padding: 12px;\n        max-width: 100%;\n        box-sizing: border-box;\n      }\n      button {\n        cursor: pointer;\n      }\n      button:focus-visible,\n      a:focus-visible,\n      input:focus-visible,\n      select:focus-visible,\n      textarea:focus-visible {\n        outline: 2px solid #ff65ad;\n        outline-offset: 3px;\n      }\n      textarea {\n        display: block;\n        width: 100%;\n        min-height: 130px;\n      }\n      label {\n        display: block;\n        margin: 18px 0;\n      }\n      nav {\n        display: flex;\n        gap: 15px;\n        flex-wrap: wrap;\n      }\n      article {\n        padding: 20px 0;\n        border-top: 1px solid #45323d;\n      }\n      pre {\n        white-space: pre-wrap;\n        overflow-wrap: anywhere;\n      }\n      #status {\n        padding: 16px 0;\n        color: #ffc6e1;\n      }\n      .split {\n        display: grid;\n        grid-template-columns: 1fr 2fr;\n        gap: 28px;\n      }\n      @media (max-width: 760px) {\n        .split {\n          grid-template-columns: 1fr;\n        }\n      }\n    </style>\n    <script src="/admin/marketing/studio/app.js" defer></script>\n  </head>\n  <body>\n    <main>\n      <p>VELVET &amp; PIXEL · OWNER WORKSPACE</p>\n      <h1>Studio inquiries</h1>\n      <p>\n        Private customer information. Preliminary estimates are not formal\n        quotes or agreements. No payments or outbound customer messages are\n        available here.\n      </p>\n      <nav>\n        <a href="/admin/marketing/">Campaign Asset Manager</a\n        ><button id="refresh">Refresh inquiries</button\n        ><button id="customers">Customer records</button\n        ><button id="catalogue">Pricing catalogue</button>\n      </nav>\n      <div id="status" role="status"></div>\n      <div class="split">\n        <section id="list" aria-label="Inquiry list"></section>\n        <section id="detail" aria-label="Selected inquiry"></section>\n      </div>\n    </main>\n  </body>\n</html>\n';
export const adminScript = String.raw`const base = "/admin/marketing/studio/api";
const $ = (id) => document.getElementById(id);
let selected;
let catalogue;
async function api(path, method = "GET", body) {
  const res = await fetch(base + path, {
    method,
    headers:
      method === "GET"
        ? {}
        : { "Content-Type": "application/json", "X-VP-Admin": "1" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Request failed.");
  return data;
}
function el(tag, text, parent) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (parent) parent.append(e);
  return e;
}
function button(text, parent, action) {
  const b = el("button", text, parent);
  b.type = "button";
  b.addEventListener("click", () => run(action));
  return b;
}
async function run(fn) {
  try {
    $("status").textContent = "Working…";
    await fn();
    $("status").textContent = "Loaded. Changes remain private.";
  } catch (e) {
    $("status").textContent = e.message;
  }
}
async function load() {
  const data = await api("/inquiries");
  $("list").replaceChildren();
  if (!data.inquiries.length) el("p", "No inquiries yet.", $("list"));
  for (const inquiry of data.inquiries) {
    const article = el("article", undefined, $("list"));
    button(inquiry.name + " · " + inquiry.status, article, () =>
      open(inquiry.id),
    );
    el("p", inquiry.business_name + " · " + inquiry.email, article);
    el(
      "p",
      inquiry.created_at + " · notification " + inquiry.notification_state,
      article,
    );
  }
}
async function open(id) {
  selected = id;
  const data = await api("/inquiries/" + id);
  const target = $("detail");
  target.replaceChildren();
  el("h2", "Inquiry " + id, target);
  const payload = data.inquiry.payload;
  for (const [key, value] of Object.entries(payload))
    el("p", key + ": " + String(value), target);
  const statusLabel = el("label", "Inquiry status", target);
  const status = el("select", undefined, statusLabel);
  for (const value of [
    "new",
    "reviewing",
    "awaiting-customer",
    "quoted-preliminary",
    "closed",
  ]) {
    const o = el("option", value, status);
    o.value = value;
    o.selected = data.inquiry.status === value;
  }
  button("Save status", target, async () => {
    await api("/inquiries/" + id, "PUT", { status: status.value });
    await load();
  });
  el("h3", "Internal notes", target);
  for (const note of data.notes)
    el("p", note.created_at + " · " + note.author + ": " + note.body, target);
  const noteLabel = el("label", "New internal note", target);
  const note = el("textarea", undefined, noteLabel);
  note.maxLength = 5000;
  button("Save private note", target, async () => {
    await api("/inquiries/" + id + "/notes", "POST", { body: note.value });
    await open(id);
  });
  el("h3", "Preliminary estimate", target);
  el(
    "p",
    "Use canonical estimator selections. Totals are recalculated on the server; proposed payment milestones do not form a contract.",
    target,
  );
  const quoteLabel = el("label", "Estimator selection JSON", target);
  const quote = el("textarea", undefined, quoteLabel);
  quote.value = JSON.stringify(
    data.inquiry.estimate?.selection || {
      packageId: payload.serviceId,
      professionId: payload.professionId,
      localRequested: payload.localRequested,
      upgrades: [],
      recurringIds: [],
      months: 12,
    },
    null,
    2,
  );
  button("Save preliminary estimate", target, async () => {
    await api(
      "/inquiries/" + id + "/estimate",
      "POST",
      JSON.parse(quote.value),
    );
    await open(id);
  });
  for (const item of data.quotes)
    el(
      "pre",
      item.created_at +
        "\n" +
        JSON.stringify(JSON.parse(item.estimate), null, 2),
      target,
    );
  button(
    "Retry internal notification (maximum three attempts)",
    target,
    async () => {
      const result = await api(
        "/inquiries/" + id + "/retry-notification",
        "POST",
        {},
      );
      el(
        "p",
        result.delivered
          ? "Notification delivered."
          : "Not delivered: check configuration, provider or retry limit.",
        target,
      );
    },
  );
}
async function customers() {
  const data = await api("/customers");
  $("detail").replaceChildren();
  el("h2", "Customer records", $("detail"));
  for (const record of data.customers)
    el(
      "p",
      record.name + " · " + record.business_name + " · " + record.email,
      $("detail"),
    );
}
async function prices() {
  const data = await api("/catalog");
  catalogue = data.catalog;
  const target = $("detail");
  target.replaceChildren();
  el("h2", "Canonical pricing and draft proposals", target);
  el(
    "p",
    "Live catalogue " +
      catalogue.revision +
      ". Submission " +
      (data.enabled ? "enabled" : "not active") +
      ". Price drafts do not change public prices. Export and review the revision in the existing source deployment workflow.",
    target,
  );
  const label = el(
    "label",
    "Price-only catalogue proposal JSON (use a new revision)",
    target,
  );
  const editor = el("textarea", undefined, label);
  editor.value = JSON.stringify(catalogue, null, 2);
  editor.style.minHeight = "400px";
  button("Save private price proposal", target, async () => {
    const result = await api(
      "/catalog-drafts",
      "POST",
      JSON.parse(editor.value),
    );
    el("p", "Saved proposal " + result.id + "; not published.", target);
    const blob = new Blob([JSON.stringify(result.catalog, null, 2)], {
      type: "application/json",
    });
    const a = el("a", "Download proposed catalogue", target);
    a.href = URL.createObjectURL(blob);
    a.download = "studio-catalog-" + result.catalog.revision + ".json";
  });
}
$("refresh").addEventListener("click", () => run(load));
$("customers").addEventListener("click", () => run(customers));
$("catalogue").addEventListener("click", () => run(prices));
run(async () => {
  await load();
  const id = location.hash.slice(1);
  if (/^[a-f0-9-]{36}$/.test(id)) await open(id);
});
`;
