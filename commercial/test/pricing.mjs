import assert from "node:assert/strict";
import {
  catalog,
  estimate,
  localSavings,
  compareOwnership,
  recommend,
  proposedMilestones,
  validateCatalogDraft,
} from "../lib/pricing.mjs";
// Owner-reported proposal: the base is included; ongoing care is separate.
const screenshotSelection = {
  packageId: "essential-website",
  professionId: "tattoo-professionals",
  localRequested: false,
  upgrades: [
    { id: "gallery-images", quantity: 3 },
    { id: "map", quantity: 1 },
    { id: "booking", quantity: 1 },
  ],
  recurringIds: ["website-maintenance"],
};
const screenshotEstimate = estimate(screenshotSelection);
assert.equal(screenshotEstimate.baseCents, 30000);
assert.deepEqual(
  screenshotEstimate.lines.map((x) => x.totalCents),
  [15000, 2500, 5000],
);
assert.equal(screenshotEstimate.oneTimeCents, 52500);
assert.equal(screenshotEstimate.monthlyCents, 5000);
assert.throws(
  () =>
    estimate({
      ...screenshotSelection,
      upgrades: [
        ...screenshotSelection.upgrades,
        { id: "authentication", quantity: 1 },
      ],
    }),
  /Authentication and accounts is not compatible/,
);
const base = {
  packageId: "essential-website",
  professionId: "visual-artists",
  upgrades: [],
  recurringIds: [],
};
assert.equal(estimate(base).oneTimeCents, 30000);
const local = estimate({ ...base, localRequested: true });
assert.equal(local.oneTimeCents, 25000);
assert.equal(local.eligibility, "requested-unconfirmed");
assert.equal(local.binding, false);
assert.equal(
  estimate({
    ...base,
    professionId: "independent-businesses",
    localRequested: true,
  }).oneTimeCents,
  25000,
);
assert.deepEqual(localSavings("business-website"), {
  standardCents: 100000,
  localCents: 85000,
  savingsCents: 15000,
  percent: 15,
});
const scope = estimate({
  ...base,
  upgrades: [
    { id: "website-page", quantity: 2 },
    { id: "gallery-images", quantity: 1 },
  ],
  recurringIds: ["managed-domain-hosting", "website-maintenance"],
  months: 12,
});
assert.equal(scope.oneTimeCents, 50000);
assert.equal(scope.monthlyCents, 6500);
assert.equal(scope.combinedPeriodCents, 128000);
assert.throws(
  () => estimate({ ...base, upgrades: [{ id: "mobile-platform" }] }),
  /compatible/,
);
assert.throws(
  () => estimate({ ...base, upgrades: [{ id: "website-page", quantity: -1 }] }),
  /quantity/,
);
assert.throws(
  () =>
    estimate({
      ...base,
      upgrades: [{ id: "website-page" }, { id: "website-page" }],
    }),
  /duplicate/,
);
assert.throws(() => estimate({ ...base, months: NaN }));
assert.throws(() => estimate({ ...base, oneTimeCents: 1 }), /Unknown/);
const included = estimate({
  ...base,
  packageId: "business-website",
  upgrades: [{ id: "analytics" }, { id: "booking" }, { id: "inquiry-form" }],
});
assert.equal(included.oneTimeCents, 107500);
assert.equal(
  included.included.length,
  2,
  "Included analytics/booking must not be charged again; extra forms are extra scope",
);
const connected = estimate({
  ...base,
  packageId: "connected-application",
  upgrades: [
    { id: "authentication" },
    { id: "cloud-sync" },
    { id: "admin-dashboard" },
  ],
});
assert.equal(connected.oneTimeCents, 250000);
assert.equal(connected.included.length, 3);
const review = estimate({ ...base, upgrades: [{ id: "payments" }] });
assert.equal(review.oneTimeCents, 30000);
assert.equal(review.review[0].totalCents, 35000);
assert.equal(review.requiresQuote, true);
assert.throws(
  () =>
    estimate({ ...base, recurringIds: ["search-monitoring", "seo-growth"] }),
  /only one/,
);
assert.throws(
  () => estimate({ ...base, recurringIds: ["heartbreaker-hosting"] }),
  /affiliation/,
);
assert.equal(
  estimate({
    ...base,
    heartbreakerAffiliated: true,
    recurringIds: ["heartbreaker-hosting"],
  }).monthlyCents,
  2500,
);
assert.throws(
  () => estimate({ ...base, bundleId: "business-growth" }),
  /not configured/,
);
assert.equal(
  estimate({
    ...base,
    bundleId: "hosting-only",
    recurringIds: ["managed-domain-hosting"],
  }).monthlyCents,
  1500,
  "No duplicate bundle hosting fee",
);
assert.equal(
  estimate({ ...base, packageId: "complex-software" }).oneTimeCents,
  null,
);
assert.equal(
  estimate({
    ...base,
    localRequested: true,
    upgrades: [{ id: "search-setup" }],
  }).oneTimeCents,
  35000,
);
const comparison = compareOwnership({
  subscriptionMonthlyCents: 3000,
  subscriptionDomainAnnualCents: 2000,
  developmentCents: 30000,
  hostingMonthlyCents: 0,
  maintenanceMonthlyCents: 0,
  ownedDomainAnnualCents: 2000,
  years: 3,
});
assert.equal(comparison.rows.at(-1).rentingCents, 114000);
assert.equal(comparison.rows.at(-1).owningCents, 36000);
assert.equal(comparison.approximateBreakEvenMonths, 10);
assert.equal(
  compareOwnership({
    subscriptionMonthlyCents: 0,
    subscriptionDomainAnnualCents: 0,
    developmentCents: 30000,
    hostingMonthlyCents: 1500,
    maintenanceMonthlyCents: 5000,
    ownedDomainAnnualCents: 2000,
    years: 3,
  }).approximateBreakEvenMonths,
  null,
);
assert.equal(recommend({ goal: "mobile" }).packageId, "interactive-web-tool");
assert.equal(
  recommend({ goal: "mobile", nativeRequired: true }).packageId,
  "standalone-mobile-app",
);
assert(recommend({ goal: "portal", budgetCents: 50000 }).budgetBelowStarting);
for (const amount of [100001, 149999, 150000, 499999])
  assert.equal(
    proposedMilestones(amount).payments.reduce((s, p) => s + p.cents, 0),
    amount,
  );
assert(proposedMilestones(500000).custom);
const draft = structuredClone(catalog);
draft.revision = "commercial-r1-2";
draft.packages[0].standardCents = 35000;
assert.equal(validateCatalogDraft(draft).packages[0].standardCents, 35000);
draft.packages[0].kind = "mobile";
assert.throws(() => validateCatalogDraft(draft), /scope/);
console.log(
  "PASS canonical prices/local eligibility, scope compatibility, included-feature and recurring/bundle nonduplication, review-only features, ownership math, web-first recommendations and proposed nonbinding milestones.",
);
