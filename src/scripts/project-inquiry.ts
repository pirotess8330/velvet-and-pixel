import { catalog } from "../../commercial/lib/pricing.mjs";
import {
  consumeSelection,
  clearSelection,
} from "../../commercial/lib/selection-storage.mjs";
declare global {
  interface Window {
    turnstile?: {
      render: (
        element: HTMLElement,
        options: Record<string, unknown>,
      ) => string;
      reset: (id: string) => void;
    };
  }
}
const form = document.querySelector<HTMLFormElement>("#project-inquiry")!;
const status = document.querySelector<HTMLElement>("#inquiry-status")!;
const submit = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
const enable = document.querySelector<HTMLButtonElement>(
  "#enable-online-inquiry",
)!;
const summary = document.querySelector<HTMLElement>("#estimator-summary")!;
const controls = document.querySelector<HTMLElement>("#selection-controls")!;
let selection: any = null,
  token = "",
  widget = "",
  requestId = crypto.randomUUID(),
  privacyVersion = "",
  siteKey = "",
  completed = false;
const field = (name: string) =>
  form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;
const params = new URLSearchParams(location.search);
if (catalog.packages.some((p) => p.id === params.get("package")))
  field("serviceId").value = params.get("package")!;
if (catalog.professions.some((p) => p.id === params.get("profession")))
  field("professionId").value = params.get("profession")!;
(field("localRequested") as HTMLInputElement).checked =
  params.get("local") === "1";
function discard() {
  selection = null;
  controls.hidden = true;
  (field("selectionConsent") as HTMLInputElement).checked = false;
  summary.textContent =
    "Calculator selections are not attached. You can describe your project in your own words.";
  try {
    clearSelection(sessionStorage);
  } catch {}
}
try {
  selection = consumeSelection(sessionStorage);
  if (selection) {
    field("serviceId").value = selection.packageId;
    field("professionId").value = selection.professionId;
    (field("localRequested") as HTMLInputElement).checked =
      selection.localRequested;
    controls.hidden = false;
    summary.textContent =
      "Your calculator selections are available in this tab. They will be sent only if you choose to include them and submit this inquiry.";
  }
} catch {
  summary.textContent =
    "Calculator selections could not be restored. You can still describe your project.";
}
document
  .querySelector("#discard-selection")
  ?.addEventListener("click", discard);
for (const name of ["serviceId", "professionId", "localRequested"])
  field(name).addEventListener("change", () => {
    if (selection) discard();
  });
async function configure() {
  try {
    const response = await fetch("/api/studio/config", {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw Error();
    const config = await response.json();
    if (!config.enabled || !config.siteKey || !config.privacyVersion)
      throw Error();
    siteKey = config.siteKey;
    privacyVersion = config.privacyVersion;
    enable.hidden = false;
    status.textContent =
      "Read the privacy information, then enable online submission when you are ready.";
  } catch {
    status.textContent =
      "Online inquiries are not active on this version. Please email velvetandpixel@gmail.com to discuss your project.";
  }
}
enable.addEventListener("click", () => {
  enable.disabled = true;
  status.textContent = "Loading Cloudflare spam protection…";
  const script = document.createElement("script");
  script.src =
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.async = true;
  script.onload = () => {
    if (!window.turnstile) {
      enable.disabled = false;
      status.textContent =
        "Spam protection could not initialize. Please try again or use direct email.";
      return;
    }
    widget = window.turnstile.render(
      document.querySelector("#studio-challenge")!,
      {
        sitekey: siteKey,
        action: "studio-inquiry",
        callback: (value: string) => {
          if (completed) return;
          token = value;
          submit.disabled = false;
          status.textContent = "Ready to submit. Please check your details.";
        },
        "expired-callback": () => {
          token = "";
          submit.disabled = true;
          if (!completed)
            status.textContent =
              "Spam check expired. Please complete it again.";
        },
        "error-callback": () => {
          token = "";
          submit.disabled = true;
          if (!completed)
            status.textContent =
              "Spam check unavailable. Please use direct email or retry later.";
        },
      },
    );
    enable.hidden = true;
  };
  script.onerror = () => {
    enable.disabled = false;
    script.remove();
    status.textContent =
      "Spam protection could not load. Please try again or use direct email.";
  };
  document.head.append(script);
});
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!token || completed || !form.reportValidity()) return;
  submit.disabled = true;
  status.textContent = "Submitting your inquiry…";
  const data = new FormData(form);
  const body: any = Object.fromEntries(data);
  body.localRequested = data.has("localRequested");
  const attribution: Record<string, string> = {};
  for (const key of [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ]) {
    const value = params.get(key);
    if (value && value.length <= 160 && !/[\u0000-\u001f]/.test(value))
      attribution[key] = value;
  }
  const audience = params.get("audience");
  if (audience && ["business", "creative", "small-business"].includes(audience))
    attribution.audience = audience;
  if (Object.keys(attribution).length) body.attribution = attribution;
  body.dataConsent = data.has("dataConsent");
  body.selectionConsent = !!selection && data.has("selectionConsent");
  body.turnstileToken = token;
  body.requestId = requestId;
  body.privacyVersion = privacyVersion;
  if (body.selectionConsent) body.selection = selection;
  try {
    const response = await fetch("/api/studio/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok || !result.accepted)
      throw Error(result.error || "Unable to submit. Please use direct email.");
    completed = true;
    status.textContent =
      "Your inquiry has been stored. Reference: " +
      result.reference +
      ". The studio will review your project; no quote or contract has been created.";
    form.reset();
    selection = null;
    controls.hidden = true;
    summary.textContent = "";
    document.querySelector<HTMLElement>("#studio-challenge")!.hidden = true;
  } catch (error) {
    status.textContent =
      (error as Error).message + " Your form details remain here.";
  } finally {
    token = "";
    submit.disabled = true;
    if (widget && !completed) window.turnstile?.reset(widget);
  }
});
configure();
