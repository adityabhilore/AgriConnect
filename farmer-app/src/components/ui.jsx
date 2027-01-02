import { useFocusEffect, usePathname, useRouter } from 'expo-router'
import { setStatusBarStyle } from 'expo-status-bar'
import { ArrowLeft, ChevronRight, CircleCheck, Info, TriangleAlert } from 'lucide-react-native'
import { useCallback, useId, useImperativeHandle, useRef, useState } from 'react'
import { ActivityIndicator, Image, KeyboardAvoidingView, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native'
import Animated, { runOnJS, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { errorText, useLang } from '../lib/lang'
import { colors, fonts, MAX_WIDTH, pales, raised, tones } from '../lib/theme'
import { Fields } from './Geometry'
import { Tap } from './motion'
import { OfflineLine } from './Offline'
import { T } from './Text'

export { T }

export const Title = (props) => <T size="page" weight="big" accessibilityRole="header" {...props} />
export const Heading = (props) => <T size="title" weight="bold" accessibilityRole="header" {...props} />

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
          <T size="lead" weight="bold" color={color} center style={{ flexShrink: 1 }}>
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
        style={[styles.input, focused && { borderColor: colors.vine, borderWidth: 2.5, paddingHorizontal: 15, backgroundColor: colors.white }, style]}
        {...props}
      />
      {hint && (
        <T color={colors.soft}>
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
      <Sign size={24} color={tones[tone]} strokeWidth={2.2} />
      <T weight="medium" color={tones[tone]} style={{ flex: 1 }}>
        {children}
      </T>
    </View>
  )
}

export const Row = ({ style, ...props }) => <View style={[styles.row, style]} {...props} />

/** A card. With `onPress` all of it is a button. */
export function Card({ color = colors.white, onPress, style, ...props }) {
  const look = [styles.card, color === colors.white && raised, { backgroundColor: color }, style]
  return onPress ? <Tap onPress={onPress} style={look} {...props} /> : <View style={look} {...props} />
}

/** A heading with what belongs to it */
export const Part = ({ title, style, children }) => (
  <View style={[{ gap: 10 }, style]}>
    {title && <Heading style={{ marginLeft: 4 }}>{title}</Heading>}
    {children}
  </View>
)

/** One of a few choices, next to each other. `options` are [value, text, icon, news]: news puts a dot on the icon, and is read aloud. */
export const Switch = ({ label, options, value, onChange }) => (
  <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: colors.mint }}>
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
          style={{ flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: '30%', minHeight: 48, flexDirection: 'row', gap: 8, paddingHorizontal: 6, borderRadius: 12, backgroundColor: chosen ? colors.vine : undefined, alignItems: 'center', justifyContent: 'center' }}
        >
          {Icon && (
            <View>
              <Icon size={21} color={color} strokeWidth={2.1} />
              {news && <View style={{ position: 'absolute', top: -7, right: -6, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: chosen ? colors.vine : colors.mint, backgroundColor: colors.sun }} />}
            </View>
          )}
          <T size="lead" weight="bold" color={color} numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }}>
            {text}
          </T>
        </Pressable>
      )
    })}
  </View>
)

/** An icon in a small green field */
export const Dot = ({ icon: Icon, color = colors.mint, size = 44 }) => (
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
      {photo && <Image source={photo} style={{ width: 52, height: 52, borderRadius: 16, borderTopRightRadius: 4 }} aria-hidden />}
      {icon && <Dot icon={icon} color={color} />}
      <View style={{ flex: 1 }}>
        <T size="lead" weight="medium">
          {title}
        </T>
        {detail && (
          <T color={tone ? tones[tone] : colors.soft}>
            {detail}
          </T>
        )}
      </View>
      {value && (
        <T size="title" weight="bold">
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
  <View style={{ width: 62, height: 36, borderRadius: 18, borderWidth: 2, borderColor: on ? colors.vine : colors.edge, backgroundColor: on ? colors.vine : colors.white, padding: 3, alignItems: on ? 'flex-end' : 'flex-start' }}>
    <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: on ? colors.lime : colors.edge }} />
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
      <T weight="medium" color={tones[tone]}>
        {w.conditions[value]}
      </T>
    </View>
  )
}

/** Makes a photo darker where text stands on it: always at the bottom, and at the top, down to `reach`, for the clock of the phone */
export const Shade = ({ top = 0.42, reach = 0.24, bottom = 0.74, from = 0.54 }) => {
  const id = useId().replace(/\W/g, '')
  return (
  <Svg width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#0a2114" stopOpacity={top} />
        <Stop offset={reach} stopColor="#0a2114" stopOpacity="0" />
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

/** What stays at the top while the page scrolls: the way back, the title, and `right`. `clear` is on a photo, where the arrow needs a ground of its own. */
function Bar({ title, back, right, clear, onBack }) {
  const router = useRouter()
  const home = usePathname().startsWith('/doctor') ? '/doctor' : '/'
  const { w } = useLang()
  return (
    <View style={[styles.width, styles.bar, back && { paddingLeft: 8 }]} pointerEvents="box-none">
      {back && (
        <Tap accessibilityLabel={w.back} onPress={() => (onBack ? onBack() : router.canGoBack() ? router.back() : router.replace(home))} style={styles.back}>
          <View style={[styles.arrow, clear && { backgroundColor: 'rgba(7, 36, 21, 0.62)' }]}>
            <ArrowLeft size={25} color={colors.white} strokeWidth={2.3} />
          </View>
        </Tap>
      )}
      <View style={{ flex: 1 }} pointerEvents="none">
        {title && (
          <T size="title" weight="bold" color={colors.white} numberOfLines={2} accessibilityRole="header">
            {title}
          </T>
        )}
      </View>
      {right}
    </View>
  )
}

const BAR = 56
const ROUND = 24 // the page lies over the head with round corners

/**
 * A scrolling screen over the full height of the phone, up to behind its clock. The way back and the title never scroll away.
 * The head is a `photo` or another `scene` of `sceneHeight` with the title on it, else green fields, or a small photo in the `corner`.
 * `head` is what comes under the title, `name` is the title of the bar when the head has none, `shade` is how dark the bottom of the picture gets.
 * `right` stays at the top right, `foot` at the bottom. `query` adds pull-to-refresh, `tab` is for pages above the footer.
 * `onBack` is for a page with steps of its own. `typing` keeps the fields of a long form above the keyboard.
 */
export function Page({ title, detail, back, right, photo, scene, sceneHeight = 230, corner, shade = 0.9, name = title, head, foot, tab, query, onBack, typing, mover, children }) {
  const insets = useSafeAreaInsets()
  const [refreshing, setRefreshing] = useState(false)
  const [past, setPast] = useState(false) // the head has scrolled away
  const pictured = Boolean(photo || scene)
  const fixed = back && !pictured // the title is in the bar from the start
  useFocusEffect(useCallback(() => setStatusBarStyle('light'), []))
  const down = useSharedValue(0)
  const end = useSharedValue(1e6) // where the bar comes in
  const list = useRef(null)
  const top = useRef(0)
  // Lets a form bring one of its parts to the top: mover.current.show(view)
  useImperativeHandle(mover, () => ({ show: (view) => view.measureInWindow((x, y) => list.current?.scrollTo({ y: Math.max(0, down.value + y - top.current - 12), animated: true })) }), [down])
  const scroll = useAnimatedScrollHandler((e) => {
    down.value = e.contentOffset.y
  })
  useAnimatedReaction(
    () => down.value > end.value,
    (now, before) => {
      if (now !== (before ?? false)) runOnJS(setPast)(now)
    },
  )
  // The picture stays a little behind the page, so it looks further away
  const behind = useAnimatedStyle(() => ({ transform: [{ translateY: down.value * 0.35 }] }))
  const ground = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, 1 + (down.value - end.value) / 36)) }))
  const refresh = async () => {
    setRefreshing(true)
    await query.refetch()
    setRefreshing(false)
  }
  const more = Boolean(detail || head)
  return (
    <KeyboardAvoidingView enabled={Boolean(typing)} behavior="padding" style={{ flex: 1, backgroundColor: colors.page }}>
      {/* Before the list, so it is read first */}
      <View
        onLayout={(e) => {
          top.current = e.nativeEvent.layout.height
        }}
        style={[{ paddingTop: insets.top, zIndex: 2 }, fixed ? { backgroundColor: colors.vine, overflow: 'hidden' } : styles.over]}
        pointerEvents="box-none"
      >
        {fixed ? !more && <Fields /> : <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.vine }, ground]} pointerEvents="none" />}
        <Bar title={(fixed || past) && name} back={back} right={right} clear={!fixed && !past} onBack={onBack} />
      </View>
      <Animated.ScrollView
        ref={list}
        onScroll={scroll}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={query && <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.vine]} tintColor={colors.vine} progressViewOffset={fixed ? 0 : insets.top} />}
      >
        <View
          onLayout={(e) => {
            if (!fixed) end.value = e.nativeEvent.layout.height - ROUND - insets.top - BAR
          }}
          style={[styles.head, pictured && { minHeight: sceneHeight + (photo ? insets.top : 0) }]}
        >
          {pictured ? (
            <>
              <Animated.View style={[StyleSheet.absoluteFill, behind]}>{scene ?? <Image source={photo} style={{ width: '100%', height: '100%' }} resizeMode="cover" aria-hidden />}</Animated.View>
              <Shade {...(head ? { top: 0.72, reach: 0.5, from: 0.55 } : { from: 0.2 })} bottom={title || head ? shade : 0} />
            </>
          ) : corner ? (
            <Corner photo={corner} />
          ) : (
            more && <Fields />
          )}
          <View style={[styles.width, { flexGrow: 1, justifyContent: pictured ? 'flex-end' : 'flex-start', paddingTop: fixed ? 0 : insets.top + 12, paddingBottom: more || title ? ROUND + (fixed && !more ? 0 : 14) : ROUND }]} pointerEvents="box-none">
            {title && !fixed && (
              <Title color={colors.white} style={right && !pictured && { paddingRight: 64 }}>
                {title}
              </Title>
            )}
            {detail && (
              <T color={colors.white} style={fixed && { paddingLeft: 48 }}>
                {detail}
              </T>
            )}
            {head}
          </View>
        </View>
        <View style={styles.sheet}>
          <View style={[styles.width, { gap: 16, paddingTop: 16, paddingBottom: tab || foot ? 24 : insets.bottom + 32 }]}>
            <OfflineLine />
            {children}
          </View>
        </View>
      </Animated.ScrollView>
      {foot && <View style={[styles.foot, { paddingBottom: (tab ? 0 : insets.bottom) + 12 }]}>{foot}</View>}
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
  button: { minHeight: 52, paddingHorizontal: 18, paddingVertical: 8, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  input: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.edge,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontFamily: fonts.normal,
    fontSize: 18,
    color: colors.ink,
    outlineStyle: 'none',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  card: { borderRadius: 20, padding: 16 },
  item: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopColor: colors.line },
  head: { overflow: 'hidden', backgroundColor: colors.vine },
  corner: { position: 'absolute', top: 0, right: 0, bottom: 18, width: '74%', maxWidth: 290, overflow: 'hidden' },
  cornerPhoto: { position: 'absolute', left: 2, right: 0, bottom: 2, aspectRatio: 1.2 },
  width: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 16 },
  foot: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12, gap: 8, backgroundColor: colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, boxShadow: '0 -4px 16px rgba(16, 50, 32, 0.08)' },
  bar: { minHeight: BAR, flexDirection: 'row', alignItems: 'center', gap: 8 },
  over: { position: 'absolute', top: 0, left: 0, right: 0 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  arrow: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  sheet: { flexGrow: 1, marginTop: -ROUND, borderTopLeftRadius: ROUND, borderTopRightRadius: ROUND, backgroundColor: colors.page },
})
