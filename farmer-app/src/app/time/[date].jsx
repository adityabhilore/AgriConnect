import { useLocalSearchParams } from 'expo-router'
import { Droplets, Thermometer, Wind } from 'lucide-react-native'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { SunDial } from '../../components/Geometry'
import { Card, Loaded, Page, Row, T } from '../../components/ui'
import { day, number, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { useWeather } from '../../lib/queries'
import { colors } from '../../lib/theme'
import { useSprayTime } from '../../lib/useSprayTime'
import { FIRST, LAST } from '../../lib/weather'

/** One number of the weather on its own small card */
const Fact = ({ icon: Icon, children }) => (
  <Card style={{ flex: 1, padding: 14, gap: 6, alignItems: 'center' }}>
    <Icon size={30} color={colors.vine} strokeWidth={2} />
    <T size={19} weight="bold" center style={{ lineHeight: 25 }}>
      {children}
    </T>
  </Card>
)

export default function SprayTime() {
  const { date } = useLocalSearchParams()
  const { w, lang } = useLang()
  const weather = useWeather()
  const [width, setWidth] = useState(0)
  const time = useSprayTime(date)
  return (
    <Page back title={w.sprayHours} detail={day(date, lang)} query={weather}>
      <Loaded query={weather}>
        {() =>
          time ? (
            <>
              <Card leaf style={{ gap: 8 }} onLayout={(e) => setWidth(Math.min(380, e.nativeEvent.layout.width - 40))}>
                <T size={28} weight="big" color={time.good ? colors.leaf : colors.ink} style={{ lineHeight: 37 }}>
                  {time.text}
                </T>
                {time.why && <T color={colors.soft}>{time.why}</T>}
                <View accessible accessibilityLabel={time.text} style={{ alignSelf: 'center', marginTop: 8, minHeight: 150 }}>
                  {width > 0 && <SunDial width={width} hours={time.hours} from={time.from} now={date === today() ? time.from : undefined} />}
                  <T size={16} weight="medium" color={colors.soft} center style={{ marginTop: 6 }}>
                    {w.clock(12)}
                  </T>
                  <Row style={{ justifyContent: 'space-between', marginTop: -23 }}>
                    <T size={16} weight="medium" color={colors.soft}>
                      {w.clock(FIRST)}
                    </T>
                    <T size={16} weight="medium" color={colors.soft}>
                      {w.clock(LAST)}
                    </T>
                  </Row>
                </View>
              </Card>
              <Row style={{ alignItems: 'stretch', gap: 10 }}>
                <Fact icon={Thermometer}>{`${number(time.temperature, 0)}°C`}</Fact>
                <Fact icon={Wind}>{w.windUpTo(number(time.wind, 0))}</Fact>
                <Fact icon={Droplets}>{w.rainChance(time.rainChance)}</Fact>
              </Row>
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
