import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as Location from 'expo-location'
import { useEffect } from 'react'
import { storage } from './storage'

const KEY = 'agriconnect.place' // 'on' or 'off', empty until the farmer was asked
const RECENT = 30 * 60_000
const WAIT = 12_000

/** To about 5 km. That is enough for a forecast, and where exactly the farmer is never leaves the phone. */
export const rounded = (degrees) => Math.round(degrees * 20) / 20

async function find() {
  const late = new Promise((_, reject) => setTimeout(() => reject(new Error('No position')), WAIT))
  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: RECENT, requiredAccuracy: 5000 }).catch(() => null)) ??
    (await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), late]))
  return { lat: rounded(position.coords.latitude), lon: rounded(position.coords.longitude) }
}

async function look() {
  const chosen = await storage.get(KEY).catch(() => null)
  if (chosen !== 'on') return { on: false, ask: !chosen }
  if (!(await Location.getForegroundPermissionsAsync()).granted) return { on: false }
  return { on: true, ...(await find().catch(() => ({ lost: true }))) }
}

const query = { queryKey: ['place'], queryFn: look, staleTime: 10 * 60_000, retry: false }

/** Where the phone is, when the farmer allows the app to know: { on, ask, lat, lon, lost } */
export const usePlace = () => useQuery(query)

/** For the switch on the weather page. With `askOnce` the farmer is asked the first time the page opens. */
export function useTurnPlace(askOnce) {
  const client = useQueryClient()
  const { data } = usePlace()
  const turn = async (on) => {
    await storage.set(KEY, on ? 'on' : 'off').catch(() => {})
    const allowed = !on || (await Location.requestForegroundPermissionsAsync().then((answer) => answer.granted, () => false))
    await client.invalidateQueries({ queryKey: ['place'] })
    return allowed
  }
  const ask = askOnce && data?.ask
  useEffect(() => {
    if (ask) turn(true)
  }, [ask]) // only when the answer to "was the farmer asked" changes
  return turn
}
