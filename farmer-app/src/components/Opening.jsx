import { useCallback, useEffect, useRef, useState } from 'react'
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { colors } from '../lib/theme'
import { planted } from './Gate'
import { T } from './Text'

/*
 * The first moment of the app: the bunch of the app icon ducks, jumps, and lands on the hill. The sun comes up behind it,
 * the rows of the vineyard run out from under it, and it jumps away with the screen. It starts as the same picture
 * the phone shows while the app loads: the bunch in the middle of vine green.
 */

// Milliseconds from the start
const DUCK = 220
const UP = 400
const LAND = 960
const HOP = 1240 // it bounces once more, small
const LEAVE = 2050
const GONE = 460 // how long the screen takes to leave

const SIZE = 180 // as `imageWidth` of the splash screen in app.json
const FOOT = SIZE * 0.773 // where the lowest berry is in the picture
const BIG = 2.35 // how much it grows in the air
const EDGE = 54

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }

/** How high it is, and how much it is pressed together (or stretched, below 0) */
function jump(ms, height) {
  'worklet'
  const arc = (from, to) => {
    const part = (ms - from) / (to - from)
    return part > 0 && part < 1 ? 4 * part * (1 - part) : 0
  }
  const y = -height * arc(UP, LAND) - height * 0.11 * arc(LAND, HOP)
  let pressed = 0
  if (ms < UP) pressed = interpolate(ms, [DUCK, UP - 50, UP], [0, 0.17, -0.06], clamp)
  else if (ms < LAND) pressed = -0.09 * Math.abs(1 - (2 * (ms - UP)) / (LAND - UP))
  else pressed = 0.2 * Math.exp(-(ms - LAND) / 130) * Math.cos((ms - LAND) / 62)
  if (ms > LEAVE - 170) pressed = interpolate(ms, [LEAVE - 170, LEAVE - 30, LEAVE], [0, 0.15, 0], clamp)
  return { y, pressed }
}

export default function Opening() {
  const still = useReducedMotion()
  const { width, height } = useWindowDimensions()
  const [over, setOver] = useState(false)
  const ms = useSharedValue(0)
  const left = useSharedValue(0)
  const timers = useRef([])

  const leave = useCallback(() => {
    timers.current.forEach(clearTimeout)
    left.value = withTiming(1, { duration: GONE, easing: Easing.in(Easing.cubic) })
    timers.current = [setTimeout(() => setOver(true), GONE + 40)]
  }, [left])

  useEffect(() => {
    if (still) return
    ms.value = withTiming(LEAVE, { duration: LEAVE, easing: Easing.linear })
    timers.current = [setTimeout(leave, LEAVE)]
    return () => timers.current.forEach(clearTimeout)
  }, [still, ms, leave])

  const high = Math.min(230, height * 0.27)
  const disc = Math.min(310, width * 0.8, height * 0.42)
  const big = (BIG * disc) / 310
  const ground = Math.round(height / 2 + 56)
  const bunch = useAnimatedStyle(() => {
    const { y, pressed } = jump(ms.value, high)
    const size = interpolate(ms.value, [UP, LAND], [1, big], clamp)
    const down = interpolate(ms.value, [UP, LAND], [0, ground - (height / 2 - SIZE / 2 + FOOT)], clamp)
    return { transform: [{ translateY: down + y - left.value * 60 }, { scaleX: size * (1 + pressed * 0.8) }, { scaleY: size * (1 - pressed) }] }
  })
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(ms.value, [LAND - 60, LAND + 70, LAND + 230, LAND + 420], [disc, disc * 0.3, -9, 0], clamp) }] }))
  const hill = useAnimatedStyle(() => ({ opacity: ms.value < LAND ? 0 : 1, transform: [{ scaleX: interpolate(ms.value, [LAND, LAND + 260], [0, 1], clamp) }] }))
  const rows = useAnimatedStyle(() => {
    const part = interpolate(ms.value, [LAND, LAND + 480], [1, 0], clamp)
    return { opacity: ms.value < LAND ? 0 : 1, transform: [{ scale: 1 - part * part * part }] }
  })
  const name = useAnimatedStyle(() => {
    const part = interpolate(ms.value, [LAND + 90, LAND + 430], [1, 0], clamp)
    return { opacity: 1 - part, transform: [{ translateY: part * part * 36 }] }
  })
  const screen = useAnimatedStyle(() => ({ transform: [{ translateY: -left.value * (height + EDGE + 60) }] }))

  if (still || over) return null
  const deep = height - ground + 60
  return (
    <Animated.View testID="opening" style={[StyleSheet.absoluteFill, { zIndex: 10 }, screen]} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Under the screen: the curved edge that is seen when it leaves */}
      <Svg width={width} height={EDGE} style={{ position: 'absolute', top: '100%', left: 0, marginTop: -1 }} pointerEvents="none">
        <Path d={`M0 0H${width}Q${width / 2} ${EDGE * 1.9} 0 0Z`} fill={colors.vine} />
        <Path d={`M0 0Q${width / 2} ${EDGE * 1.9} ${width} 0`} stroke={colors.lime} strokeWidth={4} fill="none" />
      </Svg>
      <Pressable style={{ flex: 1, overflow: 'hidden', backgroundColor: colors.vine }} onPress={leave} focusable={false}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ground, overflow: 'hidden' }}>
          <Animated.View style={[{ position: 'absolute', alignSelf: 'center', left: (width - disc) / 2, bottom: -disc * 0.17, width: disc, height: disc, borderRadius: disc / 2, backgroundColor: colors.lime }, sun]} />
        </View>
        <Animated.View style={[{ position: 'absolute', left: 0, top: ground, width, height: deep, transformOrigin: 'top' }, rows]}>
          <Svg width={width} height={deep}>
            <Defs>
              <LinearGradient id="near" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.vine} stopOpacity="0.2" />
                <Stop offset="0.18" stopColor={colors.vine} stopOpacity="1" />
                <Stop offset="0.36" stopColor={colors.vine} stopOpacity="1" />
                <Stop offset="1" stopColor={colors.vine} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Path d={planted(width, 0, 0.5, deep)} stroke={colors.lime} strokeOpacity={0.85} strokeWidth={1.4} fill="none" />
            <Path d={planted(width, 1, 0.5, deep)} stroke={colors.lime} strokeOpacity={0.95} strokeWidth={4} strokeLinecap="round" strokeDasharray="0.1 10" fill="none" />
            <Rect width={width} height={deep} fill="url(#near)" />
          </Svg>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: ground - 1.5, height: 3, backgroundColor: colors.lime }, hill]} />
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: ground + 34, alignItems: 'center' }, name]}>
          <T size="hero" weight="big" color={colors.white}>
            AgriConnect
          </T>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: (width - SIZE) / 2, top: height / 2 - SIZE / 2, width: SIZE, height: SIZE, transformOrigin: [SIZE / 2, FOOT, 0] }, bunch]}>
          <Image source={require('../../assets/icon-foreground.png')} style={{ width: SIZE, height: SIZE }} fadeDuration={0} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  )
}
