import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import { likelyNow } from './visitForm'

/* What the consultant asks the server. All keys start with 'doctor', so a saved visit brings all of it up to date. */

const MINUTES = 60_000
const PAGE = 100

/** All farmers at once, so that a village or a name is found at once, and without internet too */
async function everyFarmer() {
  const all = []
  for (let page = 0; ; page++) {
    const answer = await api.get(`/farmers?size=${PAGE}&page=${page}`)
    all.push(...answer.items)
    if (page + 1 >= answer.totalPages) return all
  }
}

const schedule = { queryKey: ['doctor', 'schedule'], queryFn: () => api.get('/schedule?days=1000') }
const farmers = { queryKey: ['doctor', 'farmers'], queryFn: everyFarmer, staleTime: 5 * MINUTES }
const products = { queryKey: ['doctor', 'products'], queryFn: () => api.get('/products'), staleTime: 5 * MINUTES }
const farmer = (id) => ({ queryKey: ['doctor', 'farmer', Number(id)], queryFn: () => api.get(`/farmers/${id}`) })
const sprays = (id) => ({ queryKey: ['doctor', 'sprays', Number(id)], queryFn: () => api.get(`/farmers/${id}/sprays`) })
/** The last twenty, newest first */
const visits = (id) => ({ queryKey: ['doctor', 'visits', Number(id)], queryFn: () => api.get(`/visits?farmerId=${id}&size=20`) })

export const useSchedule = () => useQuery(schedule)
export const useFarmers = () => useQuery(farmers)
export const useProducts = () => useQuery(products)
export const useFarmer = (id) => useQuery(farmer(id))
export const useFarmerSprays = (id) => useQuery(sprays(id))
export const useFarmerVisits = (id) => useQuery(visits(id))
export const useDoctorVisit = (id) => useQuery({ queryKey: ['doctor', 'visit', Number(id)], queryFn: () => api.get(`/visits/${id}`), enabled: Boolean(id) })

export const addProduct = async (client, product) => {
  const added = await api.post('/products', product)
  client.setQueryData(products.queryKey, (all) => all && [...all, added].sort((a, b) => a.name.localeCompare(b.name)))
  return added
}

/** One small question, to see whether the internet is back */
export const askSchedule = (client) => client.fetchQuery({ ...schedule, retry: false, staleTime: 0 }).catch(() => {})

/** Fetches what is needed on the farm before the consultant leaves: the lists, and all about the farmers who are due. */
export async function askField(client) {
  const due = await client.fetchQuery({ ...schedule, staleTime: MINUTES }).catch(() => null)
  await Promise.all([farmers, products].map((q) => client.prefetchQuery(q)))
  if (!due) return
  // One after the other, so that it does not hold up what is open on the screen
  for (const id of likelyNow(due)) for (const ask of [farmer, sprays, visits]) await client.prefetchQuery({ ...ask(id), staleTime: 30 * MINUTES })
}
