const DAY = 24 * 60 * 60 * 1000
const INDIA = 5.5 * 60 * 60 * 1000

/** Dates travel as YYYY-MM-DD; "today" is today in India, same as on the server. */
export const today = (now = Date.now()) => new Date(now + INDIA).toISOString().slice(0, 10)

const time = (date) => Date.parse(`${date}T00:00:00Z`)
export const daysBetween = (from, to) => Math.round((time(to) - time(from)) / DAY)
export const addDays = (date, n) => new Date(time(date) + n * DAY).toISOString().slice(0, 10)
/** 0 is Sunday */
export const weekday = (date) => new Date(time(date)).getUTCDay()

/** The clock in India, like 2026-12-29T14:45 */
export const indiaTime = (now = Date.now()) => new Date(now + INDIA).toISOString().slice(0, 16)

const months = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  mr: ['जाने', 'फेब्रु', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टें', 'ऑक्टो', 'नोव्हें', 'डिसें'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
}

export const monthName = (date, lang) => `${months[lang][Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`

/** Own month names, because phones do not all know Marathi dates. */
export function day(date, lang = 'en') {
  if (!date) return ''
  const [year, month, dayOfMonth] = date.split('-')
  const text = `${Number(dayOfMonth)} ${months[lang][month - 1]}`
  return year === today().slice(0, 4) ? text : `${text} ${year}`
}

/** "Dec 29" in English, "29 डिसें" in Marathi and Hindi */
export const monthAndDay = (date, lang) => {
  const [number, month] = day(date, lang).split(' ')
  return lang === 'en' ? `${month} ${number}` : `${number} ${month}`
}

/** 1234567.5 -> 12,34,567.50 (phones do not all group digits the Indian way) */
export function number(value, decimals) {
  const [whole, fraction = ''] = Math.abs(value).toFixed(decimals ?? 3).split('.')
  const head = whole.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',')
  const grouped = head ? `${head},${whole.slice(-3)}` : whole
  const rest = decimals === undefined ? fraction.replace(/0+$/, '') : fraction
  return `${value < 0 ? '-' : ''}${grouped}${rest ? `.${rest}` : ''}`
}

export const money = (value) => `₹${number(value, Number.isInteger(Number(value)) ? 0 : 2)}`

export const cleanMobile = (value) => {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1)
  return digits
}
