import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, fonts } from '../lib/theme'

/** The open part stands on dark green with a lime icon. The others are green lines with a light green inside. */
function TabIcon({ icon: Icon, focused }) {
  const at = useSharedValue(focused ? 1 : 0)
  useEffect(() => {
    at.value = focused ? withSpring(1, { damping: 15, stiffness: 260 }) : withTiming(0, { duration: 140 })
  }, [at, focused])
  const grow = useAnimatedStyle(() => ({ opacity: Math.min(1, at.value), transform: [{ scaleX: 0.4 + at.value * 0.6 }] }))
  return (
    <View style={{ width: 60, height: 32, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 60, height: 32, borderRadius: 16, backgroundColor: colors.vine }, grow]} />
      <View style={{ zIndex: 1 }}>
        <Icon size={24} color={focused ? colors.lime : colors.vine} fill={focused ? 'transparent' : colors.mint} strokeWidth={1.9} />
      </View>
    </View>
  )
}

export const tab = (icon) => ({ tabBarIcon: ({ focused }) => <TabIcon icon={icon} focused={focused} /> })

/** How the footer looks, for farmers and for the consultant */
export function useTabOptions() {
  const insets = useSafeAreaInsets()
  return {
    headerShown: false,
    sceneStyle: { backgroundColor: colors.page },
    tabBarActiveTintColor: colors.vine,
    tabBarInactiveTintColor: colors.soft,
    tabBarLabelPosition: 'below-icon',
    tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 23, marginTop: 1 },
    tabBarIconStyle: { width: 60, height: 32 },
    tabBarStyle: { height: 72 + insets.bottom, paddingTop: 7, paddingBottom: 4 + insets.bottom, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white, elevation: 0 },
  }
}
