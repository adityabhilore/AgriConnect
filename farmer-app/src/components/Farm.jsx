import { useEffect, useState } from 'react'
import { Image, ScrollView, StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { colors } from '../lib/theme'

/** Real grape farms: vines on wires in Kerala, green grapes at Bengaluru, and a farm with black grapes */
const photos = { grape: [require('../../assets/farm/farm.webp'), require('../../assets/farm/grapes.webp')], darkgrape: [require('../../assets/farm/dark.webp')] }

/** The farm over the full width. It comes a little closer when the app opens. A swipe shows the grapes. */
export default function Farm({ height, black }) {
  const [width, setWidth] = useState(0)
  const [page, setPage] = useState(0)
  const near = useSharedValue(1)
  useEffect(() => {
    near.value = withTiming(1.07, { duration: 4500, easing: Easing.out(Easing.cubic) })
  }, [near])
  const closer = useAnimatedStyle(() => ({ transform: [{ scale: near.value }] }))
  const list = photos[black ? 'darkgrape' : 'grape']
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height, overflow: 'hidden' }}>
      <ScrollView horizontal pagingEnabled scrollEnabled={list.length > 1} showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e) => width && setPage(Math.round(e.nativeEvent.contentOffset.x / width))} style={StyleSheet.absoluteFill}>
        {list.map((photo) => (
          <View key={photo} style={{ width: width || '100%', height, overflow: 'hidden' }}>
            <Animated.View style={[StyleSheet.absoluteFill, closer]}>
              <Image source={photo} style={{ width: '100%', height: '100%' }} resizeMode="cover" aria-hidden />
            </Animated.View>
          </View>
        ))}
      </ScrollView>
      {list.length > 1 && (
        <View style={{ position: 'absolute', right: 20, bottom: 62, flexDirection: 'row', gap: 6, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: 'rgba(8, 30, 18, 0.55)' }} pointerEvents="none" aria-hidden>
          {list.map((photo, i) => (
            <View key={photo} style={{ width: i === page ? 20 : 7, height: 7, borderRadius: 4, backgroundColor: i === page ? colors.lime : colors.white }} />
          ))}
        </View>
      )}
    </View>
  )
}
