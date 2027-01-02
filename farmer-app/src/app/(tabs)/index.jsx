import { useRouter } from 'expo-router'
import { CalendarDays, Check, ChevronRight, CloudSun, Droplet, MessageCircle, Phone, SprayCan, StickyNote, Waves } from 'lucide-react-native'
import { useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Bell from '../../components/Bell'
import BestTime from '../../components/BestTime'
import Farm from '../../components/Farm'
import { Fields } from '../../components/Geometry'
import Greeting from '../../components/Greeting'
import { Pop, Rise, Tap } from '../../components/motion'
import NewAdvice from '../../components/NewAdvice'
import { PlotCard } from '../../components/Plots'
import { Button, Card, Heading, Loaded, Page, Row, T } from '../../components/ui'
import { plotTitle } from '../../lib/advice'
import { daysBetween, number, today } from '../../lib/format'
import { call, useDoctor, whatsapp } from '../../lib/doctor'
import { useLang } from '../../lib/lang'
import { useProfile, useSprays, useVisits, useWeatherHere } from '../../lib/queries'
import { amount, forPlot, groupsOf, isDrip, nextToGive, ofKind, sprayDay } from '../../lib/sprays'
import { colors } from '../../lib/theme'
import { useMark } from '../../lib/useMarks'
import { useMessages } from '../../lib/useMessages'
import { useNewVisits } from '../../lib/useSeen'
import { useSprayTime } from '../../lib/useSprayTime'

const LINES = 5 // products on a card, the rest is on the next screen

/** One detail under the products: the water, or the note of the consultant */
const Detail = ({ icon: Icon, children }) => (
  <Row style={{ gap: 10, alignItems: 'flex-start' }}>
    <Icon size={20} color={colors.leaf} strokeWidth={2.1} />
    <T style={{ flex: 1 }}>{children}</T>
  </Row>
)

/** What to give today to one plot, product by product. The card opens it, and the button marks it as given. */
function Job({ sprays }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const [first] = sprays
  const drip = isDrip(first)
  const given = sprays.every((s) => s.doneOn)
  const products = sprays.flatMap((s) => s.products)
  const see = drip ? w.seeDrip : w.seeSpray
  const color = drip ? colors.drip : colors.vine
  const Kind = drip ? Waves : SprayCan
  const mark = useMark()
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <Tap accessibilityLabel={`${see}, ${plotTitle(first, lang)}`} onPress={() => router.push(`/spray/${first.id}?plot=${first.plotId ?? ''}`)}>
        <Row style={{ minHeight: 72, paddingHorizontal: 16, paddingVertical: 10, overflow: 'hidden', backgroundColor: color }}>
          <Fields color={color} />
          <View>
            <Kind size={28} color={colors.lime} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <T size="title" weight="bold" color={colors.white} accessibilityRole="header">
              {given ? (drip ? w.doneDrip : w.done) : drip ? w.todayDrip : w.todaySpray}
            </T>
            <T color={colors.white}>{[plotTitle(first, lang), first.day !== null && w.plotDay(first.day).replace(' ', '\u00a0')].filter(Boolean).join(', ')}</T>
          </View>
          {given ? (
            <Pop>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
                <Check size={24} color={colors.vine} strokeWidth={3.6} />
              </View>
            </Pop>
          ) : (
            <View>
              <ChevronRight size={24} color={colors.white} strokeWidth={2.4} />
            </View>
          )}
        </Row>
        <View style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 14 }}>
          {products.slice(0, LINES).map((p, i) => (
            <Row key={p.id} style={{ minHeight: 46, paddingVertical: 6, borderTopWidth: i && 1, borderColor: colors.line }}>
              <T style={{ flex: 1 }}>{p.productName}</T>
              <T size="lead" weight="bold" color={color}>
                {amount(p.total, p.unit, w.units)}
              </T>
            </Row>
          ))}
          {products.length > LINES && <T color={colors.soft}>{`+ ${w.products(products.length - LINES)}`}</T>}
          {sprays.map((s) => (
            <View key={s.id} style={{ gap: 6, marginTop: 6 }}>
              {s.waterLitres > 0 && <Detail icon={Droplet}>{w.water(number(s.waterLitres))}</Detail>}
              {s.instructions && <Detail icon={StickyNote}>{`${w.note}: ${s.instructions}`}</Detail>}
            </View>
          ))}
        </View>
      </Tap>
      {/* Two sprays of one day are marked one by one, on their own page */}
      {!given && sprays.length === 1 && (
        <Button icon={Check} onPress={() => mark(first, true, true)} style={{ marginHorizontal: 16, marginBottom: 16, backgroundColor: color }}>
          {drip ? w.markDrip : w.markDone}
        </Button>
      )}
    </Card>
  )
}

/** Nothing to give today: what comes next, and for which plot */
function Free({ next }) {
  const { w, lang } = useLang()
  const router = useRouter()
  return (
    <Card color={colors.vine} accessibilityLabel={next && (isDrip(next) ? w.seeDrip : w.seeSpray)} onPress={next && (() => router.push(`/spray/${next.id}?plot=${next.plotId ?? ''}`))} style={{ overflow: 'hidden' }}>
      <Fields />
      <Row>
        <View style={{ flex: 1 }}>
          <T size="page" weight="big" color={colors.white} accessibilityRole="header">
            {w.noSprayToday}
          </T>
          <T color={colors.white}>
            {next ? `${isDrip(next) ? w.nextDrip : w.nextSpray}: ${sprayDay(next, lang)}` : w.noSprays}
          </T>
          {next && (
            <T color={colors.lime}>
              {plotTitle(next, lang)}
            </T>
          )}
        </View>
        {next && <ChevronRight size={25} color={colors.lime} strokeWidth={2.4} />}
      </Row>
    </Card>
  )
}

/** The four things that are asked for most, always in the same place. Without a number of the consultant there are two. */
function Quick() {
  const { w } = useLang()
  const router = useRouter()
  const doctor = useDoctor().data
  const farmer = useProfile().data
  const reach = doctor?.mobile && farmer
  const all = [
    reach && [Phone, w.call, () => call(doctor), `${w.call}: ${w.yourDoctor}, ${doctor.name}`],
    reach && [MessageCircle, w.whatsapp, () => whatsapp(doctor, `${w.hello(farmer.fullName)}\n`), `${w.whatsapp}: ${w.yourDoctor}, ${doctor.name}`],
    [CalendarDays, w.allVisits, () => router.push('/visits')],
    [CloudSun, w.weather, () => router.push('/weather')],
  ].filter(Boolean)
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {all.map(([Icon, text, go, label = text], i) => (
        <Tap key={text} accessibilityLabel={label} onPress={go} style={{ flex: 1, alignItems: 'center', gap: 5 }}>
          <View style={{ width: 54, height: 54, borderRadius: 18, borderTopRightRadius: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: reach && i === 0 ? colors.vine : colors.mint }}>
            <Icon size={26} color={reach && i === 0 ? colors.lime : colors.vine} strokeWidth={2} />
          </View>
          <T size="tiny" weight="medium" center numberOfLines={1} adjustsFontSizeToFit>
            {text}
          </T>
        </Tap>
      ))}
    </View>
  )
}

/** Who the farmer is, and the farm in three numbers. The full list is in My farm. */
function Farmer({ farmer: f }) {
  const { w } = useLang()
  const router = useRouter()
  const total = f.plots.reduce((sum, p) => sum + p.areaAcres, 0)
  const days = f.nextVisitDate && daysBetween(today(), f.nextVisitDate)
  const place = [f.address, f.villageName, f.taluka, f.district].filter(Boolean).join(', ')
  const facts = [
    [w.totalLand, w.acres(total, number(total))],
    [w.plots, String(f.plots.length)],
    [w.nextVisit, days === null ? w.notPlanned : days < 0 ? w.visitLate(-days) : w.visitIn(days), days !== null && days < 0],
  ]
  return (
    <Card onPress={() => router.navigate('/farm')} accessibilityLabel={[f.fullName, f.mobile, place, ...facts.map(([name, value]) => `${name}: ${value}`)].join(', ')} style={{ gap: 12 }}>
      <Row>
        <View style={{ width: 52, height: 52, borderRadius: 26, overflow: 'hidden', backgroundColor: colors.vine, alignItems: 'center', justifyContent: 'center' }}>
          <T size="title" weight="big" color={colors.lime}>
            {[...f.fullName.trim()][0]?.toUpperCase()}
          </T>
        </View>
        <View style={{ flex: 1 }}>
          <T size="lead" weight="bold">
            {f.fullName}
          </T>
          {[f.mobile, place].filter(Boolean).map((text) => (
            <T key={text} color={colors.soft}>
              {text}
            </T>
          ))}
        </View>
        <ChevronRight size={24} color={colors.edge} strokeWidth={2.2} />
      </Row>
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: colors.line, paddingTop: 12 }}>
        {facts.map(([name, value, late], i) => (
          <View key={name} style={{ flexGrow: i === 1 ? 0.7 : 1.1, flexBasis: 0, paddingHorizontal: 6, borderLeftWidth: i && 1, borderLeftColor: colors.line }}>
            <T size="lead" weight="bold" center color={late ? colors.red : colors.vine} numberOfLines={1} adjustsFontSizeToFit>
              {value}
            </T>
            <T size="tiny" center color={colors.soft}>
              {name}
            </T>
          </View>
        ))}
      </View>
    </Card>
  )
}

function Cards({ farmer, sprays }) {
  const { w } = useLang()
  const now = today()
  const jobs = groupsOf(sprays.filter((s) => s.date === now)).sort((a, b) => isDrip(a[0]) - isDrip(b[0]))
  const date = nextToGive(ofKind(sprays, false), now)?.date ?? now
  const time = useSprayTime(date)
  const news = useNewVisits()
  return (
    <>
      <Quick />
      {news.length > 0 && (
        <Rise>
          <NewAdvice visits={news} />
        </Rise>
      )}
      {jobs.map((group, i) => (
        <Rise key={group[0].id} after={i}>
          <Job sprays={group} />
        </Rise>
      ))}
      {!jobs.length && (
        <Rise>
          <Free next={nextToGive(sprays, now)} />
        </Rise>
      )}
      {time && (
        <Rise after={1}>
          <BestTime date={date} time={time} />
        </Rise>
      )}
      <Rise after={2} style={{ gap: 10 }}>
        <Heading style={{ marginLeft: 4 }}>{w.yourPlots}</Heading>
        {farmer.plots.length === 0 && (
          <Card>
            <T color={colors.soft}>{w.noPlots}</T>
          </Card>
        )}
        {farmer.plots.map((plot) => (
          <PlotCard key={plot.id} plot={plot} sprays={forPlot(sprays, plot.id)} />
        ))}
      </Rise>
      <Rise after={3}>
        <Farmer farmer={farmer} />
      </Rise>
    </>
  )
}

/** A real farm on top with the name, the time and the weather. Then new advice, what to do today, the best time for it, and the plots. */
export default function Home() {
  const { height: phone } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const profile = useProfile()
  const sprays = useSprays()
  const weather = useWeatherHere()
  const doctor = useDoctor()
  const visits = useVisits()
  const messages = useMessages()
  const height = insets.top + Math.round(Math.min(390, Math.max(286, phone * 0.43)))
  return (
    <Page
      tab
      scene={<Farm height={height} ground={height * 0.12} />}
      sceneHeight={height}
      shade={0.45}
      right={<Bell />}
      name={profile.data?.fullName}
      head={profile.data && <Greeting name={profile.data.fullName} />}
      query={{ refetch: () => Promise.all([profile.refetch(), sprays.refetch(), weather.refetch(), doctor.refetch(), visits.refetch(), messages.refetch()]) }}
    >
      <Loaded query={profile}>{(farmer) => <Loaded query={sprays}>{(list) => <Cards farmer={farmer} sprays={list} />}</Loaded>}</Loaded>
    </Page>
  )
}
