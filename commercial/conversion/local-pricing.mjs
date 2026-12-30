// Proposal wording only: this never grants program eligibility or authorizes payment.
export function localPricingNote(pricing) {
  if (!pricing?.localPricing) return "";
  return pricing.eligibilityStatus === "approved"
    ? "Spokane eligibility approved. Local pricing is included in this proposal."
    : "* Spokane eligibility approval pending. The proposed discount is conditional; standard pricing applies if eligibility is not approved. This is a discussion proposal, not an invoice.";
}
