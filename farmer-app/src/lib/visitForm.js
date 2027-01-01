import { addDays, daysBetween, today } from './format'
import { isDrip, isStrength } from './sprays'

/*
 * The visit as the consultant fills it in on the phone, without anything of the screen.
 * The rules are those of the web panel and the server, so what is saved without internet is accepted later.
 */

/** Doses are written for this much water. */
export const DOSE_LITRES = 200
export const waterChoices = [200, 400, 600, 800, 1000]
export const cropStages = ['After pruning', 'Sprouting', 'Vegetative growth', 'Flowering', 'Fruit setting', 'Fruit growth', 'Ripening', 'Ready to harvest', 'After harvest']
export const STEPS = ['Farm', 'Spray or drip']
const [FARM, PLAN] = [0, 1]
export const NO_PLOT = 'Choose the plot you visited'
export const LONGEST = 1000 // days from pruning or planting

/** Day 45 of the plot as a date, and the pruning day when `date` is known to be day 45 */
export const dateOfDay = (start, n) => addDays(start, n - 1)
export const startFrom = (date, n) => addDays(date, 1 - n)

/** Grape growers count from the pruning, others from planting. */
const isGrape = (cropName) => /grape|द्राक्ष|अंगूर/i.test(cropName ?? '')
export const startLabel = (cropName) => (isGrape(cropName) ? 'Pruning (chatani) date' : 'Planting date')
export const startName = (cropName) => (isGrape(cropName) ? 'chatani' : 'planting')

/** What was typed as a number: "1.5", "1,5", "1,500" or "५००". NaN for anything else, and for nothing. */
export function typed(text) {
  const digits = String(text ?? '')
    .trim()
    .replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d))
  const plain = /^[1-9]\d{0,2}(,\d\d)*,\d{3}(\.\d+)?$/.test(digits) ? digits.replace(/,/g, '') : digits.replace(',', '.')
  return /^(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : NaN
}

/** 500 per 200 litres is 1500 for 600 litres. Without water the dose is the whole amount, and a strength never grows. */
export function totalOf(product, spray) {
  const [dose, water] = [typed(product.dose), typed(spray.waterLitres)]
  if (!(dose > 0) || !product.unit) return null
  return water > 0 && !isStrength(product.unit) ? Math.round(((dose * water) / spray.doseLitres) * 1000) / 1000 : dose
}

let count = 0
const newKey = () => `${Date.now()}-${count++}`

/**
 * The first one of a kind is for the day of the visit. Neither is given every day, so for another one the consultant chooses the day.
 * A spray takes the water of the last one. Drip fertilizer is weighed for the whole plot, so it starts without water.
 */
export function nextSpray(form, drip) {
  const last = form.sprays.findLast((s) => isDrip(s) === drip)
  return {
    key: newKey(),
    id: null,
    date: last ? '' : form.visitDate,
    waterLitres: drip ? '' : (last?.waterLitres ?? String(DOSE_LITRES)),
    doseLitres: DOSE_LITRES,
    applicationMethod: drip ? 'DRIP' : 'SPRAY',
    instructions: '',
    products: [],
  }
}
/** Nothing was written in it. It was added by a tap too many, and is left out. */
export const isBlank = (spray) => spray.id === null && !spray.products.length && !spray.instructions.trim()
/** Without the blank ones. Forms that an older version kept on the phone have a next visit that nobody chose. */
export const tidy = (form) => {
  const { nextChosen, ...rest } = form
  return { ...rest, ...(nextChosen === false && { nextVisitDate: null, from: '', to: '' }), sprays: form.sprays.filter((s) => !isBlank(s)) }
}
export const copySpray = (spray) => ({ ...spray, key: newKey(), id: null, date: '' })
export const withProducts = (spray, added) => ({ products: [...spray.products, ...added.map((p) => ({ productId: p.id, productName: p.name, dose: '', unit: p.defaultUnit ?? '' }))] })

/** "Spray 1", "Drip fertilizer 1", "Spray 2": each kind has its own numbers */
export function titleOf(sprays, spray) {
  const drip = isDrip(spray)
  return `${drip ? 'Drip fertilizer' : 'Spray'} ${sprays.filter((s) => isDrip(s) === drip).indexOf(spray) + 1}`
}

/** What the button saves: one spray alone, one drip fertilizer alone, or whatever was added. Nothing has to be added. */
export function saveText(form) {
  const added = form.sprays.filter((s) => !isBlank(s))
  const drips = added.filter(isDrip).length
  const sprays = added.length - drips
  if (sprays && drips) return 'Save spray and drip'
  if (sprays) return sprays === 1 ? 'Save spray' : `Save ${sprays} sprays`
  if (drips) return drips === 1 ? 'Save drip fertilizer' : `Save ${drips} drip fertilizers`
  return 'Save visit'
}

/** A new visit. `plotId` is undefined until a plot is chosen, and null for the whole farm. */
export function emptyVisit(farmer) {
  const only = farmer.plots.length === 1 ? farmer.plots[0] : null
  return {
    plotId: only ? only.id : farmer.plots.length ? undefined : null,
    visitDate: today(),
    cycleStart: only?.cycleStart ?? '',
    cropStage: '',
    farmCondition: 'GOOD',
    problems: '',
    observations: '',
    nextVisitDate: null, // it is planned later, on the page Next visits
    from: '',
    to: '',
    sprays: [],
    stopped: [],
  }
}

const editable = (s) => ({
  key: `saved-${s.id}`,
  id: s.id,
  date: s.date,
  waterLitres: s.waterLitres === null ? '' : String(s.waterLitres),
  doseLitres: s.doseLitres ?? DOSE_LITRES,
  applicationMethod: s.applicationMethod ?? '',
  instructions: s.instructions ?? '',
  products: s.products.map((p) => ({ productId: p.productId, productName: p.productName, dose: String(p.dose), unit: p.unit })),
})

/** A saved visit, to correct it. `all` are the sprays of the farmer, to know which ones this visit has stopped. */
export const editVisit = (visit, all) => ({
  plotId: visit.plotId,
  visitDate: visit.visitDate,
  cycleStart: visit.cycleStart ?? '',
  cropStage: visit.cropStage ?? '',
  farmCondition: visit.farmCondition,
  problems: visit.problems ?? '',
  observations: visit.observations ?? '',
  nextVisitDate: visit.nextVisitDate ?? null, // not in the form, but kept as the web panel wrote it
  from: visit.nextVisitFrom?.slice(0, 5) ?? '',
  to: visit.nextVisitTo?.slice(0, 5) ?? '',
  sprays: visit.sprays.map(editable),
  stopped: all.filter((s) => s.stoppedByVisitId === visit.id).map((s) => s.id),
})

/** What the farmer still has to give from earlier visits, from this visit's day on. It can be stopped. */
export const stillPlanned = (all, form, visitId = null) =>
  form.plotId === undefined
    ? []
    : all.filter(
        (s) =>
          (visitId === null || s.visitId !== visitId) &&
          (s.plotId ?? null) === form.plotId &&
          s.date >= form.visitDate &&
          !s.doneOn &&
          (!s.stoppedByVisitId || s.stoppedByVisitId === visitId),
      )

/** The first thing that is missing or wrong: on which step, in which spray, and what to do. Null when it can be saved. */
export function firstProblem(form) {
  const on = (step, text, spray) => ({ step, text, spray: spray?.key })
  if (form.plotId === undefined) return on(FARM, NO_PLOT)
  if (form.visitDate > today()) return on(FARM, 'The visit date cannot be in the future')
  for (const s of form.sprays) {
    const say = (text) => on(PLAN, `${titleOf(form.sprays, s)}: ${text}`, s)
    if (!s.date) return say('choose the day to give it')
    if (s.date < form.visitDate) return say('the date is before the visit')
    if (s.date > addDays(form.visitDate, 365)) return say('the date is more than a year after the visit')
    if (s.waterLitres !== '' && !(typed(s.waterLitres) > 0)) return say('check the litres of water')
    if (!s.products.length) return say('add products, or remove it')
    for (const p of s.products) {
      if (!(typed(p.dose) > 0) || typed(p.dose) >= 1e7) return say(`write the dose of ${p.productName}`)
      if (!p.unit) return say(`choose the unit of ${p.productName}`)
    }
  }
  return null
}

/** A next visit that is not after the corrected date of this one has no meaning any more */
function nextVisit({ nextVisitDate: date, visitDate, from, to }) {
  const stays = date !== null && date > visitDate
  return { nextVisitDate: stays ? date : null, nextVisitFrom: (stays && from) || null, nextVisitTo: (stays && to) || null }
}

const upTo = (value, decimals) => Math.round(value * 10 ** decimals) / 10 ** decimals

/** As the server wants it */
export const visitBody = (form, farmerId, earlier) => ({
  ...nextVisit(form),
  farmerId,
  plotId: form.plotId,
  visitDate: form.visitDate,
  cycleStart: (form.plotId && form.cycleStart) || null,
  cropStage: form.cropStage,
  farmCondition: form.farmCondition,
  problems: form.problems,
  observations: form.observations,
  sprays: form.sprays.map((s) => ({
    id: s.id,
    date: s.date,
    waterLitres: s.waterLitres === '' ? null : upTo(typed(s.waterLitres), 2),
    doseLitres: s.waterLitres === '' ? null : Number(s.doseLitres),
    applicationMethod: s.applicationMethod || null,
    instructions: s.instructions,
    products: s.products.map((p) => ({ productId: p.productId, dose: upTo(typed(p.dose), 3), unit: p.unit })),
  })),
  stopSprayIds: form.stopped.filter((id) => earlier.some((s) => s.id === id)),
})

const words = (text) => (text ?? '').replace(/\s+/g, ' ').trim()
/** Whether a visit on the server is the one that was sent from here, when its answer got lost on the way */
export const isSameVisit = (saved, body) =>
  (saved.plotId ?? null) === body.plotId &&
  saved.visitDate === body.visitDate &&
  saved.farmCondition === body.farmCondition &&
  ['cropStage', 'problems', 'observations'].every((key) => words(saved[key]) === words(body[key])) &&
  saved.sprays.length === body.sprays.length &&
  saved.sprays.every((s, i) => s.date === body.sprays[i].date && (s.applicationMethod ?? null) === body.sprays[i].applicationMethod && s.products.length === body.sprays[i].products.length && s.products.every((p, j) => p.productId === body.sprays[i].products[j].productId && Number(p.dose) === body.sprays[i].products[j].dose))

/** Farmers by village, and by any part of the name, the mobile number or the village */
export function findFarmers(farmers, text, villageId) {
  const wanted = text.toLowerCase().split(/\s+/).filter(Boolean)
  return farmers.filter((f) => {
    const all = `${f.fullName} ${f.mobile} ${f.villageName}`.toLowerCase()
    return (!villageId || f.villageId === villageId) && wanted.every((part) => all.includes(part))
  })
}

const SOON = 3
const MOST = 30
/** The farmers the consultant is most likely to visit now. All about them is fetched in advance, for a village without internet. */
export const likelyNow = (schedule) =>
  schedule
    .filter((s) => s.nextVisitDate)
    .map((s) => ({ id: s.farmerId, far: daysBetween(today(), s.nextVisitDate) }))
    .filter((s) => s.far <= SOON)
    .sort((a, b) => Math.abs(a.far) - Math.abs(b.far))
    .slice(0, MOST)
    .map((s) => s.id)
