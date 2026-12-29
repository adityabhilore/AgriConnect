import { today } from './format'
import { useLang } from './lang'
import { useWeather } from './queries'
import { bestTime, FIRST, mainReason, sprayHours } from './weather'

/** The hour in India now, 0 to 23 */
const hourNow = () => new Date(Date.now() + 5.5 * 36e5).getUTCHours()

/**
 * Which hours of a day are good for spraying, in words and by the hour.
 * Null when there is no weather for it, because the rest of the app does not need it.
 */
export function useSprayTime(date) {
  const { w } = useLang()
  const weather = useWeather()
  const hours = weather.data ? sprayHours(weather.data.hours, date) : []
  const from = date === today() ? Math.max(hourNow(), FIRST) : FIRST
  const left = hours.filter((h) => h.at >= from)
  if (!left.length) return null
  const best = bestTime(hours, from)
  const why = mainReason(left)
  const most = (key) => Math.max(...left.map((h) => h[key]))
  return {
    hours,
    from,
    good: Boolean(best),
    place: weather.data.place,
    text: best ? w.goodFrom(w.clock(best.from), w.clock(best.to)) : hours.some((h) => h.level === 'good') ? w.noGoodLeft : w.noGoodHour,
    why: why && (best ? w.otherHours : w.reason)(w.weatherWhy[why]),
    temperature: most('temperature'),
    wind: most('wind'),
    rainChance: most('rainChance'),
  }
}
