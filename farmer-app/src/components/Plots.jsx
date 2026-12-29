import { Check, ChevronDown } from 'lucide-react-native'
import { createContext, useContext, useState } from 'react'
import { Modal, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { daysBetween, number, today } from '../lib/format'
import { useLang } from '../lib/lang'
import { cropPhoto } from '../lib/photos'
import { useProfile, useSprays } from '../lib/queries'
import { dueToday, forPlot } from '../lib/sprays'
import { colors, MAX_WIDTH } from '../lib/theme'
import { Tap } from './motion'
import { Heading, Item, T } from './ui'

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

const describe = (plot, w) => [plot.variety, w.acres(plot.areaAcres, number(plot.areaAcres))].filter(Boolean).join(', ')

/** The name of the plot on a white label, or a pale one inside a white card. With more than one it opens a list to choose from. */
export default function PlotPicker({ pale }) {
  const { w } = useLang()
  const insets = useSafeAreaInsets()
  const { plots, plot, sprays, choose } = usePlot()
  const [open, setOpen] = useState(false)
  if (!plot) return null
  const several = plots.length > 1
  const look = { alignSelf: 'flex-start', maxWidth: '100%', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderTopRightRadius: 4, backgroundColor: pale ? colors.mint : colors.white, paddingLeft: 18, paddingRight: several ? 6 : 18 }
  const inside = (
    <>
      <T size={20} weight="bold" numberOfLines={1} style={{ flexShrink: 1 }}>
        {plot.label}
      </T>
      <T size={17} color={colors.soft} numberOfLines={1} style={{ flexShrink: 2 }}>
        {describe(plot, w)}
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
      <Tap accessibilityLabel={`${plot.label}, ${w.choosePlot}`} onPress={() => setOpen(true)} style={look}>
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
                    title={p.label}
                    detail={due ? w.todaySpray : describe(p, w)}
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
