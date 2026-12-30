import { useEffect } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { farmPhoto } from '../lib/photos'
import { colors } from '../lib/theme'

const SHAPE = 580 / 344 // of the photo

/**
 * The grape farm over the full width, for every farmer. It is shown as wide as it fits, with the sky and the end of the rows always in it.
 * `ground` is how much of the height stays green under the photo, for text that would cover the farm.
 * The photo moves back a little once, when the app opens, and rests on the whole picture.
 */
export default function Farm({ height, ground = 0 }) {
  const { width } = useWindowDimensions()
  const near = useSharedValue(1.07)
  useEffect(() => {
    near.value = withTiming(1, { duration: 4500, easing: Easing.out(Easing.cubic) })
  }, [near])
  const back = useAnimatedStyle(() => ({ transform: [{ scale: near.value }] }))
  const seen = Math.round(height - ground)
  const high = Math.max(seen, width / SHAPE)
  const wide = high * SHAPE
  return (
    <View style={{ height, overflow: 'hidden', backgroundColor: colors.vine }}>
      <View style={{ height: seen, overflow: 'hidden' }}>
        <Animated.Image source={farmPhoto} style={[{ position: 'absolute', width: wide, height: high, left: (width - wide) * 0.7, top: (seen - high) * 0.3 }, back]} resizeMode="cover" aria-hidden />
        {ground > 0 && (
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="toGround" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0.48" stopColor={colors.vine} stopOpacity="0" />
                <Stop offset="0.64" stopColor={colors.vine} stopOpacity="0.36" />
                <Stop offset="0.84" stopColor={colors.vine} stopOpacity="0.78" />
                <Stop offset="1" stopColor={colors.vine} stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#toGround)" />
          </Svg>
        )}
      </View>
    </View>
  )
}
