import { File, Paths } from 'expo-file-system'
import { Platform } from 'react-native'

const file = (name) => new File(Paths.document, `${name}.json`)

/** Larger things kept on the phone as JSON, in the folder only this app can read. The web preview uses the browser's storage. */
export const files =
  Platform.OS === 'web'
    ? {
        read: async (name) => JSON.parse(window.localStorage.getItem(`agriconnect.${name}`)),
        write: async (name, value) => window.localStorage.setItem(`agriconnect.${name}`, JSON.stringify(value)),
        remove: async (name) => window.localStorage.removeItem(`agriconnect.${name}`),
      }
    : {
        read: async (name) => (file(name).exists ? JSON.parse(await file(name).text()) : null),
        write: async (name, value) => file(name).write(JSON.stringify(value)),
        remove: async (name) => file(name).exists && file(name).delete(),
      }
