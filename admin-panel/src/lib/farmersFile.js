import { addDays, cleanMobile, daysBetween, today } from './format'
import { nearlySame, sameName } from './match'

/*
 * Farmers from an Excel file. One row is one plot: a farmer with two plots has two rows, and in the second one the
 * name and number may stay empty. Nothing is saved here; every mistake is told with its row number first.
 */

export const LONGEST_FILE = 3000
const FAR = 1000 // days; the server refuses pruning dates further away than this too

/** The columns of our sheet, and other words that people write above them */
export const columns = [
  { key: 'fullName', title: 'Full name', must: true, width: 26, look: 'text', also: ['name', 'farmer', 'farmername', 'नाव', 'शेतकऱ्याचेनाव'] },
  { key: 'mobile', title: 'Mobile number', must: true, width: 16, look: 'text', also: ['mobile', 'mobileno', 'phone', 'phoneno', 'phonenumber', 'contact', 'contactno', 'contactnumber', 'मोबाईल', 'मोबाईलनंबर'] },
  { key: 'village', title: 'Village', must: true, width: 18, look: 'text', also: ['villagename', 'गाव'] },
  { key: 'taluka', title: 'Taluka', width: 16, look: 'text', also: ['tehsil', 'tahsil', 'तालुका'] },
  { key: 'district', title: 'District', width: 16, look: 'text', also: ['dist', 'जिल्हा'] },
  { key: 'address', title: 'Address', width: 24, look: 'text', also: ['पत्ता'] },
  { key: 'crop', title: 'Crop', width: 14, look: 'text', also: ['cropname', 'पीक'] },
  { key: 'variety', title: 'Variety', width: 14, look: 'text', also: ['cropvariety', 'वाण'] },
  { key: 'plotName', title: 'Plot name', width: 18, look: 'text', also: ['plot'] },
  { key: 'acres', title: 'Acres', width: 9, also: ['acre', 'area', 'areaacres', 'areaacre', 'areainacres', 'एकर'] },
  { key: 'fee', title: 'Fee per acre', width: 12, also: ['feeperacrers', 'feeacre', 'rateperacre'] },
  { key: 'cycleStart', title: 'Pruning or planting date', width: 15, look: 'date', also: ['pruningdate', 'plantingdate', 'pruning'] },
  { key: 'startDate', title: 'Fee year starts', width: 14, look: 'date', also: ['feestart', 'feestartson'] },
  { key: 'paid', title: 'Paid so far', width: 12, also: ['paid', 'paidamount', 'amountpaid'] },
  { key: 'paidOn', title: 'Paid on', width: 14, look: 'date', also: ['paymentdate', 'paiddate'] },
  { key: 'visitDays', title: 'Visit every how many days', width: 14, also: ['visitdays', 'visitevery', 'visiteverydays'] },
  { key: 'firstVisit', title: 'First visit on', width: 14, look: 'date', also: ['firstvisit', 'nextvisit', 'nextvisiton'] },
  { key: 'password', title: 'First password', width: 15, look: 'text', also: ['password'] },
]

/** Written on every sheet we give out, so the place of each thing is clear */
export function templateSheets(villages, crops) {
  const inUse = crops.filter((c) => c.active)
  const crop = inUse[0]?.name ?? 'Grapes'
  const place = villages[0] ?? { name: 'Pimpalgaon', taluka: 'Niphad', district: 'Nashik' }
  const at = (key) => columns.findIndex((c) => c.key === key)
  const row = (values) => columns.map((c) => values[c.key] ?? '')
  const example = [
    row({ fullName: 'Ramesh Patil', mobile: '9000000011', village: place.name, taluka: place.taluka, district: place.district, crop, variety: inUse[0]?.varieties?.[0], plotName: 'Near the well', acres: 2, cycleStart: '15/10/2026', paid: 5000, visitDays: 15 }),
    row({ crop, plotName: 'River side', acres: 1.5 }),
    row({ fullName: 'Suresh Jadhav', mobile: '9000000012', village: place.name, crop, acres: 3, fee: 9000 }),
  ]
  const long = Math.max(villages.length, inUse.length)
  const choices = [
    villages.length && { column: at('village'), from: `'Your lists'!$A$2:$A$${villages.length + 1}` },
    inUse.length && { column: at('crop'), from: `'Your lists'!$B$2:$B$${inUse.length + 1}` },
  ].filter(Boolean)
  return [
    { name: 'Farmers', columns, rows: [], choices },
    { name: 'Example', columns, rows: example },
    {
      name: 'Your lists',
      columns: [{ title: 'Your villages', width: 26, look: 'text' }, { title: 'Your crops', width: 22, look: 'text' }],
      rows: Array.from({ length: long }, (_, i) => [villages[i]?.name ?? '', inUse[i]?.name ?? '']),
    },
  ]
}

const word = (value) => String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '')
const westernDigits = (text) => text.replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d))
const iso = (y, m, d) => {
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : undefined
}
const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export function readText(value) {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).replace(/\s+/g, ' ').trim()
}

/** null when empty, undefined when it is no number. "₹5,000", "2.5 acres" and ५ are numbers. */
export function readNumber(value) {
  const text = readText(value)
  if (!text) return null
  if (typeof value === 'number') return value
  const number = westernDigits(text).replace(/₹|rs\.?|acres?|एकर|\/-|days?|[,\s]/gi, '')
  return /^\d+(\.\d+)?$/.test(number) ? Number(number) : undefined
}

/** null when empty, undefined when it is no date. The day comes first, as in India: 5/10/2026 is 5 October. */
export function readDate(value) {
  if (value instanceof Date) return new Date(value.getTime() + 60_000).toISOString().slice(0, 10)
  const text = westernDigits(readText(value))
  if (!text) return null
  if (/^\d{5}(\.\d+)?$/.test(text)) return addDays('1899-12-30', Math.floor(Number(text))) // a date shown as a number
  const [, y1, m1, d1] = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(text) ?? []
  if (y1) return iso(Number(y1), Number(m1), Number(d1))
  const [, d, m, y] = /^(\d{1,2})[-/. ]+(\d{1,2}|[a-z]{3,9})[-/., ]+(\d{4}|\d{2})$/i.exec(text) ?? []
  if (!d) return undefined
  const month = /^\d/.test(m) ? Number(m) : months.indexOf(m.slice(0, 3).toLowerCase()) + 1
  return month ? iso(Number(y) + (y.length === 2 ? 2000 : 0), month, Number(d)) : undefined
}

/** Where each column is. Our own words first, then the others. */
function findHeader(rows) {
  for (let line = 0; line < Math.min(rows.length, 15); line++) {
    const heads = rows[line].map(word)
    const place = {}
    for (const { key, title, also } of columns) {
      const at = [word(title), ...also].map((name) => heads.indexOf(name)).find((i) => i >= 0)
      if (at !== undefined) place[key] = at
    }
    if (place.fullName !== undefined && place.mobile !== undefined) {
      const known = Object.values(place)
      return { line, place, unknown: rows[line].filter((title, i) => word(title) && !known.includes(i)).map(readText) }
    }
  }
  return null
}

const same = (a, b) => !a || !b || sameName(a, b)

/** The village of the list, a new one, or why it is not clear which one is meant. `list` gets the new ones. */
function findVillage(list, name, taluka, district) {
  const fits = list.filter((v) => sameName(v.name, name) && same(v.taluka, taluka) && same(v.district, district))
  const exact = fits.filter((v) => word(v.taluka) === word(taluka) && word(v.district) === word(district))
  const found = exact.length === 1 ? exact[0] : fits.length === 1 ? fits[0] : null
  if (found) {
    if (!found.id) Object.assign(found, { taluka: found.taluka || taluka, district: found.district || district })
    return found
  }
  if (fits.length) return `There is more than one village ${name}. Write its taluka and district.`
  const village = { name, taluka, district, like: list.find((v) => nearlySame(v.name, name))?.name }
  list.push(village)
  return village
}

const money = (value) => Math.round(value * 100) / 100

/**
 * @param rows     the cells of the sheet
 * @param known    { villages, crops, registered: mobile numbers that are taken }
 * @param settings { visitDays, firstVisit } for farmers without their own
 * @returns { error } or { farmers, newVillages, newCrops, unknown }. A farmer with `problems` cannot be added,
 *   one that is `registered` is left out.
 */
export function readFarmers(rows, { villages, crops, registered = [] }, settings) {
  const header = findHeader(rows)
  if (!header) return { error: 'The columns "Full name" and "Mobile number" were not found on the first sheet of this file. Use the sheet from step 1.' }
  if (rows.length - header.line > LONGEST_FILE) return { error: `This file has more than ${LONGEST_FILE} rows. Make two files of it.` }
  const { line, place, unknown } = header
  const taken = new Set(registered)
  const list = villages.map((v) => ({ ...v }))
  const newCrops = []
  const farmers = []
  const byMobile = new Map()

  for (let i = line + 1; i < rows.length; i++) {
    const cells = rows[i]
    const value = (key) => (place[key] === undefined ? null : cells[place[key]])
    const text = (key) => readText(value(key))
    if (columns.every(({ key }) => !text(key))) continue
    const row = i + 1 // as Excel counts them

    const fullName = text('fullName')
    const mobile = cleanMobile(westernDigits(text('mobile')))
    let farmer = !fullName && !text('mobile') ? farmers.at(-1) : byMobile.get(mobile)
    const isNew = !farmer
    if (isNew) {
      farmer = { row, fullName, mobile, plots: [], problems: [], seen: {}, lines: new Map() }
      farmers.push(farmer)
      if (/^[6-9]\d{9}$/.test(mobile)) byMobile.set(mobile, farmer)
    }
    const wrong = (problem) => farmer.problems.push({ row, text: problem })

    if (isNew) {
      if (!fullName) wrong('The name is missing.')
      else if (fullName.length > 120) wrong('The name is too long.')
      if (!text('mobile')) wrong('The mobile number is missing.')
      else if (!byMobile.has(mobile)) wrong(`The mobile number ${text('mobile')} is not right. It has 10 digits and starts with 6, 7, 8 or 9.`)
    } else if (fullName && !sameName(fullName, farmer.fullName)) {
      wrong(`${fullName} has the same mobile number as ${farmer.fullName || 'the farmer'} in row ${farmer.row}.`)
      continue
    }

    /** Things a farmer has once. They may stand in any of the rows, but not differently. */
    const once = (key, label, read = readText) => {
      const cell = read(value(key))
      if (cell === '' || cell === null) return
      if (cell === undefined) return wrong(`${label} "${text(key)}" was not understood.`)
      if (farmer.seen[key] === undefined) farmer.seen[key] = cell
      else if (farmer.seen[key] !== cell && !(typeof cell === 'string' && sameName(cell, farmer.seen[key]))) wrong(`${label} is different from the row above for the same farmer.`)
    }
    once('village', 'The village')
    once('taluka', 'The taluka')
    once('district', 'The district')
    once('address', 'The address')
    once('paid', 'Paid so far', readNumber)
    once('paidOn', 'Paid on', readDate)
    once('visitDays', 'Visit every how many days', readNumber)
    once('firstVisit', 'First visit on', readDate)
    once('password', 'The first password')

    readPlot({ farmer, crops, newCrops, row, value, text, wrong })
  }

  if (farmers.length === 0) return { error: 'There are no farmers in this file yet. Write them on the first sheet, one row for every plot, and save the file.' }
  for (const farmer of farmers) finish(farmer, list, taken, settings)
  // New villages count only when a farmer will really bring them
  const used = new Set(farmers.filter((f) => !f.registered && !f.problems.length).map((f) => f.village))
  return { farmers, newVillages: list.filter((v) => !v.id && used.has(v)), newCrops, unknown }
}

function readPlot({ farmer, crops, newCrops, row, value, text, wrong }) {
  const parts = ['crop', 'variety', 'plotName', 'acres', 'fee', 'cycleStart', 'startDate']
  if (parts.every((key) => !text(key))) return
  const twin = parts.map(text).join('|')
  if (farmer.lines.has(twin)) return wrong(`This plot is the same as in row ${farmer.lines.get(twin)}. Delete one, or give each its own plot name.`)
  farmer.lines.set(twin, row)

  const name = text('crop')
  const crop = crops.find((c) => sameName(c.name, name))
  if (!name) wrong('The crop is missing.')
  else if (!crop) {
    wrong(`The crop ${name} is not in your list yet.`)
    if (!newCrops.some((c) => sameName(c, name))) newCrops.push(name)
  } else if (!crop.active) wrong(`The crop ${crop.name} is not in use. Change that in Crops and fees.`)

  const acres = readNumber(value('acres'))
  const size = acres > 0 ? Math.round(acres * 1000) / 1000 : 0
  if (acres === null) wrong('The acres are missing.')
  else if (!(size > 0 && size < 100000)) wrong(`Acres "${text('acres')}" was not understood. Write a number like 2 or 1.5.`)

  const typed = readNumber(value('fee'))
  if (typed === undefined || typed < 0 || typed >= 10_000_000) wrong(`Fee per acre "${text('fee')}" was not understood. Write a number like 10000.`)
  const date = (key, label) => {
    const found = readDate(value(key))
    if (found === undefined) wrong(`${label} "${text(key)}" was not understood. Write it like 15/10/2026.`)
    else if (found && Math.abs(daysBetween(found, today())) > FAR) wrong(`${label} ${text(key)} is too far from today.`)
    return found ?? null
  }
  if (text('variety').length > 100) wrong('The variety is too long.')
  if (text('plotName').length > 100) wrong('The plot name is too long.')
  farmer.plots.push({
    cropId: crop?.id,
    cropName: crop?.name ?? name,
    variety: text('variety') || null,
    name: text('plotName') || null,
    areaAcres: size,
    feePerAcre: money(typed ?? crop?.feePerAcre ?? 0),
    cycleStart: date('cycleStart', 'Pruning or planting date'),
    startDate: date('startDate', 'Fee year starts'),
  })
}

/** What can only be checked when all rows of the farmer are read */
function finish(farmer, list, taken, settings) {
  const { seen, row } = farmer
  const wrong = (problem) => farmer.problems.push({ row, text: problem })
  delete farmer.seen
  delete farmer.lines
  if (taken.has(farmer.mobile)) {
    // Not looked at any further: this farmer stays as is
    farmer.registered = true
    farmer.problems = []
    return
  }

  if (!seen.village) wrong('The village is missing.')
  else if ([seen.village, seen.taluka, seen.district].some((name) => name?.length > 100)) wrong('The name of the village, taluka or district is too long.')
  else if (!farmer.problems.length) {
    const village = findVillage(list, seen.village, seen.taluka ?? '', seen.district ?? '')
    if (typeof village === 'string') wrong(village)
    else farmer.village = village
  }
  farmer.villageName = farmer.village?.name ?? seen.village ?? ''
  farmer.address = seen.address ?? ''
  if (farmer.address.length > 300) wrong('The address is too long.')

  farmer.visitDays = seen.visitDays ?? settings.visitDays
  if (!Number.isInteger(farmer.visitDays) || farmer.visitDays < 1 || farmer.visitDays > 365) wrong('Visit every how many days must be a whole number from 1 to 365.')
  farmer.firstVisit = seen.firstVisit ?? settings.firstVisit
  if (seen.firstVisit && Math.abs(daysBetween(seen.firstVisit, today())) > FAR) wrong('First visit on is too far from today.')

  farmer.fee = money(farmer.plots.reduce((sum, p) => sum + money(p.areaAcres * p.feePerAcre), 0))
  farmer.paid = money(seen.paid ?? 0)
  farmer.paidOn = seen.paidOn ?? today()
  if (farmer.paid > farmer.fee && !farmer.problems.length) wrong(`Paid so far (${farmer.paid}) is more than the yearly fee (${farmer.fee}).`)
  if (farmer.paid > 0 && farmer.paidOn > today()) wrong('Paid on is a day that has not come yet.')

  farmer.password = seen.password
  if (seen.password && (seen.password.length < 6 || new TextEncoder().encode(seen.password).length > 72)) wrong('The first password must have at least 6 letters or digits.')
}

/** Six digits, easy to read out on the phone. The farmer chooses an own password at the first login. */
export function newPassword() {
  const [number] = crypto.getRandomValues(new Uint32Array(1))
  return String(100_000 + (number % 900_000))
}

/** The same request as from the form for one farmer */
export const farmerBody = (farmer, villageId) => ({
  fullName: farmer.fullName,
  mobile: farmer.mobile,
  password: farmer.password,
  villageId,
  address: farmer.address,
  visitIntervalDays: farmer.visitDays,
  firstVisitDate: farmer.firstVisit,
  plots: farmer.plots.map(({ cropId, variety, name, areaAcres, feePerAcre, cycleStart, startDate }) => ({ cropId, variety, name, areaAcres, feePerAcre, cycleStart, startDate })),
  firstPayment: farmer.paid > 0 ? { amount: farmer.paid, paidOn: farmer.paidOn, method: 'OTHER', note: 'Paid before' } : null,
})

/** The list the consultant keeps: with what each farmer logs in */
export const passwordSheets = (farmers) => [
  {
    name: 'Login of farmers',
    columns: [
      { title: 'Full name', width: 28, look: 'text' },
      { title: 'Village', width: 20, look: 'text' },
      { title: 'Mobile number', width: 16, look: 'text' },
      { title: 'First password', width: 16, look: 'text' },
    ],
    rows: farmers.map((f) => [f.fullName, f.villageName, f.mobile, f.password]),
  },
]
