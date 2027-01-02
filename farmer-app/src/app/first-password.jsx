import { LockKeyhole } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable } from 'react-native'
import Gate, { Enter, Field } from '../components/Gate'
import { Note, T } from '../components/ui'
import { useAuth } from '../lib/auth'
import { errorText, useLang } from '../lib/lang'
import { colors } from '../lib/theme'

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
    <Gate title={w.choosePassword} detail={w.choosePasswordWhy}>
        <Field icon={LockKeyhole} label={w.newPassword} hint={w.passwordRule} value={password} onChangeText={setPassword} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" />
        <Note>{message}</Note>
        <Enter onPress={save} busy={busy}>
          {w.savePassword}
        </Enter>
        <Pressable accessibilityRole="button" onPress={skipFirstPassword} style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
          <T size="lead" weight="bold" color={colors.white}>
            {w.later}
          </T>
        </Pressable>
    </Gate>
  )
}
