import { money } from "../lib/pricing.mjs";
export const escape = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function proposalDocument(snapshot, reference) {
  const { content: c, pricing: p } = snapshot,
    e = p.estimate;
  const section = (title, value) =>
    value
      ? `<section><h2>${escape(title)}</h2><p>${escape(value)}</p></section>`
      : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(c.title)} · Discussion draft</title><style>@page{size:Letter;margin:0.65in}*{box-sizing:border-box}body{max-width:760px;margin:32px auto;padding:24px;color:#171217;background:white;font:15px/1.6 Arial,sans-serif}header{border-bottom:2px solid #db2878;padding-bottom:20px}.brand{display:inline-block;background:#100c12;padding:12px 20px}.brand img{width:190px;height:auto}h1,h2{font-family:Georgia,serif;font-weight:400}h1{font-size:34px;line-height:1.15;margin:24px 0 12px}h2{font-size:22px;margin:24px 0 8px}p{white-space:pre-wrap;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse}td,th{padding:9px;text-align:left;border-bottom:1px solid #ddd}th{background:#f7edf2}td:last-child{text-align:right}section{break-inside:avoid}footer{border-top:1px solid #ddd;margin-top:28px;font-size:12px;color:#51434c}.note{color:#98315b}a{color:#98315b}@media(max-width:500px){body{margin:0;padding:20px}h1{font-size:29px}}@media print{body{margin:0;padding:0}.screen{display:none}}</style></head><body><header><span class="brand"><img src="/email-media/global/velvet-and-pixel-wordmark.png" alt="Velvet & Pixel"></span><p class="note">DISCUSSION DRAFT · NOT A QUOTE OR AGREEMENT</p><h1>${escape(c.title)}</h1><p>${escape(reference)}<br>Catalog ${escape(p.catalogRevision)} · ${escape(p.eligibilityStatus === "approved" ? "Approved Local Creative pricing" : "Standard pricing")}</p></header>${section("Project overview", c.summary)}${section("Deliverables", c.deliverables)}${section("Exclusions", c.exclusions)}${section("Dependencies", c.dependencies)}${section("Acceptance criteria for discussion", c.acceptanceCriteria)}<section><h2>Preliminary pricing · USD</h2><table><thead><tr><th>Item</th><th>Estimate</th></tr></thead><tbody><tr><td>${escape(e.packageName)}</td><td>${e.baseCents === null ? "Individually scoped" : money(e.baseCents)}</td></tr>${e.lines.map((l) => `<tr><td>${escape(l.name || l.id)}</td><td>${money(l.totalCents)}</td></tr>`).join("")}<tr><td>One-time development estimate</td><td>${e.oneTimeCents === null ? "Not established" : money(e.oneTimeCents)}</td></tr><tr><td>Optional monthly services</td><td>${money(e.monthlyCents)}</td></tr></tbody></table><p>Tax has not been calculated. Third-party expense estimates are separate. Scope and financial review are required before a formal quote.</p>${c.expenses.map((x) => `<p>${escape(x.description)} · ${money(x.cents)} · ${escape(x.frequency)}</p>`).join("")}</section>${section("Scope review notes", p.blockers.join("\n"))}${section("Requested review date", c.reviewBy)}<footer><p>La Rompe Corazones LLC, doing business as Velvet & Pixel.<br>This nonbinding discussion record does not authorize work, collect payment or accept an agreement. No signature or payment is requested.</p></footer></body></html>`;
}
