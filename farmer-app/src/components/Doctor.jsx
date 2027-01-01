import { MessageCircle, Phone, Stethoscope } from 'lucide-react-native'
import { View } from 'react-native'
import { call, useDoctor, whatsapp } from '../lib/doctor'
import { useLang } from '../lib/lang'
import { useProfile } from '../lib/queries'
import { colors } from '../lib/theme'
import { Tap } from './motion'
import { Card, Dot, Row, T } from './ui'

/** One way to reach somebody, as half of a row */
export const Way = ({ icon: Icon, fill, color, onPress, children }) => (
  <Tap onPress={onPress} style={{ flex: 1, minHeight: 58, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderRadius: 18, borderTopRightRadius: 6, backgroundColor: fill }}>
    <Icon size={23} color={color} strokeWidth={2.2} />
    <T size={19} weight="bold" color={color} numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }}>
      {children}
    </T>
  </Tap>
)

/** The consultant with their number, to call or to write to. `message` is what stands ready in WhatsApp. */
export function DoctorCard({ doctor, message = '' }) {
  const { w } = useLang()
  return (
    <Card style={{ gap: 16 }}>
      <Row>
        <Dot icon={Stethoscope} size={56} />
        <View style={{ flex: 1 }}>
          <T size={16} color={colors.soft} style={{ lineHeight: 22 }}>
            {w.yourDoctor}
          </T>
          <T size={22} weight="bold" style={{ lineHeight: 28 }}>
            {doctor.name}
          </T>
          <T size={18} color={colors.soft} style={{ lineHeight: 25 }}>
            {doctor.mobile.replace(/(\d{5})/, '$1 ')}
          </T>
        </View>
      </Row>
      <Row style={{ gap: 10 }}>
        <Way icon={Phone} fill={colors.vine} color={colors.white} onPress={() => call(doctor)}>
          {w.call}
        </Way>
        <Way icon={MessageCircle} fill={colors.mint} color={colors.vine} onPress={() => whatsapp(doctor, message)}>
          {w.whatsapp}
        </Way>
      </Row>
    </Card>
  )
}

/** The card for a farmer who is logged in. `about` is what they are looking at. Without a number there is no card. */
export default function Doctor({ about }) {
  const { w } = useLang()
  const doctor = useDoctor().data
  const farmer = useProfile().data
  if (!doctor?.mobile || !farmer) return null
  return <DoctorCard doctor={doctor} message={[w.hello(farmer.fullName), about && `${about}.`, ''].filter((line) => line !== undefined).join('\n')} />
}
