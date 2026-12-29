import { useLocalSearchParams, useRouter } from 'expo-router'
import { SprayCan, Waves } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import Bunch from '../../components/Bunch'
import { plotDay, plotFacts, plotName } from '../../components/Plots'
import { Ticket } from '../../components/Sprays'
import { Button, Card, Item, List, Loaded, Page, Part, Row, Switch, T } from '../../components/ui'
import { cropKind } from '../../lib/crops'
import { today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { cropPhoto, stageName, stagePhoto } from '../../lib/photos'
import { useProfile, useSprays } from '../../lib/queries'
import { season } from '../../lib/season'
import { forPlot, ofKind } from '../../lib/sprays'
import { colors } from '../../lib/theme'

const RECENT = 6

/** How much of this season is given. For sprays of grapes as a bunch that ripens berry by berry. */
function Progress({ list, drip, bunch }) {
  const { w } = useLang()
  const given = list.filter((s) => s.doneOn).length
  const states = list.slice(-40).map((s) => (s.doneOn ? 'given' : s.date === today() ? 'today' : 'open'))
  return (
    <Card style={{ padding: 16, gap: 12 }}>
      <Row>
        {bunch && <Bunch states={states} kind={bunch} width={92} />}
        <View style={{ flex: 1, gap: 8 }}>
          <T size={20} weight="bold" style={{ lineHeight: 27 }}>
            {drip ? w.dripCount(given, list.length) : w.sprayCount(given, list.length)}
          </T>
          <View style={{ height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: drip ? colors.dripPale : colors.mint }} aria-hidden>
            <View style={{ width: `${(given / list.length) * 100}%`, height: 10, borderRadius: 5, backgroundColor: drip ? colors.drip : colors.leaf }} />
          </View>
        </View>
      </Row>
    </Card>
  )
}

/** Today, the coming days, and the days before, newest first */
function Days({ list, drip, open }) {
  const { w } = useLang()
  const [all, setAll] = useState(false)
  const past = list.filter((s) => s.date < today()).reverse()
  const parts = [
    [w.visitIn(0), list.filter((s) => s.date === today())],
    [w.comingDays, list.filter((s) => s.date > today())],
    [w.previousDays, all ? past : past.slice(0, RECENT)],
  ]
  if (!list.length) {
    return (
      <Card>
        <T color={colors.soft}>{drip ? w.noDrips : w.noSprays}</T>
      </Card>
    )
  }
  return (
    <>
      {parts.map(
        ([title, days]) =>
          days.length > 0 && (
            <Part key={title} title={title}>
              {days.map((s) => (
                <Ticket key={s.id} sorted spray={s} onPress={() => open(s)} />
              ))}
            </Part>
          ),
      )}
      {!all && past.length > RECENT && (
        <Button quiet onPress={() => setAll(true)}>
          {w.showAll(past.length)}
        </Button>
      )}
    </>
  )
}

/** One plot with everything that was given and is to be given: its sprays, and its drip fertilizer */
export default function PlotPage() {
  const { id, show } = useLocalSearchParams()
  const { w } = useLang()
  const router = useRouter()
  const profile = useProfile()
  const sprays = useSprays()
  const [kind, setKind] = useState(show === 'drip' ? 'drip' : 'spray')
  const drip = kind === 'drip'
  const plot = profile.data?.plots.find((p) => String(p.id) === id)
  const count = plotDay(plot)
  const crop = plot && cropKind(plot.cropName, plot.variety)
  const course = plot && season(crop, plot.cycleStart, count)
  const stage = course?.stages[course.now].key
  return (
    <Page
      back
      photo={plot && cropPhoto(plot.cropName, plot.variety)}
      sceneHeight={300}
      title={plot && plotName(plot)}
      detail={plot && [plotFacts(plot, w), count >= 0 && w.plotDay(count)].filter(Boolean).join(', ')}
      query={{ refetch: () => Promise.all([profile.refetch(), sprays.refetch()]) }}
    >
      <Loaded query={profile}>
        {() => (
          <Loaded query={sprays}>
            {(every) => {
              const list = plot ? ofKind(forPlot(every, plot.id), drip) : []
              const season = list.filter((s) => !plot?.cycleStart || s.date >= plot.cycleStart)
              return (
                <>
                  <Card leaf style={{ padding: 8 }}>
                    <Switch
                      label={w.yourPlots}
                      value={kind}
                      onChange={setKind}
                      options={[
                        ['spray', w.spray, SprayCan],
                        ['drip', w.drip, Waves],
                      ]}
                    />
                  </Card>
                  {season.length > 0 && <Progress key={kind} list={season} drip={drip} bunch={!drip && course && season.length > 2 && crop} />}
                  <Days key={`${kind} days`} list={list} drip={drip} open={(s) => router.push(`/spray/${s.id}?plot=${id}`)} />
                  {stage && (
                    <List>
                      <Item first photo={stagePhoto(stage, crop)} title={stageName(stage, crop, w)} detail={w.vineNow} accessibilityLabel={`${w.vineNow}: ${stageName(stage, crop, w)}`} onPress={() => router.push(`/season/${plot.id}`)} />
                    </List>
                  )}
                </>
              )
            }}
          </Loaded>
        )}
      </Loaded>
    </Page>
  )
}
