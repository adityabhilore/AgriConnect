import { useRouter } from 'expo-router'
import { SprayCan, Waves } from 'lucide-react-native'
import { Image, View } from 'react-native'
import { Button, Card, Condition, Heading, Loaded, Page, Part, Row, T } from '../components/ui'
import { NextVisit } from '../components/Visits'
import { plotTitle } from '../lib/advice'
import { day, monthName } from '../lib/format'
import { useLang } from '../lib/lang'
import { cropPhoto } from '../lib/photos'
import { allVisits, useProfile, useVisits } from '../lib/queries'
import { ofKind } from '../lib/sprays'
import { colors } from '../lib/theme'
import { useNewVisits } from '../lib/useSeen'

/** How many sprays, or drip fertilizers, the consultant gave on a visit */
const Advised = ({ icon: Icon, color, children }) => (
  <Row style={{ gap: 6 }}>
    <Icon size={18} color={color} strokeWidth={2.1} />
    <T size={16} weight="medium" color={color} style={{ lineHeight: 23 }}>
      {children}
    </T>
  </Row>
)

function Visit({ visit: v, isNew }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const sprays = ofKind(v.sprays, false).length
  const drips = ofKind(v.sprays, true).length
  return (
    <Card onPress={() => router.push(`/visit/${v.id}`)} style={{ padding: 14 }}>
      <Row style={{ alignItems: 'flex-start', gap: 14 }}>
        <Image source={cropPhoto(v.cropName, v.variety)} style={{ width: 64, height: 64, borderRadius: 19, borderTopRightRadius: 5 }} resizeMode="cover" aria-hidden />
        <View style={{ flex: 1, gap: 4 }}>
          <Row style={{ justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <T size={23} weight="bold" style={{ lineHeight: 30 }}>
              {day(v.visitDate, lang)}
            </T>
            <Row style={{ gap: 8 }}>
              {isNew && (
                <View style={{ borderRadius: 14, borderTopRightRadius: 4, paddingHorizontal: 12, paddingVertical: 2, backgroundColor: colors.lime }}>
                  <T size={17} weight="bold" style={{ lineHeight: 24 }}>
                    {w.newVisit}
                  </T>
                </View>
              )}
              <Condition value={v.farmCondition} />
            </Row>
          </Row>
          <T size={17} color={colors.soft} style={{ lineHeight: 24 }}>
            {[plotTitle(v, lang), v.day !== null && w.plotDay(v.day).replace(' ', '\u00a0')].filter(Boolean).join(', ')}
          </T>
          {v.problems && (
            <T size={18} weight="medium" numberOfLines={2} style={{ lineHeight: 25 }}>
              {v.problems}
            </T>
          )}
          {v.sprays.length > 0 && (
            <Row style={{ flexWrap: 'wrap', gap: 2, columnGap: 14 }}>
              {sprays > 0 && <Advised icon={SprayCan} color={colors.vine}>{`${w.spray}: ${sprays}`}</Advised>}
              {drips > 0 && <Advised icon={Waves} color={colors.drip}>{`${w.drip}: ${drips}`}</Advised>}
            </Row>
          )}
        </View>
      </Row>
    </Card>
  )
}

/** When the consultant comes next, and every visit until now, month by month */
export default function Visits() {
  const { w, lang } = useLang()
  const profile = useProfile()
  const visits = useVisits()
  const news = useNewVisits().map((v) => v.id)
  return (
    <Page back title={w.allVisits} query={{ refetch: () => Promise.all([profile.refetch(), visits.refetch()]) }}>
      <Loaded query={visits}>
        {(data) => {
          const list = allVisits(data)
          const months = [...new Set(list.map((v) => v.visitDate.slice(0, 7)))]
          return (
            <>
              {profile.data?.nextVisitDate && <NextVisit farmer={profile.data} />}
              {list.length === 0 && (
                <Card>
                  <Heading>{w.noAdviceTitle}</Heading>
                  <T color={colors.soft}>{w.noAdvice}</T>
                </Card>
              )}
              {months.map((month) => (
                <Part key={month} title={monthName(`${month}-01`, lang)}>
                  {list
                    .filter((v) => v.visitDate.startsWith(month))
                    .map((v) => (
                      <Visit key={v.id} visit={v} isNew={news.includes(v.id)} />
                    ))}
                </Part>
              ))}
              {visits.hasNextPage && (
                <Button quiet busy={visits.isFetchingNextPage} onPress={() => visits.fetchNextPage()}>
                  {w.more}
                </Button>
              )}
            </>
          )
        }}
      </Loaded>
    </Page>
  )
}
