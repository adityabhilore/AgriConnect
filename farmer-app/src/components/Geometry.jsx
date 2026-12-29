import { Check, Clock, X } from 'lucide-react-native'
import { useEffect, useId } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { useLang } from '../lib/lang'
import { colors, levels } from '../lib/theme'
import { FIRST, LAST } from '../lib/weather'
import { T } from './Text'

/* Everything here is drawn from numbers: fields with their crop rows, the hours of a day. */

const round = (n) => Math.round(n * 10) / 10
const line = (a, b) => `M${round(a[0])} ${round(a[1])}L${round(b[0])} ${round(b[1])}`
/** Parallel lines inside a field with straight sides */
export function cropRows(field, degrees, gap) {
  const turn = (degrees * Math.PI) / 180
  const across = ([x, y]) => x * Math.cos(turn) + y * Math.sin(turn)
  const ends = field.map(across)
  const rows = []
  for (let row = Math.min(...ends) + gap / 2; row < Math.max(...ends); row += gap) {
    const cuts = field.flatMap((a, i) => {
      const b = field[(i + 1) % field.length]
      const [from, to] = [across(a) - row, across(b) - row]
      if (from * to >= 0) return []
      const part = from / (from - to)
      return [[a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part]]
    })
    if (cuts.length === 2) rows.push(line(...cuts))
  }
  return rows.join('')
}

const outline = (field) => `M${field.map(([x, y]) => `${x} ${y}`).join('L')}Z`
/** Fields seen from the air, between two farm roads: corners, direction of the rows, distance between them */
const land = [
  [
    [
      [168, -6],
      [262, -6],
      [246, 66],
      [146, 52],
    ],
    72,
    7,
  ],
  [
    [
      [272, -6],
      [366, -6],
      [366, 40],
      [254, 68],
    ],
    20,
    6,
  ],
  [
    [
      [376, -6],
      [470, -6],
      [470, 62],
      [376, 38],
    ],
    100,
    8,
  ],
  [
    [
      [142, 62],
      [244, 77],
      [230, 142],
      [112, 128],
    ],
    -14,
    6,
  ],
  [
    [
      [254, 79],
      [366, 50],
      [378, 122],
      [241, 143],
    ],
    58,
    7,
  ],
  [
    [
      [376, 49],
      [470, 73],
      [470, 138],
      [388, 122],
    ],
    6,
    6,
  ],
  [
    [
      [108, 138],
      [228, 152],
      [214, 246],
      [70, 246],
    ],
    84,
    8,
  ],
  [
    [
      [239, 153],
      [380, 132],
      [392, 246],
      [225, 246],
    ],
    -32,
    7,
  ],
  [
    [
      [390, 132],
      [470, 148],
      [470, 246],
      [402, 246],
    ],
    66,
    6,
  ],
]
const rows = land.map(([field, degrees, gap]) => cropRows(field, degrees, gap)).join('')
const edges = land.map(([field]) => outline(field)).join('')
const sown = [1, 4, 6, 8].map((i) => outline(land[i][0])).join('')

/** The ground of a green head or card. The text side stays calm. */
export function Fields({ color = colors.vine }) {
  const id = useId().replace(/\W/g, '')
  return (
    <Svg width="100%" height="100%" viewBox="0 0 464 240" preserveAspectRatio="xMaxYMid slice" style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Defs>
        <LinearGradient id={`calm${id}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0.4" stopColor={color} stopOpacity="1" />
          <Stop offset="0.95" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={sown} fill={colors.lime} fillOpacity={0.07} />
      <Path d={rows} stroke={colors.lime} strokeOpacity={0.34} strokeWidth={1} />
      <Path d={edges} stroke={colors.lime} strokeOpacity={0.5} strokeWidth={1.2} fill="none" />
      <Rect width="464" height="240" fill={`url(#calm${id})`} />
    </Svg>
  )
}

const tall = { good: 34, care: 21, bad: 9 }
const HOURS = LAST - FIRST + 1

/**
 * The day from morning to evening, hour by hour. Tall green is good for spraying, amber is doubtful, short grey is not.
 * With `now` the sun stands over this hour, and the hours that are over are pale.
 */
export function DayBar({ hours, now }) {
  const { w } = useLang()
  return (
    <View aria-hidden>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 56 }}>
        {hours.map((h) => (
          <View key={h.at} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            {h.at === now && <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: colors.sunDeep, backgroundColor: colors.sun }} />}
            <View style={{ width: '100%', height: tall[h.level], borderRadius: 5, backgroundColor: levels[h.level], opacity: h.at < now ? 0.3 : 1 }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, borderTopWidth: 1.5, borderColor: colors.edge }}>
        {Array.from({ length: HOURS + 1 }, (_, i) => (
          <View key={i} style={{ width: 1.5, height: [0, 12 - FIRST, HOURS].includes(i) ? 8 : 4, backgroundColor: colors.edge }} />
        ))}
      </View>
      <View style={{ height: 23, flexDirection: 'row', justifyContent: 'space-between' }}>
        <T size={16} color={colors.soft} style={{ lineHeight: 23 }}>
          {w.clock(FIRST)}
        </T>
        <T size={16} color={colors.soft} center style={{ position: 'absolute', left: `${((12 - FIRST) / HOURS) * 100}%`, width: 100, marginLeft: -50, lineHeight: 23 }}>
          {w.clock(12)}
        </T>
        <T size={16} color={colors.soft} style={{ lineHeight: 23 }}>
          {w.clock(LAST + 1)}
        </T>
      </View>
    </View>
  )
}

const signs = { good: [Check, colors.leaf, colors.white], care: [Clock, colors.sun, colors.ink], bad: [X, colors.redPale, colors.red] }
/** Good, wait or not, as a sign that is understood without reading */
export function Sign({ level, size = 54 }) {
  const [Icon, ground, color] = signs[level]
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: ground }} aria-hidden>
      <Icon size={size * 0.56} color={color} strokeWidth={level === 'care' ? 2.4 : 3.2} />
    </View>
  )
}

/** How much is done, as a ruler with marks */
export function Ruler({ share, height = 26 }) {
  const part = Math.min(1, Math.max(0, share))
  const shown = useSharedValue(0)
  useEffect(() => {
    shown.value = withDelay(200, withTiming(part, { duration: 1000, easing: Easing.out(Easing.cubic) }))
  }, [shown, part])
  const grow = useAnimatedStyle(() => ({ width: `${shown.value * 100}%` }))
  return (
    <View style={{ height }} aria-hidden>
      <View style={{ height: 12, borderRadius: 6, backgroundColor: 'rgba(255, 255, 255, 0.2)', overflow: 'hidden' }}>
        <Animated.View style={[{ height: 12, borderRadius: 6, backgroundColor: colors.lime }, grow]} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 5, marginTop: 5 }}>
        {Array.from({ length: 41 }, (_, i) => (
          <View key={i} style={{ width: 1.5, height: i % 10 === 0 ? 9 : 5, borderRadius: 1, backgroundColor: colors.lime, opacity: i / 40 <= part ? 0.95 : 0.35 }} />
        ))}
      </View>
    </View>
  )
}
