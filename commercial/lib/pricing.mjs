import canonical from "../../src/data/commercial/catalog.json" with { type: "json" };
export const catalog = canonical;
export const money = (cents) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
const failure = (message) => Object.assign(new Error(message), { status: 400 });
const whole = (value, min, max, label) => {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw failure("Invalid " + label + ".");
  return value;
};
export function localSavings(packageId, data = catalog) {
  const item = data.packages.find((p) => p.id === packageId);
  if (!item) throw failure("Unknown package.");
  if (item.standardCents === null)
    return {
      standardCents: null,
      localCents: null,
      savingsCents: null,
      percent: null,
    };
  const savingsCents = item.standardCents - item.localCreativeCents;
  return {
    standardCents: item.standardCents,
    localCents: item.localCreativeCents,
    savingsCents,
    percent: Math.round((1000 * savingsCents) / item.standardCents) / 10,
  };
}
export function upgradeAvailability(packageId, upgradeId, data = catalog) {
  const item = data.packages.find((p) => p.id === packageId),
    upgrade = data.upgrades.find((p) => p.id === upgradeId);
  if (!item || !upgrade) throw failure("Unknown package or upgrade.");
  if (item.includedUpgrades.includes(upgradeId))
    return {
      state: "included",
      reason: "Already included in this package; no additional charge.",
    };
  if (!upgrade.kinds.includes(item.kind))
    return {
      state: "incompatible",
      reason: "This feature needs a different project scope.",
    };
  if (upgrade.reviewRequired)
    return {
      state: "review",
      reason:
        "Compatibility and scope must be reviewed; excluded from the automatic total.",
    };
  return {
    state: "compatible",
    reason: "Additional scope beyond the selected package.",
  };
}
export function estimate(input, data = catalog) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw failure("Project selections are required.");
  const allowed = [
    "packageId",
    "professionId",
    "localRequested",
    "upgrades",
    "recurringIds",
    "bundleId",
    "months",
    "heartbreakerAffiliated",
  ];
  if (Object.keys(input).some((k) => !allowed.includes(k)))
    throw failure("Unknown estimate field.");
  const item = data.packages.find((p) => p.id === input.packageId);
  if (!item) throw failure("Choose a development package.");
  const profession = input.professionId
    ? data.professions.find((p) => p.id === input.professionId)
    : null;
  if (input.professionId && !profession) throw failure("Unknown profession.");
  if (
    input.localRequested !== undefined &&
    typeof input.localRequested !== "boolean"
  )
    throw failure("Invalid eligibility request.");
  if (
    input.heartbreakerAffiliated !== undefined &&
    typeof input.heartbreakerAffiliated !== "boolean"
  )
    throw failure("Invalid affiliation request.");
  const local = Boolean(input.localRequested && profession?.creative);
  const notes = ["Amounts exclude applicable tax; tax treatment and rates require verification."];
  if (input.localRequested && !local)
    notes.push(
      "Standard pricing applies unless a qualifying creative profession and Spokane eligibility are confirmed.",
    );
  if (local)
    notes.push(
      "Local figures assume qualifying Spokane creative eligibility, subject to manual confirmation.",
    );
  const base =
    item.standardCents === null
      ? null
      : local
        ? item.localCreativeCents
        : item.standardCents;
  const selections = input.upgrades ?? [];
  if (!Array.isArray(selections) || selections.length > data.upgrades.length)
    throw failure("Invalid upgrade selection.");
  const lines = [],
    review = [],
    included = [],
    seen = new Set();
  for (const selection of selections) {
    if (
      !selection ||
      typeof selection !== "object" ||
      Array.isArray(selection) ||
      Object.keys(selection).some((k) => !["id", "quantity"].includes(k))
    )
      throw failure("Invalid upgrade.");
    const upgrade = data.upgrades.find((u) => u.id === selection.id);
    if (!upgrade || seen.has(upgrade.id))
      throw failure("Unknown or duplicate upgrade.");
    seen.add(upgrade.id);
    const quantity = whole(
      selection.quantity ?? 1,
      1,
      upgrade.maxQuantity,
      "upgrade quantity",
    );
    const availability = upgradeAvailability(item.id, upgrade.id, data);
    if (availability.state === "incompatible")
      throw failure(upgrade.name + " is not compatible with this package.");
    if (availability.state === "included") {
      included.push({
        id: upgrade.id,
        name: upgrade.name,
        reason: availability.reason,
      });
      continue;
    }
    const rate = local ? upgrade.localCreativeCents : upgrade.standardCents;
    const line = {
      id: upgrade.id,
      name: upgrade.name,
      quantity,
      unitCents: rate,
      totalCents: rate * quantity,
    };
    if (availability.state === "review")
      review.push({ ...line, reason: availability.reason });
    else lines.push(line);
  }
  const recurringIds = input.recurringIds ?? [];
  if (
    !Array.isArray(recurringIds) ||
    recurringIds.length > data.recurring.length ||
    new Set(recurringIds).size !== recurringIds.length
  )
    throw failure("Invalid recurring selection.");
  const recurring = [],
    groups = new Set();
  let monthlyCents = 0;
  const bundle = input.bundleId
    ? data.bundles.find((b) => b.id === input.bundleId)
    : null;
  if (input.bundleId && (!bundle || !bundle.confirmed))
    throw failure("This bundle is not configured for estimates.");
  if (bundle) {
    monthlyCents += bundle.monthlyCents;
    recurring.push({
      id: bundle.id,
      name: bundle.name,
      monthlyCents: bundle.monthlyCents,
    });
    for (const id of bundle.includes) {
      const component = data.recurring.find((r) => r.id === id);
      if (component) groups.add(component.group);
    }
  }
  for (const id of recurringIds) {
    const service = data.recurring.find((r) => r.id === id);
    if (!service || !service.kinds.includes(item.kind))
      throw failure("Incompatible recurring service.");
    if (service.restrictedToHeartbreaker && !input.heartbreakerAffiliated)
      throw failure("Heartbreaker hosting requires affiliation confirmation.");
    if (bundle?.includes.includes(id)) {
      included.push({
        id,
        name: service.name,
        reason: "Included in the selected bundle.",
      });
      continue;
    }
    if (groups.has(service.group))
      throw failure(
        "Choose only one service in each hosting, maintenance or visibility group.",
      );
    groups.add(service.group);
    monthlyCents += service.monthlyCents;
    recurring.push({
      id,
      name: service.name,
      monthlyCents: service.monthlyCents,
    });
  }
  const months = whole(input.months ?? 12, 1, 120, "comparison period");
  const oneTimeCents =
    base === null
      ? null
      : base + lines.reduce((sum, line) => sum + line.totalCents, 0);
  const standardOneTimeCents =
    item.standardCents === null
      ? null
      : item.standardCents +
        lines.reduce(
          (sum, line) =>
            sum +
            data.upgrades.find((u) => u.id === line.id).standardCents *
              line.quantity,
          0,
        );
  return {
    catalogRevision: data.revision,
    currency: "USD",
    packageId: item.id,
    packageName: item.name,
    eligibility: local ? "requested-unconfirmed" : "standard",
    baseCents: base,
    standardOneTimeCents,
    oneTimeCents,
    savingsCents:
      oneTimeCents === null ? null : standardOneTimeCents - oneTimeCents,
    lines,
    included,
    review,
    recurring,
    monthlyCents,
    months,
    recurringPeriodCents: monthlyCents * months,
    combinedPeriodCents:
      oneTimeCents === null ? null : oneTimeCents + monthlyCents * months,
    requiresQuote: base === null || review.length > 0,
    notes,
    binding: false,
  };
}
export function compareOwnership(input, data = catalog) {
  const fields = [
    "subscriptionMonthlyCents",
    "subscriptionDomainAnnualCents",
    "developmentCents",
    "hostingMonthlyCents",
    "maintenanceMonthlyCents",
    "ownedDomainAnnualCents",
  ];
  if (
    !input ||
    typeof input !== "object" ||
    Object.keys(input).some((k) => ![...fields, "years"].includes(k))
  )
    throw failure("Invalid comparison.");
  for (const field of fields) whole(input[field], 0, 10000000, field);
  const years = whole(
    input.years,
    1,
    data.comparisonDefaults.maxYears,
    "duration",
  );
  const rentedAnnual =
    input.subscriptionMonthlyCents * 12 + input.subscriptionDomainAnnualCents;
  const ownedAnnual =
    (input.hostingMonthlyCents + input.maintenanceMonthlyCents) * 12 +
    input.ownedDomainAnnualCents;
  const rows = Array.from({ length: years }, (_, i) => {
    const year = i + 1,
      rentingCents = rentedAnnual * year,
      owningCents = input.developmentCents + ownedAnnual * year;
    return {
      year,
      rentingCents,
      owningCents,
      differenceCents: rentingCents - owningCents,
    };
  });
  const monthlyDifference = (rentedAnnual - ownedAnnual) / 12;
  return {
    rows,
    years,
    approximateBreakEvenMonths:
      monthlyDifference > 0
        ? Math.ceil(input.developmentCents / monthlyDifference)
        : null,
    binding: false,
  };
}
/** @param {{goal:string,nativeRequired?:boolean,budgetCents?:number|null,professionId?:string}} input */
export function recommend(
  { goal, nativeRequired = false, budgetCents = null, professionId },
  data = catalog,
) {
  const choices = {
    presence: "essential-website",
    portfolio: "professional-portfolio",
    services: "business-website",
    calculator: "interactive-web-tool",
    records: "advanced-web-application",
    portal: "connected-application",
    automation: "complex-software",
    mobile: nativeRequired ? "standalone-mobile-app" : "interactive-web-tool",
  };
  const id = choices[goal];
  if (!id) throw failure("Choose a project goal.");
  const item = data.packages.find((p) => p.id === id);
  const profession = professionId
    ? data.professions.find((p) => p.id === professionId)
    : null;
  if (professionId && !profession) throw failure("Unknown profession.");
  if (budgetCents !== null) whole(budgetCents, 0, 100000000, "budget");
  return {
    packageId: id,
    name: item.name,
    standardCents: item.standardCents,
    profession: profession?.name,
    examples: profession?.examples.slice(0, 3) ?? [],
    reason:
      goal === "mobile" && !nativeRequired
        ? "An installable experience does not automatically require a native app. Begin by scoping a responsive web tool or PWA."
        : goal === "mobile"
          ? "A single-platform native app may fit confirmed device-specific requirements."
          : "Start with the smallest scope that addresses the stated workflow.",
    budgetBelowStarting:
      budgetCents !== null &&
      item.standardCents !== null &&
      budgetCents < item.standardCents,
    binding: false,
  };
}
export function proposedMilestones(cents) {
  whole(cents, 0, 100000000, "draft amount");
  if (cents >= 500000)
    return { status: "proposed-not-contractual", custom: true, payments: [] };
  const deposit = Math.round(cents * (cents < 150000 ? 0.5 : 0.4)),
    milestone = cents < 150000 ? 0 : Math.round(cents * 0.3);
  return {
    status: "proposed-not-contractual",
    custom: false,
    payments:
      cents < 150000
        ? [
            { stage: "Deposit", cents: deposit },
            { stage: "Final", cents: cents - deposit },
          ]
        : [
            { stage: "Deposit", cents: deposit },
            { stage: "Milestone", cents: milestone },
            { stage: "Final", cents: cents - deposit - milestone },
          ],
  };
}
export function validateCatalogDraft(value) {
  if (
    value &&
    Object.keys(value).some((key) => !Object.keys(catalog).includes(key))
  )
    throw failure("Unknown catalogue fields.");
  if (
    !value ||
    typeof value !== "object" ||
    value.currency !== "USD" ||
    value.schemaVersion !== catalog.schemaVersion ||
    value.revision === catalog.revision ||
    typeof value.revision !== "string" ||
    !/^[a-zA-Z0-9._-]{1,60}$/.test(value.revision)
  )
    throw failure("A new valid catalogue revision is required.");
  for (const group of ["packages", "upgrades", "recurring", "bundles"]) {
    if (
      !Array.isArray(value[group]) ||
      value[group].length !== catalog[group].length
    )
      throw failure("Keep stable service identifiers.");
    for (const original of catalog[group]) {
      const edited = value[group].find((row) => row.id === original.id);
      if (!edited) throw failure("Keep stable service identifiers.");
      for (const key of Object.keys(original)) {
        if (
          ["standardCents", "localCreativeCents", "monthlyCents"].includes(key)
        ) {
          if (original[key] === null) {
            if (edited[key] !== null)
              throw failure("Custom pricing must remain individually scoped.");
          } else whole(edited[key], 0, 100000000, "price");
        } else if (
          JSON.stringify(original[key]) !== JSON.stringify(edited[key])
        )
          throw failure(
            "This draft editor changes prices only; scope/compatibility changes require source review.",
          );
      }
      if (Object.keys(edited).length !== Object.keys(original).length)
        throw failure("Unknown service fields.");
      if (edited.localCreativeCents > edited.standardCents)
        throw failure("Local pricing cannot exceed standard pricing.");
    }
  }
  for (const key of Object.keys(catalog))
    if (
      !["packages", "upgrades", "recurring", "bundles", "revision"].includes(
        key,
      ) &&
      JSON.stringify(value[key]) !== JSON.stringify(catalog[key])
    )
      throw failure("Eligibility and policy changes require source review.");
  return structuredClone(value);
}
