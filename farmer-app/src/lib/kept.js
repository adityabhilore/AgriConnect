import { dehydrate, hydrate } from '@tanstack/react-query'
import { files } from './files'

const FILE = 'farm'
const VERSION = 1 // raise it when the answers of the server change shape
const elsewhere = ['bought', 'lastDoctor', 'reminders'] // have their own place on the phone
let stop = () => {}

const answers = (client) =>
  dehydrate(client, { shouldDehydrateQuery: (q) => q.state.data !== undefined && !elsewhere.includes(q.queryKey[0]) }).queries.map((q) => ({
    ...q,
    // Good to show, also when asking again has failed, but at the next start the server is asked again
    state: { ...q.state, isInvalidated: true, status: 'success', error: null, fetchStatus: 'idle', fetchFailureCount: 0, fetchFailureReason: null },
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
