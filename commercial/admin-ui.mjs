import { pushHtml } from "./push-ui.mjs";
const baseAdminHtml =
  '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    <meta name="viewport" content="width=device-width,initial-scale=1" />\n    <meta name="robots" content="noindex,nofollow" />\n    <title>Studio inquiries · Velvet & Pixel</title>\n    <style>\n      body {\n        margin: 0;\n        background: #09090b;\n        color: #f6f0f3;\n        font: 16px/1.6 system-ui;\n      }\n      main {\n        max-width: 1100px;\n        margin: auto;\n        padding: 28px;\n      }\n      h1,\n      h2 {\n        font-family: Georgia, serif;\n        font-weight: 400;\n      }\n      a {\n        color: #ff65ad;\n      }\n      button,\n      input,\n      textarea,\n      select {\n        font: inherit;\n        color: inherit;\n        background: #171017;\n        border: 1px solid #705666;\n        padding: 12px;\n        max-width: 100%;\n        box-sizing: border-box;\n      }\n      button {\n        cursor: pointer;\n      }\n      button:focus-visible,\n      a:focus-visible,\n      input:focus-visible,\n      select:focus-visible,\n      textarea:focus-visible {\n        outline: 2px solid #ff65ad;\n        outline-offset: 3px;\n      }\n      textarea {\n        display: block;\n        width: 100%;\n        min-height: 130px;\n      }\n      label {\n        display: block;\n        margin: 18px 0;\n      }\n      nav {\n        display: flex;\n        gap: 15px;\n        flex-wrap: wrap;\n      }\n      article {\n        padding: 20px 0;\n        border-top: 1px solid #45323d;\n      }\n      pre {\n        white-space: pre-wrap;\n        overflow-wrap: anywhere;\n      }\n      #status {\n        padding: 16px 0;\n        color: #ffc6e1;\n      }\n      .split {\n        display: grid;\n        grid-template-columns: 1fr 2fr;\n        gap: 28px;\n      }\n      @media (max-width: 760px) {\n        .split {\n          grid-template-columns: 1fr;\n        }\n      }\n    </style>\n    <script src="/admin/marketing/studio/app.js" defer></script>\n  </head>\n  <body>\n    <main>\n      <p>VELVET &amp; PIXEL · OWNER WORKSPACE</p>\n      <h1>Studio inquiries</h1>\n      <p>\n        Private customer information. Preliminary estimates are not formal\n        quotes or agreements. No payments or outbound customer messages are\n        available here.\n      </p>\n      <nav>\n        <a href="/admin/marketing/">Campaign Asset Manager</a\n        ><button id="refresh">Refresh inquiries</button\n        ><button id="customers">Customer records</button\n        ><button id="catalogue">Pricing catalogue</button>\n      </nav>\n      <div id="status" role="status"></div>\n      <div class="split">\n        <section id="list" aria-label="Inquiry list"></section>\n        <section id="detail" aria-label="Selected inquiry"></section>\n      </div>\n    </main>\n  </body>\n</html>\n';
const baseAdminScript = String.raw`const base = "/admin/marketing/studio/api";
const $ = (id) => document.getElementById(id);
let selected;
let emailRequestId=crypto.randomUUID();
const statusNames={new:"New inquiry",reviewing:"Reviewing","awaiting-customer":"Waiting for reply","quoted-preliminary":"Estimate prepared",closed:"Closed"};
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
  if (!data.inquiries.length) el("p", "No inquiries recorded yet. Use Record an emailed inquiry to bring an existing project conversation into this workspace.", $("list"));
  for (const inquiry of data.inquiries) {
    const article = el("article", undefined, $("list"));
    button(inquiry.name + " · " + (statusNames[inquiry.status]||inquiry.status), article, () =>
      open(inquiry.id),
    );
    el("p", inquiry.business_name + " · " + inquiry.email, article);
    el(
      "p",
      new Date(inquiry.created_at).toLocaleString() + (inquiry.source === "owner-recorded-email" ? " · Recorded from email" : " · notification: " + ({pending:"Waiting",sending:"Being submitted",sent:"Accepted by email service",failed:"Needs attention"}[inquiry.notification_state] || "Not configured")),
      article,
    );
  }
}
async function open(id) {
  selected = id;
  const data = await api("/inquiries/" + id);
  const target = $("detail");
  target.replaceChildren();
  const payload = data.inquiry.payload;
  el("h2", payload.businessName || payload.name || "Project inquiry", target);
  el("p", (payload.source === "owner-recorded-email" ? "Recorded " : "Received ") + new Date(data.inquiry.created_at).toLocaleString() + " · Reference " + id, target);
  el("h3", "What they would like to build", target);
  el("p", payload.description, target);
  const labels = {name:"Name",businessName:"Business",email:"Reply email",phone:"Phone",professionId:"Profession or industry",location:"Location",website:"Existing website",serviceId:"Requested service",objectives:"Business goals",functionality:"Needed functionality",budget:"Approximate budget",timeline:"Desired timing",interests:"Ongoing service interests"};
  for (const [key, label] of Object.entries(labels)) if (payload[key]) {
    const p = el("p", undefined, target);
    el("strong", label + ": ", p);
    p.append(document.createTextNode(key.endsWith("Id") ? String(payload[key]).replaceAll("-", " ") : String(payload[key])));
  }
  if (payload.localRequested) el("p", "Spokane Local Business Program eligibility review requested. This does not approve a discount.", target);
  el("h3", payload.source === "owner-recorded-email" ? "Inquiry source" : "Email notification", target);
  el("p", payload.source === "owner-recorded-email" ? "Received by email and recorded privately here. No notification or invitation is sent by recording it." : ({sent:"Accepted by the email service. Inbox delivery is not confirmed here.",failed:"The inquiry is saved. Its email notification needs attention.",pending:"The inquiry is saved. Notification is waiting.",sending:"The inquiry is saved. Notification is being submitted."}[data.notification?.state] || "The inquiry is saved. No notification record is available."), target);
  if (data.notification?.failure_code === 'delivery-unknown') el("p", "The email service may already have accepted this notice. Check its history before retrying; another attempt could duplicate the notification.", target);
  const technical = el("details", undefined, target);
  el("summary", payload.source === "owner-recorded-email" ? "Record details" : "Submission and notification details", technical);
  for (const [key,label] of Object.entries({privacyPolicyVersion:"Privacy policy version",noticeVersion:"Inquiry notice version",dataConsent:"Contact acknowledgment",selectionConsent:"Calculator attachment permission"})) if (payload[key] !== undefined) el("p", label + ": " + String(payload[key]), technical);
  if(payload.source === "owner-recorded-email"){el("p","Source: received by email and recorded by the owner",technical);el("p","Recorded by: "+payload.recordedBy,technical);el("p","Recorded at: "+payload.recordedAt,technical);}
  if (data.notification) {
    el("p", "Notification attempts: " + data.notification.attempts + " of 3", technical);
    if (data.notification.provider_message_id) el("p", "Email service reference: " + data.notification.provider_message_id, technical);
    if (data.notification.failure_code) el("p", "Email service status: " + data.notification.failure_code, technical);
  }
  const statusLabel = el("label", "Inquiry status", target);
  const status = el("select", undefined, statusLabel);
  for (const value of [
    "new",
    "reviewing",
    "awaiting-customer",
    "quoted-preliminary",
    "closed",
  ]) {
    const o = el("option", statusNames[value] || value, status);
    o.value = value;
    o.selected = data.inquiry.status === value;
  }
  button("Save status", target, async () => {
    await api("/inquiries/" + id, "PUT", { status: status.value });
    await load();
    await open(id);
  });
  renderInquiryHandoff(data,target);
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
  const estimatePanel = el("details",undefined,target);estimatePanel.hidden=payload.source === "owner-recorded-email" && !data.inquiry.estimate && !data.quotes.length;el("summary","Advanced preliminary estimate tools",estimatePanel);
  el("h3", "Preliminary estimate", estimatePanel);
  el(
    "p",
    "Use canonical estimator selections. Totals are recalculated on the server; proposed payment milestones do not form a contract.",
    estimatePanel,
  );
  const quoteLabel = el("label", "Estimator selection JSON", estimatePanel);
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
  button("Save preliminary estimate", estimatePanel, async () => {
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
      estimatePanel,
    );
  if(data.notification) button(
    "Retry internal notification (maximum three attempts)",
    target,
    async () => {
      const uncertain = data.notification?.failure_code === 'delivery-unknown';
      if (uncertain && !confirm('The email service may already have accepted this notification. Check its history first. Retry anyway, accepting a possible duplicate notification?')) return;
      const result = await api(
        "/inquiries/" + id + "/retry-notification",
        "POST",
        uncertain ? {acknowledgePossibleDuplicate:true} : {},
      );
      el(
        "p",
        result.acceptedByEmailService
          ? "Notification accepted by the email service. Inbox delivery is not confirmed here."
          : "Not accepted: check configuration, email service or retry limit. The inquiry is still saved.",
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
      record.id + " · " + record.name + " · " + record.business_name + " · " + record.email,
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

function renderInquiryHandoff(data,target){
 const section=el('section',undefined,target);el('h3','Prepare the project proposal',section);
 if(data.project){const a=el('a','Open linked project and proposal',section);a.href='/admin/marketing/studio/portal?project='+encodeURIComponent(data.project.id)+'&view=proposal';return;}
 if(data.inquiry.status==='closed'){el('p','This inquiry is closed. Change its status before creating a project.',section);return;}
 el('p','Create one private project from this inquiry. Its original brief stays linked. No invitation, sharing or email is sent.',section);
 const form=el('form',undefined,section);form.id='inquiry-project-form';const businessLabel=el('label','Business or customer name',form),business=el('input',undefined,businessLabel);business.name='businessName';business.required=true;business.maxLength=160;business.value=data.inquiry.payload.businessName||data.inquiry.payload.name;
 const titleLabel=el('label','Project title',form),title=el('input',undefined,titleLabel);title.name='title';title.required=true;title.maxLength=180;title.value='Project for '+(data.inquiry.payload.businessName||data.inquiry.payload.name);
 const submit=el('button','Create project and prepare proposal',form);submit.type='submit';
 form.onsubmit=e=>{e.preventDefault();if(!form.reportValidity())return;run(async()=>{submit.disabled=true;try{const b=await api('/portal/create-project','POST',{inquiryId:data.inquiry.id,customerId:data.inquiry.customer_id,businessName:business.value,title:title.value});location.assign('/admin/marketing/studio/portal?project='+encodeURIComponent(b.projectId)+'&view=proposal');}finally{submit.disabled=false;}});};
}
$('record-email-form').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;const data={...Object.fromEntries(new FormData(form)),requestId:emailRequestId};run(async()=>{const fields=$('record-email-fields');fields.disabled=true;try{const b=await api('/email-inquiries','POST',data);form.reset();await load();location.hash=b.reference;await open(b.reference);$('record-email').open=false;}finally{fields.disabled=false;}});};
$('record-email-form').onreset=()=>{emailRequestId=crypto.randomUUID();};

$("refresh").addEventListener("click", () => run(load));
$("customers").addEventListener("click", () => run(customers));
$("catalogue").addEventListener("click", () => run(prices));
run(async () => {
  const capability=await api("/portal/readiness");
  $("record-email-fields").disabled=!capability.ownerPreparation?.ready;
  $("record-email-state").textContent=capability.ownerPreparation?.ready?"Use details already received by email. This records the inquiry privately and sends no message.":"Private inquiry recording is not ready yet. Your existing email contact remains available.";
  await load();
  if(new URL(location.href).searchParams.get('view')==='eligibility'){await eligibilityRecords();return;}
  const id = location.hash.slice(1);
  if (/^[a-f0-9-]{36}$/.test(id)) await open(id);
});
`;

const emailInquiryHtml = `<details id="record-email"><summary>Record an emailed inquiry</summary><p id="record-email-state" role="status">Checking private recording…</p><form id="record-email-form"><fieldset id="record-email-fields" disabled><legend>Inquiry details from their email</legend><label>Customer name<input name="name" maxlength="120" autocomplete="off" required></label><label>Reply email address<input name="email" type="email" maxlength="254" autocomplete="off" required></label><label>Business name, optional<input name="businessName" maxlength="160"></label><label>Location, optional<input name="location" maxlength="200"></label><label>Website, optional<input name="website" type="url" maxlength="500" placeholder="https://"></label><label>What they want to build<textarea name="description" minlength="20" maxlength="5000" required></textarea></label><label>Budget, optional<input name="budget" maxlength="200"></label><label>Timing, optional<input name="timeline" maxlength="200"></label><p>Keep the original email in your inbox. Leave out passwords, sign-in details and payment-card information. If your connection drops, retry saving; your entries stay here.</p><button type="submit">Save private inquiry</button><button type="reset">Clear and start another</button></fieldset></form></details>`;

export const adminHtml = baseAdminHtml
  .replace(
    "</head>",
    '<script src="/admin/marketing/studio/push.js" defer></script></head>',
  )
  .replace("</nav>", "</nav>" + pushHtml)
  .replace(
    "</style>",
    "fieldset{min-width:0;border:1px solid #705666;padding:16px}input,select{max-width:100%}#record-email input{width:100%}#record-email{margin:20px 0}#record-email summary{min-height:44px;cursor:pointer}.split>section{min-width:0}p{overflow-wrap:anywhere}#inquiry-project-form input{width:100%}</style>",
  )
  .replace(
    '<div id="status" role="status"></div>',
    '<div id="status" role="status" aria-live="polite"></div>' +
      emailInquiryHtml,
  )
  .replace(
    "</nav>",
    '<a href="/admin/marketing/studio/readiness">Inquiry setup check</a><a href="/admin/marketing/studio/portal">Projects &amp; proposals</a><button id="community-records">Businesses &amp; publication</button><button id="eligibility-records">Local eligibility</button></nav>',
  );

export const adminScript =
  baseAdminScript +
  String.raw`
async function communityRecords(){
 const data=await api('/community');const target=$('detail');target.replaceChildren();el('h2','Business, project and publication controls',target);el('p','Private administration. Saving changes resets review to draft. Completion and eligibility never publish a listing. Public source export still requires a reviewed website deployment.',target);
 button('Initialize existing authorized Heartbreaker records',target,async()=>{await api('/community/initialize','POST',{});await communityRecords();});
 for(const kind of ['businesses','projects']){el('h3',kind,target);for(const row of data[kind]){const record=JSON.parse(row.profile);button((record.name||record.title)+' · '+record.publication.status,target,()=>recordEditor(kind,row));}}
 const revisionLabel=el('label','New public snapshot revision',target);const revision=el('input',undefined,revisionLabel);revision.value='local-business-network-'+Date.now();
 button('Export approved public records for source review',target,async()=>{const result=await api('/community/export','POST',{revision:revision.value});downloadJson(result.snapshot,'public-records-'+result.snapshot.revision+'.json',target);el('p','Export is allowlisted. Legal names, eligibility evidence, private notes and contracts are not included. This does not deploy the website.',target);});
}
function downloadJson(value,filename,parent){const a=el('a','Download '+filename,parent);a.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));a.download=filename;}
async function recordEditor(kind,row){
 const record=JSON.parse(row.profile),target=$('detail');target.replaceChildren();el('h2',record.name||record.title,target);el('p','Version '+row.version+' · '+record.publication.status+'. Permissions and publication channels are independently reviewed. Approved-agreement automation remains disabled until legal templates are approved.',target);
 const label=el('label','Business/project record JSON',target),editor=el('textarea',undefined,label);editor.value=JSON.stringify(record,null,2);editor.style.minHeight='400px';let legalName;
 let customerId;
 if(kind==='businesses'){const customerLabel=el('label','Associated customer record ID (private, optional)',target);customerId=el('input',undefined,customerLabel);customerId.value=row.customer_id||'';}
 if(kind==='businesses'){const legalLabel=el('label','Legal business name (private)',target);legalName=el('input',undefined,legalLabel);legalName.value=row.legal_name||'';}
 button('Save private draft (resets approval)',target,async()=>{await api('/'+kind+'/'+row.id,'PUT',{expectedVersion:row.version,record:JSON.parse(editor.value),...(kind==='businesses'?{legalName:legalName.value,customerId:customerId.value||null}:{})});await communityRecords();});
 const stateLabel=el('label','Next review state',target),state=el('select',undefined,stateLabel);for(const value of ['draft','ready-for-review','approved','published','archived']){const o=el('option',value,state);o.value=value;}
 const referenceLabel=el('label','Explicit owner authorization reference',target),reference=el('input',undefined,referenceLabel);reference.value=record.publication.authorizationReference||'';
 const evidenceLabel=el('label','Published-state evidence JSON (source revision and verified URLs)',target),evidence=el('textarea',undefined,evidenceLabel);evidence.value='{}';
 button('Record publication review',target,async()=>{const body={expectedVersion:row.version,state:state.value,authorizationReference:reference.value};if(state.value==='published')body.releaseEvidence=JSON.parse(evidence.value);await api('/'+kind+'/'+row.id+'/review','POST',body);await communityRecords();});
 button('View private version history',target,async()=>{const result=await api('/'+kind+'/'+row.id+'/history');el('pre',JSON.stringify(result.history,null,2),target);});
}
async function eligibilityRecords(saved=false){
 const data=await api('/community'),target=$('detail');target.replaceChildren();el('h2','Spokane local business eligibility',target);el('p','Manual owner verification. No unapproved geographic boundary is assumed. This review does not publish a business or retroactively change project pricing.',target);
 if(!data.businesses.length){el('p','Initialize or create business records before reviewing eligibility.',target);return;}
 const businessLabel=el('label','Associated business',target),business=el('select',undefined,businessLabel);for(const row of data.businesses){const o=el('option',JSON.parse(row.profile).name,business);o.value=row.id;}
 const context=new URL(window.location.href).searchParams,requested=context.get('business');if(requested){if(!data.businesses.some(b=>b.id===requested))throw Error('The requested business is unavailable. Return to the project to choose its business.');business.value=requested;}business.id='eligibility-business';
 const professionLabel=el('label','Professional category',target),profession=el('select',undefined,professionLabel);const config=await api('/catalog');for(const p of config.catalog.professions){const o=el('option',p.name,profession);o.value=p.id;}
 if(config.catalog.professions.some(p=>p.id===context.get('profession')))profession.value=context.get('profession');profession.id='eligibility-profession';
 const locationLabel=el('label','Qualifying business location (private)',target),location=el('input',undefined,locationLabel);
 const stateLabel=el('label','Eligibility status',target),state=el('select',undefined,stateLabel);for(const value of ['pending-review','approved','not-eligible','requires-updated-verification']){const o=el('option',({'pending-review':'Needs review',approved:'Approved','not-eligible':'Not eligible','requires-updated-verification':'Needs updated verification'})[value],state);o.value=value;}
 state.id='eligibility-state';
 const dateLabel=el('label','Verification date',target),date=el('input',undefined,dateLabel);date.type='date';
 const localLabel=el('label','I manually confirm the business location qualifies under the current owner policy',target),local=el('input',undefined,localLabel);local.type='checkbox';
 const creativeLabel=el('label','I confirm this is a qualifying independent small business',target),creative=el('input',undefined,creativeLabel);creative.type='checkbox';
 const quoteLabel=el('label','Associated preliminary quote ID (optional)',target),quote=el('input',undefined,quoteLabel);
 const notesLabel=el('label','Private verification notes',target),notes=el('textarea',undefined,notesLabel);
 button('Save eligibility review',target,async()=>{const row=data.businesses.find(row=>row.id===business.value);await api('/eligibility','POST',{businessId:business.value,customerId:row.customer_id||null,professionId:profession.value,location:location.value,state:state.value,verificationMethod:'owner-manual-review',verifiedAt:date.value||null,locationQualifies:local.checked,independentBusiness:creative.checked,quoteId:quote.value||null,notes:notes.value});await eligibilityRecords(true);});
 if(context.get('returnProject')){const back=el('a',saved?'Return to proposal and update estimate':'Return to proposal',target);back.id='eligibility-return';const query=new URLSearchParams({project:context.get('returnProject'),view:'proposal'});if(saved)query.set('updateLocal','1');back.href='/admin/marketing/studio/portal?'+query.toString();}if(saved)el('p','Eligibility review saved. Return to the proposal to update its private estimate. Shared proposals are unchanged until you share a new version.',target);
 el('h3','Review history',target);for(const review of data.eligibility)el('pre',JSON.stringify(review,null,2),target);
}
$('community-records').addEventListener('click',()=>run(communityRecords));
$('eligibility-records').addEventListener('click',()=>run(eligibilityRecords));
`;
