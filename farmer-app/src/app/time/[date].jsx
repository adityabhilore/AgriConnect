import { useLocalSearchParams } from 'expo-router'
import { Linking, View } from 'react-native'
import { DayBar, Sign } from '../../components/Geometry'
import { Card, Heading, Loaded, Page, Row, T } from '../../components/ui'
import { day, number, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { useWeather } from '../../lib/queries'
import { colors, tones } from '../../lib/theme'
import { useSprayTime } from '../../lib/useSprayTime'

/** Some hours of the day: from when to when, and whether to spray then */
function Hours({ part, first }) {
  const { w } = useLang()
  const why = part.why ? w.weatherWhy[part.why] : `${w.windUpTo(number(part.wind, 0))}, ${w.rainChance(part.rainChance)}`
  return (
    <Row accessible style={{ minHeight: 76, paddingVertical: 11, borderColor: colors.line, borderTopWidth: first ? 0 : 1 }}>
      <Sign level={part.level} size={42} />
      <View style={{ flex: 1 }}>
        <T size={20} weight="bold" style={{ lineHeight: 27 }}>
          {w.goodFrom(w.clock(part.from), w.clock(part.to))}
        </T>
        <T size={17} color={colors.soft} style={{ lineHeight: 24 }}>
          <T size={17} weight="medium" color={tones[part.level]}>
            {w.sprayLevels[part.level]}
          </T>
          {`: ${why}`}
        </T>
      </View>
    </Row>
  )
}

/** The answer first, then the hours of the day as a picture, then the same in words */
export default function SprayTime() {
  const { date } = useLocalSearchParams()
  const { w, lang } = useLang()
  const weather = useWeather()
  const time = useSprayTime(date)
  return (
    <Page back title={w.sprayHours} detail={[date === today() && w.visitIn(0), day(date, lang)].filter(Boolean).join(', ')} query={weather}>
      <Loaded query={weather}>
        {() =>
          time ? (
            <>
              <Card leaf style={{ gap: 18 }}>
                <Row>
                  <Sign level={time.level} size={62} />
                  <View style={{ flex: 1 }}>
                    <T size={27} weight="big" style={{ lineHeight: 35 }}>
                      {time.title}
                    </T>
                    {time.detail && (
                      <T size={19} color={colors.soft} style={{ lineHeight: 27 }}>
                        {time.detail}
                      </T>
                    )}
                  </View>
                </Row>
                <DayBar hours={time.hours} now={time.now} />
              </Card>
              <Card style={{ paddingBottom: 8 }}>
                <Heading>{w.throughDay}</Heading>
                {time.parts.map((part, i) => (
                  <Hours key={part.from} part={part} first={i === 0} />
                ))}
              </Card>
              <T size={15} color={colors.soft}>
                {w.weatherFor(time.place)}{' '}
                <T size={15} color={colors.soft} accessibilityRole="link" style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL('https://open-meteo.com/').catch(() => {})}>
                  Open-Meteo.com
                </T>
              </T>
            </>
          ) : (
            <Card>
              <T>{w.noGoodHour}</T>
            </Card>
          )
        }
      </Loaded>
    </Page>
  )
}
