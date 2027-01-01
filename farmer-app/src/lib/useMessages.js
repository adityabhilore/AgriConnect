import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { api } from './api'
import { storage } from './storage'

const KEY = 'agriconnect.popped'
const EVERY = 30_000

/** The newest messages. A backend that does not know them only leaves the bell empty. */
const messages = { queryKey: ['messages'], queryFn: () => api.get('/me/messages'), retry: false }
export const useMessages = () => useQuery(messages)
/** Asks again every half minute while the app is open. Only for the pop-up, which is always there. */
export const useWatchMessages = () => useQuery({ ...messages, refetchInterval: EVERY })

/** The id of the newest message that has popped up on this phone */
const popped = { queryKey: ['popped'], queryFn: async () => Number(await storage.get(KEY).catch(() => 0)) || 0, staleTime: Infinity }
export const usePopped = () => useQuery(popped).data
export const setPopped = (client, id) => {
  client.setQueryData(popped.queryKey, id)
  storage.set(KEY, String(id)).catch(() => {}) // only means it pops up once more
}
/** The next farmer on this phone may have older messages. */
export const forgetPopped = () => storage.remove(KEY).catch(() => {})

/** Marks messages as read, at once on the screen. Without internet they are new again the next time the server answers. */
export function useRead() {
  const client = useQueryClient()
  return useCallback(
    async (ids) => {
      if (!ids.length) return
      await client.cancelQueries({ queryKey: messages.queryKey }) // an answer on its way would still call them new
      client.setQueryData(messages.queryKey, (all) => all?.map((m) => (ids.includes(m.id) ? { ...m, read: true } : m)))
      await api.put('/me/messages/read', { ids }).catch(() => {})
    },
    [client],
  )
}
