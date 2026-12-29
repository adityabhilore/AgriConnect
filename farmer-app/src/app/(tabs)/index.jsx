import { useRouter } from 'expo-router'
import { ArrowRight, Check, ChevronRight, MapPin, Phone, Sun } from 'lucide-react-native'
import { useWindowDimensions, View } from 'react-native'
import Bunch from '../../components/Bunch'
import Farm from '../../components/Farm'
import { Fields, SeasonDial, SunDial } from '../../components/Geometry'
import { Pop, Rise, Tap } from '../../components/motion'
import PlotPicker, { plotDay, usePlot } from '../../components/Plots'
import { inShort } from '../../components/Sprays'
import { Card, Loaded, Page, Row, T } from '../../components/ui'
import { cropKind } from '../../lib/crops'
import { day, daysBetween, firstName, number, partOfDay, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { cropPhoto, farmPhoto, stageName, stagePhoto } from '../../lib/photos'
import { season } from '../../lib/season'
import { nowAndNext, sprayDay } from '../../lib/sprays'
import { colors } from '../../lib/theme'
import { useSprayTime } from '../../lib/useSprayTime'

/** Who the farmer is, and the farm in three numbers. The full list is in My farm. */
function Farmer({ farmer: f }) {
  const { w } = useLang()
  const router = useRouter()
  const total = f.plots.reduce((sum, p) => sum + p.areaAcres, 0)
  const days = daysBetween(today(), f.nextVisitDate)
  const place = [f.address, f.villageName, f.taluka, f.district].filter(Boolean).join(', ')
  const facts = [
    [w.totalLand, w.acres(total, number(total))],
    [w.plots, String(f.plots.length)],
    [w.nextVisit, days < 0 ? w.visitLate(-days) : w.visitIn(days), days < 0],
  ]
  return (
    <Card leaf onPress={() => router.navigate('/farm')} accessibilityLabel={[f.fullName, f.mobile, place, ...facts.map(([name, value]) => `${name}: ${value}`)].join(', ')} style={{ padding: 0, overflow: 'hidden' }}>
      <Row style={{ padding: 16, paddingBottom: 14 }}>
        <View style={{ width: 58, height: 58, borderRadius: 19, borderTopRightRadius: 4, overflow: 'hidden', backgroundColor: colors.vine, alignItems: 'center', justifyContent: 'center' }}>
          <Fields />
          <T size={28} weight="big" color={colors.white}>
            {[...firstName(f.fullName)][0].toUpperCase()}
          </T>
        </View>
        <View style={{ flex: 1 }}>
          <T size={22} weight="bold" style={{ lineHeight: 28 }}>
            {f.fullName}
          </T>
          {[
            [Phone, f.mobile],
            [MapPin, place],
          ].map(
            ([Icon, text]) =>
              text !== '' && (
                <Row key={text} style={{ gap: 7, alignItems: 'flex-start' }}>
                  <Icon size={15} color={colors.leaf} strokeWidth={2.2} style={{ marginTop: 5 }} />
                  <T size={16} color={colors.soft} style={{ flex: 1, lineHeight: 23 }}>
                    {text}
                  </T>
                </Row>
              ),
          )}
        </View>
        <ChevronRight size={24} color={colors.vine} strokeWidth={2.2} />
      </Row>
      <View style={{ flexDirection: 'row', backgroundColor: colors.mint, paddingVertical: 9 }}>
        {facts.map(([name, value, late], i) => (
          <View key={name} style={{ flexGrow: i === 1 ? 0.7 : 1.1, flexBasis: 0, paddingHorizontal: 6, borderLeftWidth: i && 1, borderLeftColor: colors.edge }}>
            <T size={18} weight="bold" center color={late ? colors.red : colors.vine} numberOfLines={1} adjustsFontSizeToFit style={{ lineHeight: 24 }}>
              {value}
            </T>
            <T size={14} center color={colors.soft} style={{ lineHeight: 19 }}>
              {name}
            </T>
          </View>
        ))}
      </View>
    </Card>
  )
}

/** The day of the plot, on the dial of its season. For a crop without a known season, the photo of the crop and the day. */
function Vine({ plot, kind, course, count }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const small = useWindowDimensions().width < 350
  const stage = course?.stages[course.now].key
  const days = course ? course.stages.at(-1).to : 0
  const Body = stage ? Tap : View
  return (
    <Card style={{ padding: 14, gap: 12 }}>
      <PlotPicker pale />
      <Body accessibilityLabel={stage && `${w.vineNow}: ${stageName(stage, kind, w)}`} onPress={stage && (() => router.push(`/season/${plot.id}`))} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <SeasonDial size={small ? 88 : 112} day={count} days={days} starts={course?.stages.map((s) => s.from)} photo={stage ? stagePhoto(stage, kind) : plot ? cropPhoto(plot.cropName, plot.variety) : farmPhoto} />
        <View style={{ flex: 1 }}>
          <T size={small ? 26 : 38} weight="big" numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">
            {count >= 0 ? w.plotDay(count) : day(today(), lang)}
          </T>
          {(stage || !plot) && (
            <T size={18} color={colors.soft} style={{ lineHeight: 24 }}>
              {stage ? stageName(stage, kind, w) : w.noPlots}
            </T>
          )}
        </View>
        {stage && <ChevronRight size={24} color={colors.vine} strokeWidth={2.2} />}
      </Body>
    </Card>
  )
}

/** The one thing to do today. When there is nothing, what comes next. All of the card opens it. */
function Job({ now, next, plot, several }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const [spray] = now.length ? now : next
  const given = now.length > 0 && now.every((s) => s.doneOn)
  return (
    <Card color={colors.vine} accessibilityLabel={spray && w.seeSpray} onPress={spray && (() => router.push(`/spray/${spray.id}?plot=${plot?.id ?? ''}`))} style={{ padding: 20, gap: 18, overflow: 'hidden' }}>
      <Fields />
      <Row>
        <View style={{ flex: 1 }}>
          {several && (
            <T size={17} weight="medium" color={colors.lime} style={{ lineHeight: 23 }}>
              {plot.label}
            </T>
          )}
          <T size={28} weight="big" color={colors.white} accessibilityRole="header">
            {!now.length ? w.noSprayToday : given ? w.done : w.todaySpray}
          </T>
          <T size={18} color={colors.white}>
            {!spray ? w.noSprays : now.length ? inShort({ ...spray, products: now.flatMap((s) => s.products) }, w) : `${w.nextSpray}: ${sprayDay(spray, lang)}`}
          </T>
        </View>
        {given && (
          <Pop>
            <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 5, borderColor: 'rgba(200, 234, 90, 0.35)', backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
              <Check size={30} color={colors.vine} strokeWidth={3.6} />
            </View>
          </Pop>
        )}
      </Row>
      {spray && (
        <Row style={{ minHeight: 56, borderRadius: 18, borderTopRightRadius: 6, paddingLeft: 20, paddingRight: 18, justifyContent: 'space-between', backgroundColor: given ? colors.white : colors.lime }}>
          <T size={20} weight="bold" color={colors.vine}>
            {w.seeSpray}
          </T>
          <ArrowRight size={26} color={colors.vine} strokeWidth={2.4} />
        </Row>
      )}
    </Card>
  )
}

/** Best hours to spray on the day of the next spray */
function Time({ date, time, wide }) {
  const { w, lang } = useLang()
  const router = useRouter()
  return (
    <Card accessibilityLabel={`${w.sprayHours}: ${time.text}`} onPress={() => router.push(`/time/${date}`)} style={{ flexGrow: 1, padding: 14, alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <SunDial width={wide ? 220 : 132} hours={time.hours} from={time.from} now={date === today() ? time.from : undefined} />
      <View style={{ alignSelf: 'stretch' }}>
        <Row style={{ gap: 6 }}>
          <Sun size={18} color={colors.leaf} strokeWidth={2.2} />
          <T size={15} color={colors.soft} style={{ flex: 1, lineHeight: 20 }}>
            {date === today() ? w.sprayHours : day(date, lang)}
          </T>
        </Row>
        <T size={19} weight="bold" style={{ lineHeight: 25, marginTop: 3 }}>
          {time.text}
        </T>
      </View>
    </Card>
  )
}

/** How far the sprays of this season are, as a bunch that ripens berry by berry */
function Season({ sprays, kind }) {
  const { w } = useLang()
  const router = useRouter()
  const given = sprays.filter((s) => s.doneOn).length
  const states = sprays.slice(-40).map((s) => (s.doneOn ? 'given' : s.date === today() ? 'today' : 'open'))
  return (
    <Card onPress={() => router.navigate('/advice')} accessibilityLabel={`${w.sprayCount(given, sprays.length)}. ${w.berries}`} style={{ flexGrow: 1, padding: 14, alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <Bunch states={states} kind={kind} width={112} />
      <T size={19} weight="bold" style={{ alignSelf: 'stretch', lineHeight: 25 }}>
        {w.sprayCount(given, sprays.length)}
      </T>
    </Card>
  )
}

function Cards({ farmer, plot, own }) {
  const { now, next } = nowAndNext(own, today())
  const date = (now[0] ?? next[0])?.date ?? today()
  const time = useSprayTime(date)
  const count = plotDay(plot)
  const kind = plot && cropKind(plot.cropName, plot.variety)
  const course = plot && season(kind, plot.cycleStart, count)
  const mine = course ? own.filter((s) => s.date >= plot.cycleStart) : []
  const bunch = mine.length > 2
  return (
    <>
      <Rise>
        <Farmer farmer={farmer} />
      </Rise>
      <Rise after={1}>
        <Job now={now} next={next} plot={plot} several={farmer.plots.length > 1} />
      </Rise>
      <Rise after={2}>
        <Vine plot={plot} kind={kind} course={course} count={count} />
      </Rise>
      {(time || bunch) && (
        <Rise after={3} style={{ flexDirection: 'row', gap: 14 }}>
          {time && (
            <View style={{ flex: 1 }}>
              <Time date={date} time={time} wide={!bunch} />
            </View>
          )}
          {bunch && (
            <View style={{ flex: 1 }}>
              <Season sprays={mine} kind={kind} />
            </View>
          )}
        </Rise>
      )}
    </>
  )
}

/** A real farm and a welcome on top, then who the farmer is, what to do today, how far the vine is, and when to spray */
export default function Home() {
  const { w } = useLang()
  const { height: phone } = useWindowDimensions()
  const { profile, sprays, plot, own, refresh } = usePlot()
  const ready = profile.data && sprays.data
  const height = Math.round(Math.min(460, Math.max(290, phone * 0.42)))
  return (
    <Page
      tab
      scene={<Farm height={height} />}
      sceneHeight={height}
      title={profile.data && w.welcome(firstName(profile.data.fullName))}
      titleSize={32}
      detail={profile.data && w.greetings[partOfDay()]}
      query={refresh}
    >
      {ready ? <Cards key={plot?.id} farmer={profile.data} plot={plot} own={own} /> : <Loaded query={profile.isError ? profile : sprays}>{() => <Loaded query={profile}>{() => null}</Loaded>}</Loaded>}
    </Page>
  )
}
