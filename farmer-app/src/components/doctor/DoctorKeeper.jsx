import { focusManager, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import { useAuth } from '../../lib/auth'
import { askField, askSchedule } from '../../lib/doctorQueries'
import { net, useOnline } from '../../lib/net'
import { sendVisits, waitingFor } from '../../lib/useOutbox'
import { say } from './Notice'

const AGAIN = 15_000

/** Works in the background while the consultant is logged in: fetches what is needed on the farm, and sends the visits that were saved without internet. */
export default function DoctorKeeper() {
  const client = useQueryClient()
  const online = useOnline()
  const me = useAuth().doctor?.id
  const was = useRef(true)
  useEffect(() => {
    if (!me) return
    const send = async () => {
      if (!waitingFor(me).length) return
      const sent = await sendVisits(client, me)
      if (sent) say(sent === 1 ? 'The visit that was waiting is sent' : `${sent} visits that were waiting are sent`)
    }
    askSchedule(client) // tells whether there is internet, also when what was kept is still new
    send()
    const timer = setInterval(() => {
      if (Platform.OS !== 'web' && AppState.currentState !== 'active') return
      if (net.online()) send()
      else askSchedule(client).then(() => net.online() && send())
    }, AGAIN)
    const listener =
      Platform.OS !== 'web' &&
      AppState.addEventListener('change', (state) => {
        focusManager.setFocused(state === 'active')
        if (state === 'active') send()
      })
    return () => {
      clearInterval(timer)
      if (listener) listener.remove()
    }
  }, [client, me])
  useEffect(() => {
    if (online && !was.current) client.invalidateQueries({ queryKey: ['doctor'] }, { cancelRefetch: false })
    was.current = online
    if (online) askField(client)
  }, [client, online])
  return null
}
