// Progressive enhancement: native selects remain functional without JavaScript.
const root = document.querySelector("main");
if (
  root?.querySelector("form[data-tool] select, #project-inquiry select") &&
  typeof HTMLDialogElement !== "undefined" &&
  typeof HTMLDialogElement.prototype.showModal === "function"
) {
  const dialog = document.createElement("dialog");
  dialog.className = "studio-choice-dialog";
  const title = document.createElement("h2");
  title.id = "studio-choice-title";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "studio-choice-close";
  close.textContent = "Close";
  const list = document.createElement("div");
  list.className = "studio-choice-list";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-labelledby", title.id);
  dialog.setAttribute("aria-labelledby", title.id);
  dialog.append(title, close, list);
  document.body.append(dialog);
  let trigger: HTMLButtonElement | null = null,
    oldOverflow = "",
    search = "",
    searchTime = 0;
  const updates = new Map<HTMLSelectElement, () => void>();
  const focusOption = (index: number) => {
    const options = Array.from(
      list.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
    );
    if (!options.length) return;
    for (const o of options) o.tabIndex = -1;
    const option = options[(index + options.length) % options.length];
    option.tabIndex = 0;
    option.focus();
  };
  function open(
    select: HTMLSelectElement,
    button: HTMLButtonElement,
    label: string,
  ) {
    if (select.disabled || dialog.open) return;
    trigger = button;
    title.textContent = "Choose " + label.toLowerCase();
    list.replaceChildren();
    for (const option of Array.from(select.options)) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "studio-choice-option";
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(option.selected));
      row.disabled = option.disabled;
      row.tabIndex = option.selected ? 0 : -1;
      row.textContent = option.textContent;
      row.onclick = () => {
        select.value = option.value;
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));
        dialog.close();
      };
      list.append(row);
    }
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    button.setAttribute("aria-expanded", "true");
    search = "";
    dialog.showModal();
    const choices = Array.from(
      list.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
    );
    focusOption(
      Math.max(
        0,
        choices.findIndex((o) => o.getAttribute("aria-selected") === "true"),
      ),
    );
  }
  close.onclick = () => dialog.close();
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.body.style.overflow = oldOverflow;
    trigger?.setAttribute("aria-expanded", "false");
    trigger?.focus();
  });
  list.addEventListener("keydown", (e) => {
    const options = Array.from(
        list.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
      ),
      index = options.indexOf(document.activeElement as HTMLButtonElement);
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      focusOption(
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? options.length - 1
            : index + (e.key === "ArrowDown" ? 1 : -1),
      );
    } else if (
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      e.key !== " "
    ) {
      e.preventDefault();
      const now = Date.now();
      search = now - searchTime > 700 ? e.key : search + e.key;
      searchTime = now;
      const found = options.findIndex((o) =>
        o.textContent?.trim().toLowerCase().startsWith(search.toLowerCase()),
      );
      if (found >= 0) focusOption(found);
    }
  });
  function enhance() {
    for (const select of root!.querySelectorAll<HTMLSelectElement>(
      "form[data-tool] select, #project-inquiry select",
    )) {
      if (updates.has(select)) continue;
      const label = select.labels?.[0];
      if (!label) continue;
      const labelText =
        Array.from(label.childNodes)
          .filter((n) => n.nodeType === Node.TEXT_NODE)
          .map((n) => n.textContent)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim() || select.name.replaceAll("-", " ");
      const wrapper = document.createElement("div");
      wrapper.className = "studio-select-field";
      label.before(wrapper);
      wrapper.append(label);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "studio-select-trigger";
      button.dataset.selectFor = select.name;
      button.setAttribute("aria-haspopup", "dialog");
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-controls", "studio-choice-dialog");
      wrapper.append(button);
      dialog.id = "studio-choice-dialog";
      select.dataset.enhancedSelect = "true";
      select.hidden = true;
      const update = () => {
        button.textContent =
          select.selectedOptions[0]?.textContent || "Choose an option";
        button.setAttribute(
          "aria-label",
          labelText + ": " + button.textContent,
        );
        button.disabled = select.disabled;
        button.removeAttribute("aria-invalid");
      };
      updates.set(select, update);
      update();
      button.onclick = () => open(select, button, labelText);
      button.onkeydown = (e) => {
        if (["ArrowDown", "ArrowUp"].includes(e.key)) {
          e.preventDefault();
          open(select, button, labelText);
        }
      };
      select.addEventListener("change", update);
      select.addEventListener("invalid", (e) => {
        e.preventDefault();
        button.setAttribute("aria-invalid", "true");
        button.focus();
        button.setAttribute(
          "aria-label",
          labelText + ": please choose an option",
        );
      });
      label.addEventListener("click", (e) => {
        if (e.target === label) {
          e.preventDefault();
          open(select, button, labelText);
        }
      });
      new MutationObserver(update).observe(select, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["disabled", "selected"],
      });
      select.form?.addEventListener("reset", () => queueMicrotask(update));
    }
  }
  if (document.readyState === "complete") enhance();
  else window.addEventListener("load", enhance, { once: true });
}
