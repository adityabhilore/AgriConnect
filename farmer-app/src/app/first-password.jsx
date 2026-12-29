import { useState } from 'react'
import { Button, Card, Input, Note, Page, T } from '../components/ui'
import { useAuth } from '../lib/auth'
import { errorText, useLang } from '../lib/lang'

export default function FirstPassword() {
  const { chooseFirstPassword, skipFirstPassword } = useAuth()
  const { w } = useLang()
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (password.length < 6) return setMessage(w.passwordRule)
    setBusy(true)
    try {
      await chooseFirstPassword(password)
    } catch (e) {
      setMessage(errorText(e, w))
      setBusy(false)
    }
  }
  return (
    <Page title={w.choosePassword}>
      <Card leaf style={{ gap: 18 }}>
        <T>{w.choosePasswordWhy}</T>
        <Input label={w.newPassword} hint={w.passwordRule} value={password} onChangeText={setPassword} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" />
        <Note>{message}</Note>
        <Button onPress={save} busy={busy}>
          {w.savePassword}
        </Button>
        <Button quiet onPress={skipFirstPassword}>
          {w.later}
        </Button>
      </Card>
    </Page>
  )
}
