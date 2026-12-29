import { today } from './format'
import { useLang } from './lang'
import { useWeather } from './queries'
import { bestTime, dayParts, FIRST, mainReason, sprayHours } from './weather'

/** The hour in India now, 0 to 23 */
const hourNow = () => new Date(Date.now() + 5.5 * 36e5).getUTCHours()

/**
 * When to spray on a day, as one answer: `title` says what to do, `detail` until when or why not, `level` gives its colour.
 * `parts` is the whole day. Null when there is no weather for it, because the rest of the app does not need it.
 */
export function useSprayTime(date) {
  const { w } = useLang()
  const weather = useWeather()
  const hours = weather.data ? sprayHours(weather.data.hours, date) : []
  const now = date === today() && hourNow() >= FIRST ? hourNow() : undefined
  const parts = dayParts(hours, now)
  if (!parts.length) return null
  const best = bestTime(hours, now)
  const range = best && w.goodFrom(w.clock(best.from), w.clock(best.to))
  const answer = () => {
    if (now !== undefined && parts[0].level === 'good') return { level: 'good', title: w.goodNow, detail: w.goodUntil(w.clock(parts[0].to)) }
    if (best && now !== undefined) return { level: 'care', title: w.waitUntil(w.clock(best.from)), detail: w.goodTime(range) }
    if (best) return { level: 'good', title: range }
    const why = mainReason(hours.filter((h) => h.at >= (now ?? FIRST)))
    return { level: 'bad', title: hours.some((h) => h.level === 'good') ? w.noGoodLeft : w.noGoodHour, detail: w.reason(w.weatherWhy[why]) }
  }
  return { hours, now, parts, place: weather.data.place, ...answer() }
}
