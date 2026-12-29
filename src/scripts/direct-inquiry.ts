import { setupInquiryValidation } from "./inquiry-validation";
type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
export async function setupDirectInquiry() {
  const form = document.querySelector<HTMLFormElement>("#project-inquiry"),
    section = document.querySelector<HTMLElement>("#direct-inquiry"),
    fields = document.querySelector<HTMLFieldSetElement>(
      "#direct-inquiry-fields",
    ),
    status = document.querySelector<HTMLElement>("#inquiry-status");
  if (!form || !section || !fields || !status) return;
  const validate = setupInquiryValidation(form, status);
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]")!,
    verification = document.querySelector<HTMLElement>(
      "#inquiry-verification",
    )!;
  const params = new URLSearchParams(location.search);
  const pick = (name: string, value: string | null) => {
    const input = Array.from(
      form.querySelectorAll<HTMLInputElement>("input[type=radio]"),
    ).find((x) => x.name === name && x.value === value);
    if (input) input.checked = true;
  };
  pick("professionId", params.get("profession"));
  pick("serviceId", params.get("service"));
  form.querySelector<HTMLInputElement>("[name=localRequested]")!.checked =
    params.get("local") === "1";
  const choiceNames = () => {
    for (const name of ["professionId", "serviceId"]) {
      const selected = form.querySelector<HTMLInputElement>(
        "input[name=" + name + "]:checked",
      );
      const label = document.querySelector("[data-choice-name=" + name + "]");
      if (label && selected)
        label.textContent =
          selected.nextElementSibling?.textContent || selected.value;
    }
  };
  choiceNames();
  form.addEventListener("change", (event) => {
    choiceNames();
    const input = event.target as HTMLInputElement;
    if (input.type === "radio")
      input.closest("details")?.removeAttribute("open");
  });
  let config: { enabled: boolean; siteKey: string; privacyVersion: string };
  try {
    const response = await fetch("/api/studio/config", {
      cache: "no-store",
      credentials: "omit",
    });
    if (!response.ok) return;
    config = await response.json();
    if (!config.enabled || !config.siteKey || !config.privacyVersion) return;
  } catch {
    return;
  }
  section.hidden = false;
  fields.disabled = false;
  const email = document.querySelector<HTMLDetailsElement>(
    "#email-inquiry-fallback",
  );
  if (email) email.open = false;
  let requestId = crypto.randomUUID(),
    busy = false,
    widget: string | undefined,
    scriptPromise: Promise<void> | undefined,
    frozen: Record<string, unknown> | undefined;
  const say = (message: string) => {
    status.textContent = message;
  };
  const lockAnswers = (locked: boolean) => {
    for (const input of form.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement
    >("input,textarea"))
      input.disabled = locked;
  };
  function loadVerification() {
    if (window.turnstile) return Promise.resolve();
    if (!scriptPromise)
      scriptPromise = new Promise<void>((resolve, reject) => {
        const script = document.createElement("script"),
          timer = setTimeout(
            () =>
              reject(
                Error(
                  "Spam prevention did not load. Please try again or use the email option below.",
                ),
              ),
            15000,
          );
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.onload = () => {
          clearTimeout(timer);
          if (window.turnstile) resolve();
          else
            reject(
              Error(
                "Spam prevention is unavailable. Please try again or use email.",
              ),
            );
        };
        script.onerror = () => {
          clearTimeout(timer);
          script.remove();
          reject(
            Error(
              "Spam prevention could not connect. Please try again or use email.",
            ),
          );
        };
        document.head.append(script);
      }).catch((error) => {
        scriptPromise = undefined;
        throw error;
      });
    return scriptPromise;
  }
  async function challenge() {
    await loadVerification();
    if (widget !== undefined) {
      window.turnstile!.remove(widget);
      widget = undefined;
    }
    verification.replaceChildren();
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error("Spam verification timed out. Please try again.")),
        90000,
      );
      const failed = () => {
        clearTimeout(timer);
        reject(
          Error(
            "Spam verification could not be completed. Please try again or use email.",
          ),
        );
      };
      say(
        "Complete the spam-prevention check below. Your inquiry will send automatically when it passes.",
      );
      widget = window.turnstile!.render(verification, {
        sitekey: config.siteKey,
        action: "studio-inquiry",
        size: "flexible",
        theme: "dark",
        callback: (token: string) => {
          clearTimeout(timer);
          resolve(token);
        },
        "error-callback": failed,
        "expired-callback": failed,
        "timeout-callback": failed,
      });
      verification.scrollIntoView({
        block: "center",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    });
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy || !validate()) return;
    busy = true;
    button.disabled = true;
    button.textContent = "Checking submission…";
    let submitted = false;
    try {
      if (!frozen) {
        const values = Object.fromEntries(new FormData(form));
        const attribution: Record<string, string> = {};
        for (const name of [
          "utm_source",
          "utm_medium",
          "utm_campaign",
          "utm_content",
          "utm_term",
        ]) {
          const value = params.get(name);
          if (value)
            attribution[name] = value
              .slice(0, 160)
              .replace(/[\u0000-\u001f]/g, "");
        }
        const audience = params.get("audience");
        if (
          audience &&
          ["business", "creative", "small-business"].includes(audience)
        )
          attribution.audience = audience;
        frozen = {
          ...values,
          localRequested: values.localRequested === "on",
          dataConsent: values.dataConsent === "on",
          privacyVersion: config.privacyVersion,
          ...(Object.keys(attribution).length ? { attribution } : {}),
        };
      }
      lockAnswers(true);
      say("Checking spam prevention…");
      const token = await challenge();
      say("Sending your project inquiry…");
      button.textContent = "Sending inquiry…";
      submitted = true;
      const response = await fetch("/api/studio/inquiries", {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...frozen, requestId, turnstileToken: token }),
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json();
      if (!response.ok) {
        if (
          response.status >= 400 &&
          response.status < 500 &&
          response.status !== 409
        ) {
          frozen = undefined;
          requestId = crypto.randomUUID();
          lockAnswers(false);
          submitted = false;
        }
        throw Error(
          result.error ||
            "Your inquiry could not be confirmed. Please try again.",
        );
      }
      if (
        !result.accepted ||
        typeof result.reference !== "string" ||
        !/^[a-f0-9-]{36}$/.test(result.reference)
      )
        throw Error("Your inquiry could not be confirmed. Please try again.");
      fields.disabled = true;
      button.textContent = "Inquiry received ✓";
      button.setAttribute("aria-disabled", "true");
      verification.replaceChildren();
      say(
        "Your inquiry has been received. Reference: " +
          result.reference +
          ". I’ll contact you using the details you provided.",
      );
      status.focus();
    } catch (error) {
      if (!submitted) {
        lockAnswers(false);
        frozen = undefined;
      }
      say(
        (error instanceof Error
          ? error.message
          : "Your connection was interrupted.") +
          (submitted
            ? " Your answers remain here. Press Send project inquiry again to confirm the same inquiry; it will not create another copy."
            : ""),
      );
      button.disabled = false;
      button.textContent = "Send project inquiry →";
    } finally {
      busy = false;
      if (widget !== undefined) {
        try {
          window.turnstile?.remove(widget);
        } catch {}
        widget = undefined;
      }
    }
  });
}
