import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { api } from './api'
import { useMarks, withMarks } from './useMarks'

export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: () => api.get('/me/profile') })
const account = { queryKey: ['account'], queryFn: () => api.get('/me/account') }
const feedback = { queryKey: ['feedback'], queryFn: () => api.get('/me/feedback') }
const sprays = { queryKey: ['sprays'], queryFn: () => api.get('/me/sprays') }
/** Newest first, ten at a time */
const visits = {
  queryKey: ['visits'],
  queryFn: ({ pageParam }) => api.get(`/me/visits?size=10&page=${pageParam}`),
  initialPageParam: 0,
  getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
}

export const useAccount = () => useQuery(account)
export const useFeedback = () => useQuery(feedback)
export const useVisits = () => useInfiniteQuery(visits)
export const allVisits = (data) => data.pages.flatMap((page) => page.items)

/** The list of visits has all of each visit, so one opens at once, and without internet too. */
export function useVisit(id) {
  const client = useQueryClient()
  const marks = useMarks()
  const select = useMemo(() => (visit) => ({ ...visit, sprays: withMarks(marks)(visit.sprays) }), [marks])
  return useQuery({
    queryKey: ['visit', id],
    queryFn: () => api.get(`/me/visits/${id}`),
    initialData: () => {
      const list = client.getQueryData(['visits'])
      return list && allVisits(list).find((v) => String(v.id) === id)
    },
    initialDataUpdatedAt: () => client.getQueryState(['visits'])?.dataUpdatedAt,
    select,
  })
}

/** Every spray of the farm, past and planned, oldest first */
export function useSprays() {
  const marks = useMarks()
  return useQuery({ ...sprays, select: useMemo(() => withMarks(marks), [marks]) })
}

/** Asks for the pages the farmer has not opened yet, so they are there in the field. */
export function askAll(client) {
  const staleTime = 5 * 60_000
  client.prefetchInfiniteQuery({ ...visits, staleTime })
  for (const query of [account, feedback]) client.prefetchQuery({ ...query, staleTime })
}
/** One small question, to see whether the internet is back */
export const askSprays = (client) => client.fetchQuery({ ...sprays, retry: false, staleTime: 0 }).catch(() => {})

const OLD = 12 * 60 * 60_000
/**
 * Asked again every ten minutes, so the temperature stays right. Without an answer the app only leaves the weather out.
 * A forecast from the morning still helps in the field without internet, an older one could be wrong and is not shown.
 */
export function useWeather() {
  const weather = useQuery({ queryKey: ['weather'], queryFn: () => api.get('/me/weather'), staleTime: 10 * 60_000, refetchInterval: 10 * 60_000, retry: false })
  const { data, isError, dataUpdatedAt, refetch } = weather
  const old = data !== undefined && Date.now() - dataUpdatedAt > OLD
  return { data: old ? undefined : data, isError: isError && (old || data === undefined), refetch }
}
