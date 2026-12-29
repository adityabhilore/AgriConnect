import { useRouter } from 'expo-router'
import { ArrowRight, Check, ChevronRight, Droplet, MapPin, Phone, SprayCan, StickyNote, Waves } from 'lucide-react-native'
import { useWindowDimensions, View } from 'react-native'
import Doctor from '../../components/Doctor'
import Farm from '../../components/Farm'
import { DayBar, Fields, Sign } from '../../components/Geometry'
import Greeting from '../../components/Greeting'
import { Pop, Rise, Tap } from '../../components/motion'
import { PlotCard } from '../../components/Plots'
import { Card, Heading, Loaded, Page, Row, T } from '../../components/ui'
import { plotTitle } from '../../lib/advice'
import { day, daysBetween, number, today } from '../../lib/format'
import { useDoctor } from '../../lib/doctor'
import { useLang } from '../../lib/lang'
import { useProfile, useSprays, useWeather } from '../../lib/queries'
import { amount, forPlot, groupsOf, isDrip, nextToGive, ofKind, sprayDay } from '../../lib/sprays'
import { colors } from '../../lib/theme'
import { useMark } from '../../lib/useMarks'
import { useSprayTime } from '../../lib/useSprayTime'

const LINES = 5 // products on a card, the rest is on the next screen
const faint = 'rgba(255, 255, 255, 0.2)'

/** One detail under the products: the water, or the note of the consultant */
const Detail = ({ icon: Icon, children }) => (
  <Row style={{ gap: 10, alignItems: 'flex-start' }}>
    <Icon size={20} color={colors.lime} strokeWidth={2.1} style={{ marginTop: 3 }} />
    <T size={17} color={colors.white} style={{ flex: 1, lineHeight: 25 }}>
      {children}
    </T>
  </Row>
)

/** What to give today to one plot, product by product. The card opens it, and the button under it marks it as given. */
function Job({ sprays }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const [first] = sprays
  const drip = isDrip(first)
  const given = sprays.every((s) => s.doneOn)
  const products = sprays.flatMap((s) => s.products)
  const see = drip ? w.seeDrip : w.seeSpray
  const Kind = drip ? Waves : SprayCan
  const mark = useMark()
  return (
    <Card color={drip ? colors.drip : colors.vine} style={{ padding: 0, overflow: 'hidden' }}>
      <Tap accessibilityLabel={`${see}, ${plotTitle(first, lang)}`} onPress={() => router.push(`/spray/${first.id}?plot=${first.plotId ?? ''}`)}>
      <Row style={{ alignItems: 'flex-start', padding: 18, paddingBottom: 16, overflow: 'hidden' }}>
        <Fields color={drip ? colors.drip : colors.vine} />
        <View style={{ width: 50, height: 50, borderRadius: 16, borderTopRightRadius: 4, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
          <Kind size={27} color={colors.ink} strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <T size={25} weight="big" color={colors.white} accessibilityRole="header" style={{ lineHeight: 32 }}>
            {given ? (drip ? w.doneDrip : w.done) : drip ? w.todayDrip : w.todaySpray}
          </T>
          <T size={17} color={colors.white} style={{ lineHeight: 24 }}>
            {[plotTitle(first, lang), first.day !== null && w.plotDay(first.day).replace(' ', '\u00a0')].filter(Boolean).join(', ')}
          </T>
        </View>
        {given && (
          <Pop>
            <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
              <Check size={28} color={colors.vine} strokeWidth={3.6} />
            </View>
          </Pop>
        )}
      </Row>
      <View style={{ padding: 18, paddingTop: 0, gap: 14 }}>
        <View style={{ borderTopWidth: 1, borderColor: faint }}>
          {products.slice(0, LINES).map((p) => (
            <Row key={p.id} style={{ minHeight: 46, paddingVertical: 6, borderBottomWidth: 1, borderColor: faint }}>
              <T size={18} weight="medium" color={colors.white} style={{ flex: 1, lineHeight: 25 }}>
                {p.productName}
              </T>
              <T size={20} weight="bold" color={colors.white}>
                {amount(p.total, p.unit, w.units)}
              </T>
            </Row>
          ))}
          {products.length > LINES && (
            <T size={17} color={colors.white} style={{ paddingTop: 8 }}>
              {`+ ${w.products(products.length - LINES)}`}
            </T>
          )}
        </View>
        {sprays.map((s) => (
          <View key={s.id} style={{ gap: 6 }}>
            {s.waterLitres > 0 && <Detail icon={Droplet}>{w.water(number(s.waterLitres))}</Detail>}
            {s.instructions && <Detail icon={StickyNote}>{`${w.note}: ${s.instructions}`}</Detail>}
          </View>
        ))}
        <Row style={{ minHeight: 54, borderRadius: 18, borderTopRightRadius: 6, paddingLeft: 20, paddingRight: 18, justifyContent: 'space-between', backgroundColor: given ? colors.white : colors.lime }}>
          <T size={19} weight="bold" color={colors.vine}>
            {see}
          </T>
          <ArrowRight size={25} color={colors.vine} strokeWidth={2.4} />
        </Row>
      </View>
      </Tap>
      {/* Two sprays of one day are marked one by one, on their own page */}
      {!given && sprays.length === 1 && (
        <Tap onPress={() => mark(first, true, true)} style={{ minHeight: 56, marginHorizontal: 18, marginTop: -6, marginBottom: 18, borderRadius: 18, borderTopRightRadius: 6, borderWidth: 2, borderColor: colors.lime, paddingLeft: 18, paddingRight: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T size={19} weight="bold" color={colors.white} style={{ flexShrink: 1 }}>
            {drip ? w.markDrip : w.markDone}
          </T>
          <Check size={26} color={colors.lime} strokeWidth={3} />
        </Tap>
      )}
    </Card>
  )
}

/** Nothing to give today: what comes next, and for which plot */
function Free({ next }) {
  const { w, lang } = useLang()
  const router = useRouter()
  return (
    <Card color={colors.vine} accessibilityLabel={next && (isDrip(next) ? w.seeDrip : w.seeSpray)} onPress={next && (() => router.push(`/spray/${next.id}?plot=${next.plotId ?? ''}`))} style={{ padding: 20, overflow: 'hidden' }}>
      <Fields />
      <Row>
        <View style={{ flex: 1 }}>
          <T size={26} weight="big" color={colors.white} accessibilityRole="header">
            {w.noSprayToday}
          </T>
          <T size={18} color={colors.white}>
            {next ? `${isDrip(next) ? w.nextDrip : w.nextSpray}: ${sprayDay(next, lang)}` : w.noSprays}
          </T>
          {next && (
            <T size={17} color={colors.lime}>
              {plotTitle(next, lang)}
            </T>
          )}
        </View>
        {next && <ArrowRight size={27} color={colors.lime} strokeWidth={2.4} />}
      </Row>
    </Card>
  )
}

/** When to spray, on the day of the next spray: first what to do, then the hours of the day */
function Time({ date, time }) {
  const { w, lang } = useLang()
  const router = useRouter()
  return (
    <Card accessibilityLabel={`${w.sprayHours}: ${[time.title, time.detail].filter(Boolean).join(', ')}`} onPress={() => router.push(`/time/${date}`)} style={{ padding: 16, gap: 12 }}>
      <Row>
        <Sign level={time.level} />
        <View style={{ flex: 1 }}>
          <T size={16} color={colors.soft} style={{ lineHeight: 22 }}>
            {date === today() ? w.sprayHours : `${w.sprayHours}, ${day(date, lang)}`}
          </T>
          <T size={22} weight="bold" style={{ lineHeight: 29 }}>
            {time.title}
          </T>
          {time.detail && (
            <T size={18} color={colors.soft} style={{ lineHeight: 25 }}>
              {time.detail}
            </T>
          )}
        </View>
        <ChevronRight size={24} color={colors.vine} strokeWidth={2.2} />
      </Row>
      <DayBar hours={time.hours} now={time.now} />
    </Card>
  )
}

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
            {[...f.fullName.trim()][0]?.toUpperCase()}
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

function Cards({ farmer, sprays }) {
  const { w } = useLang()
  const now = today()
  const jobs = groupsOf(sprays.filter((s) => s.date === now)).sort((a, b) => isDrip(a[0]) - isDrip(b[0]))
  const date = nextToGive(ofKind(sprays, false), now)?.date ?? now
  const time = useSprayTime(date)
  return (
    <>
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
          <Time date={date} time={time} />
        </Rise>
      )}
      <Rise after={2} style={{ gap: 12 }}>
        <Row style={{ marginLeft: 4, gap: 10 }}>
          <Heading>{w.yourPlots}</Heading>
          {farmer.plots.length > 0 && (
            <View style={{ minWidth: 34, height: 32, borderRadius: 11, borderTopRightRadius: 3, paddingHorizontal: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lime }}>
              <T size={18} weight="bold" style={{ lineHeight: 24 }}>
                {farmer.plots.length}
              </T>
            </View>
          )}
        </Row>
        {farmer.plots.length === 0 && (
          <Card>
            <T color={colors.soft}>{w.noPlots}</T>
          </Card>
        )}
        {farmer.plots.map((plot) => (
          <PlotCard key={plot.id} plot={plot} sprays={forPlot(sprays, plot.id)} />
        ))}
      </Rise>
      <Rise after={3} style={{ gap: 18 }}>
        <Doctor />
        <Farmer farmer={farmer} />
      </Rise>
    </>
  )
}

/** A real farm on top with the name, the time and the weather. Then what to do today, the best time for it, and the plots. */
export default function Home() {
  const { height: phone } = useWindowDimensions()
  const profile = useProfile()
  const sprays = useSprays()
  const weather = useWeather()
  const doctor = useDoctor()
  const height = Math.round(Math.min(480, Math.max(370, phone * 0.49)))
  return (
    <Page
      tab
      scene={<Farm height={height} />}
      sceneHeight={height}
      shade={0.8}
      head={profile.data && <Greeting name={profile.data.fullName} />}
      query={{ refetch: () => Promise.all([profile.refetch(), sprays.refetch(), weather.refetch(), doctor.refetch()]) }}
    >
      <Loaded query={profile}>{(farmer) => <Loaded query={sprays}>{(list) => <Cards farmer={farmer} sprays={list} />}</Loaded>}</Loaded>
    </Page>
  )
}
