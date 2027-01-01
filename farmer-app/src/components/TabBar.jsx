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
    <View style={{ width: 68, height: 38, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 68, height: 38, borderRadius: 14, borderTopRightRadius: 4, backgroundColor: colors.vine }, grow]} />
      <View style={{ zIndex: 1 }}>
        <Icon size={25} color={focused ? colors.lime : colors.vine} fill={focused ? 'transparent' : colors.mint} strokeWidth={1.9} />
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
    tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, marginTop: 3 },
    tabBarIconStyle: { width: 68, height: 38 },
    tabBarStyle: { height: 92 + insets.bottom, paddingTop: 10, paddingBottom: 8 + insets.bottom, borderTopWidth: 0, backgroundColor: colors.white, elevation: 0, boxShadow: '0 -4px 18px rgba(16, 50, 32, 0.10)' },
  }
}
