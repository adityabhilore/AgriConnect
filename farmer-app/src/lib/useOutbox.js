import { api } from './api'
import { box } from './box'
import { tryLater } from './marks'
import { isSameVisit } from './visitForm'

/*
 * Saved visits on their way to the server: { key, who, farmerId, farmerName, visitId, body, form, at, tries, problem }.
 * They stay on the phone until the server has them, also after the app was closed or the consultant was logged out.
 * `tries` are the versions that were sent, as JSON, `problem` is why the server did not accept the visit.
 */
const outbox = box('outbox')
let sending = null

export const loadOutbox = outbox.load
export const useOutbox = (who) => outbox.use().filter((v) => v.who === who)
export const waitingFor = (who) => outbox.get().filter((v) => v.who === who && !v.problem)
export const inOutbox = (key, who) => outbox.get().find((v) => v.key === key && v.who === who)

const put = (item) => outbox.set([...outbox.get().filter((v) => v.key !== item.key), item])
export const dropVisit = (key) => outbox.set(outbox.get().filter((v) => v.key !== key)).catch(() => {})

async function deliver({ visitId, body }, tries) {
  if (visitId) return api.put(`/visits/${visitId}`, body)
  if (tries.length) {
    // It may have arrived although no answer came. Then it must not be saved a second time.
    const there = await api.get(`/visits?farmerId=${body.farmerId}&from=${body.visitDate}&to=${body.visitDate}&size=100`)
    const arrived = there.items.find((v) => tries.some((sent) => isSameVisit(v, JSON.parse(sent))))
    if (arrived) return tries.every((sent) => sent === JSON.stringify(body)) ? arrived : api.put(`/visits/${arrived.id}`, body)
  }
  return api.post('/visits', body)
}

async function sendAll(client, who) {
  let sent = 0
  for (;;) {
    const [item] = waitingFor(who)
    if (!item) break
    const tries = item.tries ?? []
    const text = JSON.stringify(item.body)
    const trying = { ...item, tries: tries.includes(text) ? tries : [...tries, text] }
    try {
      await put(trying).catch(() => {}) // before it is sent, in case the app is closed in between
      await deliver(trying, tries)
      const now = inOutbox(item.key, who)
      if (now === trying) await dropVisit(item.key)
      else if (now) await put({ ...now, tries: trying.tries }).catch(() => {}) // a newer version was saved while this one was on its way
      sent++
    } catch (e) {
      if (tryLater(e)) break
      const fields = Object.values(e.fields ?? {})
      if (inOutbox(item.key, who) === trying) await put({ ...item, problem: [e.message, ...fields].filter(Boolean).join('. ') || 'The server did not accept it' }).catch(() => {})
    }
  }
  if (sent) client.invalidateQueries({ queryKey: ['doctor'] }, { cancelRefetch: false })
  return sent
}

/** Sends what is waiting, one after the other. Answers how many have arrived. */
export function sendVisits(client, who) {
  sending ??= sendAll(client, who).finally(() => {
    sending = null
  })
  return sending
}

/** Keeps a visit on the phone and sends it. Answers 'sent', 'waiting' (no internet), or 'refused' with the reason of the server. */
export async function saveVisit(client, item) {
  await put(item) // fails when the phone cannot store it, and then the form stays open
  await sendVisits(client, item.who)
  const left = inOutbox(item.key, item.who)
  if (!left) return { state: 'sent' }
  return left.problem ? { state: 'refused', problem: left.problem } : { state: 'waiting' }
}
