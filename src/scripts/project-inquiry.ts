import { catalog, estimate } from "../../commercial/lib/pricing.mjs";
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
const summary = document.querySelector<HTMLElement>("#estimator-summary")!;
let selection: any = null,
  token = "",
  widget = "",
  requestId = crypto.randomUUID();
const field = (name: string) =>
  form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;
const params = new URLSearchParams(location.search);
if (catalog.packages.some((p) => p.id === params.get("package")))
  field("serviceId").value = params.get("package")!;
if (catalog.professions.some((p) => p.id === params.get("profession")))
  field("professionId").value = params.get("profession")!;
(field("localRequested") as HTMLInputElement).checked =
  params.get("local") === "1";
try {
  const raw = sessionStorage.getItem("vp-project-selection");
  if (raw) {
    const parsed = JSON.parse(raw);
    estimate(parsed);
    selection = parsed;
    field("serviceId").value = parsed.packageId;
    field("professionId").value = parsed.professionId;
    (field("localRequested") as HTMLInputElement).checked =
      parsed.localRequested;
    summary.textContent =
      "Your pricing-estimator selections will accompany this inquiry. Totals will be recalculated from the current catalogue.";
    sessionStorage.removeItem("vp-project-selection");
  }
} catch {
  summary.textContent =
    "Previous estimator selections could not be restored. You can still describe your project.";
}
for (const name of ["serviceId", "professionId", "localRequested"])
  field(name).addEventListener("change", () => {
    if (selection) {
      selection = null;
      summary.textContent =
        "Estimator selections cleared because your service or eligibility changed. Your written inquiry can still be submitted.";
    }
  });
async function configure() {
  try {
    const response = await fetch("/api/studio/config", {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw Error();
    const config = await response.json();
    if (!config.enabled || !config.siteKey) throw Error();
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => {
      if (!window.turnstile) return;
      widget = window.turnstile.render(
        document.querySelector("#studio-challenge")!,
        {
          sitekey: config.siteKey,
          action: "studio-inquiry",
          callback: (value: string) => {
            token = value;
            submit.disabled = false;
            status.textContent = "Ready to submit. Please check your details.";
          },
          "expired-callback": () => {
            token = "";
            submit.disabled = true;
            status.textContent =
              "Spam check expired. Please complete it again.";
          },
          "error-callback": () => {
            token = "";
            submit.disabled = true;
            status.textContent =
              "Spam check unavailable. Please use direct email or retry later.";
          },
        },
      );
    };
    script.onerror = () => {
      status.textContent =
        "Spam protection could not load. Please use direct email.";
    };
    document.head.append(script);
    status.textContent = "Complete the spam check to enable online submission.";
  } catch {
    status.textContent =
      "Online inquiries are not active on this version. Please email velvetandpixel@gmail.com to discuss your project.";
  }
}
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!token || !form.reportValidity()) return;
  submit.disabled = true;
  status.textContent = "Submitting your inquiry…";
  const data = new FormData(form);
  const body: any = Object.fromEntries(data);
  body.localRequested = data.has("localRequested");
  body.dataConsent = data.has("dataConsent");
  body.turnstileToken = token;
  body.requestId = requestId;
  if (selection) body.selection = selection;
  try {
    const response = await fetch("/api/studio/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok || !result.accepted)
      throw Error(result.error || "Unable to submit. Please use direct email.");
    status.textContent =
      "Your inquiry has been stored. Reference: " +
      result.reference +
      ". The studio will review your project; no quote or contract has been created.";
    form.reset();
    requestId = crypto.randomUUID();
    selection = null;
    summary.textContent = "";
  } catch (error) {
    status.textContent =
      (error as Error).message + " Your form details remain here.";
  } finally {
    token = "";
    submit.disabled = true;
    if (widget) window.turnstile?.reset(widget);
  }
});
configure();
