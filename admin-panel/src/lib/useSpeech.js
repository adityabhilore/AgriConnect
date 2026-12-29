import { useCallback, useEffect, useRef, useState } from 'react'

const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition

const messages = {
  'not-allowed': 'Allow the microphone for this site in your browser, then try again.',
  'service-not-allowed': 'Allow the microphone for this site in your browser, then try again.',
  'no-speech': 'Nothing was heard. Tap the microphone and speak the product name.',
  'audio-capture': 'No microphone was found on this device.',
  network: 'Voice needs an internet connection. You can type the name instead.',
}

/** Turns one spoken phrase into text using the browser (Chrome and Edge support it). */
export function useSpeech(onText, lang = 'en-IN') {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState(null)
  const current = useRef(null)
  const onTextRef = useRef(onText)
  useEffect(() => {
    onTextRef.current = onText
  })

  const stop = useCallback(() => current.current?.abort(), [])
  useEffect(() => stop, [stop])

  const start = () => {
    setError(null)
    const recognition = new Recognition()
    recognition.lang = lang
    recognition.interimResults = false
    recognition.onresult = (event) => onTextRef.current(event.results[0][0].transcript.trim())
    recognition.onerror = (event) => {
      if (event.error !== 'aborted') {
        setError(messages[event.error] ?? 'Voice did not work. You can type the name instead.')
      }
    }
    recognition.onend = () => {
      current.current = null
      setListening(false)
    }
    current.current = recognition
    setListening(true)
    recognition.start()
  }

  return { supported: Boolean(Recognition), listening, error, toggle: () => (listening ? stop() : start()) }
}
