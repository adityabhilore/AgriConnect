import { useQueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { api } from './api'
import { files } from './files'
import { today } from './format'
import { marked, tryLater, withMark } from './marks'

const FILE = 'marks' // stays after a logout, so nothing the farmer marked gets lost
const listeners = new Set()
let marks = []
let sending = false
let last = null // the one just marked in a list, as long as it can be taken back there

const show = (next) => {
  marks = next
  listeners.forEach((tell) => tell())
}
const change = (next) => {
  show(next)
  files.write(FILE, next).catch(() => {})
}
const subscribe = (tell) => {
  listeners.add(tell)
  return () => listeners.delete(tell)
}

export const useMarks = () => useSyncExternalStore(subscribe, () => marks, () => marks)
const showLast = (spray) => {
  last = spray
  listeners.forEach((tell) => tell())
}
export const useLast = () => useSyncExternalStore(subscribe, () => last, () => last)
export const forgetLast = () => last && showLast(null)
export const anyWaiting = () => marks.length > 0
/** A damaged file must not stop the later taps from being sent. */
export const loadMarks = async () => {
  const kept = await files.read(FILE).catch(() => null)
  show(Array.isArray(kept) ? kept.filter((m) => m?.id) : [])
}

/** Sends the taps in their order. What cannot be sent now stays for the next time. */
export async function sendMarks(client) {
  if (sending) return
  sending = true
  let sent = false
  try {
    for (;;) {
      const farmer = client.getQueryData(['profile'])?.id
      const mark = marks.find((m) => !m.who || m.who === farmer)
      if (!mark) break
      try {
        const answer = await api.put(`/me/sprays/${mark.id}/done`, { done: mark.done, on: mark.on })
        client.setQueryData(['sprays'], (all) => all?.map((s) => (s.id === answer.id ? answer : s)))
      } catch (e) {
        if (tryLater(e)) {
          change(marks.map((m) => ({ ...m, waiting: true })))
          break
        }
      }
      sent = true
      change(marks.filter((m) => m !== mark))
    }
  } finally {
    sending = false
  }
  if (sent) for (const key of ['sprays', 'visit', 'visits']) client.invalidateQueries({ queryKey: [key] })
}

/** Marks a spray as given or not. It shows at once, with or without internet. `quick` is for lists: it can be undone for a moment. */
export function useMark() {
  const client = useQueryClient()
  return (spray, done, quick) => {
    change(withMark(marks, { id: spray.id, done, on: today(), who: client.getQueryData(['profile'])?.id }))
    if (quick) showLast(spray)
    sendMarks(client)
  }
}

/** For a query with sprays in its answer */
export const withMarks = (all) => (sprays) => (all.length ? marked(sprays, all) : sprays)
