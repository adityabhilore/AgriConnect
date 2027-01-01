import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { today } from './format'
import { allVisits, useVisits } from './queries'
import { unreadIds } from './messages'
import { unseen, withSeen } from './seen'
import { storage } from './storage'
import { useMessages, useRead } from './useMessages'

const KEY = 'agriconnect.seen'
const seen = {
  queryKey: ['seen'],
  queryFn: async () => ((await storage.get(KEY).catch(() => null)) ?? '').split(',').filter(Boolean).map(Number),
  staleTime: Infinity,
}

/** The visits with advice the farmer has not opened yet. Kept on this phone only. */
export function useNewVisits() {
  const visits = useVisits().data
  const opened = useQuery(seen).data
  return visits && opened ? unseen(allVisits(visits), opened, today()) : []
}

/** Remembers that this visit was opened. The messages about it are read then too. */
export function useOpened(id) {
  const client = useQueryClient()
  const messages = useMessages().data
  const read = useRead()
  useEffect(() => {
    if (id !== undefined && messages) read(unreadIds(messages, id))
  }, [id, messages, read])
  useEffect(() => {
    if (id === undefined) return
    client.ensureQueryData(seen).then((before) => {
      const next = withSeen(client.getQueryData(seen.queryKey) ?? before, id)
      if (next === before) return
      client.setQueryData(seen.queryKey, next)
      storage.set(KEY, next.join(',')).catch(() => {}) // only means the card comes again
    })
  }, [client, id])
}
