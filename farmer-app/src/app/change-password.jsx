import { useState } from 'react'
import { Button, Card, Input, Note, Page } from '../components/ui'
import { useAuth } from '../lib/auth'
import { errorText, useLang } from '../lib/lang'

export default function ChangePassword() {
  const { changePassword } = useAuth()
  const { w } = useLang()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [message, setMessage] = useState(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setDone(false)
    if (next.length < 6) return setMessage(w.passwordRule)
    setBusy(true)
    setMessage(null)
    try {
      await changePassword(current, next)
      setDone(true)
      setCurrent('')
      setNext('')
    } catch (e) {
      setMessage(e.status === 400 ? w.wrongCurrent : errorText(e, w))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Page title={w.changePassword} back>
      <Card leaf style={{ gap: 18 }}>
        <Input label={w.currentPassword} value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
        <Input label={w.newPassword} hint={w.passwordRule} value={next} onChangeText={setNext} autoCapitalize="none" autoCorrect={false} />
        <Note>{message}</Note>
        {done && <Note tone="good">{w.passwordChanged}</Note>}
        <Button onPress={save} busy={busy}>
          {w.savePassword}
        </Button>
      </Card>
    </Page>
  )
}
