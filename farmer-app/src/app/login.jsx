import { LockKeyhole, MessageCircle, Phone, Smartphone } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import Gate, { Enter, Field } from '../components/Gate'
import { Tap } from '../components/motion'
import { Note, Row, T } from '../components/ui'
import { NotAFarmer, useAuth } from '../lib/auth'
import { call, useLastDoctor, whatsapp } from '../lib/doctor'
import { cleanMobile } from '../lib/format'
import { errorText, useLang } from '../lib/lang'
import { colors } from '../lib/theme'

const Round = ({ icon: Icon, fill, label, onPress }) => (
  <Tap onPress={onPress} accessibilityLabel={label} style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: fill }}>
    <Icon size={25} color={colors.vine} strokeWidth={2.3} />
  </Tap>
)

/** Who helps with a lost password. When this phone knows the number of the consultant, one tap calls them. */
function Help({ doctor }) {
  const { w } = useLang()
  return (
    <View style={{ gap: 14, marginTop: 4, paddingTop: 16, borderTopWidth: 1, borderColor: 'rgba(255, 255, 255, 0.28)' }}>
      <T size={16} color={colors.white} style={{ lineHeight: 24 }}>
        {w.loginHelp}
      </T>
      {doctor && (
        <Row style={{ gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T size={16} color={colors.lime} style={{ lineHeight: 22 }}>
              {w.yourDoctor}
            </T>
            <T size={20} weight="bold" color={colors.white} style={{ lineHeight: 26 }}>
              {doctor.name}
            </T>
          </View>
          <Round icon={MessageCircle} fill={colors.white} label={w.whatsapp} onPress={() => whatsapp(doctor, '')} />
          <Round icon={Phone} fill={colors.lime} label={w.call} onPress={() => call(doctor)} />
        </Row>
      )}
    </View>
  )
}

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
    <Gate title="AgriConnect" size={42} detail={w.tagline}>
      <View style={{ gap: 14 }}>
        <Field icon={Smartphone} before="+91" label={w.mobile} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" autoComplete="tel" textContentType="username" />
        <Field icon={LockKeyhole} secret label={w.password} value={password} onChangeText={setPassword} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" onSubmitEditing={submit} />
      </View>
      <Note>{message}</Note>
      <Enter onPress={submit} busy={busy}>
        {w.login}
      </Enter>
      <Help doctor={doctor} />
    </Gate>
  )
}
