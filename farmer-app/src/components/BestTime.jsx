import { useRouter } from 'expo-router'
import { ChevronRight } from 'lucide-react-native'
import { View } from 'react-native'
import { day, today } from '../lib/format'
import { useLang } from '../lib/lang'
import { colors } from '../lib/theme'
import { DayBar, Sign } from './Geometry'
import { Card, Row, T } from './ui'

/** When to spray on a day: first what to do, then the hours of the day. `place` says where, when that is not clear. */
export default function BestTime({ date, time, place }) {
  const { w, lang } = useLang()
  const router = useRouter()
  return (
    <Card accessibilityLabel={`${w.sprayHours}: ${[time.title, time.detail].filter(Boolean).join(', ')}`} onPress={() => router.push(`/time/${date}`)} style={{ padding: 16, gap: 12 }}>
      <Row>
        <Sign level={time.level} />
        <View style={{ flex: 1 }}>
          <T size={16} color={colors.soft} style={{ lineHeight: 22 }}>
            {[w.sprayHours, place, date !== today() && day(date, lang)].filter(Boolean).join(', ')}
          </T>
          <T size={22} weight="bold" style={{ lineHeight: 29 }}>
            {time.title}
          </T>
          {time.detail && (
            <T size={18} color={colors.soft} style={{ lineHeight: 25 }}>
              {time.detail}
            </T>
          )}
        </View>
        <ChevronRight size={24} color={colors.vine} strokeWidth={2.2} />
      </Row>
      <DayBar hours={time.hours} now={time.now} />
    </Card>
  )
}
