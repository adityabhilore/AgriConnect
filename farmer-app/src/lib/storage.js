import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

/** Small values kept on the phone, encrypted by the system. The web preview uses the browser's storage. */
export const storage =
  Platform.OS === 'web'
    ? {
        get: async (key) => window.localStorage.getItem(key),
        set: async (key, value) => window.localStorage.setItem(key, value),
        remove: async (key) => window.localStorage.removeItem(key),
      }
    : {
        get: SecureStore.getItemAsync,
        set: SecureStore.setItemAsync,
        remove: SecureStore.deleteItemAsync,
      }
