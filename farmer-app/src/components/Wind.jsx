import { useFocusEffect } from 'expo-router'
import { ArrowUp } from 'lucide-react-native'
import { useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { useLang } from '../lib/lang'
import { colors } from '../lib/theme'
import { Fields } from './Geometry'
import { T } from './Text'

/** Under this many km/h nothing moves in the field */
export const CALM = 1

/** Points to where the wind blows. The weather service says where it comes from. */
export const WindArrow = ({ from, size = 20, color = colors.leaf }) => (
  <View style={{ transform: [{ rotate: `${from + 180}deg` }] }}>
    <ArrowUp size={size} color={color} strokeWidth={2.6} />
  </View>
)

// Each arrow: how far from the middle line, and where on its way it starts
const lanes = [
  [-0.36, 0.1],
  [-0.36, 0.62],
  [-0.12, 0.38],
  [-0.12, 0.88],
  [0.12, 0.16],
  [0.12, 0.7],
  [0.36, 0.46],
  [0.36, 0.96],
]

function Gust({ size, side, start, way }) {
  const go = useAnimatedStyle(() => {
    const at = (start + way.value) % 1
    return { opacity: Math.min(1, at * 5, (1 - at) * 5), transform: [{ translateY: (0.5 - at) * size }] }
  })
  return (
    <Animated.View style={[{ position: 'absolute', left: size / 2 + side * size - 9, top: size / 2 - 17, width: 18, alignItems: 'center' }, go]}>
      <ArrowUp size={18} color={colors.lime} strokeWidth={3} />
      <View style={{ width: 2.6, height: 16, marginTop: -5, borderRadius: 2, backgroundColor: colors.lime, opacity: 0.55 }} />
    </Animated.View>
  )
}

/** The field from the air, north at the top, with arrows that drift the way the wind blows: faster with more wind, and still when there is none. */
export function WindField({ from, speed, size = 148 }) {
  const { w } = useLang()
  const still = useReducedMotion() || speed < CALM
  const way = useSharedValue(0)
  const duration = Math.round(9000 / (1 + Math.min(speed, 40) / 9))
  useFocusEffect(
    useCallback(() => {
      if (still) return undefined
      way.value = 0
      way.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1)
      return () => cancelAnimation(way)
    }, [still, duration, way]),
  )
  const middle = size / 2 - 13
  const letters = [{ top: 5, left: middle }, { right: 5, top: middle }, { bottom: 5, left: middle }, { left: 5, top: middle }]
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colors.vine }} aria-hidden importantForAccessibility="no-hide-descendants">
      <Fields />
      {speed >= CALM && (
        <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${from + 180}deg` }] }]}>
          {lanes.map(([side, start]) => (
            <Gust key={`${side} ${start}`} size={size} side={side} start={start} way={way} />
          ))}
        </View>
      )}
      <View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, borderWidth: 3, borderColor: colors.lime }]} />
      {w.directionLetters.map((letter, i) => (
        <View key={i} style={[{ position: 'absolute', width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.vine }, letters[i]]}>
          <T size={15} weight="bold" center color={colors.white} style={{ lineHeight: 22 }}>
            {letter}
          </T>
        </View>
      ))}
    </View>
  )
}
