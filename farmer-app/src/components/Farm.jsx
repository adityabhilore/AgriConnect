import { useEffect } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { farmPhoto } from '../lib/photos'

/** The grape farm over the full width, for every farmer. It comes a little closer once, when the app opens. */
export default function Farm({ height }) {
  const near = useSharedValue(1)
  useEffect(() => {
    near.value = withTiming(1.07, { duration: 4500, easing: Easing.out(Easing.cubic) })
  }, [near])
  const closer = useAnimatedStyle(() => ({ transform: [{ scale: near.value }] }))
  return (
    <View style={{ height, overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, closer]}>
        <Image source={farmPhoto} style={{ width: '100%', height: '100%' }} resizeMode="cover" aria-hidden />
      </Animated.View>
    </View>
  )
}
