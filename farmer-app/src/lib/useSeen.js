import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { today } from './format'
import { allVisits, useVisits } from './queries'
import { unseen, withSeen } from './seen'
import { storage } from './storage'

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

/** Remembers that this visit was opened */
export function useOpened(id) {
  const client = useQueryClient()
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
