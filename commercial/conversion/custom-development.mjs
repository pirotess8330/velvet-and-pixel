// Optional, owner-entered proposal base; never a catalog override or an issued quote.
export function customDevelopmentAmount(value, pkg, localRequested) {
  if (value === undefined) return undefined;
  const reject = message => { throw Object.assign(Error(message), {status:400}); };
  if (!pkg || pkg.standardCents !== null)
    reject('An owner-entered development estimate is only available for individually scoped projects.');
  if (localRequested)
    reject('Individually scoped estimates have no automatic Spokane discount. Enter the proposed amount directly.');
  if (!Number.isSafeInteger(value) || value < 0 || value > 100000000)
    reject('Enter a development estimate from $0.00 to $1,000,000.00 in whole cents.');
  return value;
}
