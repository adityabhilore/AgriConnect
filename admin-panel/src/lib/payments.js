/** Farmers whose land was removed but who are still in the books */
export const NO_CROP = '-'

/** How many farmers grow each crop, most first. A farmer with two crops counts in both. */
export function byCrop(accounts) {
  const crops = new Map()
  for (const a of accounts) for (const name of a.crops.length ? a.crops : [NO_CROP]) crops.set(name, (crops.get(name) ?? 0) + 1)
  return [...crops]
    .map(([name, farmers]) => ({ name, farmers }))
    .sort((a, b) => (a.name === NO_CROP) - (b.name === NO_CROP) || b.farmers - a.farmers || a.name.localeCompare(b.name))
}

/** The sums of these farmers. Money paid in advance does not make what others owe smaller. */
export function totals(accounts) {
  const sum = (of) => accounts.reduce((total, a) => total + of(a.balance), 0)
  const totalFee = sum((b) => b.totalFee)
  const paid = sum((b) => b.paid)
  return {
    totalFee,
    paid,
    left: sum((b) => Math.max(b.outstanding, 0)),
    owing: accounts.filter((a) => a.balance.outstanding > 0).length,
    share: totalFee > 0 ? Math.min(100, Math.floor((paid / totalFee) * 100)) : 0,
  }
}
