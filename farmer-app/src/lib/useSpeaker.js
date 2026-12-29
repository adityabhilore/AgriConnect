import * as Speech from 'expo-speech'
import { useCallback, useEffect, useRef, useState } from 'react'
import { pickVoice } from './advice'

/**
 * Reads passages aloud, one after the other, with the phone's own voice.
 * status: 'silent', 'speaking' or 'noVoice'. `item` is the id of the product being read now, or null.
 */
export function useSpeaker(lang) {
  const [state, setState] = useState({ status: 'silent', item: null })
  const round = useRef(0) // late events of an earlier reading must not touch the current one

  const stop = useCallback(() => {
    round.current++
    Speech.stop()
    setState({ status: 'silent', item: null })
  }, [])
  // Also stops when the language changes or the screen closes
  useEffect(() => () => void Speech.stop(), [lang])

  const speak = async (passages) => {
    const mine = ++round.current
    const voices = await Speech.getAvailableVoicesAsync().catch(() => [])
    if (mine !== round.current) return
    const voice = pickVoice(voices, lang)
    // Some phones report no voices at all but can still speak, so only a list without a match is a no
    if (voices.length > 0 && !voice) return setState({ status: 'noVoice', item: null })
    const change = (next) => () => mine === round.current && setState(next)
    const silent = change({ status: 'silent', item: null })
    setState({ status: 'speaking', item: null })
    passages.forEach(({ text, item }, i) =>
      Speech.speak(text, {
        language: voice?.language ?? `${lang}-IN`,
        voice: voice?.identifier,
        rate: 0.9,
        onStart: change({ status: 'speaking', item }),
        onDone: i === passages.length - 1 ? silent : undefined,
        onStopped: silent,
        onError: silent,
      }),
    )
  }
  return { ...state, speak, stop }
}
