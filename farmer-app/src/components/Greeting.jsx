import { useRouter } from 'expo-router'
import { Wind } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { indiaTime, monthAndDay, number } from '../lib/format'
import { useLang } from '../lib/lang'
import { useWeatherHere } from '../lib/queries'
import { colors } from '../lib/theme'
import { weatherNow } from '../lib/weather'
import { Tap } from './motion'
import { Sky } from './Sky'
import { Row, T, Title } from './ui'

/** The clock in India. It looks again every few seconds, and draws only when the minute is a new one. */
function useClock() {
  const [clock, setClock] = useState(() => indiaTime())
  useEffect(() => {
    const timer = setInterval(() => setClock(indiaTime()), 5000)
    return () => clearInterval(timer)
  }, [])
  return clock
}

/** The name of the farmer and the time at the top, and the weather now at the bottom of the photo. A tap on the weather opens all of it. */
export default function Greeting({ name }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const clock = useClock()
  const weather = useWeatherHere()
  const [date, time] = clock.split('T')
  const [hour, minute] = time.split(':')
  const now = weather.data && weatherNow(weather.data, clock)
  const temperature = now ? `${number(now.temperature, 0)}°C` : '–'
  const wind = now ? w.kmh(number(now.wind, 0)) : '–'
  const missing = weather.isError || (weather.data && !now)
  return (
    <View style={{ flexGrow: 1, justifyContent: 'space-between' }}>
      <View style={{ paddingRight: 60 }}>
        <T color={colors.white}>{w.welcome}</T>
        <Title color={colors.white} numberOfLines={2}>
          {name}
        </Title>
        <T weight="medium" color={colors.white}>
          {`${w.time(Number(hour), minute)} | ${monthAndDay(date, lang)}`}
        </T>
      </View>
      <Tap
        onPress={() => router.push('/weather')}
        accessibilityLabel={now ? `${weather.data.place}, ${temperature}, ${w.wind} ${wind}` : missing ? w.noWeather : w.loading}
        style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}
      >
        {missing ? (
          <T weight="medium" color={colors.white}>
            {w.noWeather}
          </T>
        ) : (
          <>
            <View style={{ flexShrink: 1 }}>
              <Row style={{ gap: 10 }}>
                <T size="hero" weight="big" color={colors.white}>
                  {temperature}
                </T>
                <Sky code={now?.sky} hour={Number(hour)} size={36} color={colors.lime} />
              </Row>
              <T weight="medium" color={colors.white} numberOfLines={1}>
                {weather.data?.place ?? w.loading}
              </T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Row style={{ gap: 8 }}>
                <Wind size={24} color={colors.lime} strokeWidth={2.1} />
                <T size="title" weight="bold" color={colors.white}>
                  {wind}
                </T>
              </Row>
              <T weight="medium" color={colors.white}>
                {w.wind}
              </T>
            </View>
          </>
        )}
      </Tap>
    </View>
  )
}
