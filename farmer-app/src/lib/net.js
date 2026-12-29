import { useSyncExternalStore } from 'react'

/** Whether the last request reached the server. There is no other way to be sure: a phone can have a signal and no internet. */
const listeners = new Set()
let online = true
export const net = {
  online: () => online,
  set: (value) => {
    if (value === online) return
    online = value
    listeners.forEach((tell) => tell())
  },
  subscribe: (tell) => {
    listeners.add(tell)
    return () => listeners.delete(tell)
  },
}
export const useOnline = () => useSyncExternalStore(net.subscribe, net.online, net.online)
