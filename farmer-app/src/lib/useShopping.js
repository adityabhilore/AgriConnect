import { useQuery, useQueryClient } from '@tanstack/react-query'
import { today } from './format'
import { useSprays } from './queries'
import { shopping, tick } from './shopping'
import { storage } from './storage'

const KEY = 'agriconnect.bought'

/** What to buy for the coming days, and `mark` to tick an item. The ticks are kept on this phone only. */
export function useShopping(days) {
  const client = useQueryClient()
  const sprays = useSprays()
  const ticks = useQuery({
    queryKey: ['bought'],
    queryFn: async () => ((await storage.get(KEY).catch(() => null)) ?? '').split(',').filter(Boolean),
    staleTime: Infinity,
    networkMode: 'always',
  })
  if (!sprays.data || !ticks.data) return { sprays }
  return {
    sprays,
    ...shopping(sprays.data, ticks.data, today(), days),
    mark: (item, on) => {
      const next = tick(ticks.data, item, on, sprays.data, today())
      client.setQueryData(['bought'], next)
      storage.set(KEY, next.join(',')).catch(() => {}) // only means it is not remembered
    },
  }
}
