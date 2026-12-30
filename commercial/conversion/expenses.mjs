// Existing proposal contract: cents, description, and once/monthly frequency.
export function expenseAmount(input) {
  const message = "Enter a USD amount from $0.00 to $1,000,000.00 with at most two decimal places.";
  if (typeof input !== "string" || input.length > 32) throw Error(message);
  let value = input.trim().replace(/^\$/, "").trim();
  if (value.includes(",")) {
    if (!/^\d{1,3}(,\d{3})+(\.\d{0,2})?$/.test(value)) throw Error(message);
    value = value.replaceAll(",", "");
  }
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(value)) throw Error(message);
  const [whole, fraction = ""] = value.split(".");
  const cents = BigInt(whole || "0") * 100n + BigInt(fraction.padEnd(2, "0"));
  if (cents > 100000000n) throw Error(message);
  return Number(cents);
}

export function expenseTotals(expenses = []) {
  const totals = { onceCents: 0, monthlyCents: 0 };
  for (const e of expenses) {
    if (!Number.isSafeInteger(e.cents) || e.cents < 0 || e.cents > 100000000 || !["once", "monthly"].includes(e.frequency)) throw Error("Invalid separate cost estimate.");
    totals[e.frequency === "once" ? "onceCents" : "monthlyCents"] += e.cents;
  }
  return totals;
}

export function expenseMoney(cents) {
  return new Intl.NumberFormat("en-US", {style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:2}).format(cents / 100);
}
