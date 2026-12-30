import { useRouter } from 'expo-router'
import { ArrowRight, ClipboardList, SprayCan, Waves } from 'lucide-react-native'
import { View } from 'react-native'
import { plotTitle, visitTitle } from '../lib/advice'
import { day } from '../lib/format'
import { useLang } from '../lib/lang'
import { ofKind } from '../lib/sprays'
import { colors } from '../lib/theme'
import { Tap } from './motion'
import { Card, Row, T } from './ui'

const MOST = 3 // the others are in the list of visits

const Count = ({ icon: Icon, children }) => (
  <Row style={{ gap: 6 }}>
    <Icon size={19} color={colors.vine} strokeWidth={2.2} />
    <T size={17} weight="medium" color={colors.vine} style={{ lineHeight: 24 }}>
      {children}
    </T>
  </Row>
)

/** Advice from the consultant that the farmer has not opened yet, a line for each visit. It goes away when the visit is opened. */
export default function NewAdvice({ visits }) {
  const { w, lang } = useLang()
  const router = useRouter()
  return (
    <Card leaf color={colors.lime} style={{ paddingVertical: 14, gap: 4 }}>
      <Row>
        <View style={{ width: 50, height: 50, borderRadius: 16, borderTopRightRadius: 4, backgroundColor: colors.vine, alignItems: 'center', justifyContent: 'center' }}>
          <ClipboardList size={27} color={colors.lime} strokeWidth={2} />
        </View>
        <T size={25} weight="big" accessibilityRole="header" style={{ flex: 1, lineHeight: 32 }}>
          {w.newAdvice}
        </T>
      </Row>
      {visits.slice(0, MOST).map((v, i) => {
        const [sprays, drips] = [ofKind(v.sprays, false).length, ofKind(v.sprays, true).length]
        const counts = [sprays > 0 && `${w.spray}: ${sprays}`, drips > 0 && `${w.drip}: ${drips}`]
        return (
          <Tap
            key={v.id}
            accessibilityLabel={[`${w.newAdvice}: ${visitTitle(v, lang)}`, ...counts].filter(Boolean).join(', ')}
            onPress={() => router.push(`/visit/${v.id}`)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 8, borderTopWidth: i && 1, borderColor: 'rgba(18, 74, 48, 0.3)' }}
          >
            <View style={{ flex: 1 }}>
              <T size={20} weight="bold" style={{ lineHeight: 27 }}>
                {plotTitle(v, lang)}
              </T>
              <T size={18} style={{ lineHeight: 25 }}>
                {w.visitOn(day(v.visitDate, lang))}
              </T>
              {(sprays > 0 || drips > 0) && (
                <Row style={{ flexWrap: 'wrap', gap: 2, columnGap: 16 }}>
                  {counts[0] && <Count icon={SprayCan}>{counts[0]}</Count>}
                  {counts[1] && <Count icon={Waves}>{counts[1]}</Count>}
                </Row>
              )}
            </View>
            <ArrowRight size={27} color={colors.vine} strokeWidth={2.4} />
          </Tap>
        )
      })}
      {visits.length > MOST && (
        <Tap onPress={() => router.push('/visits')} style={{ minHeight: 52, justifyContent: 'center', borderTopWidth: 1, borderColor: 'rgba(18, 74, 48, 0.3)' }}>
          <T size={18} weight="bold" color={colors.vine}>
            {w.showAll(visits.length)}
          </T>
        </Tap>
      )}
    </Card>
  )
}
