import { useRouter } from 'expo-router'
import { Clock, Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSun, Moon, Phone, Sun, Wind } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { call, useDoctor } from '../lib/doctor'
import { indiaTime, monthAndDay, number } from '../lib/format'
import { useLang } from '../lib/lang'
import { useWeather } from '../lib/queries'
import { colors } from '../lib/theme'
import { skySign, weatherNow } from '../lib/weather'
import { Tap } from './motion'
import { Row, T, Title } from './ui'

const signs = { sun: Sun, moon: Moon, cloudSun: CloudSun, cloudMoon: CloudMoon, cloud: Cloud, fog: CloudFog, rain: CloudRain, storm: CloudLightning }

/** The clock in India. It looks again every few seconds, and draws only when the minute is a new one. */
function useClock() {
  const [clock, setClock] = useState(() => indiaTime())
  useEffect(() => {
    const timer = setInterval(() => setClock(indiaTime()), 5000)
    return () => clearInterval(timer)
  }, [])
  return clock
}

/** One number of the weather, large, with its unit smaller after it, and with what it is under it */
const Fact = ({ icon: Icon, value, unit, label, small }) => (
  <Row style={{ flex: 1, gap: small ? 7 : 10 }}>
    <Icon size={small ? 24 : 32} color={colors.lime} strokeWidth={2} />
    <View style={{ flex: 1 }}>
      <T size={23} weight="big" color={colors.white} numberOfLines={1} adjustsFontSizeToFit style={{ lineHeight: 28 }}>
        {value}
        {unit && <T size={16} weight="medium" color={colors.white}>{` ${unit}`}</T>}
      </T>
      <T size={15} color={colors.white} numberOfLines={1} style={{ lineHeight: 20 }}>
        {label}
      </T>
    </View>
  </Row>
)

/** The name of the farmer with a button to call the consultant, the time, and the weather at the farm now. A tap on the weather shows the hours of the day. */
export default function Greeting({ name }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const clock = useClock()
  const weather = useWeather()
  const doctor = useDoctor().data
  const [date, time] = clock.split('T')
  const [hour, minute] = time.split(':')
  const now = weather.data && weatherNow(weather.data, clock)
  const temperature = now ? `${number(now.temperature, 0)}°C` : '–'
  const wind = now ? w.kmh(number(now.wind, 0)) : '–'
  const [speed, unit] = wind.split(' ')
  const small = useWindowDimensions().width < 350
  const missing = weather.isError || (weather.data && !now)
  return (
    <View>
      <Row style={{ alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <T size={19} color={colors.white} style={{ lineHeight: 26 }}>
            {w.welcome}
          </T>
          <Title size={31} color={colors.white} numberOfLines={2}>
            {name}
          </Title>
        </View>
        {doctor?.mobile && (
          <Tap onPress={() => call(doctor)} accessibilityLabel={`${w.call}: ${w.yourDoctor}, ${doctor.name}`} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
            <Phone size={26} color={colors.vine} strokeWidth={2.4} />
          </Tap>
        )}
      </Row>
      <Row style={{ gap: 7 }}>
        <Clock size={18} color={colors.lime} strokeWidth={2.3} />
        <T size={18} weight="medium" color={colors.white}>
          {`${w.time(Number(hour), minute)} | ${monthAndDay(date, lang)}`}
        </T>
      </Row>
      <Tap
        disabled={!now}
        onPress={() => router.push(`/time/${date}`)}
        accessibilityLabel={now ? `${weather.data.place}, ${temperature}, ${w.wind} ${wind}` : missing ? w.noWeather : w.loading}
        style={{ flexDirection: 'row', alignItems: 'center', minHeight: 68, marginTop: 10, paddingHorizontal: small ? 12 : 16, paddingVertical: 8, gap: small ? 10 : 14, borderRadius: 18, borderTopRightRadius: 6, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.25)', backgroundColor: 'rgba(7, 36, 21, 0.78)' }}
      >
        {missing ? (
          <T size={17} color={colors.white}>
            {w.noWeather}
          </T>
        ) : (
          <>
            <Fact icon={signs[now ? skySign(now.sky, Number(hour)) : 'cloud']} value={temperature} label={weather.data?.place ?? w.loading} small={small} />
            <View style={{ width: 1, height: 40, backgroundColor: 'rgba(255, 255, 255, 0.3)' }} />
            <Fact icon={Wind} value={speed} unit={unit} label={w.wind} small={small} />
          </>
        )}
      </Tap>
    </View>
  )
}
