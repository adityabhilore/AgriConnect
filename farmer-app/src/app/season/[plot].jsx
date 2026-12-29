import { useLocalSearchParams } from 'expo-router'
import { Check } from 'lucide-react-native'
import { Image, View } from 'react-native'
import { plotDay, plotName } from '../../components/Plots'
import { Card, Loaded, Page, Row, T } from '../../components/ui'
import { cropKind } from '../../lib/crops'
import { useLang } from '../../lib/lang'
import { stageName, stagePhoto } from '../../lib/photos'
import { useProfile } from '../../lib/queries'
import { season } from '../../lib/season'
import { colors } from '../../lib/theme'

/** The vine from bud to harvest in photos. The stage of today has a large one. */
export default function Season() {
  const { plot: id } = useLocalSearchParams()
  const { w } = useLang()
  const profile = useProfile()
  const plot = profile.data?.plots.find((p) => String(p.id) === id)
  const kind = plot && cropKind(plot.cropName, plot.variety)
  const day = plotDay(plot)
  const course = plot && season(kind, plot.cycleStart, day)
  return (
    <Page back title={w.wholeSeason} detail={plot && [plotName(plot), plot.variety, day >= 0 && w.plotDay(day)].filter(Boolean).join(', ')}>
      <Loaded query={profile}>
        {() =>
          course ? (
            <>
              {course.stages.map((s, i) =>
                i === course.now ? (
                  <Card key={s.key} leaf color={colors.vine} style={{ padding: 8 }}>
                    <Image source={stagePhoto(s.key, kind)} style={{ width: '100%', height: 260, borderRadius: 27, borderTopRightRadius: 6 }} resizeMode="cover" aria-hidden />
                    <View style={{ position: 'absolute', left: 22, top: 22, borderRadius: 20, backgroundColor: colors.lime, paddingHorizontal: 16, paddingVertical: 3 }}>
                      <T size={20} weight="big">
                        {w.nowHere}
                      </T>
                    </View>
                    <View style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 }}>
                      <T size={26} weight="big" color={colors.white} style={{ lineHeight: 34 }}>
                        {stageName(s.key, kind, w)}
                      </T>
                      <T color={colors.white}>{w.dayRange(s.from, s.to)}</T>
                    </View>
                  </Card>
                ) : (
                  <Card key={s.key} style={{ padding: 8 }}>
                    <Row>
                      <Image source={stagePhoto(s.key, kind)} style={{ width: 84, height: 84, borderRadius: 21 }} aria-hidden />
                      <View style={{ flex: 1 }}>
                        <T size={20} weight="bold" style={{ lineHeight: 26 }}>
                          {stageName(s.key, kind, w)}
                        </T>
                        <T size={17} color={colors.soft}>
                          {w.dayRange(s.from, s.to)}
                        </T>
                      </View>
                      {i < course.now && (
                        <View style={{ width: 38, height: 38, borderRadius: 19, marginRight: 8, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }}>
                          <Check size={24} color={colors.leaf} strokeWidth={3.2} />
                        </View>
                      )}
                    </Row>
                  </Card>
                ),
              )}
              <View style={{ gap: 8, paddingHorizontal: 6 }}>
                <T>{w.usualDays}</T>
                <T size={15} color={colors.soft}>
                  {w.usualDaysFrom}
                </T>
              </View>
            </>
          ) : (
            <Card>
              <T>{w.noSeason}</T>
            </Card>
          )
        }
      </Loaded>
    </Page>
  )
}
