import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useLang } from './lang'
import { notify } from './notify'
import { useSprays } from './queries'
import { remindersFor } from './reminders'
import { storage } from './storage'

const KEY = 'agriconnect.remind' // 'on' or 'off', empty until the farmer was asked
const choose = (value) => storage.set(KEY, value).catch(() => {})

/** Whether the farmer wants reminders and the phone allows them. Looked up again when the farmer comes back from the phone settings. */
const useSetting = () =>
  useQuery({
    queryKey: ['reminders'],
    queryFn: async () => {
      const chosen = await storage.get(KEY).catch(() => null)
      const allowed = await notify.allowed().catch(() => false)
      return { on: chosen !== 'off' && allowed, ask: !chosen && !allowed }
    },
    staleTime: 0,
    retry: false,
  }).data

let planned
let work = Promise.resolve()
/** One after the other, and only when something is different */
function plan(list, name) {
  const text = JSON.stringify(list)
  if (text === planned) return
  planned = text
  work = work
    .then(() => notify.plan(list, name))
    .catch(() => {
      planned = undefined
    })
}
export const stopReminders = () => plan([])

/** Keeps the reminders of the phone the same as the sprays still to be given. Asks once for permission, when there is something to remind of. */
export function useKeepReminders() {
  const { w, lang } = useLang()
  const client = useQueryClient()
  const sprays = useSprays().data
  const setting = useSetting()
  const { on, ask } = setting ?? {}
  useEffect(() => {
    if (!sprays || on === undefined) return
    const list = remindersFor(sprays, Date.now(), lang)
    plan(on ? list : [], w.reminders)
    if (!ask || !list.length) return
    choose('on')
      .then(() => notify.ask(w.reminders))
      .catch(() => {})
      .then(() => client.invalidateQueries({ queryKey: ['reminders'] }))
  }, [sprays, on, ask, lang, w, client])
}

/** For the switch in My farm. `turn` answers false when the phone does not allow reminders. */
export function useReminders() {
  const { w } = useLang()
  const client = useQueryClient()
  const setting = useSetting()
  return {
    on: Boolean(setting?.on),
    turn: async (on) => {
      await choose(on ? 'on' : 'off')
      const allowed = !on || (await notify.ask(w.reminders).catch(() => false))
      await client.invalidateQueries({ queryKey: ['reminders'] })
      if (on && allowed) notify.show({ title: w.remindersOn, body: w.remindersWhen }).catch(() => {}) // so the farmer sees that it works
      return allowed
    },
  }
}
