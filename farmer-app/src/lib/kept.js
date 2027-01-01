import { dehydrate, hydrate } from '@tanstack/react-query'
import { files } from './files'

const FILE = 'farm'
const VERSION = 1 // raise it when the answers of the server change shape
const elsewhere = ['bought', 'lastDoctor', 'reminders', 'place', 'seen', 'popped'] // have their own place on the phone
const HALF_DAY = 12 * 60 * 60_000
const MONTH = 30 * 24 * 60 * 60_000
const isWeather = (q) => q.queryKey[0] === 'weather'
const worthIt = (q) => q.state.data !== undefined && !elsewhere.includes(q.queryKey[0]) && Date.now() - q.state.dataUpdatedAt < (isWeather(q) ? HALF_DAY : MONTH)
let stop = () => {}

const answers = (client) =>
  dehydrate(client, { shouldDehydrateQuery: worthIt }).queries.map((q) => ({
    ...q,
    // Good to show, also when asking again has failed, but at the next start the server is asked again
    // What was measured is only true for an hour, and may not be kept longer (terms of WeatherAPI.com)
    state: { ...q.state, data: isWeather(q) ? { ...q.state.data, now: null } : q.state.data, isInvalidated: true, status: 'success', error: null, fetchStatus: 'idle', fetchFailureCount: 0, fetchFailureReason: null },
  }))

/** Puts back what the server answered before the app was closed. */
export async function restore(client) {
  const kept = await files.read(FILE).catch(() => null)
  if (kept?.version === VERSION) hydrate(client, { queries: kept.queries, mutations: [] })
  keep(client)
}

/** Writes down every new answer from now on. */
export function keep(client) {
  stop()
  let timer
  const leave = client.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'success' || timer) return
    timer = setTimeout(() => {
      timer = undefined
      files.write(FILE, { version: VERSION, queries: answers(client) }).catch(() => {}) // the app only opens without data next time
    }, 800)
  })
  stop = () => {
    leave()
    clearTimeout(timer)
  }
}

/** At logout nothing of the farm stays on the phone. */
export function forget() {
  stop()
  files.remove(FILE).catch(() => {})
}
