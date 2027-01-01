import { useRouter } from 'expo-router'
import { Check, ChevronRight, SprayCan, Square, Volume2, Waves } from 'lucide-react-native'
import { Pressable, useWindowDimensions, View } from 'react-native'
import { day, number, today } from '../lib/format'
import { useLang } from '../lib/lang'
import { amount, canMix, isDrip, isStrength, ofKind, sprayDay, typeName } from '../lib/sprays'
import { colors, mixColor, textOn, tones } from '../lib/theme'
import { useMark } from '../lib/useMarks'
import { useSpeaker } from '../lib/useSpeaker'
import { Pop, Tap } from './motion'
import { Button, Card, Note, Row, Switch, T } from './ui'

/** "3 products, 600 litres of water" */
export const inShort = (spray, w) => [w.products(spray.products.length), spray.waterLitres > 0 && w.water(number(spray.waterLitres))].filter(Boolean).join(', ')

/** The farmer marks a spray as given, so the consultant knows. A mistake can be undone. Without internet it is sent later. */
export function DoneMark({ spray, quiet }) {
  const { w } = useLang()
  const mark = useMark()
  if (spray.date > today()) return null
  return (
    <View style={{ gap: 8 }}>
      {spray.doneOn ? (
        <Row style={{ minHeight: 58, borderRadius: 18, backgroundColor: colors.mint, paddingLeft: 8, paddingRight: 20 }}>
          <Pop>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.leaf, alignItems: 'center', justifyContent: 'center' }}>
              <Check size={28} strokeWidth={3.4} color={colors.white} />
            </View>
          </Pop>
          <T size={20} weight="bold" color={colors.leaf} style={{ flex: 1 }}>
            {isDrip(spray) ? w.doneDrip : w.done}
          </T>
          <Pressable accessibilityRole="button" onPress={() => mark(spray, false)} style={{ minHeight: 48, justifyContent: 'center' }}>
            <T color={colors.leaf} style={{ textDecorationLine: 'underline' }}>
              {w.undo}
            </T>
          </Pressable>
        </Row>
      ) : (
        <Button quiet={quiet} onPress={() => mark(spray, true)}>
          {isDrip(spray) ? w.markDrip : w.markDone}
        </Button>
      )}
      {spray.waiting && <Note tone="care">{w.waiting}</Note>}
    </View>
  )
}

/** Mix it, or mark it as given */
export function SprayButtons({ spray }) {
  const { w } = useLang()
  const router = useRouter()
  const mixable = canMix(spray) && spray.date >= today() && !spray.doneOn
  return (
    <>
      {mixable && <Button onPress={() => router.push(`/mix/${spray.id}`)}>{w.mixTank}</Button>}
      <DoneMark spray={spray} quiet={mixable || spray.date !== today()} />
    </>
  )
}

/** Reads passages aloud. `item` is the id of the product that is being read. */
export function useListen() {
  const { w, lang } = useLang()
  const { status, item, speak, stop } = useSpeaker(lang)
  const speaking = status === 'speaking'
  const Sound = speaking ? Square : Volume2
  return {
    item,
    stop,
    note: status === 'noVoice' && <Note tone="care">{w.noVoice}</Note>,
    button: (passages) => (
      <Tap onPress={() => (speaking ? stop() : speak(passages()))} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 48, borderRadius: 16, borderTopRightRadius: 4, paddingHorizontal: 18, backgroundColor: colors.lime }}>
        <Sound size={25} strokeWidth={2.2} color={colors.ink} />
        <T size={19} weight="bold">
          {speaking ? w.stop : w.listen}
        </T>
      </Tap>
    ),
  }
}

/** The products of a spray with their amounts, and what the consultant wrote. The one that is read aloud is marked. */
export function Products({ spray, item }) {
  const { w } = useLang()
  return (
    <View style={{ gap: 8 }}>
      {spray.products.map((p, i) => (
        <Row key={p.id} style={{ minHeight: 76, borderRadius: 16, overflow: 'hidden', paddingRight: 16, backgroundColor: item === p.id ? colors.lime : colors.page }}>
          <View style={{ width: 7, alignSelf: 'stretch', backgroundColor: mixColor(i) }} />
          <View style={{ flex: 1, paddingVertical: 10 }}>
            <T size={19} weight="medium" style={{ lineHeight: 26 }}>
              {p.productName}
            </T>
            <T size={17} color={item === p.id ? colors.ink : colors.soft} style={{ lineHeight: 24 }}>
              {spray.waterLitres > 0 && spray.waterLitres !== spray.doseLitres && !isStrength(p.unit) ? w.perWater(amount(p.dose, p.unit, w.units), number(spray.doseLitres)) : typeName(p.productType, w)}
            </T>
          </View>
          <T size={27} weight="big">
            {amount(p.total, p.unit, w.units)}
          </T>
        </Row>
      ))}
      {spray.products.some((p) => isStrength(p.unit)) && <Note tone="care">{w.ppmInfo}</Note>}
      {spray.instructions && <Note tone="care">{`${w.note}: ${spray.instructions}`}</Note>}
    </View>
  )
}

const stubs = { coming: colors.vine, today: colors.sun, given: colors.leaf, missed: colors.redPale }
/** Where a ticket would be torn off */
const Notch = ({ edge, behind }) => <View style={{ position: 'absolute', right: -10, [edge]: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: behind }} />

/** The dotted line to tear along */
const Perforation = () => (
  <View style={{ position: 'absolute', right: -1, top: 16, bottom: 16, justifyContent: 'space-between' }}>
    {Array.from({ length: 7 }, (_, i) => (
      <View key={i} style={{ width: 2.5, height: 4, borderRadius: 1.5, backgroundColor: colors.white, opacity: 0.75 }} />
    ))}
  </View>
)

/** Spray or drip fertilizer. A dot shows which of them has something to give today. */
export function KindSwitch({ sprays, drip, onChange }) {
  const { w } = useLang()
  const due = (kind) => ofKind(sprays, kind).some((s) => s.date === today() && !s.doneOn) && w.visitIn(0)
  return (
    <Card leaf style={{ padding: 8 }}>
      <Switch
        label={`${w.spray}, ${w.drip}`}
        value={drip}
        onChange={onChange}
        options={[
          [false, w.spray, SprayCan, due(false)],
          [true, w.drip, Waves, due(true)],
        ]}
      />
    </Card>
  )
}

/** Marks a spray of today or before as given, without opening it. `wide` puts it under the ticket, for a narrow phone. */
function GivenButton({ spray, wide }) {
  const { w, lang } = useLang()
  const mark = useMark()
  const drip = isDrip(spray)
  return (
    <View style={wide ? { padding: 10, paddingTop: 0, marginTop: 10 } : { justifyContent: 'center', paddingRight: 10 }}>
      <Tap
        accessibilityLabel={`${drip ? w.markDrip : w.markDone}, ${sprayDay(spray, lang)}`}
        onPress={() => mark(spray, true, true)}
        style={[
          { borderRadius: 16, borderTopRightRadius: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: spray.date === today() ? colors.lime : colors.mint },
          wide ? { minHeight: 52, flexDirection: 'row', gap: 10 } : { minWidth: 72, minHeight: 66, paddingHorizontal: 8 },
        ]}
      >
        <Check size={25} color={colors.vine} strokeWidth={3.2} />
        <T size={wide ? 19 : 17} weight="bold" color={colors.vine} style={{ lineHeight: wide ? 27 : 23, paddingTop: wide ? 3 : 0 }}>
          {drip ? w.givenDrip : w.given}
        </T>
      </Tap>
    </View>
  )
}

/** A spray as a ticket: its date on the coloured stub, and what is given on it. `behind` is the colour the ticket lies on.
 * `sorted` is for lists of one kind, which need no "Drip fertilizer" on every ticket. `plain` is without the button to mark it as given. */
export function Ticket({ spray, behind = colors.page, sorted, plain, onPress }) {
  const { w, lang } = useLang()
  const narrow = useWindowDimensions().width < 380
  const drip = isDrip(spray)
  const state = spray.doneOn ? 'given' : spray.date === today() ? 'today' : spray.date > today() ? 'coming' : 'missed'
  const stub = drip && state === 'coming' ? colors.drip : stubs[state]
  const text = state === 'missed' ? tones.bad : textOn(stub)
  const [date, month] = day(spray.date, lang).split(' ')
  const detail = [drip && !sorted && w.drip, state === 'missed' ? w.dayStates.missed : inShort(spray, w)].filter(Boolean).join(', ')
  return (
    <View style={{ flexDirection: narrow ? 'column' : 'row', borderRadius: 18, overflow: 'hidden', backgroundColor: behind === colors.white ? colors.page : colors.white }}>
      <Tap accessibilityLabel={`${sprayDay(spray, lang)}, ${detail}`} onPress={onPress} style={{ flexGrow: 1, flexShrink: 1, flexDirection: 'row', minHeight: 86 }}>
        <View style={{ width: 78, alignItems: 'center', justifyContent: 'center', backgroundColor: stub }}>
          <T size={30} weight="big" color={text} style={{ lineHeight: 36 }}>
            {date}
          </T>
          <T size={16} weight="medium" color={text} style={{ lineHeight: 22 }}>
            {month}
          </T>
          <Perforation />
          <Notch edge="top" behind={behind} />
          <Notch edge="bottom" behind={behind} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', paddingLeft: 20, paddingRight: 6, paddingVertical: 10 }}>
          <T size={21} weight="bold" style={{ lineHeight: 28 }}>
            {spray.day === null ? day(spray.date, lang) : w.plotDay(spray.day)}
          </T>
          <T size={17} color={state === 'missed' ? tones.bad : colors.soft} style={{ lineHeight: 24 }}>
            {detail}
          </T>
        </View>
        {(state === 'given' || state === 'coming') && (
          <View style={{ justifyContent: 'center', paddingRight: 14 }}>
            {state === 'given' ? (
              <Pop>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.leaf, alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={24} color={colors.white} strokeWidth={3.4} />
                </View>
              </Pop>
            ) : (
              <ChevronRight size={25} color={colors.edge} strokeWidth={2.2} />
            )}
          </View>
        )}
      </Tap>
      {!plain && (state === 'today' || state === 'missed') && <GivenButton spray={spray} wide={narrow} />}
    </View>
  )
}
