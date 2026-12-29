// Keep browser constraints visible and actionable instead of relying on mobile popovers.
export function setupInquiryValidation(
  form: HTMLFormElement,
  status: HTMLElement,
) {
  const summary = document.querySelector<HTMLElement>("#inquiry-errors")!;
  const list = summary.querySelector<HTMLUListElement>("ul")!;
  const names: Record<string, string> = {
    name: "Your name",
    email: "Email address",
    location: "Business location",
    description: "Project description",
    dataConsent: "Contact permission",
    website: "Website address",
  };
  let attempted = false,
    previous = "",
    validationStatus = false;
  form.noValidate = true;
  const fields = () =>
    Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        "input,textarea",
      ),
    ).filter((field) => field.willValidate);
  function message(field: HTMLInputElement | HTMLTextAreaElement) {
    const value = field.value.trim(),
      label = names[field.name] || "This field";
    if (field instanceof HTMLInputElement && field.type === "checkbox")
      return field.validity.valueMissing
        ? "Please confirm that you have read the privacy policy and would like us to contact you."
        : "";
    if (field.required && !value)
      return field.name === "description"
        ? "Please describe what you would like to build or improve (at least 20 characters)."
        : label + " is required.";
    if (value && field.name === "description" && value.length < 20)
      return (
        "Please add a little more detail: at least 20 characters (" +
        value.length +
        " entered)."
      );
    if (
      value &&
      field.name === "email" &&
      !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)
    )
      return "Enter a complete email address, such as name@example.com.";
    if (value && field.name === "website") {
      try {
        const url = new URL(value);
        if (
          !["http:", "https:"].includes(url.protocol) ||
          url.username ||
          url.password
        )
          throw Error();
      } catch {
        return "Enter a full website address, such as https://example.com.";
      }
    }
    if (field.validity.tooLong)
      return label + " is too long. Please shorten it.";
    return field.validity.valid ? "" : label + ": " + field.validationMessage;
  }
  function focus(field: HTMLElement) {
    let parent = field.parentElement;
    while (parent) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
      parent = parent.parentElement;
    }
    field.focus({ preventScroll: true });
    field.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }
  function render(moveFocus = false) {
    const invalid: Array<{
      field: HTMLInputElement | HTMLTextAreaElement;
      text: string;
    }> = [];
    for (const field of fields()) {
      field.id ||=
        "inquiry-" +
        field.name +
        (field instanceof HTMLInputElement && field.type === "radio"
          ? "-" + field.value
          : "");
      const errorId = field.id + "-error";
      let error = document.getElementById(errorId);
      const text = message(field),
        described = (field.getAttribute("aria-describedby") || "")
          .split(" ")
          .filter((id) => id && id !== errorId);
      if (text) {
        invalid.push({ field, text });
        field.setAttribute("aria-invalid", "true");
        described.push(errorId);
        if (!error) {
          error = document.createElement("p");
          error.id = errorId;
          error.className = "inquiry-field-error";
          (field.closest("label") || field).after(error);
        }
        error.textContent = text;
      } else {
        field.removeAttribute("aria-invalid");
        error?.remove();
      }
      if (described.length)
        field.setAttribute("aria-describedby", described.join(" "));
      else field.removeAttribute("aria-describedby");
    }
    const key = invalid.map((x) => x.field.name).join(",");
    if (previous !== key) {
      list.replaceChildren();
      for (const { field } of invalid) {
        const item = document.createElement("li"),
          link = document.createElement("a");
        link.href = "#" + field.id;
        link.textContent = names[field.name] || field.name;
        link.onclick = (event) => {
          event.preventDefault();
          focus(field);
        };
        item.append(link);
        list.append(item);
      }
      previous = key;
    }
    summary.hidden = !invalid.length;
    if (invalid.length) {
      status.textContent =
        "Please correct " +
        invalid.length +
        " " +
        (invalid.length === 1 ? "field" : "fields") +
        ": " +
        invalid.map((x) => names[x.field.name] || x.field.name).join(", ") +
        ".";
      validationStatus = true;
      if (moveFocus) focus(invalid[0].field);
    } else if (validationStatus) {
      status.textContent = "";
      validationStatus = false;
    }
    return !invalid.length;
  }
  form.addEventListener("input", () => {
    if (attempted) render();
  });
  form.addEventListener("change", () => {
    if (attempted) render();
  });
  return () => {
    attempted = true;
    return render(true);
  };
}
