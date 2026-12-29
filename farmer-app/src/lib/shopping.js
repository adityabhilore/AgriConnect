import { addDays } from './format'
import { isStrength } from './sprays'

const smaller = { KG: 'GRAM', LITRE: 'ML' }
const inSmall = ({ total, unit }) => (smaller[unit] ? { total: total * 1000, unit: smaller[unit] } : { total, unit })

/** A product of one spray. The amount is part of it: when the consultant changes the amount, the farmer is asked to buy again. */
export const boughtKey = (spray, p) => `${spray.id}:${p.productId}:${p.total}${p.unit}`

/** What is needed for the sprays still to be given, from today on; `days` sets how far ahead */
const toGive = (sprays, today, days) => sprays.filter((s) => !s.doneOn && s.date >= today && (!days || s.date <= addDays(today, days)))

/**
 * Every product to buy, once, with the amount for all plots and days together, and apart from that what is bought already.
 * An item is { id, name, unit, total, dates, keys }. `bought` holds the keys the farmer has ticked.
 */
export function shopping(sprays, bought, today, days) {
  const ticked = new Set(bought)
  const lists = { buy: new Map(), have: new Map() }
  for (const spray of toGive(sprays, today, days)) {
    for (const p of spray.products) {
      const key = boughtKey(spray, p)
      const { total, unit } = inSmall(p)
      const list = lists[ticked.has(key) ? 'have' : 'buy']
      // Strengths are not added up: 40 ppm twice is not 80 ppm
      const strength = isStrength(unit)
      const id = `${p.productId} ${strength ? total : ''}${unit}`
      const item = list.get(id) ?? { id, name: p.productName, unit, total: 0, dates: [], keys: [] }
      list.set(id, { ...item, total: strength ? total : item.total + total, dates: item.dates.includes(spray.date) ? item.dates : [...item.dates, spray.date], keys: [...item.keys, key] })
    }
  }
  return { buy: [...lists.buy.values()], have: [...lists.have.values()] }
}

/** The ticks after a tap on an item. Ticks of sprays that are over are dropped, so the list on the phone stays small. */
export function tick(bought, item, on, sprays, today) {
  const open = new Set(toGive(sprays, today).flatMap((s) => s.products.map((p) => boughtKey(s, p))))
  const others = bought.filter((key) => open.has(key) && !item.keys.includes(key))
  return on ? [...others, ...item.keys] : others
}
