import { CloudRain, Droplets, MapPin } from 'lucide-react-native'
import { useState } from 'react'
import { Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native'
import BestTime from '../components/BestTime'
import { Sky } from '../components/Sky'
import { Button, Card, Heading, Item, List, Loaded, Note, Page, Row, T, Toggle } from '../components/ui'
import WeatherSource from '../components/WeatherSource'
import { CALM, WindArrow, WindField } from '../components/Wind'
import { day, daysBetween, indiaTime, number, today, weekday } from '../lib/format'
import { useLang } from '../lib/lang'
import { useWeatherHere } from '../lib/queries'
import { colors } from '../lib/theme'
import { usePlace, useTurnPlace } from '../lib/usePlace'
import { useSprayTime } from '../lib/useSprayTime'
import { compass, hoursOf, skySign, strongestGust, weatherNow } from '../lib/weather'

const whole = (n) => number(n, 0)
const skyText = (code, w) => w.skies[skySign(code, 12)]
const amount = (mm) => number(mm, mm > 0 && mm < 10 ? 1 : 0)

/** A small number in the head: what it is, and how much */
const Fact = ({ icon: Icon, label, value }) => (
  <Row style={{ flex: 1, gap: 9 }}>
    <Icon size={26} color={colors.lime} strokeWidth={2.1} />
    <View style={{ flex: 1 }}>
      <T size={21} weight="bold" color={colors.white} style={{ lineHeight: 27 }}>
        {value}
      </T>
      <T size={15} color={colors.white} style={{ lineHeight: 20 }}>
        {label}
      </T>
    </View>
  </Row>
)

function Now({ now, hour }) {
  const { w } = useLang()
  return (
    <View style={{ gap: 12, marginTop: 10, padding: 16, borderRadius: 18, borderTopRightRadius: 6, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.25)', backgroundColor: 'rgba(7, 36, 21, 0.78)' }}>
      <Row accessible style={{ gap: 18 }}>
        <Sky code={now.sky} hour={hour} size={68} color={colors.lime} strokeWidth={1.7} />
        <View style={{ flex: 1 }}>
          <T size={58} weight="big" color={colors.white} style={{ lineHeight: 66 }}>
            {`${whole(now.temperature)}°C`}
          </T>
          <T size={20} weight="medium" color={colors.white} style={{ lineHeight: 27 }}>
            {skyText(now.sky, w)}
          </T>
        </View>
      </Row>
      <Row accessible style={{ alignItems: 'flex-start', gap: 12 }}>
        <Fact icon={Droplets} label={w.humidity} value={now.humidity == null ? '–' : `${whole(now.humidity)}%`} />
        <Fact icon={CloudRain} label={w.rainNow} value={w.mm(amount(now.rain ?? 0))} />
      </Row>
    </View>
  )
}

function Wind({ now }) {
  const { w } = useLang()
  const calm = now.wind < CALM
  const from = now.direction
  const small = useWindowDimensions().width < 350
  return (
    <Card leaf accessible style={{ flexDirection: 'row', alignItems: 'center', gap: small ? 12 : 16, padding: small ? 12 : 16 }}>
      <WindField from={from ?? 0} speed={from == null ? 0 : now.wind} size={small ? 122 : 148} />
      <View style={{ flex: 1 }}>
        <T size={17} color={colors.soft} style={{ lineHeight: 23 }}>
          {w.wind}
        </T>
        <T size={small ? 21 : 25} weight="big" style={{ lineHeight: small ? 28 : 33 }}>
          {calm ? w.noWind : w.kmh(whole(now.wind))}
        </T>
        {!calm && from != null && (
          <>
            <T size={18} style={{ lineHeight: 25 }}>
              {w.windFrom(w.directions[compass(from)])}
            </T>
            <T size={18} weight="medium" color={colors.leaf} style={{ lineHeight: 25 }}>
              {w.windTo(w.directions[compass(from + 180)])}
            </T>
          </>
        )}
        {now.gust != null && now.gust > now.wind && (
          <T size={17} color={colors.soft} style={{ lineHeight: 24, marginTop: 4 }}>
            {w.gusts(whole(now.gust))}
          </T>
        )}
      </View>
    </Card>
  )
}

/** One of the three days. The chosen one is green, and its hours are under the list. */
function Day({ of: d, gust, chosen, onPress }) {
  const { w, lang } = useLang()
  const away = daysBetween(today(), d.date)
  const name = away < 2 ? w.visitIn(away) : `${w.weekdays[weekday(d.date)]}, ${day(d.date, lang)}`
  const [low, high] = [`${whole(d.low)}°`, `${whole(d.high)}°`]
  const lines = [`${w.rainChance(whole(d.rainChance))}, ${w.mm(amount(d.rain))}`, w.windUpTo(whole(d.wind)), gust !== undefined && w.gusts(whole(gust))].filter(Boolean)
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      aria-checked={chosen}
      accessibilityLabel={[name, skyText(d.sky, w), w.dateRange(low, high), ...lines].join(', ')}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, borderRadius: 18, borderTopRightRadius: 6, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 2, borderColor: chosen ? colors.vine : 'transparent', backgroundColor: chosen ? colors.mint : colors.white }}
    >
      <Sky code={d.sky} size={38} color={colors.leaf} />
      <View style={{ flex: 1 }}>
        <T size={20} weight="bold" style={{ lineHeight: 26 }}>
          {name}
        </T>
        {lines.map((line, i) => (
          <T key={i} size={17} color={i ? colors.soft : colors.ink} style={{ lineHeight: 24 }}>
            {line}
          </T>
        ))}
      </View>
      <View>
        <T size={27} weight="big" style={{ lineHeight: 34, textAlign: 'right' }}>
          {high}
        </T>
        <T size={19} color={colors.soft} style={{ lineHeight: 26, textAlign: 'right' }}>
          {low}
        </T>
      </View>
    </Pressable>
  )
}

const Hour = ({ of: h, first }) => {
  const { w } = useLang()
  const clock = ((h.at + 11) % 12) + 1
  const [speed, unit] = w.kmh(whole(h.wind)).split(' ')
  const wind = h.direction == null || h.wind < CALM ? '' : w.windTo(w.directions[compass(h.direction + 180)])
  return (
    <View
      accessible
      accessibilityLabel={[`${clock} ${w.dayPart(h.at)}`, `${whole(h.temperature)}°`, skyText(h.sky, w), w.rainChance(h.rainChance), w.windUpTo(whole(h.wind)), wind, h.gust != null && w.gusts(whole(h.gust))].filter(Boolean).join(', ')}
      style={{ width: 78, alignItems: 'center', gap: 5, paddingVertical: 4, borderLeftWidth: first ? 0 : 1, borderColor: colors.line }}
    >
      <View>
        <T size={20} weight="bold" center style={{ lineHeight: 25 }}>
          {clock}
        </T>
        <T size={15} center color={colors.soft} style={{ lineHeight: 20 }}>
          {w.dayPart(h.at)}
        </T>
      </View>
      <Sky code={h.sky} hour={h.at} size={28} color={colors.leaf} />
      <T size={20} weight="bold" center style={{ lineHeight: 26 }}>
        {`${whole(h.temperature)}°`}
      </T>
      <Row style={{ gap: 3 }}>
        <Droplets size={15} color={colors.leaf} strokeWidth={2.2} />
        <T size={16} style={{ lineHeight: 22 }}>{`${h.rainChance}%`}</T>
      </Row>
      <View style={{ alignItems: 'center' }}>
        {h.direction == null || h.wind < CALM ? <View style={{ height: 22 }} /> : <WindArrow from={h.direction} size={22} />}
        <T size={18} weight="medium" center style={{ lineHeight: 24 }}>
          {speed}
        </T>
        <T size={14} center color={colors.soft} style={{ lineHeight: 19 }}>
          {unit}
        </T>
      </View>
    </View>
  )
}

function Days({ forecast, clock }) {
  const { w, lang } = useLang()
  const [now, hour] = [clock.slice(0, 10), Number(clock.slice(11, 13))]
  const days = forecast.days.filter((d) => d.date >= now)
  const [picked, pick] = useState(now)
  const chosen = days.find((d) => d.date === picked) ?? days[0]
  if (!chosen) return null
  const hours = hoursOf(forecast.hours, chosen.date, chosen.date === now ? hour : 0)
  const away = daysBetween(now, chosen.date)
  return (
    <>
      <Card style={{ padding: 12, gap: 4 }}>
        <Heading style={{ marginLeft: 6, marginBottom: 4 }}>{w.threeDays}</Heading>
        <View accessibilityRole="radiogroup" accessibilityLabel={w.threeDays} style={{ gap: 4 }}>
          {days.map((d) => (
            <Day key={d.date} of={d} gust={strongestGust(hoursOf(forecast.hours, d.date))} chosen={d === chosen} onPress={() => pick(d.date)} />
          ))}
        </View>
      </Card>
      {hours.length > 0 && (
        <Card style={{ paddingHorizontal: 0, gap: 12 }}>
          <Heading size={22} style={{ marginHorizontal: 18 }}>
            {w.hourByHour(away < 2 ? w.visitIn(away) : day(chosen.date, lang))}
          </Heading>
          {/* A new day starts again at its first hour */}
          <ScrollView key={chosen.date} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }}>
            {hours.map((h, i) => (
              <Hour key={h.time} of={h} first={i === 0} />
            ))}
          </ScrollView>
        </Card>
      )}
    </>
  )
}

/** Turns the place of the phone on and off, and says it when the phone does not know or tell it */
function Here() {
  const { w } = useLang()
  const place = usePlace().data
  const turn = useTurnPlace(true)
  const [blocked, setBlocked] = useState(false)
  const on = Boolean(place?.on)
  return (
    <>
      <List>
        <Item
          first
          icon={MapPin}
          title={w.weatherHere}
          detail={on ? w.weatherHereWhy : w.weatherVillage}
          accessibilityRole="switch"
          role="switch"
          accessibilityState={{ checked: on }}
          aria-checked={on}
          accessibilityLabel={w.weatherHere}
          onPress={async () => setBlocked(!(await turn(!on)))}
        >
          <Toggle on={on} />
        </Item>
      </List>
      {on && place.lost && <Note tone="care">{w.placeLost}</Note>}
      {blocked && !on && (
        <>
          <Note tone="care">{w.placeBlocked}</Note>
          <Button quiet onPress={() => Linking.openSettings().catch(() => {})}>
            {w.openSettings}
          </Button>
        </>
      )}
    </>
  )
}

/** The weather now in the green head, then the wind, the three days with their hours, and the best time to spray */
export default function Weather() {
  const { w } = useLang()
  const weather = useWeatherHere()
  const time = useSprayTime(today())
  const clock = indiaTime()
  const forecast = weather.data
  const now = forecast && weatherNow(forecast, clock)
  const [hour, minute] = (now?.time ?? clock).slice(11).split(':')
  const shown = now && [forecast.place, w.weatherAt(w.time(Number(hour), minute))].filter(Boolean).join(', ')
  return (
    <Page back title={w.weather} titleSize={30} detail={shown ?? forecast?.place} head={now && <Now now={now} hour={Number(clock.slice(11, 13))} />} query={weather}>
      {weather.isError && weather.error?.status ? (
        <Card style={{ gap: 16 }}>
          <Note tone="care">{w.noWeather}</Note>
          <Button onPress={weather.refetch}>{w.tryAgain}</Button>
        </Card>
      ) : (
        <Loaded query={weather}>
          {(data) => (
            <>
              {now && <Wind now={now} />}
              {time && <BestTime date={today()} time={time} place={time.place !== data.place && time.place} />}
              <Days forecast={data} clock={clock} />
            </>
          )}
        </Loaded>
      )}
      <Here />
      {forecast && <WeatherSource place={forecast.place} />}
    </Page>
  )
}
