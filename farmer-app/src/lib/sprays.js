import { day, number } from './format'
import { words } from './words'

const larger = { GRAM: 'KG', ML: 'LITRE' }

/** 1500 grams becomes 1.5 kg; `names` are the unit words to use */
export function amount(value, unit, names) {
  if (value >= 1000 && larger[unit]) return `${number(value / 1000)} ${names[larger[unit]]}`
  return `${number(value)} ${names[unit]}`
}

/** A category the consultant typed has no translation and is shown as it is. */
export const typeName = (type, w) => w.types[type] ?? type

/** "Day 25, 28 Dec" */
export const sprayDay = (spray, lang) => [spray.day !== null && words[lang].plotDay(spray.day), day(spray.date, lang)].filter(Boolean).join(', ')

/** Sprays for one plot. One given for the whole farm counts for every plot. */
export const forPlot = (sprays, plotId) => sprays.filter((s) => !s.plotId || !plotId || s.plotId === plotId)

/** What to show first: everything for today, else everything on the next day that has a spray. */
export function nowAndNext(sprays, today) {
  const now = sprays.filter((s) => s.date === today)
  const next = sprays.find((s) => s.date > today)
  return { now, next: now.length || !next ? [] : sprays.filter((s) => s.date === next.date) }
}

/** Whether this plot has a spray for today that is not marked as given */
export const dueToday = (sprays, plotId, today) => forPlot(sprays, plotId).some((s) => s.date === today && !s.doneOn)

/** A spray in water can be mixed tank by tank */
export const canMix = (spray) => spray.waterLitres > 0 && spray.products.length > 0
