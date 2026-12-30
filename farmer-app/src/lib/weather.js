export const FIRST = 6
export const LAST = 18 // the hour from 6 to 7 in the evening

/** Temperature of a wet leaf (Stull 2011), from the air temperature and humidity */
const wetBulb = (t, rh) =>
  t * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) + Math.atan(t + rh) - Math.atan(rh - 1.676331) + 0.00391838 * rh ** 1.5 * Math.atan(0.023101 * rh) - 4.686035

/** How fast drops dry up: under 2 is very slow, over 10 too fast (Delta T, as used by GRDC in Australia) */
export const drying = ({ temperature, humidity }) => temperature - wetBulb(temperature, humidity)

/**
 * Is this a good hour to spray? `later` are the hours after it, because rain soon after washes the spray off.
 * Gives { level: good | care | bad, why: rain | wind | dry | wet }.
 */
export function rate(hour, later = []) {
  const wet = [hour, ...later.slice(0, 3)]
  const dry = drying(hour)
  if (wet.some((h) => h.rainChance >= 60 || h.rain >= 0.3)) return { level: 'bad', why: 'rain' }
  if (hour.wind > 15) return { level: 'bad', why: 'wind' }
  if (dry > 10) return { level: 'bad', why: 'dry' }
  if (wet.some((h) => h.rainChance >= 30)) return { level: 'care', why: 'rain' }
  if (hour.wind > 12) return { level: 'care', why: 'wind' }
  if (dry > 8) return { level: 'care', why: 'dry' }
  if (dry < 2) return { level: 'care', why: 'wet' }
  return { level: 'good' }
}

/** The working hours of one day, each with its rating */
export function sprayHours(hours, date) {
  const start = hours.findIndex((h) => h.time.startsWith(date))
  if (start < 0) return []
  return hours
    .map((h, i) => ({ ...h, at: Number(h.time.slice(11, 13)), ...rate(h, hours.slice(i + 1, i + 4)) }))
    .filter((h) => h.time.startsWith(date) && h.at >= FIRST && h.at <= LAST)
}

/** The longest run of good hours from `from` on: { from, to } where `to` is when it ends, or null */
export function bestTime(day, from = FIRST) {
  let best = null
  let run = null
  for (const h of day) {
    if (h.level !== 'good' || h.at < from) {
      run = null
      continue
    }
    run = run ? { from: run.from, to: h.at + 1 } : { from: h.at, to: h.at + 1 }
    if (!best || run.to - run.from > best.to - best.from) best = run
  }
  return best
}

/** The day from `from` on in few parts, each good, doubtful or bad for spraying: { level, from, to, why, wind, rainChance } */
export function dayParts(day, from = FIRST) {
  const runs = []
  for (const h of day.filter((h) => h.at >= from)) {
    const run = runs.at(-1)
    if (run?.[0].level === h.level) run.push(h)
    else runs.push([h])
  }
  const most = (run, key) => Math.max(...run.map((h) => h[key]))
  return runs.map((run) => ({ level: run[0].level, from: run[0].at, to: run.at(-1).at + 1, why: mainReason(run), wind: most(run, 'wind'), rainChance: most(run, 'rainChance') }))
}

/** Why most of the other hours are not good */
export function mainReason(day) {
  const count = {}
  for (const { why } of day) if (why) count[why] = (count[why] ?? 0) + 1
  return Object.keys(count).sort((a, b) => count[b] - count[a])[0]
}

const minutes = (time) => Date.parse(`${time}:00Z`) / 60_000

/**
 * The weather at this moment: what was measured in the last hour, else worked out from the forecast of the hours
 * before and after. Null when there is neither, because a wrong temperature is worse than none.
 */
export function weatherNow(forecast, clock) {
  const { now, hours } = forecast
  if (now && Math.abs(minutes(clock) - minutes(now.time)) <= 60) return now
  const next = hours.findIndex((h) => h.time > clock)
  if (next < 1) return null
  const [before, after] = [hours[next - 1], hours[next]]
  const part = (minutes(clock) - minutes(before.time)) / (minutes(after.time) - minutes(before.time))
  const between = (key) => before[key] + (after[key] - before[key]) * part
  const { gust, direction, rain, sky } = before
  return { time: clock, temperature: between('temperature'), humidity: between('humidity'), wind: between('wind'), gust, direction, rain, sky }
}

/** One of eight directions for degrees: 0 is north, 1 north-east, 2 east ... 7 north-west */
export const compass = (degrees) => Math.round((((degrees % 360) + 360) % 360) / 45) % 8

/** Every hour of a day from `from` on, by night too: the hours with { at } */
export const hoursOf = (hours, date, from = 0) => hours.filter((h) => h.time.startsWith(date)).map((h) => ({ ...h, at: Number(h.time.slice(11, 13)) })).filter((h) => h.at >= from)

/** The strongest gust of these hours, or undefined when none is known */
export const strongestGust = (hours) => {
  const gusts = hours.map((h) => h.gust).filter((gust) => gust != null)
  return gusts.length ? Math.max(...gusts) : undefined
}

/** The sign for a weather code of the WMO */
export function skySign(code, hour) {
  const night = hour < 6 || hour >= 19
  if (code <= 1) return night ? 'moon' : 'sun'
  if (code === 2) return night ? 'cloudMoon' : 'cloudSun'
  if (code === 3) return 'cloud'
  if (code <= 48) return 'fog'
  return code >= 95 ? 'storm' : 'rain'
}
