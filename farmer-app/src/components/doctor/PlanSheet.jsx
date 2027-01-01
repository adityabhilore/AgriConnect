import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../../lib/api'
import { addDays, hoursText, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { colors } from '../../lib/theme'
import { Button, Note, T } from '../ui'
import { DateField, dayText, Label, Sheet, TimeFields } from './Fields'
import { say } from './Notice'

const cut = (time) => time?.slice(0, 5) ?? ''

/** Sets the next visit of one or more farmers: one date for all, and for each a time if wanted. `farmers` are { id, name, from, to }. */
export default function PlanSheet({ farmers, date: first, onClose, onDone }) {
  const { w } = useLang()
  const client = useQueryClient()
  const one = farmers.length === 1
  const [date, setDate] = useState(first && first >= today() ? first : addDays(today(), 1))
  const [times, setTimes] = useState(() => Object.fromEntries(farmers.map((f) => [f.id, one ? { from: cut(f.from), to: cut(f.to) } : { from: '', to: '' }])))
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    const wrong = farmers.find((f) => times[f.id].to && times[f.id].to <= times[f.id].from)
    if (wrong) return setProblem(`${wrong.name}: the end time must be after the start`)
    setBusy(true)
    setProblem(null)
    try {
      await api.post('/schedule', {
        date,
        farmerIds: farmers.map((f) => f.id),
        times: farmers.filter((f) => times[f.id].from).map((f) => ({ farmerId: f.id, from: times[f.id].from, to: times[f.id].to || null })),
      })
      client.invalidateQueries({ queryKey: ['doctor'] }, { cancelRefetch: false })
      const at = one ? hoursText(times[farmers[0].id].from, times[farmers[0].id].to) : ''
      say(`Next visit to ${one ? farmers[0].name : `${farmers.length} farmers`}: ${[dayText(date, w), at].filter(Boolean).join(', ')}`)
      onDone?.()
      onClose()
    } catch (e) {
      setProblem(e.status === 0 ? w.noConnection : e.message || w.failed)
      setBusy(false)
    }
  }
  return (
    <Sheet
      title={one ? farmers[0].name : `${farmers.length} farmers`}
      onClose={onClose}
      foot={
        <>
          <Note>{problem}</Note>
          <Button onPress={save} busy={busy}>
            Save the next visit
          </Button>
        </>
      }
    >
      <DateField label="Next visit" value={date} onChange={setDate} min={today()} max={addDays(today(), 365)} />
      {one ? (
        <TimeFields {...times[farmers[0].id]} onChange={(time) => setTimes({ [farmers[0].id]: time })} />
      ) : (
        <>
          <Label optional>Time for each farmer</Label>
          {farmers.map((f) => (
            <TimeFields key={f.id} name={f.name} {...times[f.id]} onChange={(time) => setTimes((old) => ({ ...old, [f.id]: time }))} />
          ))}
        </>
      )}
      <T size={16} color={colors.soft}>
        {one ? 'The farmer gets a message in the app.' : 'Each farmer gets a message in the app.'}
      </T>
    </Sheet>
  )
}
