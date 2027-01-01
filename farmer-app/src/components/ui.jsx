import { useFocusEffect, usePathname, useRouter } from 'expo-router'
import { setStatusBarStyle } from 'expo-status-bar'
import { ArrowLeft, ChevronRight, CircleCheck, Info, TriangleAlert } from 'lucide-react-native'
import { useCallback, useId, useImperativeHandle, useRef, useState } from 'react'
import { ActivityIndicator, Image, KeyboardAvoidingView, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native'
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { errorText, useLang } from '../lib/lang'
import { colors, fonts, MAX_WIDTH, pales, raised, tones } from '../lib/theme'
import { Fields } from './Geometry'
import { Tap } from './motion'
import { OfflineLine } from './Offline'
import { T } from './Text'

export { T }

export const Title = (props) => <T size={32} weight="big" accessibilityRole="header" {...props} />
export const Heading = (props) => <T size={24} weight="bold" accessibilityRole="header" {...props} />

/** The main button of a screen is filled. `quiet` ones next to it are pale. */
export function Button({ quiet, busy, icon: Icon, children, style, ...props }) {
  const fill = quiet ? colors.mint : colors.vine
  const color = quiet ? colors.vine : colors.white
  return (
    <Tap disabled={busy} style={[styles.button, { backgroundColor: fill }, style]} {...props}>
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <Row style={{ gap: 10 }}>
          {Icon && <Icon size={22} color={color} strokeWidth={2.2} />}
          <T size={19} weight="bold" color={color} center style={{ flexShrink: 1 }}>
            {children}
          </T>
        </Row>
      )}
    </Tap>
  )
}

export function Input({ label, hint, style, onBlur, ...props }) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      <T weight="medium">{label}</T>
      <TextInput
        accessibilityLabel={label}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          onBlur?.()
        }}
        style={[styles.input, focused && { borderColor: colors.vine, borderWidth: 2.5, paddingHorizontal: 16.5, backgroundColor: colors.white }, style]}
        {...props}
      />
      {hint && (
        <T size={16} color={colors.soft}>
          {hint}
        </T>
      )}
    </View>
  )
}

const signs = { good: CircleCheck, care: Info, bad: TriangleAlert }
export function Note({ tone = 'bad', children }) {
  if (!children) return null
  const Sign = signs[tone]
  return (
    <View accessibilityLiveRegion="polite" role="alert" style={{ flexDirection: 'row', gap: 12, borderRadius: 16, backgroundColor: pales[tone], padding: 16 }}>
      <Sign size={24} color={tones[tone]} strokeWidth={2.2} style={{ marginTop: 1 }} />
      <T weight="medium" color={tones[tone]} style={{ flex: 1 }}>
        {children}
      </T>
    </View>
  )
}

export const Row = ({ style, ...props }) => <View style={[styles.row, style]} {...props} />

/** A card. With `onPress` all of it is a button. `leaf` has one sharp corner, for the most important card of a screen. */
export function Card({ color = colors.white, leaf, onPress, style, ...props }) {
  const look = [styles.card, color === colors.white && raised, { backgroundColor: color }, leaf && { borderTopRightRadius: 6 }, style]
  return onPress ? <Tap onPress={onPress} style={look} {...props} /> : <View style={look} {...props} />
}

/** A heading with what belongs to it */
export const Part = ({ title, style, children }) => (
  <View style={[{ gap: 12 }, style]}>
    {title && <Heading style={{ marginLeft: 4 }}>{title}</Heading>}
    {children}
  </View>
)

/** One of a few choices, next to each other. `options` are [value, text, icon, news]: news puts a dot on the icon, and is read aloud. */
export const Switch = ({ label, options, value, onChange }) => (
  <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', padding: 5, borderRadius: 18, backgroundColor: colors.mint }}>
    {options.map(([key, text, Icon, news]) => {
      const chosen = key === value
      const color = chosen ? colors.white : colors.vine
      return (
        <Pressable
          key={key}
          accessibilityRole="radio"
          accessibilityLabel={news ? `${text}, ${news}` : text}
          accessibilityState={{ checked: chosen }}
          aria-checked={chosen}
          onPress={() => onChange(key)}
          style={{ flex: 1, minHeight: 50, flexDirection: 'row', gap: 8, paddingHorizontal: 6, borderRadius: 14, backgroundColor: chosen ? colors.vine : undefined, alignItems: 'center', justifyContent: 'center' }}
        >
          {Icon && (
            <View>
              <Icon size={21} color={color} strokeWidth={2.1} />
              {news && <View style={{ position: 'absolute', top: -7, right: -6, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: chosen ? colors.vine : colors.mint, backgroundColor: colors.sun }} />}
            </View>
          )}
          <T size={Icon ? 18 : 19} weight="bold" color={color} numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }}>
            {text}
          </T>
        </Pressable>
      )
    })}
  </View>
)

/** An icon in a small green field */
export const Dot = ({ icon: Icon, color = colors.mint, size = 48 }) => (
  <View style={{ width: size, height: size, borderRadius: size * 0.32, borderTopRightRadius: 4, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
    <Icon size={size * 0.52} color={color === colors.mint ? colors.vine : colors.ink} strokeWidth={1.9} />
  </View>
)

/**
 * One line of a list inside a card: a photo or an icon, a title with a detail under it, and a value.
 * With `onPress` it leads to another screen and has an arrow, unless `children` take its place.
 */
export function Item({ first, photo, icon, color, title, detail, value, tone, onPress, children, ...props }) {
  const inside = (
    <>
      {photo && <Image source={photo} style={{ width: 60, height: 60, borderRadius: 19, borderTopRightRadius: 4 }} aria-hidden />}
      {icon && <Dot icon={icon} color={color} />}
      <View style={{ flex: 1 }}>
        <T size={19} weight="medium" style={{ lineHeight: 26 }}>
          {title}
        </T>
        {detail && (
          <T size={17} color={tone ? tones[tone] : colors.soft} style={{ lineHeight: 24 }}>
            {detail}
          </T>
        )}
      </View>
      {value && (
        <T size={22} weight="bold">
          {value}
        </T>
      )}
      {children !== undefined ? children : onPress && <ChevronRight size={24} color={colors.edge} strokeWidth={2.2} />}
    </>
  )
  const look = [styles.item, !first && { borderTopWidth: 1 }]
  return onPress ? (
    <Tap onPress={onPress} style={look} {...props}>
      {inside}
    </Tap>
  ) : (
    <View style={look} {...props}>
      {inside}
    </View>
  )
}

/** Lime and to the right when it is on */
export const Toggle = ({ on }) => (
  <View style={{ width: 62, height: 36, borderRadius: 13, borderTopRightRadius: 4, borderWidth: 2, borderColor: on ? colors.vine : colors.edge, backgroundColor: on ? colors.vine : colors.white, padding: 3, alignItems: on ? 'flex-end' : 'flex-start' }}>
    <View style={{ width: 26, height: 26, borderRadius: 9, borderTopRightRadius: 3, backgroundColor: on ? colors.lime : colors.edge }} />
  </View>
)

/** Lines in one white card */
export const List = ({ style, ...props }) => <Card style={[{ paddingVertical: 4 }, style]} {...props} />

const conditionTone = { EXCELLENT: 'good', GOOD: 'good', AVERAGE: 'care', POOR: 'bad', CRITICAL: 'bad' }
export function Condition({ value }) {
  const { w } = useLang()
  const tone = conditionTone[value]
  return (
    <View style={{ alignSelf: 'flex-start', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 2, backgroundColor: pales[tone] }}>
      <T size={17} weight="medium" color={tones[tone]}>
        {w.conditions[value]}
      </T>
    </View>
  )
}

/** Makes a photo darker where text stands on it: always at the bottom, and at the top for the clock of the phone */
export const Shade = ({ top = 0.42, bottom = 0.74, from = 0.54 }) => {
  const id = useId().replace(/\W/g, '')
  return (
  <Svg width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#0a2114" stopOpacity={top} />
        <Stop offset="0.24" stopColor="#0a2114" stopOpacity="0" />
        <Stop offset={from} stopColor="#0a2114" stopOpacity="0" />
        <Stop offset="1" stopColor="#0a2114" stopOpacity={bottom} />
      </LinearGradient>
    </Defs>
    <Rect width="100%" height="100%" fill={`url(#${id})`} />
  </Svg>
  )
}

/** A small photo in the right corner of the green head. It fades into the green at the left, under the title, and at the bottom.
 * It stands on its lower edge: a phone with a higher clock bar shows more of its top, which should have nothing important. */
function Corner({ photo }) {
  const id = useId().replace(/\W/g, '')
  return (
    <View style={styles.corner} pointerEvents="none">
      <View style={styles.cornerPhoto}>
        <Image source={photo} style={{ width: '100%', height: '100%' }} resizeMode="cover" aria-hidden />
      </View>
      <Svg width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill} aria-hidden>
        <Defs>
          <LinearGradient id={`left${id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0.02" stopColor={colors.vine} stopOpacity="1" />
            <Stop offset="0.16" stopColor={colors.vine} stopOpacity="0.8" />
            <Stop offset="0.42" stopColor={colors.vine} stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id={`low${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.72" stopColor={colors.vine} stopOpacity="0" />
            <Stop offset="0.98" stopColor={colors.vine} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#left${id})`} />
        <Rect width="100%" height="100%" fill={`url(#low${id})`} />
      </Svg>
    </View>
  )
}

/**
 * A scrolling screen with a head over the full width, up to the top of the phone: a `photo` or another `scene` of `sceneHeight`,
 * else green fields, or a small photo in the `corner`. The title is on it, `head` is what comes under the title, and the first card lies half over its edge.
 * `shade` is how dark the bottom of the picture gets under the title.
 * `right` goes next to the back button, `foot` stays in view at the bottom. `query` adds pull-to-refresh, `tab` is for pages above the footer.
 * `onBack` is for a page with steps of its own. `typing` keeps the fields of a long form above the keyboard.
 */
export function Page({ title, detail, back, right, photo, scene, sceneHeight = 330, corner, shade = 0.76, titleSize = 34, head, foot, tab, query, onBack, typing, mover, children }) {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const home = usePathname().startsWith('/doctor') ? '/doctor' : '/'
  const { w } = useLang()
  const [refreshing, setRefreshing] = useState(false)
  const pictured = Boolean(photo || scene)
  useFocusEffect(useCallback(() => setStatusBarStyle('light'), []))
  const down = useSharedValue(0)
  const list = useRef(null)
  // Lets a form bring one of its parts to the top: mover.current.show(view)
  useImperativeHandle(mover, () => ({ show: (view) => view.measureInWindow((x, y) => list.current?.scrollTo({ y: Math.max(0, down.value + y - insets.top - 14), animated: true })) }), [down, insets.top])
  const scroll = useAnimatedScrollHandler((e) => {
    down.value = e.contentOffset.y
  })
  // The picture stays a little behind the cards, so it looks further away
  const behind = useAnimatedStyle(() => ({ transform: [{ translateY: down.value * 0.35 }] }))
  const refresh = async () => {
    setRefreshing(true)
    await query.refetch()
    setRefreshing(false)
  }
  return (
    <KeyboardAvoidingView enabled={Boolean(typing)} behavior="padding" style={{ flex: 1, backgroundColor: colors.page }}>
      <Animated.ScrollView
        ref={list}
        onScroll={scroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={query && <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.vine]} tintColor={colors.vine} progressViewOffset={insets.top} />}
      >
        <View style={[styles.head, pictured ? { minHeight: sceneHeight } : { paddingBottom: 58 }]}>
          {pictured ? (
            <>
              <Animated.View style={[StyleSheet.absoluteFill, behind]}>{scene ?? <Image source={photo} style={{ width: '100%', height: '100%' }} resizeMode="cover" aria-hidden />}</Animated.View>
              <Shade bottom={title || head ? shade : 0} from={head ? 0.3 : undefined} />
            </>
          ) : corner ? (
            <Corner photo={corner} />
          ) : (
            <Fields />
          )}
          <View style={[styles.width, { paddingTop: insets.top + 14, flexGrow: 1, paddingBottom: pictured ? 50 : 0, justifyContent: 'space-between', gap: 14 }]} pointerEvents="box-none">
            <View style={{ gap: 12 }} pointerEvents="box-none">
            <OfflineLine />
            {(back || right) && (
              <Row style={{ justifyContent: 'space-between', minHeight: 50 }} pointerEvents="box-none">
                {back && (
                  <Tap accessibilityLabel={w.back} onPress={() => (onBack ? onBack() : router.canGoBack() ? router.back() : router.replace(home))} style={styles.back}>
                    <ArrowLeft size={27} color={colors.ink} strokeWidth={2.3} />
                  </Tap>
                )}
                {right}
              </Row>
            )}
            </View>
            <View pointerEvents="box-none">
              {title && (
                <Title size={titleSize} color={colors.white}>
                  {title}
                </Title>
              )}
              {detail && (
                <T size={18} color={colors.white}>
                  {detail}
                </T>
              )}
              {head}
            </View>
          </View>
        </View>
        <View style={[styles.width, { marginTop: -34, gap: 18, paddingBottom: tab || foot ? 28 : insets.bottom + 36 }]}>{children}</View>
      </Animated.ScrollView>
      {foot && <View style={[styles.foot, { paddingBottom: insets.bottom + 14 }]}>{foot}</View>}
    </KeyboardAvoidingView>
  )
}

/** Shows loading and errors of a query, then the content. */
export function Loaded({ query, children }) {
  const { w } = useLang()
  if (query.data != null) return children(query.data)
  if (query.isError) {
    return (
      <Card style={{ gap: 16 }}>
        <Note>{errorText(query.error, w)}</Note>
        <Button onPress={() => query.refetch()}>{w.tryAgain}</Button>
      </Card>
    )
  }
  return (
    <Card>
      <Row style={{ paddingVertical: 16, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.vine} />
        <T color={colors.soft}>{w.loading}</T>
      </Row>
    </Card>
  )
}

const styles = StyleSheet.create({
  button: { minHeight: 58, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 18, borderTopRightRadius: 6, alignItems: 'center', justifyContent: 'center' },
  input: {
    minHeight: 58,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.edge,
    backgroundColor: colors.white,
    paddingHorizontal: 18,
    paddingVertical: 10,
    fontFamily: fonts.normal,
    fontSize: 20,
    color: colors.ink,
    outlineStyle: 'none',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  card: { borderRadius: 24, padding: 18 },
  item: { minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopColor: colors.line },
  head: { overflow: 'hidden', backgroundColor: colors.vine },
  corner: { position: 'absolute', top: 0, right: 0, bottom: 74, width: '74%', maxWidth: 290, overflow: 'hidden' },
  cornerPhoto: { position: 'absolute', left: 2, right: 0, bottom: 2, aspectRatio: 1.2 },
  width: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 18 },
  foot: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 14, gap: 8, backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, boxShadow: '0 -6px 20px rgba(16, 50, 32, 0.10)' },
  back: { width: 48, height: 48, borderRadius: 16, borderTopRightRadius: 4, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
})
