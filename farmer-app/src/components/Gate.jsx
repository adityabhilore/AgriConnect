import { useFocusEffect } from 'expo-router'
import { setStatusBarStyle } from 'expo-status-bar'
import { ArrowRight, Eye, EyeOff } from 'lucide-react-native'
import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Image, KeyboardAvoidingView, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { useLang } from '../lib/lang'
import { colors, fonts, MAX_WIDTH } from '../lib/theme'
import { languages } from '../lib/words'
import Farm from './Farm'
import { Tap } from './motion'
import { Row, Shade, T, Title } from './ui'

const HILL = 88 // how far the ground reaches over the photo
const DEEP = 470 // how far down the rows can be seen
const ROWS = 15

/** The planted rows run from a point behind the hill towards the farmer, and bend a little on the way. */
export const planted = (width, side, from = 0.7, deep = DEEP) =>
  Array.from({ length: ROWS * 2 + 1 }, (_, i) => i - ROWS)
    .filter((i) => Math.abs(i) % 2 === side)
    .map((i) => {
      const [x, far] = [width * from, i * width * 0.2]
      return `M${x + i * 5} ${12 + Math.abs(i) * 1.5}Q${x + far * 0.36} ${deep * 0.3} ${x + far} ${deep}`
    })
    .join('')

/** A green hill with its rows of vines, in front of the photo */
function Hill({ width }) {
  const top = `M0 52C${width * 0.26} 42 ${width * 0.42} 6 ${width * 0.7} 6C${width * 0.84} 6 ${width * 0.93} 14 ${width} 26`
  return (
    <Svg width={width} height={DEEP} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none" aria-hidden>
      <Defs>
        <LinearGradient id="calm" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.05" stopColor={colors.vine} stopOpacity="0" />
          <Stop offset="0.62" stopColor={colors.vine} stopOpacity="0.9" />
          <Stop offset="1" stopColor={colors.vine} stopOpacity="1" />
        </LinearGradient>
        <LinearGradient id="side" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0.1" stopColor={colors.vine} stopOpacity="0.92" />
          <Stop offset="0.75" stopColor={colors.vine} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={`${top}V${DEEP}H0Z`} fill={colors.vine} />
      <Path d={planted(width, 0)} stroke={colors.lime} strokeOpacity={0.55} strokeWidth={1.2} fill="none" />
      <Path d={planted(width, 1)} stroke={colors.lime} strokeOpacity={0.6} strokeWidth={3.4} strokeLinecap="round" strokeDasharray="0.1 9" fill="none" />
      <Path d={`${top}V${DEEP}H0Z`} fill="url(#side)" />
      <Rect y={60} width={width} height={DEEP - 60} fill="url(#calm)" />
      <Path d={top} stroke={colors.lime} strokeWidth={3} fill="none" />
    </Svg>
  )
}

/** The three languages, small, on the photo */
function Languages() {
  const { w, lang, setLang } = useLang()
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={w.language} style={{ flexDirection: 'row', alignSelf: 'flex-end', padding: 4, borderRadius: 17, borderTopRightRadius: 6, backgroundColor: 'rgba(7, 36, 21, 0.8)' }}>
      {Object.entries(languages).map(([key, name]) => (
        <Pressable
          key={key}
          accessibilityRole="radio"
          accessibilityState={{ checked: key === lang }}
          aria-checked={key === lang}
          onPress={() => setLang(key)}
          style={{ minHeight: 44, minWidth: 66, paddingHorizontal: 12, borderRadius: 13, borderTopRightRadius: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: key === lang ? colors.lime : 'transparent' }}
        >
          <T size={17} weight="bold" color={key === lang ? colors.ink : colors.white}>
            {name}
          </T>
        </Pressable>
      ))}
    </View>
  )
}

/** The screens before the farm: the vineyard on top, and what to fill in on the ground in front of it */
export default function Gate({ title, size = 30, detail, children }) {
  const { width, height: phone } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const height = Math.round(Math.max(236, Math.min(400, phone * 0.37)))
  useFocusEffect(useCallback(() => setStatusBarStyle('light'), []))
  // The ground comes up once
  const up = useSharedValue(70)
  useEffect(() => {
    up.value = withTiming(0, { duration: 750, easing: Easing.out(Easing.cubic) })
  }, [up])
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: up.value }] }))
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.vine }} behavior="padding">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
        <View style={{ height }}>
          <Farm height={height} />
          <Shade top={0.55} bottom={0} />
          <View style={{ position: 'absolute', top: insets.top + 12, right: 18, left: 18 }}>
            <Languages />
          </View>
        </View>
        <Animated.View style={[{ flexGrow: 1, marginTop: -HILL }, rise]}>
          <Hill width={width} />
          <View style={{ width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 26, paddingBottom: insets.bottom + 26, gap: 20 }}>
            <View>
              <View style={{ width: 82, height: 82, marginBottom: 6, borderRadius: 26, borderTopRightRadius: 7, overflow: 'hidden', borderWidth: 3, borderColor: colors.lime, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
                <Image source={require('../../assets/icon-foreground.png')} style={{ width: 128, height: 128 }} aria-hidden />
              </View>
              <Title size={size} color={colors.white}>
                {title}
              </Title>
              <T size={18} color={colors.white} style={{ lineHeight: 26 }}>
                {detail}
              </T>
            </View>
            {children}
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/** One line to fill in: an icon, `before` what is typed, and for a password an eye to look at it */
export function Field({ icon: Icon, label, before, hint, secret, ...props }) {
  const { w } = useLang()
  const [focused, setFocused] = useState(false)
  const [shown, setShown] = useState(false)
  const See = shown ? EyeOff : Eye
  return (
    <View style={{ gap: 5 }}>
      <T size={17} weight="medium" color={colors.white}>
        {label}
      </T>
      <Row style={{ minHeight: 62, gap: 0, borderRadius: 18, borderTopRightRadius: 6, borderWidth: 3, borderColor: focused ? colors.lime : colors.white, backgroundColor: colors.white, paddingLeft: 13 }}>
        <Icon size={24} color={colors.leaf} strokeWidth={2.1} />
        {before && (
          <T size={20} weight="medium" color={colors.soft} style={{ marginLeft: 10 }}>
            {before}
          </T>
        )}
        <TextInput
          accessibilityLabel={label}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={secret && !shown}
          maxFontSizeMultiplier={1.25}
          style={{ flex: 1, minWidth: 0, minHeight: 56, paddingLeft: 10, paddingRight: 12, paddingVertical: 8, fontFamily: fonts.medium, fontSize: 21, color: colors.ink, outlineStyle: 'none' }}
          {...props}
        />
        {secret && (
          <Pressable accessibilityRole="button" accessibilityLabel={shown ? w.hidePassword : w.showPassword} onPress={() => setShown(!shown)} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
            <See size={25} color={colors.vine} strokeWidth={2} />
          </Pressable>
        )}
      </Row>
      {hint && (
        <T size={16} color={colors.white}>
          {hint}
        </T>
      )}
    </View>
  )
}

/** The lime button that opens the farm */
export const Enter = ({ busy, onPress, children }) => (
  <Tap disabled={busy} onPress={onPress} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 20, borderRadius: 20, borderTopRightRadius: 6, backgroundColor: colors.lime }}>
    {busy ? (
      <ActivityIndicator color={colors.vine} />
    ) : (
      <>
        <T size={22} weight="big" color={colors.vine} style={{ flexShrink: 1 }}>
          {children}
        </T>
        <ArrowRight size={26} color={colors.vine} strokeWidth={2.6} />
      </>
    )}
  </Tap>
)
