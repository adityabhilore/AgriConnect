import { useEffect, useId } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { colors, levels } from '../lib/theme'
import { FIRST, LAST } from '../lib/weather'

/* Everything here is drawn from numbers: fields with their crop rows, the dial of a season, the arc of the sun. */

const round = (n) => Math.round(n * 10) / 10
const line = (a, b) => `M${round(a[0])} ${round(a[1])}L${round(b[0])} ${round(b[1])}`
/** A point on a circle. 0 degrees is at the top, and it goes round like a clock. */
const at = (middle, radius, degrees) => [middle[0] + radius * Math.sin((degrees * Math.PI) / 180), middle[1] - radius * Math.cos((degrees * Math.PI) / 180)]
/** Short lines that point to the middle of a circle */
const ticks = (middle, from, to, all) => all.map((degrees) => line(at(middle, from, degrees), at(middle, to, degrees))).join('')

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
export function Fields() {
  const id = useId().replace(/\W/g, '')
  return (
    <Svg width="100%" height="100%" viewBox="0 0 464 240" preserveAspectRatio="xMaxYMid slice" style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Defs>
        <LinearGradient id={`calm${id}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0.4" stopColor={colors.vine} stopOpacity="1" />
          <Stop offset="0.95" stopColor={colors.vine} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={sown} fill={colors.lime} fillOpacity={0.07} />
      <Path d={rows} stroke={colors.lime} strokeOpacity={0.34} strokeWidth={1} />
      <Path d={edges} stroke={colors.lime} strokeOpacity={0.5} strokeWidth={1.2} fill="none" />
      <Rect width="464" height="240" fill={`url(#calm${id})`} />
    </Svg>
  )
}

/** Turns once from 0 to `to` degrees and stays there */
function Hand({ to, children }) {
  const turn = useSharedValue(0)
  useEffect(() => {
    turn.value = withDelay(250, withTiming(to, { duration: 1100, easing: Easing.out(Easing.cubic) }))
  }, [turn, to])
  const move = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }))
  return (
    <Animated.View style={[StyleSheet.absoluteFill, move]} pointerEvents="none">
      {children}
    </Animated.View>
  )
}

/**
 * The season round a photo: a tick for every second day, longer ones where a new stage starts.
 * What is behind is green, and the hand stands on today. Without `days` it is only a frame.
 */
export function SeasonDial({ size = 112, day = 0, days = 0, starts = [], photo }) {
  const middle = [size / 2, size / 2]
  const out = size / 2 - 1
  const all = Array.from({ length: 75 }, (_, i) => i * 4.8)
  const today = days ? Math.min(1, day / days) * 360 : 0
  const inside = size - 32
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} aria-hidden>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={middle[0]} cy={middle[1]} r={inside / 2 + 3} stroke={colors.line} strokeWidth={1.5} fill="none" />
        <Path
          d={ticks(
            middle,
            out - 6,
            out,
            all.filter((a) => a > today || !days),
          )}
          stroke={colors.edge}
          strokeOpacity={0.55}
          strokeWidth={1.4}
        />
        <Path
          d={ticks(
            middle,
            out - 6,
            out,
            all.filter((a) => days && a <= today),
          )}
          stroke={colors.leaf}
          strokeWidth={2.2}
        />
        {days > 0 && (
          <Path
            d={ticks(
              middle,
              out - 10,
              out,
              starts.map((start) => (start / days) * 360),
            )}
            stroke={colors.vine}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        )}
      </Svg>
      <Image source={photo} style={{ width: inside, height: inside, borderRadius: inside / 2 }} resizeMode="cover" />
      {days > 0 && (
        <Hand to={today}>
          <View style={{ alignSelf: 'center', marginTop: 1, width: 13, height: 13, borderRadius: 7, borderWidth: 3, borderColor: colors.white, backgroundColor: colors.vine, boxShadow: '0 1px 4px rgba(16, 50, 32, 0.45)' }} />
        </Hand>
      )}
    </View>
  )
}

const reach = { good: 1, care: 0.64, bad: 0.34 }
const COUNT = LAST - FIRST + 1

/**
 * The day as the arc of the sun, from morning on the left to evening on the right. Long green rays are good hours for spraying,
 * short grey ones are not. Hours that are over are pale. With `now` the sun stands at this hour.
 */
export function SunDial({ width, hours, from, now }) {
  const height = width / 2 + 7
  const middle = [width / 2, width / 2 + 2]
  const out = width / 2 - 13
  const inside = out * 0.42
  const angle = (hour) => -90 + ((hour - FIRST + 0.5) / COUNT) * 180
  return (
    <View style={{ width, height, overflow: 'hidden' }} aria-hidden>
      <Svg width={width} height={height}>
        <Path d={`M${middle[0] - out - 7} ${middle[1]}A${out + 7} ${out + 7} 0 0 1 ${middle[0] + out + 7} ${middle[1]}`} stroke={colors.vine} strokeOpacity={0.25} strokeWidth={1.2} fill="none" />
        <Path
          d={ticks(
            middle,
            out + 4,
            out + 7,
            Array.from({ length: COUNT * 2 + 1 }, (_, i) => -90 + (i * 90) / COUNT),
          )}
          stroke={colors.vine}
          strokeOpacity={0.45}
          strokeWidth={1.2}
        />
        {hours.map((h) => {
          const [a, b] = [at(middle, inside, angle(h.at)), at(middle, inside + (out - inside) * reach[h.level], angle(h.at))]
          return <Line key={h.at} x1={round(a[0])} y1={round(a[1])} x2={round(b[0])} y2={round(b[1])} stroke={levels[h.level]} strokeOpacity={h.at < from ? 0.35 : 1} strokeWidth={width * 0.05} strokeLinecap="round" />
        })}
        <Path d={`M${middle[0] - inside * 0.6} ${middle[1]}A${inside * 0.6} ${inside * 0.6} 0 0 1 ${middle[0] + inside * 0.6} ${middle[1]}Z`} fill={colors.mint} />
        <Line x1={0} x2={width} y1={middle[1]} y2={middle[1]} stroke={colors.vine} strokeOpacity={0.25} strokeWidth={1.2} />
      </Svg>
      {now !== undefined && now >= FIRST && now <= LAST && (
        <View style={{ position: 'absolute', left: 0, top: 2, width, height: width }}>
          <Hand to={angle(now)}>
            <View style={{ alignSelf: 'center', width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: colors.white, backgroundColor: colors.sun, boxShadow: '0 1px 4px rgba(16, 50, 32, 0.4)' }} />
          </Hand>
        </View>
      )}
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
