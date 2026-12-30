import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useToast } from '../components/ui'
import { api } from './api'
import { productTypes } from './labels'

/** Reads from the API; the path and its filters identify the cached result. */
export const useApi = (path, params, options) =>
  useQuery({
    queryKey: [path, params ?? {}],
    queryFn: () => api.get(path, params),
    ...options,
  })

/** Keeps showing the old page while the next one loads. */
export const usePage = (path, params) => useApi(path, params, { placeholderData: keepPreviousData })

export const useVillages = () => useApi('/villages')
export const useCrops = () => useApi('/crops')
export const useProducts = () => useApi('/products')

/** Call after a change: refreshes what is on screen and shows a confirmation. */
export function useSaved() {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useCallback(
    (message) => {
      // A list that was still loading was read before this change, so it is asked again
      queryClient.cancelQueries().then(() => queryClient.invalidateQueries())
      toast(message)
    },
    [queryClient, toast],
  )
}

/** The usual categories first, then the ones the consultant typed. */
export const categoryOptions = (products) => {
  const own = [...new Set(products.map((p) => p.type))].filter((type) => !productTypes[type]).sort()
  return [...Object.entries(productTypes), ...own.map((type) => [type, type])]
}

export const villageOptions = (villages) =>
  villages.map((v) => [v.id, v.taluka ? `${v.name} (${v.taluka})` : v.name])
