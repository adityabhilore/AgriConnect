const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  trailingZeroDisplay: 'stripIfInteger', // ₹7,000 but ₹7,000.50
})
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 })
const DAY = 24 * 60 * 60 * 1000

export const money = (value) => rupees.format(value)
export const num = (value) => number.format(value)
export const acres = (value) => `${num(value)} ${Number(value) === 1 ? 'acre' : 'acres'}`
export const plural = (count, one, many = `${one}s`) => `${num(count)} ${count === 1 ? one : many}`

/** Dates travel as YYYY-MM-DD; "today" is today in India, same as on the server. */
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

export const hourInIndia = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' }).format(new Date()))

export const addDays = (date, days) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10)

export const daysBetween = (from, to) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY)

export function day(date) {
  if (!date) return ''
  const thisYear = date.slice(0, 4) === today().slice(0, 4)
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: thisYear ? undefined : 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))
}

/** "Fri, 1 Jan 2027" */
export const weekday = (date) =>
  `${new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))}, ${day(date)}`

/** "11 to 11:30 am", "11:30 am to 12:15 pm", or "11 am" without an end. Times travel as "11:00:00"; empty when there is none. */
export function timeText(from, to) {
  if (!from) return ''
  const parts = (time) => {
    const [h, m] = time.split(':').map(Number)
    return [`${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}`, h < 12 ? 'am' : 'pm']
  }
  const [start, half] = parts(from)
  if (!to) return `${start} ${half}`
  const [end, endHalf] = parts(to)
  return `${start}${half === endHalf ? '' : ` ${half}`} to ${end} ${endHalf}`
}

/** The planned time in the shape of the time fields */
export const visitTime = (from) => ({ from: from?.nextVisitFrom?.slice(0, 5) ?? '', to: from?.nextVisitTo?.slice(0, 5) ?? '' })

/** "3 days late", "today", "in 5 days" */
export function dueText(date) {
  const days = daysBetween(today(), date)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return days < 0 ? `${plural(-days, 'day')} late` : `in ${days} days`
}

export function agoText(date) {
  const days = daysBetween(date, today())
  if (days === 0) return 'today'
  return days === 1 ? 'yesterday' : `${days} days ago`
}

/** Accepts what people paste or say: "+91 98765 43210", "098765-43210". */
export const cleanMobile = (value) => {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1)
  return digits
}
