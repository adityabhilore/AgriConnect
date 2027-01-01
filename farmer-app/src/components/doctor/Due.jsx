import { useRouter } from 'expo-router'
import { ClipboardPlus, CloudOff, Phone } from 'lucide-react-native'
import { View } from 'react-native'
import { call } from '../../lib/doctor'
import { hoursText } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { colors } from '../../lib/theme'
import { Tap } from '../motion'
import { Card, Row, T } from '../ui'

/** A farmer who is due: where, when, and the two things to do. The name opens all about the farmer. */
export default function Due({ visit: v, waiting }) {
  const { w } = useLang()
  const router = useRouter()
  const late = v.daysOverdue > 0
  const when = [late ? w.visitLate(v.daysOverdue) : w.visitIn(0), hoursText(v.nextVisitFrom, v.nextVisitTo)].filter(Boolean).join(', ')
  return (
    <Card style={{ padding: 0, overflow: 'hidden', flexDirection: 'row' }}>
      <View style={{ width: 7, backgroundColor: late ? colors.red : colors.sun }} />
      <View style={{ flex: 1, padding: 15, gap: 12 }}>
        <Tap accessibilityLabel={`${v.fullName}, ${v.villageName}, ${when}`} onPress={() => router.push(`/doctor/farmer/${v.farmerId}`)}>
          <T size={21} weight="bold" style={{ lineHeight: 28 }}>
            {v.fullName}
          </T>
          <T size={17} color={colors.soft} style={{ lineHeight: 24 }}>
            {[v.villageName, v.crops].filter(Boolean).join(', ')}
          </T>
          <T size={17} weight="medium" color={late ? colors.red : colors.sunDeep} style={{ lineHeight: 24 }}>
            {when}
          </T>
        </Tap>
        {waiting ? (
          <Row style={{ gap: 9 }}>
            <CloudOff size={21} color={colors.sunDeep} strokeWidth={2.3} />
            <T size={17} weight="medium" color={colors.sunDeep} style={{ flex: 1 }}>
              Visit saved, waiting for internet
            </T>
          </Row>
        ) : (
          <Row style={{ gap: 9 }}>
            <Tap onPress={() => router.push(`/doctor/record/${v.farmerId}`)} accessibilityLabel={`Record the visit to ${v.fullName}`} style={{ flex: 1, minHeight: 52, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderTopRightRadius: 5, backgroundColor: colors.vine }}>
              <ClipboardPlus size={22} color={colors.lime} strokeWidth={2.2} />
              <T size={18} weight="bold" color={colors.white}>
                Record visit
              </T>
            </Tap>
            <Tap onPress={() => call(v)} accessibilityLabel={`${w.call} ${v.fullName}`} style={{ width: 58, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderTopRightRadius: 5, backgroundColor: colors.mint }}>
              <Phone size={23} color={colors.vine} strokeWidth={2.3} />
            </Tap>
          </Row>
        )}
      </View>
    </Card>
  )
}
