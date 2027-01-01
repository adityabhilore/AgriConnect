import { Check, ChevronLeft, ChevronRight } from 'lucide-react-native'
import { Pressable, View } from 'react-native'
import { addDays, day, daysBetween, monthName, today, weekday } from '../lib/format'
import { useLang } from '../lib/lang'
import { colors } from '../lib/theme'
import { Pop, Tap } from './motion'
import { Row, T } from './ui'

/** What a day has: nothing, a spray (or drip fertilizer) to come, one that was given, or one that is not marked as given */
export function dayState(sprays, date) {
  const own = sprays.filter((s) => s.date === date)
  if (!own.length) return null
  if (own.every((s) => s.doneOn)) return 'given'
  return date < today() ? 'missed' : 'coming'
}

/** Green for sprays, blue for drip fertilizer. Red is missed in both. */
const looks = {
  spray: { main: colors.vine, fills: { coming: colors.mint, given: colors.mint, missed: colors.redPale }, marks: { coming: colors.vine, given: colors.leaf, missed: colors.red } },
  drip: { main: colors.drip, fills: { coming: colors.dripPale, given: colors.dripPale, missed: colors.redPale }, marks: { coming: colors.drip, given: colors.drip, missed: colors.red } },
}

/** The sign is never told by its colour alone: a full dot, a tick, or an empty dot */
function DaySign({ state, color }) {
  if (state === 'given') return <Check size={15} color={color} strokeWidth={4} />
  if (!state) return null
  return <View style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: color, backgroundColor: state === 'coming' ? color : undefined }} />
}

/** One day as a berry: the date and the sign of its spray */
function Square({ date, sprays, drip, chosen, onChoose, start, off }) {
  const { w, lang } = useLang()
  const selected = date === chosen
  const isToday = date === today()
  const state = dayState(sprays, date)
  const count = start ? daysBetween(start, date) : -1
  const { main, fills, marks } = looks[drip ? 'drip' : 'spray']
  const color = selected ? colors.white : off ? colors.edge : state ? marks[state] : colors.ink
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[isToday && w.visitIn(0), day(date, lang), count >= 0 && w.plotDay(count), state && (drip ? w.dripStates : w.dayStates)[state]].filter(Boolean).join(', ')}
      accessibilityState={{ selected, disabled: off }}
      disabled={off}
      onPress={() => onChoose(date)}
      style={{ flex: 1, height: 58, alignItems: 'center', justifyContent: 'center' }}
    >
      {selected && (
        <Pop style={{ position: 'absolute' }}>
          <View style={{ width: 50, height: 54, borderRadius: 25, backgroundColor: main }} />
        </Pop>
      )}
      <View style={{ width: 46, height: 52, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? undefined : fills[state], borderWidth: isToday && !selected ? 2.5 : 0, borderColor: colors.sun }}>
        <T size={19} weight={state || selected || isToday ? 'bold' : 'normal'} color={color} style={{ lineHeight: 25, paddingTop: 1 }}>
          {Number(date.slice(8))}
        </T>
        {state && (
          <View style={{ height: 14, justifyContent: 'center' }}>
            <DaySign state={state} color={color} />
          </View>
        )}
      </View>
    </Pressable>
  )
}

function Turn({ icon: Icon, label, onPress }) {
  return (
    <Tap accessibilityLabel={label} onPress={onPress} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={27} color={colors.vine} strokeWidth={2.4} />
    </Tap>
  )
}

/**
 * A month of sprays, or of `drip` fertilizer. `start` is the pruning or planting day of the plot.
 * Without sprays it is a calendar to choose a date from, between `min` and `max`.
 */
export default function Month({ sprays = [], drip, start, chosen, onChoose, month, onMonth, min, max }) {
  const { w, lang } = useLang()
  const first = `${month}-01`
  const next = addDays(first, 32).slice(0, 7)
  const length = daysBetween(first, `${next}-01`)
  const cells = [...Array(weekday(first)).fill(null), ...Array.from({ length }, (_, i) => addDays(first, i))]
  while (cells.length % 7) cells.push(null)
  const signs = ['coming', 'given', 'missed'].filter((s) => cells.some((d) => d && dayState(sprays, d) === s))
  return (
    <View style={{ marginHorizontal: -6 }}>
      <Row style={{ marginBottom: 8 }}>
        <Turn icon={ChevronLeft} label={w.previousMonth} onPress={() => onMonth(addDays(first, -1).slice(0, 7))} />
        <T size={23} weight="bold" center style={{ flex: 1 }} accessibilityRole="header">
          {monthName(first, lang)}
        </T>
        <Turn icon={ChevronRight} label={w.nextMonth} onPress={() => onMonth(next)} />
      </Row>
      <View style={{ flexDirection: 'row', marginBottom: 4 }}>
        {w.weekdays.map((name) => (
          <T key={name} size={14} weight="medium" center color={colors.soft} style={{ flex: 1 }} numberOfLines={1}>
            {name}
          </T>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {cells.slice(row * 7, row * 7 + 7).map((date, i) => (date ? <Square key={date} date={date} sprays={sprays} drip={drip} chosen={chosen} onChoose={onChoose} start={start} off={date < min || date > max} /> : <View key={i} style={{ flex: 1 }} />))}
        </View>
      ))}
      {signs.length > 0 && (
        <Row style={{ marginTop: 12, marginHorizontal: 8, flexWrap: 'wrap', gap: 4, columnGap: 20 }}>
          {signs.map((s) => (
            <Row key={s} style={{ gap: 7 }}>
              <DaySign state={s} color={looks[drip ? 'drip' : 'spray'].marks[s]} />
              <T size={16} color={colors.soft}>
                {(drip ? w.dripStates : w.dayStates)[s]}
              </T>
            </Row>
          ))}
        </Row>
      )}
    </View>
  )
}
