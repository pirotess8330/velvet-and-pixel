import {
  saveSelection,
  clearSelection,
} from "../../commercial/lib/selection-storage.mjs";
import {
  catalog,
  estimate,
  money,
  upgradeAvailability,
  compareOwnership,
  recommend,
} from "../../commercial/lib/pricing.mjs";
const form = (name: string) =>
  document.querySelector<HTMLFormElement>(`[data-tool="${name}"]`);
const result = (name: string) =>
  document.querySelector<HTMLElement>(`[data-result="${name}"]`)!;
function line(target: HTMLElement, text: string, tag = "p") {
  const el = document.createElement(tag);
  el.textContent = text;
  target.append(el);
  return el;
}
let selections: any;
const estimator = form("estimate");
function updateUpgrades() {
  if (!estimator) return;
  const id = (estimator.elements.namedItem("packageId") as HTMLSelectElement)
    .value;
  const area = estimator.querySelector("[data-upgrades]")!;
  area.replaceChildren();
  for (const upgrade of catalog.upgrades) {
    const available = upgradeAvailability(id, upgrade.id);
    if (available.state === "incompatible") continue;
    const row = document.createElement("div");
    row.className = "upgrade-row";
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.value = upgrade.id;
    check.name = "upgrade";
    check.disabled = available.state === "included";
    label.append(
      check,
      document.createTextNode(
        upgrade.name + " · " + money(upgrade.standardCents),
      ),
    );
    const small = document.createElement("small");
    small.textContent = available.reason;
    label.append(small);
    const quantity = document.createElement("input");
    quantity.type = "number";
    quantity.min = "1";
    quantity.max = String(upgrade.maxQuantity);
    quantity.value = "1";
    quantity.dataset.quantity = upgrade.id;
    quantity.setAttribute("aria-label", upgrade.name + " quantity");
    quantity.disabled = check.disabled;
    row.append(label, quantity);
    area.append(row);
  }
  for (const group of ["hosting", "maintenance", "visibility"]) {
    const select = estimator.elements.namedItem(group) as HTMLSelectElement;
    for (const option of select.options) {
      const service = catalog.recurring.find((r) => r.id === option.value);
      option.disabled =
        !!service &&
        !service.kinds.includes(
          catalog.packages.find((p) => p.id === id)!.kind,
        );
    }
    if (select.selectedOptions[0]?.disabled) select.value = "";
  }
}
function readEstimate() {
  const data = new FormData(estimator!);
  return {
    packageId: String(data.get("packageId")),
    professionId: String(data.get("professionId")),
    localRequested: data.has("localRequested"),
    months: Number(data.get("months")),
    upgrades: data.getAll("upgrade").map((id) => ({
      id: String(id),
      quantity: Number(
        estimator!.querySelector<HTMLInputElement>(`[data-quantity="${id}"]`)!
          .value,
      ),
    })),
    recurringIds: ["hosting", "maintenance", "visibility"]
      .map((group) => String(data.get(group) || ""))
      .filter(Boolean),
  };
}
function showEstimate() {
  const target = result("estimate");
  target.replaceChildren();
  try {
    selections = readEstimate();
    const value = estimate(selections);
    line(target, value.packageName, "h3");
    line(
      target,
      "Standard one-time estimate: " +
        (value.standardOneTimeCents === null
          ? "Custom quote"
          : money(value.standardOneTimeCents)),
    );
    line(
      target,
      "Selected one-time estimate: " +
        (value.oneTimeCents === null
          ? "Custom quote"
          : money(value.oneTimeCents)),
      "strong",
    );
    if (value.savingsCents)
      line(
        target,
        "Potential local savings: " +
          money(value.savingsCents) +
          " — eligibility unconfirmed.",
      );
    line(
      target,
      "Optional recurring services: " + money(value.monthlyCents) + "/month",
    );
    line(
      target,
      `${value.months}-month recurring total: ${money(value.recurringPeriodCents)}`,
    );
    line(
      target,
      "Development + selected recurring period: " +
        (value.combinedPeriodCents === null
          ? "Custom quote"
          : money(value.combinedPeriodCents)),
    );
    value.review.forEach((item) =>
      line(
        target,
        item.name + ": separate compatibility review; excluded from total.",
      ),
    );
    value.included.forEach((item) =>
      line(target, item.name + ": already included."),
    );
    value.notes.forEach((note) => line(target, note));
    line(
      target,
      "Preliminary and nonbinding. Amounts exclude applicable tax, third-party expenses and separately scoped work.",
    );
  } catch (e) {
    line(target, (e as Error).message);
  }
}
if (estimator) {
  updateUpgrades();
  estimator.addEventListener("submit", (event) => {
    event.preventDefault();
    showEstimate();
  });
  estimator
    .querySelector("[name=packageId]")!
    .addEventListener("change", updateUpgrades);
  document
    .querySelector<HTMLAnchorElement>("[data-transfer]")
    ?.addEventListener("click", (event) => {
      try {
        saveSelection(sessionStorage, readEstimate());
        const link = event.currentTarget as HTMLAnchorElement;
        const target = new URL(link.href);
        target.searchParams.set("estimate", "1");
        link.href = target.pathname + target.search;
      } catch {}
    });
  showEstimate();
}
form("recommend")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form("recommend")!);
  const target = result("recommend");
  target.replaceChildren();
  try {
    const value = recommend({
      goal: String(data.get("goal")),
      professionId: String(data.get("professionId")),
      nativeRequired: data.has("nativeRequired"),
      budgetCents: data.get("budget")
        ? Math.round(Number(data.get("budget")) * 100)
        : null,
    });
    line(target, value.name, "h3");
    line(target, value.reason);
    if (value.examples.length)
      line(
        target,
        "Possible commissioned solutions for " +
          value.profession +
          ": " +
          value.examples.join(", ") +
          ".",
      );
    if (value.budgetBelowStarting)
      line(
        target,
        "Your budget is below this starting scope. Discuss a smaller first step; this is not an offer at that budget.",
      );
    const a = document.createElement("a");
    a.href = "/start-a-project/?package=" + value.packageId;
    a.textContent = "Discuss this starting point →";
    target.append(a);
  } catch (e) {
    line(target, (e as Error).message);
  }
});
form("ownership")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const target = result("ownership");
  target.replaceChildren();
  try {
    const data = new FormData(form("ownership")!);
    const input: any = {};
    for (const [key, value] of data)
      input[key] =
        key === "years" ? Number(value) : Math.round(Number(value) * 100);
    const value = compareOwnership(input);
    for (const row of value.rows)
      line(
        target,
        `Year ${row.year}: subscription ${money(row.rentingCents)} · owned ${money(row.owningCents)} · difference ${money(row.differenceCents)}`,
      );
    line(
      target,
      value.approximateBreakEvenMonths === null
        ? "No break-even under these assumptions."
        : "Approximate break-even: " +
            value.approximateBreakEvenMonths +
            " months (constant-cost illustration).",
    );
  } catch (e) {
    line(target, (e as Error).message);
  }
});

document
  .querySelector("[data-clear-calculator]")
  ?.addEventListener("click", () => {
    try {
      clearSelection(sessionStorage);
    } catch {}
    document
      .querySelectorAll<HTMLFormElement>("[data-tool]")
      .forEach((form) => form.reset());
    updateUpgrades();
    showEstimate();
    for (const name of ["recommend", "ownership"])
      result(name)?.replaceChildren();
  });
