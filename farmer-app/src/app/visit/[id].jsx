import { useLocalSearchParams, useRouter } from 'expo-router'
import { Star } from 'lucide-react-native'
import { View } from 'react-native'
import { Ticket } from '../../components/Sprays'
import { Card, Condition, Heading, Item, List, Loaded, Page, T } from '../../components/ui'
import { plotTitle } from '../../lib/advice'
import { day } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { cropPhoto } from '../../lib/photos'
import { useVisit } from '../../lib/queries'
import { colors } from '../../lib/theme'

const Fact = ({ label, children }) => (
  <View>
    <T size={17} color={colors.soft}>
      {label}
    </T>
    {typeof children === 'string' ? <T size={19} weight="medium">{children}</T> : children}
  </View>
)

export default function Visit() {
  const { id } = useLocalSearchParams()
  const { w, lang } = useLang()
  const router = useRouter()
  const visit = useVisit(id)
  const v = visit.data
  return (
    <Page
      back
      photo={v && cropPhoto(v.cropName, v.variety)}
      title={v && w.visitOn(day(v.visitDate, lang))}
      detail={v && [plotTitle(v, lang), v.plotName, v.day !== null && w.plotDay(v.day)].filter(Boolean).join(', ')}
      query={visit}
    >
      <Loaded query={visit}>
        {() => (
          <>
            <Card leaf style={{ gap: 12 }}>
              <Heading>{w.whatToUse}</Heading>
              {v.sprays.length === 0 && <T color={colors.soft}>{w.noProducts}</T>}
              {v.sprays.map((s) => (
                <Ticket key={s.id} spray={s} behind={colors.white} onPress={() => router.push(`/spray/${s.id}`)} />
              ))}
            </Card>
            <Card style={{ gap: 16 }}>
              <Fact label={w.cropCondition}>
                <Condition value={v.farmCondition} />
              </Fact>
              {v.cropStage && <Fact label={w.stage}>{v.cropStage}</Fact>}
              {v.problems && <Fact label={w.problems}>{v.problems}</Fact>}
              {v.observations && <Fact label={w.observations}>{v.observations}</Fact>}
              <Fact label={w.nextVisit}>{day(v.nextVisitDate, lang)}</Fact>
            </Card>
            <List>
              <Item first icon={Star} title={w.rateVisit} onPress={() => router.push(`/feedback?visit=${v.id}`)} />
            </List>
          </>
        )}
      </Loaded>
    </Page>
  )
}
