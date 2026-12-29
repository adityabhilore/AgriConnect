import { useRouter } from 'expo-router'
import { Check, ChevronDown, ChevronRight, SprayCan, Waves } from 'lucide-react-native'
import { createContext, useContext, useState } from 'react'
import { Image, Modal, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { daysBetween, number, today } from '../lib/format'
import { useLang } from '../lib/lang'
import { cropPhoto } from '../lib/photos'
import { useProfile, useSprays } from '../lib/queries'
import { dueToday, forPlot, nextToGive, ofKind } from '../lib/sprays'
import { colors, MAX_WIDTH } from '../lib/theme'
import { Tap } from './motion'
import { Card, Heading, Item, Row, T } from './ui'

const Picked = createContext(null)
/** Remembers the chosen plot, so that all tabs show the same one */
export function PlotProvider({ children }) {
  const picked = useState(null)
  return <Picked value={picked}>{children}</Picked>
}

/** Days since pruning or planting, or -1 when that is not known */
export const plotDay = (plot) => (plot?.cycleStart ? daysBetween(plot.cycleStart, today()) : -1)

/** The chosen plot and its sprays. Opens with the plot that has the next spray to give. */
export function usePlot() {
  const [picked, choose] = useContext(Picked)
  const profile = useProfile()
  const sprays = useSprays()
  const plots = profile.data?.plots ?? []
  const next = sprays.data?.find((s) => s.date >= today() && plots.some((p) => p.id === s.plotId))
  const plot = plots.find((p) => p.id === (picked ?? next?.plotId)) ?? plots[0]
  return { profile, sprays, plots, plot, choose, own: forPlot(sprays.data ?? [], plot?.id), refresh: { refetch: () => Promise.all([profile.refetch(), sprays.refetch()]) } }
}

/** The name that the consultant gave to the plot, else the crop and its number */
export const plotName = (plot) => plot.name || plot.label
/** "Grapes 1, Sonaka, 2 acres" under a name of its own, else "Sonaka, 2 acres" */
export const plotFacts = (plot, w) => [plot.name && plot.label, plot.variety, w.acres(plot.areaAcres, number(plot.areaAcres))].filter(Boolean).join(', ')

/** When the next one of a kind is due, as a button that opens the list of that kind */
function Next({ plot, sprays, drip = false }) {
  const { w } = useLang()
  const router = useRouter()
  const next = nextToGive(ofKind(sprays, drip), today())
  const when = next ? w.visitIn(daysBetween(today(), next.date)) : w.notPlanned
  const name = drip ? w.drip : w.spray
  const due = next?.date === today()
  return (
    <Tap
      accessibilityLabel={`${plotName(plot)}, ${name}: ${when}`}
      onPress={() => router.push(`/plot/${plot.id}?show=${drip ? 'drip' : 'spray'}`)}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 62, borderRadius: 16, borderTopRightRadius: 4, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: due ? colors.sunPale : drip ? colors.dripPale : colors.mint }}
    >
      {drip ? <Waves size={24} color={colors.drip} strokeWidth={2.1} /> : <SprayCan size={24} color={colors.vine} strokeWidth={2.1} />}
      <View style={{ flex: 1 }}>
        <T size={15} color={colors.ink} numberOfLines={1} style={{ lineHeight: 20 }}>
          {name}
        </T>
        <T size={17} weight="bold" color={due ? colors.sunDeep : drip ? colors.drip : colors.vine} numberOfLines={1} adjustsFontSizeToFit style={{ lineHeight: 23 }}>
          {when}
        </T>
      </View>
    </Tap>
  )
}

/** A plot with its name, and when its next spray and drip fertilizer are due. A tap shows all of them. */
export function PlotCard({ plot, sprays }) {
  const { w } = useLang()
  const router = useRouter()
  const count = plotDay(plot)
  const facts = [plotFacts(plot, w), count >= 0 && w.plotDay(count).replace(' ', '\u00a0')].filter(Boolean).join(', ')
  return (
    <Card style={{ padding: 12, gap: 12 }}>
      <Tap accessibilityLabel={`${plotName(plot)}, ${facts}`} onPress={() => router.push(`/plot/${plot.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Image source={cropPhoto(plot.cropName, plot.variety)} style={{ width: 72, height: 72, borderRadius: 20, borderTopRightRadius: 5 }} resizeMode="cover" aria-hidden />
        <View style={{ flex: 1 }}>
          <T size={22} weight="bold" style={{ lineHeight: 29 }}>
            {plotName(plot)}
          </T>
          <T size={16} color={colors.soft} style={{ lineHeight: 23 }}>
            {facts}
          </T>
        </View>
        <ChevronRight size={25} color={colors.vine} strokeWidth={2.2} />
      </Tap>
      <Row style={{ gap: 10 }}>
        <Next plot={plot} sprays={sprays} />
        <Next plot={plot} sprays={sprays} drip />
      </Row>
    </Card>
  )
}

/** The name of the plot on a white label. With more than one it opens a list to choose from. */
export default function PlotPicker() {
  const { w } = useLang()
  const insets = useSafeAreaInsets()
  const { plots, plot, sprays, choose } = usePlot()
  const [open, setOpen] = useState(false)
  if (!plot) return null
  const several = plots.length > 1
  const look = { alignSelf: 'flex-start', maxWidth: '100%', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderTopRightRadius: 4, backgroundColor: colors.white, paddingLeft: 18, paddingRight: several ? 6 : 18 }
  const inside = (
    <>
      <T size={20} weight="bold" numberOfLines={1} style={{ flexShrink: 0, maxWidth: '65%' }}>
        {plotName(plot)}
      </T>
      <T size={17} color={colors.soft} numberOfLines={1} style={{ flexShrink: 1 }}>
        {plotFacts(plot, w)}
      </T>
      {several && (
        <View style={{ width: 36, height: 36, borderRadius: 12, borderTopRightRadius: 3, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
          <ChevronDown size={24} color={colors.ink} strokeWidth={2.4} />
        </View>
      )}
    </>
  )
  if (!several) return <View style={look}>{inside}</View>
  return (
    <>
      <Tap accessibilityLabel={`${plotName(plot)}, ${w.choosePlot}`} onPress={() => setOpen(true)} style={look}>
        {inside}
      </Tap>
      <Modal visible={open} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={w.back} onPress={() => setOpen(false)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View style={{ width: '100%', maxWidth: MAX_WIDTH, maxHeight: '80%', backgroundColor: colors.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 24, boxShadow: '0 -10px 60px rgba(8, 30, 18, 0.5)' }}>
            <Heading style={{ paddingHorizontal: 24, marginBottom: 4 }}>{w.choosePlot}</Heading>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 16 }}>
              {plots.map((p, i) => {
                const due = dueToday(sprays.data ?? [], p.id, today())
                return (
                  <Item
                    key={p.id}
                    first={i === 0}
                    photo={cropPhoto(p.cropName, p.variety)}
                    title={plotName(p)}
                    detail={due ? w.todaySpray : plotFacts(p, w)}
                    tone={due && 'good'}
                    accessibilityState={{ selected: p.id === plot.id }}
                    onPress={() => {
                      choose(p.id)
                      setOpen(false)
                    }}
                  >
                    {p.id === plot.id && (
                      <View style={{ width: 36, height: 36, borderRadius: 12, borderTopRightRadius: 3, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
                        <Check size={24} color={colors.ink} strokeWidth={3} />
                      </View>
                    )}
                  </Item>
                )
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  )
}
