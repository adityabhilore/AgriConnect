import { getLocales } from 'expo-localization'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { storage } from './storage'
import { words } from './words'

const KEY = 'agriconnect.language'
const LangContext = createContext(null)

/** { lang, w, setLang } where w holds every text in the chosen language */
export const useLang = () => useContext(LangContext)

const phoneLanguage = () => {
  const code = getLocales()[0]?.languageCode
  return words[code] ? code : 'en'
}

export function LangProvider({ children }) {
  const [lang, setLang] = useState(null)
  useEffect(() => {
    storage.get(KEY).then(
      (saved) => setLang(words[saved] ? saved : phoneLanguage()),
      () => setLang(phoneLanguage()),
    )
  }, [])
  const value = useMemo(
    () => ({
      lang,
      w: words[lang],
      setLang: (next) => {
        setLang(next)
        storage.set(KEY, next).catch(() => {}) // only means it is asked again next time
      },
    }),
    [lang],
  )
  return lang && <LangContext value={value}>{children}</LangContext>
}

const english = { lang: 'en', w: words.en, setLang: () => {} }
/** The screens of the consultant are in English, like the web panel, whatever language a farmer chose on this phone. */
export const English = ({ children }) => <LangContext value={english}>{children}</LangContext>

/** A message for the farmer, in their language, for any failed request. */
export function errorText(error, w) {
  if (error.status === 0) return w.noConnection
  if (error.status === 429) return w.tooManyTries
  return w.failed
}
