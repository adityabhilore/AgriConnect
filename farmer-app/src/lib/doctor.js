import { useQuery } from '@tanstack/react-query'
import { Linking } from 'react-native'
import { api } from './api'
import { storage } from './storage'

const KEY = 'agriconnect.doctor'

/** Name and number of the consultant. The number is kept on the phone, so it is there on the login page too. */
export const useDoctor = () =>
  useQuery({
    queryKey: ['doctor'],
    queryFn: async () => {
      const doctor = await api.get('/me/contact')
      await (doctor.mobile ? storage.set(KEY, JSON.stringify(doctor)) : storage.remove(KEY)).catch(() => {})
      return doctor
    },
    retry: false,
  })

/** The consultant as last seen on this phone, for when nobody is logged in */
export const useLastDoctor = () =>
  useQuery({
    queryKey: ['lastDoctor'],
    queryFn: async () => JSON.parse((await storage.get(KEY).catch(() => null)) ?? 'null'),
    staleTime: 0,
    networkMode: 'always',
  })

// The number stays readable on the screen, for a phone that cannot open the link
const open = (url) => Linking.openURL(url).catch(() => {})
export const call = (doctor) => open(`tel:+91${doctor.mobile}`)
export const whatsapp = (doctor, message) => open(`https://wa.me/91${doctor.mobile}?text=${encodeURIComponent(message)}`)
