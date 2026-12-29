import { useEffect } from 'react'
import { Pressable } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated'

/*
 * Things move once to show what came or changed, or because a finger touched them, and then stand still.
 * Reanimated leaves all of it out when the phone is set to less motion.
 */

const firm = { damping: 16, stiffness: 320 }
const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

/** A button that gives way a little under the finger */
export function Tap({ style, onPressIn, onPressOut, ...props }) {
  const scale = useSharedValue(1)
  const press = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  return (
    <AnimatedPressable
      accessibilityRole="button"
      onPressIn={(e) => {
        scale.value = withSpring(0.96, firm)
        onPressIn?.(e)
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, firm)
        onPressOut?.(e)
      }}
      style={[style, press]}
      {...props}
    />
  )
}

/** Comes up from below, the first time it is shown. `after` puts cards behind each other. */
export function Rise({ after = 0, style, children }) {
  const at = useSharedValue(0)
  useEffect(() => {
    at.value = withDelay(after * 90, withSpring(1, { damping: 17, stiffness: 130 }))
  }, [at, after])
  const move = useAnimatedStyle(() => ({ opacity: Math.min(1, at.value * 1.6), transform: [{ translateY: (1 - at.value) * 70 }] }))
  return <Animated.View style={[style, move]}>{children}</Animated.View>
}

/** Pops up when `on` becomes true, and shrinks away when it is taken back */
export function Pop({ on = true, after = 0, style, children }) {
  const at = useSharedValue(0)
  useEffect(() => {
    at.value = on ? withDelay(after, withSpring(1, { damping: 19, stiffness: 240 })) : withTiming(0, { duration: 160 })
  }, [at, on, after])
  const grow = useAnimatedStyle(() => ({ transform: [{ scale: at.value }] }))
  return <Animated.View style={[style, grow]}>{children}</Animated.View>
}

/** A coloured part that grows to `size` along `side`: a bar, or the liquid in a tank */
export function Grow({ size, side = 'height', after = 0, style, children }) {
  const at = useSharedValue(0)
  useEffect(() => {
    at.value = withDelay(after, withTiming(size, { duration: 650, easing: Easing.out(Easing.cubic) }))
  }, [at, size, after])
  const grow = useAnimatedStyle(() => ({ [side]: at.value }))
  return <Animated.View style={[style, grow]}>{children}</Animated.View>
}
