import { useState } from 'react'
import { KeyboardAvoidingView, Platform } from 'react-native'
import { DoctorCard } from '../components/Doctor'
import LanguagePicker from '../components/LanguagePicker'
import { Button, Card, Input, Note, Page, T } from '../components/ui'
import { NotAFarmer, useAuth } from '../lib/auth'
import { useLastDoctor } from '../lib/doctor'
import { cleanMobile } from '../lib/format'
import { errorText, useLang } from '../lib/lang'
import { farmPhoto } from '../lib/photos'
import { colors } from '../lib/theme'

export default function Login() {
  const { login } = useAuth()
  const { w } = useLang()
  const doctor = useLastDoctor().data
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await login(cleanMobile(mobile), password)
    } catch (e) {
      setError(e)
      setBusy(false)
    }
  }
  // Kept as an error, not text, so it follows a change of language
  const message = error && (error instanceof NotAFarmer ? w.onlyFarmers : [400, 401].includes(error.status) ? w.wrongLogin : errorText(error, w))
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Page photo={farmPhoto} sceneHeight={320} title="AgriConnect" titleSize={42} detail={w.tagline}>
        <Card leaf style={{ gap: 18 }}>
          <LanguagePicker />
          <Input label={w.mobile} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" autoComplete="tel" textContentType="username" />
          <Input label={w.password} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} />
          <Note>{message}</Note>
          <Button onPress={submit} busy={busy}>
            {w.login}
          </Button>
          <T size={16} color={colors.soft}>
            {w.loginHelp}
          </T>
        </Card>
        {doctor && <DoctorCard doctor={doctor} />}
      </Page>
    </KeyboardAvoidingView>
  )
}
