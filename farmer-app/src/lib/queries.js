import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api } from './api'

export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: () => api.get('/me/profile') })
export const useAccount = () => useQuery({ queryKey: ['account'], queryFn: () => api.get('/me/account') })
export const useVisit = (id) => useQuery({ queryKey: ['visit', id], queryFn: () => api.get(`/me/visits/${id}`) })
export const useFeedback = () => useQuery({ queryKey: ['feedback'], queryFn: () => api.get('/me/feedback') })

/** Every spray of the farm, past and planned, oldest first */
export const useSprays = () => useQuery({ queryKey: ['sprays'], queryFn: () => api.get('/me/sprays') })

/** Newest first, ten at a time */
export const useVisits = () =>
  useInfiniteQuery({
    queryKey: ['visits'],
    queryFn: ({ pageParam }) => api.get(`/me/visits?size=10&page=${pageParam}`),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
  })

export const allVisits = (data) => data.pages.flatMap((page) => page.items)

/** Asked again every ten minutes, so the temperature stays right. Without an answer the app only leaves the weather out. */
export const useWeather = () => useQuery({ queryKey: ['weather'], queryFn: () => api.get('/me/weather'), staleTime: 10 * 60_000, refetchInterval: 10 * 60_000, retry: false })
