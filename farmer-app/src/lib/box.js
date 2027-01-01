import { useSyncExternalStore } from 'react'
import { files } from './files'

const MOMENT = 400

/** A list that is kept on the phone and shown by the screens: every change is drawn at once and written down. */
export function box(file) {
  const listeners = new Set()
  let list = []
  let timer
  const show = (next) => {
    clearTimeout(timer)
    list = next
    listeners.forEach((tell) => tell())
  }
  const subscribe = (tell) => {
    listeners.add(tell)
    return () => listeners.delete(tell)
  }
  const get = () => list
  return {
    get,
    use: () => useSyncExternalStore(subscribe, get, get),
    set: (next) => {
      show(next)
      return files.write(file, next)
    },
    /** For typing: written down a moment after the last letter */
    setSoon: (next) => {
      show(next)
      timer = setTimeout(() => files.write(file, list).catch(() => {}), MOMENT)
    },
    /** A damaged file must not stop the app. */
    load: async () => {
      const kept = await files.read(file).catch(() => null)
      show(Array.isArray(kept) ? kept.filter((item) => item?.key) : [])
    },
  }
}
