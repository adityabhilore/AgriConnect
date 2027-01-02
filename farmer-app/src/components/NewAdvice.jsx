import { useRouter } from 'expo-router'
import { ChevronRight, ClipboardList } from 'lucide-react-native'
import { View } from 'react-native'
import { plotTitle, visitTitle } from '../lib/advice'
import { day } from '../lib/format'
import { useLang } from '../lib/lang'
import { ofKind } from '../lib/sprays'
import { colors } from '../lib/theme'
import { Tap } from './motion'
import { Card, Row, T } from './ui'

const MOST = 3 // the others are in the list of visits
const edge = 'rgba(18, 74, 48, 0.22)'

/** Advice from the consultant that the farmer has not opened yet, a line for each visit. It goes away when the visit is opened. */
export default function NewAdvice({ visits }) {
  const { w, lang } = useLang()
  const router = useRouter()
  return (
    <Card color={colors.lime} style={{ paddingTop: 14, paddingBottom: 4 }}>
      <Row style={{ gap: 10, marginBottom: 4 }}>
        <ClipboardList size={24} color={colors.vine} strokeWidth={2.2} />
        <T size="title" weight="bold" color={colors.vine} accessibilityRole="header">
          {w.newAdvice}
        </T>
      </Row>
      {visits.slice(0, MOST).map((v) => {
        const [sprays, drips] = [ofKind(v.sprays, false).length, ofKind(v.sprays, true).length]
        const counts = [sprays > 0 && `${w.spray}: ${sprays}`, drips > 0 && `${w.drip}: ${drips}`].filter(Boolean)
        return (
          <Tap
            key={v.id}
            accessibilityLabel={[`${w.newAdvice}: ${visitTitle(v, lang)}`, ...counts].join(', ')}
            onPress={() => router.push(`/visit/${v.id}`)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 8, borderTopWidth: 1, borderColor: edge }}
          >
            <View style={{ flex: 1 }}>
              <T size="lead" weight="bold">
                {plotTitle(v, lang)}
              </T>
              <T>{[w.visitOn(day(v.visitDate, lang)), ...counts].join(', ').replaceAll(': ', ':\u00a0')}</T>
            </View>
            <ChevronRight size={24} color={colors.vine} strokeWidth={2.4} />
          </Tap>
        )
      })}
      {visits.length > MOST && (
        <Tap onPress={() => router.push('/visits')} style={{ minHeight: 52, justifyContent: 'center', borderTopWidth: 1, borderColor: edge }}>
          <T size="lead" weight="bold" color={colors.vine}>
            {w.showAll(visits.length)}
          </T>
        </Tap>
      )}
    </Card>
  )
}
