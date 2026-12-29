import { useRouter } from 'expo-router'
import { Image, View } from 'react-native'
import { Button, Card, Condition, Heading, Loaded, Page, Row, T } from '../components/ui'
import { plotTitle } from '../lib/advice'
import { day } from '../lib/format'
import { useLang } from '../lib/lang'
import { cropPhoto } from '../lib/photos'
import { allVisits, useVisits } from '../lib/queries'
import { colors } from '../lib/theme'

export default function Visits() {
  const { w, lang } = useLang()
  const router = useRouter()
  const visits = useVisits()
  return (
    <Page back title={w.allVisits} query={visits}>
      <Loaded query={visits}>
        {(data) => {
          const list = allVisits(data)
          if (list.length === 0) {
            return (
              <Card>
                <Heading>{w.noAdviceTitle}</Heading>
                <T color={colors.soft}>{w.noAdvice}</T>
              </Card>
            )
          }
          return (
            <>
              {list.map((v) => (
                <Card key={v.id} onPress={() => router.push(`/visit/${v.id}`)} style={{ padding: 0, overflow: 'hidden' }}>
                  <Row style={{ alignItems: 'stretch', minHeight: 116, gap: 0 }}>
                    <Image source={cropPhoto(v.cropName, v.variety)} style={{ width: 108, height: '100%' }} resizeMode="cover" aria-hidden />
                    <View style={{ flex: 1, gap: 4, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center' }}>
                      <T size={23} weight="bold" style={{ lineHeight: 30 }}>
                        {day(v.visitDate, lang)}
                      </T>
                      <T size={17} color={colors.soft} style={{ lineHeight: 24 }}>
                        {[plotTitle(v, lang), v.problems].filter(Boolean).join('\n')}
                      </T>
                      <Condition value={v.farmCondition} />
                    </View>
                  </Row>
                </Card>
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
