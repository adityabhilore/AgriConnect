import { addDays, daysBetween, num } from './format'
import { units } from './labels'

/** Doses are given for this much water. */
export const DOSE_LITRES = 200
export const waterChoices = [200, 400, 600, 800, 1000]

/** Growers count the pruning ("chatani") or planting day as day 1. Null when days are not counted, or before day 1. */
export function dayNumber(start, date) {
  if (!start || !date) return null
  const days = daysBetween(start, date)
  return days < 0 ? null : days + 1
}

export const dateOfDay = (start, day) => addDays(start, Number(day) - 1)
/** The other way round: the pruning day, when `date` is known to be day `day` */
export const startFrom = (date, day) => addDays(date, 1 - Number(day))

export const isGrape = (cropName) => /grape|द्राक्ष|अंगूर/i.test(cropName ?? '')

/** The day grape growers count from is the pruning; other crops count from planting. */
export const startLabel = (cropName) => (isGrape(cropName) ? 'Pruning (chatani) date' : 'Planting date')

/** ppm is how strong the water is. It stays the same for any amount of water; all other units are amounts. */
export const isStrength = (unit) => unit === 'PPM'

/** 500 per 200 litres is 1500 for 600 litres. Without water the dose is the whole amount. */
export const totalFor = (dose, water, doseLitres = DOSE_LITRES, unit) =>
  water && !isStrength(unit) ? Math.round(((dose * water) / doseLitres) * 1000) / 1000 : Number(dose)

const larger = { GRAM: 'KG', ML: 'LITRE' }

/** "1.5 kg" for 1500 grams */
export function amount(value, unit) {
  if (value >= 1000 && larger[unit]) return `${num(value / 1000)} ${units[larger[unit]]}`
  return `${num(value)} ${units[unit]}`
}

/** The two kinds of work the farmer sees apart: what goes through the drip pipes, and everything else. */
export const isDrip = (spray) => spray.applicationMethod === 'DRIP'
export const kindName = (spray) => (isDrip(spray) ? 'Drip fertilizer' : 'Spray')

/** "Spray 1", "Drip fertilizer 1", "Spray 2": each kind has its own numbers */
export const titleOf = (sprays, index) =>
  `${kindName(sprays[index])} ${sprays.slice(0, index + 1).filter((s) => isDrip(s) === isDrip(sprays[index])).length}`

/** What a farmer still has to give from earlier visits, from this visit's day on. */
export const stillPlanned = (sprays, { plotId, visitId, from }) =>
  sprays.filter(
    (s) =>
      s.visitId !== visitId &&
      (s.plotId ?? null) === (plotId || null) &&
      s.date >= from &&
      !s.doneOn &&
      (!s.stoppedByVisitId || s.stoppedByVisitId === visitId),
  )
