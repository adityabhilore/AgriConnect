import { useLang } from '../lib/lang'
import { languages } from '../lib/words'
import { Switch } from './ui'

export default function LanguagePicker() {
  const { w, lang, setLang } = useLang()
  return <Switch label={w.language} value={lang} onChange={setLang} options={Object.entries(languages)} />
}
