import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { CloudOff, PencilLine, TriangleAlert } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { useAuth } from '../../lib/auth'
import { day } from '../../lib/format'
import { colors } from '../../lib/theme'
import { useDrafts } from '../../lib/useDrafts'
import { sendVisits, useOutbox } from '../../lib/useOutbox'
import { Button, Item, List, Part } from '../ui'
import { say } from './Notice'

const openForm = ({ key, farmerId, visitId }) => `/doctor/record/${farmerId}?${visitId ? `visit=${visitId}&` : ''}from=${encodeURIComponent(key)}`

/** Visits that are not with the server yet: refused, waiting for internet, or not finished. Each opens the form again. */
export default function Unsent({ farmerId }) {
  const me = useAuth().doctor?.id
  const client = useQueryClient()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const mine = (v) => !farmerId || v.farmerId === farmerId
  const outbox = useOutbox(me).filter(mine)
  const drafts = useDrafts(me).filter((d) => mine(d) && !outbox.some((v) => v.key === d.key))
  const lines = [
    ...outbox.filter((v) => v.problem).map((v) => ({ ...v, icon: TriangleAlert, color: colors.redPale, detail: `Not saved: ${v.problem}`, tone: 'bad' })),
    ...outbox.filter((v) => !v.problem).map((v) => ({ ...v, icon: CloudOff, color: colors.sunPale, detail: `Visit of ${day(v.body.visitDate)}, waiting for internet` })),
    ...drafts.map((d) => ({ ...d, icon: PencilLine, color: colors.mint, detail: `Visit of ${day(d.form.visitDate)}, not finished` })),
  ]
  if (!lines.length) return null
  const waiting = outbox.some((v) => !v.problem)
  const send = async () => {
    setBusy(true)
    const sent = await sendVisits(client, me)
    setBusy(false)
    say(sent ? 'Sent' : 'Still no internet. The visits are safe on this phone.', !sent)
  }
  return (
    <Part title={outbox.length ? 'Not sent yet' : 'Go on with'}>
      <List>
        {lines.map((v, i) => (
          <Item key={v.key} first={i === 0} icon={v.icon} color={v.color} title={v.farmerName} detail={v.detail} tone={v.tone} onPress={() => router.push(openForm(v))} />
        ))}
        {waiting && (
          <View style={{ paddingVertical: 12 }}>
            <Button quiet busy={busy} onPress={send}>
              Send now
            </Button>
          </View>
        )}
      </List>
    </Part>
  )
}
