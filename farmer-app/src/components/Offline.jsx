import { focusManager, useQueryClient } from '@tanstack/react-query'
import { CloudOff } from 'lucide-react-native'
import { useEffect, useRef } from 'react'
import { AppState, Platform, View } from 'react-native'
import { day, indiaTime, today } from '../lib/format'
import { useLang } from '../lib/lang'
import { net, useOnline } from '../lib/net'
import { askAll, askSprays } from '../lib/queries'
import { colors } from '../lib/theme'
import { anyWaiting, loadMarks, sendMarks } from '../lib/useMarks'
import { useKeepReminders } from '../lib/useReminders'
import { T } from './Text'

const AGAIN = 15_000

/** Works in the background while a farmer is logged in: fetches what may be needed in the field, sends what is waiting, and sets the reminders. */
export function Keeper() {
  const client = useQueryClient()
  const online = useOnline()
  const was = useRef(true)
  useKeepReminders()
  useEffect(() => {
    askSprays(client) // tells whether there is internet, also when what was kept is still new
    loadMarks().then(() => sendMarks(client))
    if (Platform.OS === 'web') return
    const listener = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active') // brings old answers up to date when the app is opened again
      if (state === 'active') sendMarks(client)
    })
    return () => listener.remove()
  }, [client])
  useEffect(() => {
    if (online) askAll(client)
    if (online && !was.current) sendMarks(client).then(() => client.invalidateQueries())
    was.current = online
    const timer = setInterval(async () => {
      if (Platform.OS !== 'web' && AppState.currentState !== 'active') return
      if (!net.online()) askSprays(client)
      else if (anyWaiting()) sendMarks(client)
    }, AGAIN)
    return () => clearInterval(timer)
  }, [client, online])
  return null
}

/** Says that there is no internet, and from when the shown information is */
export function OfflineLine() {
  const { w, lang } = useLang()
  const client = useQueryClient()
  const online = useOnline()
  const at = (client.getQueryState(['sprays']) ?? client.getQueryState(['doctor', 'schedule']))?.dataUpdatedAt
  if (online || !at) return null
  const [date, time] = indiaTime(at).split('T')
  const [hour, minute] = time.split(':')
  const when = [date !== today() && day(date, lang), w.time(Number(hour), minute)].filter(Boolean).join(', ')
  return (
    <View accessibilityLiveRegion="polite" style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 38, borderRadius: 14, borderTopRightRadius: 4, paddingHorizontal: 13, paddingVertical: 5, backgroundColor: colors.sun }}>
      <CloudOff size={20} color={colors.ink} strokeWidth={2.2} />
      <T size={16} weight="medium" style={{ flexShrink: 1, lineHeight: 22 }}>
        {w.offline(when)}
      </T>
    </View>
  )
}
