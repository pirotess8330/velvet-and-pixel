import { localPricingNote } from "../../commercial/conversion/local-pricing.mjs";
import {
  steps,
  schemaVersion,
  visible,
  choiceLabel,
} from "../../commercial/portal/questionnaire.mjs";
import { expenseTotals } from "../../commercial/conversion/expenses.mjs";
const el = (id: string) => document.getElementById(id)!;
const show = (id: string, yes: boolean) => {
  el(id).hidden = !yes;
};
let token = new URLSearchParams(location.hash.slice(1)).get("token");
if (location.hash)
  history.replaceState(null, "", location.pathname + location.search);
let uploadsEnabled = false,
  project = "",
  answers: Record<string, string | string[]> = {},
  revision = 0,
  state = "draft",
  step = 0,
  timer: ReturnType<typeof setTimeout> | undefined,
  saveChain = Promise.resolve(),
  blocked = false,
  savedAnswers = "",
  saving = false;
const status = (s: string) => {
  el("portal-status").textContent = s;
};
async function api(path: string, method = "GET", data?: unknown) {
  const r = await fetch("/api/portal/" + path, {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", "X-VP-Portal": "1" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const b = await r.json();
  if (!r.ok) throw Error(b.error || "Request failed.");
  return b;
}
const path = (name: string) => name + "?project=" + encodeURIComponent(project);
function fail(e: unknown) {
  status(e instanceof Error ? e.message : "Unable to complete this request.");
}
async function load() {
  const b = await api("projects");
  const select = el("portal-project") as HTMLSelectElement;
  select.replaceChildren();
  for (const p of b.projects) {
    const o = document.createElement("option");
    o.value = p.id;
    o.textContent = p.title;
    select.append(o);
  }
  show("portal-signin", false);
  if (b.projects.length) {
    project = b.projects[0].id;
    await overview();
    show("portal-projects", true);
    status("Your private project workspace.");
  } else status("No active projects. Contact the studio.");
}
async function overview() {
  clearTimeout(timer);
  el("portal-projects").inert = true;
  el("portal-projects").setAttribute("aria-busy", "true");
  try {
    const b = await api(path("overview"));
    answers = JSON.parse(b.questionnaire?.answers || "{}");
    savedAnswers = JSON.stringify(answers);
    revision = b.questionnaire?.revision || 0;
    state = b.questionnaire?.state || "draft";
    blocked = false;
    saving = false;
    const list = el("portal-milestones");
    list.replaceChildren();
    for (const m of b.milestones) {
      const li = document.createElement("li");
      const heading = document.createElement("strong");
      heading.textContent = m.title;
      li.append(heading, document.createElement("br"), m.message || (m.complete ? "The studio has recorded this step as complete." : "Check with the studio for this step’s current status."));
      if (m.view) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = m.view === "requirements" ? (m.complete || b.questionnaire?.state === "submitted" ? "View requirements" : b.questionnaire?.state === "revision-requested" ? "Update requirements" : Object.keys(answers).length ? "Continue requirements" : "Fill in requirements") : m.view === "proposals" ? "Review proposal" : "Open project assets";
        button.onclick = () => {
          const tab = document.querySelector<HTMLButtonElement>('[data-view="' + m.view + '"]');
          tab?.click();
          tab?.focus();
        };
        li.append(document.createElement("br"), button);
      }
      list.append(li);
    }
    el("portal-messages").replaceChildren();
    for (const m of b.messages) {
      const p = document.createElement("p");
      p.textContent = m.customer_message;
      el("portal-messages").append(p);
    }
    el("portal-proposal-list").replaceChildren();
    for (const v of ["requirements", "assets", "proposals"])
      show("portal-" + v, false);
    show("portal-overview", true);
    render();
  } finally {
    el("portal-projects").inert = false;
    el("portal-projects").removeAttribute("aria-busy");
  }
}
function read() {
  for (const f of steps[step].fields) {
    if (!visible(f, answers)) continue;
    const node = document.querySelector(`[data-field="${f.id}"]`);
    if (!node) continue;
    if (f.type === "multi")
      answers[f.id] = Array.from(
        node.querySelectorAll<HTMLInputElement>("input:checked"),
      ).map((x) => x.value);
    else answers[f.id] = (node as HTMLInputElement).value.trim();
    if (
      answers[f.id] === "" ||
      (Array.isArray(answers[f.id]) && !answers[f.id].length)
    )
      delete answers[f.id];
  }
}
function render() {
  const root = el("portal-fields");
  root.replaceChildren();
  el("portal-progress").textContent =
    `${step + 1} of ${steps.length} · ${steps[step].title}`;
  (el("portal-progress-bar") as HTMLProgressElement).value = step + 1;
  const heading = document.createElement("h3");
  heading.textContent = steps[step].title;
  root.append(heading);
  if (step === steps.length - 1) {
    for (const section of steps) {
      for (const f of section.fields) {
        if (!visible(f, answers) || !answers[f.id]) continue;
        const p = document.createElement("p");
        const label = document.createElement("strong");
        label.textContent = f.label + ": ";
        p.append(
          label,
          Array.isArray(answers[f.id])
            ? (answers[f.id] as string[]).map(choiceLabel).join(", ")
            : f.type === "select"
              ? choiceLabel(String(answers[f.id]))
              : String(answers[f.id]),
        );
        root.append(p);
      }
    }
    const p = document.createElement("p");
    p.textContent =
      "Review the saved requirements. Submission requests studio review; it is not an agreement or purchase.";
    root.append(p);
  }
  for (const f of steps[step].fields) {
    if (!visible(f, answers)) continue;
    if (f.type === "multi") {
      const field = document.createElement("fieldset");
      field.dataset.field = f.id;
      const legend = document.createElement("legend");
      legend.textContent = f.label;
      field.append(legend);
      for (const v of f.options) {
        const label = document.createElement("label"),
          input = document.createElement("input");
        input.type = "checkbox";
        input.value = v;
        input.checked =
          Array.isArray(answers[f.id]) &&
          (answers[f.id] as string[]).includes(v);
        input.disabled = state === "submitted";
        label.append(input, choiceLabel(v));
        field.append(label);
      }
      root.append(field);
    } else {
      const label = document.createElement("label");
      label.textContent = f.label;
      const input =
        f.type === "textarea"
          ? document.createElement("textarea")
          : f.type === "select"
            ? document.createElement("select")
            : document.createElement("input");
      input.dataset.field = f.id;
      if (input instanceof HTMLInputElement)
        input.type = ["url", "date"].includes(f.type) ? f.type : "text";
      if (input instanceof HTMLSelectElement) {
        const empty = document.createElement("option");
        empty.value = "";
        empty.textContent = "Select…";
        input.append(empty);
        for (const v of f.options) {
          const o = document.createElement("option");
          o.value = v;
          o.textContent = choiceLabel(v);
          input.append(o);
        }
      } else input.maxLength = 4000;
      input.value = String(answers[f.id] || "");
      input.disabled = state === "submitted";
      if (f.required) input.setAttribute("aria-required", "true");
      label.append(input);
      root.append(label);
    }
  }
  (el("portal-previous") as HTMLButtonElement).disabled = step === 0;
  show("portal-next", step < steps.length - 1);
  show("portal-submit", step === steps.length - 1 && state !== "submitted");
  (el("portal-save") as HTMLButtonElement).disabled =
    state === "submitted" || blocked;
  el("portal-save-status").textContent =
    state === "submitted"
      ? "Submitted for studio review."
      : "Draft saves securely to your project. Close after “Saved” appears.";
}
function save() {
  clearTimeout(timer);
  timer = undefined;
  read();
  const payload = structuredClone(answers);
  saveChain = saveChain
    .then(async () => {
      if (state === "submitted" || blocked) return;
      if (JSON.stringify(payload) === savedAnswers) return;
      saving = true;
      el("portal-save-status").textContent = "Saving…";
      try {
        const b = await api(path("questionnaire"), "PUT", {
          schemaVersion,
          revision,
          answers: payload,
        });
        revision = b.revision;
        savedAnswers = JSON.stringify(payload);
        el("portal-save-status").textContent =
          "Saved. Return while signed in, or ask the studio for a new invitation.";
      } catch (e) {
        blocked = true;
        el("portal-save-status").textContent =
          "Save failed. Keep this page open and reload only after resolving the issue. " +
          (e as Error).message;
        throw e;
      } finally {
        saving = false;
      }
    })
    .catch(fail);
  return saveChain;
}
el("portal-questionnaire").addEventListener("input", () => {
  read();
  clearTimeout(timer);
  timer = setTimeout(() => void save(), 1000);
});
el("portal-save").addEventListener("click", () => void save());
for (const [id, delta] of [
  ["portal-previous", -1],
  ["portal-next", 1],
] as const)
  el(id).addEventListener("click", async () => {
    await save();
    if (blocked) return;
    step += delta;
    render();
    el("portal-progress").scrollIntoView({ block: "nearest" });
  });
el("portal-questionnaire").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await save();
    if (blocked) return;
    await api(path("submit"), "POST", { revision });
    await overview();
    status("Requirements submitted. The studio will review them.");
  } catch (e) {
    fail(e);
  }
});
el("portal-link-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const b = await api("request-link", "POST", {
      email: new FormData(e.currentTarget as HTMLFormElement).get("email"),
    });
    status(b.message);
  } catch (e) {
    fail(e);
  }
});
el("portal-redeem").addEventListener("click", async () => {
  try {
    await api("redeem", "POST", { token });
    token = null;
    show("portal-redeem", false);
    await load();
  } catch (e) {
    token = null;
    show("portal-redeem", false);
    fail(e);
  }
});
el("portal-logout").addEventListener("click", async () => {
  try {
    await save();
    await api("logout", "POST", {});
    answers = {};
    location.replace("/portal/");
  } catch (e) {
    fail(e);
  }
});
el("portal-project").addEventListener("change", async () => {
  try {
    await save();
    if (blocked) return;
    project = (el("portal-project") as HTMLSelectElement).value;
    step = 0;
    await overview();
  } catch (e) {
    fail(e);
  }
});
async function assets() {
  const b = await api(path("assets"));
  el("portal-file-list").replaceChildren();
  for (const a of b.assets) {
    const li = document.createElement("li");
    li.textContent = `${a.filename} · ${a.category} · ${a.state}`;
    if (a.state === "approved") {
      const link = document.createElement("a");
      link.href =
        "/api/portal/" +
        path("download") +
        "&asset=" +
        encodeURIComponent(a.id);
      link.textContent = " Download";
      li.append(link);
    }
    el("portal-file-list").append(li);
  }
}
for (const button of document.querySelectorAll<HTMLButtonElement>(
  "[data-view]",
))
  button.addEventListener("click", async () => {
    try {
      if (button.dataset.view === "assets" && !uploadsEnabled) return;
      await save();
      if (blocked) return;
      for (const v of ["overview", "requirements", "assets", "proposals"])
        show("portal-" + v, v === button.dataset.view);
      for (const b of document.querySelectorAll("[data-view]"))
        b.setAttribute("aria-current", String(b === button));
      if (button.dataset.view === "assets" && uploadsEnabled) await assets();
      if (button.dataset.view === "proposals") await proposals();
      if (button.dataset.view === "overview") await overview();
    } catch (e) {
      fail(e);
    }
  });
el("portal-upload").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget as HTMLFormElement,
    data = new FormData(form),
    file = data.get("file") as File;
  if (file.size > 10 * 1024 * 1024) {
    status("Choose a file up to 10 MB.");
    return;
  }
  try {
    status("Uploading privately…");
    const r = await fetch("/api/portal/" + path("assets"), {
      method: "POST",
      headers: {
        "X-VP-Portal": "1",
        "X-VP-Filename": encodeURIComponent(file.name),
        "X-VP-Category": String(data.get("category")),
        "Content-Type": file.type || "text/plain",
      },
      body: file,
    });
    const b = await r.json();
    if (!r.ok) throw Error(b.error);
    form.reset();
    await assets();
    status(
      b.duplicate
        ? "This file is already associated with your project."
        : "Upload received and awaiting inspection.",
    );
  } catch (e) {
    fail(e);
  }
});
window.addEventListener("beforeunload", (e) => {
  if (timer || blocked || saving) {
    e.preventDefault();
  }
});
void (async () => {
  try {
    const config = await api("config");
    if (!config.enabled) {
      token = null;
      status(
        "Customer onboarding is being prepared. Please contact the studio for current project assistance.",
      );
      return;
    }
    uploadsEnabled = config.uploadsEnabled === true;
    const assetsTab = document.querySelector<HTMLButtonElement>(
      '[data-view="assets"]',
    )!;
    assetsTab.hidden = !uploadsEnabled;
    (
      el("portal-upload").querySelector("button") as HTMLButtonElement
    ).disabled = !uploadsEnabled;
    show("portal-link-form", config.emailEnabled === true);
    show("portal-manual-link", config.emailEnabled !== true);
    show("portal-signin", true);
    show("portal-redeem", Boolean(token));
    try {
      await load();
    } catch {
      status(
        token
          ? "Your invitation is ready. Continue to sign in."
          : "Sign in to access your project.",
      );
    }
  } catch (e) {
    fail(e);
  }
})();

async function proposals() {
  const selected = project,
    b = await api(path("proposals"));
  if (selected !== project) return;
  const list = el("portal-proposal-list");
  list.replaceChildren();
  if (!b.versions.length) {
    list.textContent = "The studio has not shared a proposal yet.";
    return;
  }
  for (const v of b.versions) {
    const box = document.createElement("section"),
      heading = document.createElement("h3"),
      details = document.createElement("p"),
      link = document.createElement("a"),
      form = document.createElement("form"),
      label = document.createElement("label"),
      select = document.createElement("select"),
      messageLabel = document.createElement("label"),
      message = document.createElement("textarea"),
      submit = document.createElement("button"),
      result = document.createElement("p");
    heading.textContent =
      v.snapshot.content.title + " · revision " + v.draft_revision;
    details.textContent = v.snapshot.content.summary;
    const pricing = document.createElement("p"),
      estimate = v.snapshot.pricing.estimate;
    pricing.textContent =
      (estimate.oneTimeCents === null
        ? "Individually scoped"
        : new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
          }).format(estimate.oneTimeCents / 100)) +
      " total estimated development. Tax not calculated. Optional monthly services: " +
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(estimate.monthlyCents / 100) +
      "/month. Payment requested today with this discussion proposal: $0.00. This is not an invoice.";
    if (v.snapshot.pricing.customDevelopment) pricing.textContent += " Development base is an owner-entered estimate for individually scoped work; final scope and pricing review remain required.";
    const localPrice = document.createElement("p");
    if (v.snapshot.pricing.localPricing) {
      const local = v.snapshot.pricing.localPricing;
      const usd = (cents: number | null) => cents === null ? "To be confirmed" : new Intl.NumberFormat("en-US", {style:"currency",currency:"USD"}).format(cents / 100);
      localPrice.textContent = "Standard development: " + usd(local.standardTotalCents) + "; proposed Spokane discount: " + (local.discountCents === null ? "Subject to scope review" : "−" + usd(local.discountCents)) + "; proposed total: " + usd(estimate.oneTimeCents) + ". " + localPricingNote(v.snapshot.pricing);
    } else localPrice.hidden = true;
    const separateCosts = document.createElement("p");
    if (v.snapshot.content.expenses?.length) {
      const totals = expenseTotals(v.snapshot.content.expenses);
      const dollars = (cents: number) => new Intl.NumberFormat("en-US", {style:"currency",currency:"USD"}).format(cents / 100);
      separateCosts.textContent = "Separate third-party estimates: " + dollars(totals.onceCents) + " one-time; " + dollars(totals.monthlyCents) + "/month. These are outside development and care fees. See the full discussion record for each cost.";
    } else separateCosts.hidden = true;
    link.href =
      "/api/portal/" +
      path("proposal-print") +
      "&version=" +
      encodeURIComponent(v.id);
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Read the full discussion record";
    for (const [value, text] of [
      ["questions", "I have questions"],
      ["request-changes", "Request changes"],
      ["ready-to-discuss", "Ready to discuss next steps"],
    ]) {
      const o = document.createElement("option");
      o.value = value;
      o.textContent = text;
      select.append(o);
    }
    label.textContent = "Your response";
    label.append(select);
    messageLabel.textContent = "Questions or feedback";
    message.maxLength = 4000;
    messageLabel.append(message);
    submit.type = "submit";
    submit.textContent = "Send discussion response";
    result.setAttribute("role", "status");
    form.className = "studio-form";
    form.append(label, messageLabel, submit, result);
    const requestId = crypto.randomUUID();
    let completed = false;
    let pendingResponse:
      | {
          versionId: string;
          action: string;
          message: string;
          requestId: string;
        }
      | undefined;
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (completed || submit.disabled) return;
      submit.disabled = true;
      pendingResponse ??= {
        versionId: v.id,
        action: select.value,
        message: message.value,
        requestId,
      };
      select.disabled = true;
      message.disabled = true;
      try {
        await api(
          "proposal-response?project=" + encodeURIComponent(selected),
          "POST",
          pendingResponse,
        );
        result.textContent =
          "Response saved. No agreement accepted or payment made.";
        completed = true;
        submit.textContent = "Response received ✓";
      } catch (e) {
        result.textContent =
          e instanceof Error ? e.message : "Unable to save response.";
      } finally {
        submit.disabled = completed;
      }
    };
    box.append(heading, details, pricing, localPrice, separateCosts, link, form);
    list.append(box);
  }
}
