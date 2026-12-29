import { useFocusEffect } from 'expo-router'
import { useCallback } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated'
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { colors } from '../lib/theme'

/*
 * The farmer in the grape farm, while the tractor sprays the vines behind him. All of it is drawn here, in the units of the screen.
 * This is the one place where things keep moving, and only while the screen is open.
 */

const ROAD = 218 // where the wheels stand
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i))
/** The same "random" number every time, from 0 to 1 */
const chance = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1

const greens = ['#2f8a3f', '#3f9f47', '#57b04a', '#267a3a']

/** Berries in rows that get shorter, hanging from (0, 0) */
const berries = [4, 4, 3, 3, 2, 1].flatMap((n, row) => many(n, (i) => [(i - (n - 1) / 2) * 5.4, 4 + row * 4.8]))
const Grapes = ({ x = 0, y = 0, size = 1 }) => (
  <G transform={`translate(${x} ${y}) scale(${size})`}>
    <Path d="M0 -5V4" stroke="#6d5a2c" strokeWidth={1.6} />
    {berries.map(([bx, by], i) => (
      <Circle key={i} cx={bx} cy={by} r={3.3} fill={i % 3 ? '#b5d84a' : '#cfe96c'} stroke="#7fa52c" strokeWidth={0.6} />
    ))}
  </G>
)

/** Sky, hills, the row of vines and the field in front. Stands still. */
function Land({ width, height }) {
  const posts = Math.ceil(width / 66) + 1
  const leaves = Math.ceil(width / 11) + 2
  const middle = width / 2
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="sceneSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#4ba3d3" />
          <Stop offset="0.62" stopColor="#c4e6ea" />
          <Stop offset="1" stopColor="#fdeebb" />
        </LinearGradient>
        <LinearGradient id="sceneField" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2d7f3c" />
          <Stop offset="1" stopColor="#0f4229" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={160} fill="url(#sceneSky)" />
      {/* Flat hills, as around Nashik */}
      <Path d={`M0 128L${width * 0.1} 98H${width * 0.24}L${width * 0.33} 122L${width * 0.42} 108H${width * 0.5}L${width * 0.62} 132L${width * 0.74} 92H${width * 0.86}L${width} 124V170H0Z`} fill="#8fc3b4" />
      <Path d={`M0 142Q${width * 0.22} 112 ${width * 0.45} 138T${width} 128V190H0Z`} fill="#5fae6a" />
      <Path d={`M0 156Q${width * 0.3} 136 ${width * 0.6} 152T${width} 146V210H0Z`} fill="#429a50" />
      {/* The row of vines on its wires */}
      <Rect y={160} width={width} height={50} fill="#2b7a3b" />
      {many(posts, (i) => (
        <Rect key={i} x={i * 66 + 8} y={126} width={4} height={82} rx={1} fill="#c9b99a" />
      ))}
      <Path d={`M0 144H${width}M0 156H${width}`} stroke="#e4e9dc" strokeWidth={1.2} />
      {many(posts, (i) => (
        <Path key={i} d={`M${i * 66 + 43} 208q-5 -22 1 -36q3 -8 -3 -20`} stroke="#6b4a2b" strokeWidth={4.5} strokeLinecap="round" fill="none" />
      ))}
      {many(leaves * 2, (i) => (
        <Circle key={i} cx={((i * 11) % (leaves * 11)) - 4 + chance(i) * 7} cy={(i < leaves ? 137 : 148) + chance(i + 90) * 8} r={8 + chance(i + 40) * 4} fill={greens[Math.floor(chance(i + 7) * 4)]} />
      ))}
      {many(Math.ceil(width / 33), (i) => (
        <Grapes key={i} x={i * 33 + 24} y={158 + chance(i) * 6} size={0.86} />
      ))}
      {/* The farm road */}
      <Rect y={206} width={width} height={24} fill="#b98a55" />
      <Path d={`M0 212H${width}M0 224H${width}`} stroke="#a07341" strokeWidth={2.4} strokeDasharray="16 9 5 12" />
      {/* The field in front, its rows run to one point */}
      <Rect y={229} width={width} height={height - 229} fill="url(#sceneField)" />
      {many(31, (i) => {
        const at = i - 15
        return <Line key={i} x1={middle + at * 30} y1={229} x2={middle + at * 92} y2={height} stroke={i % 2 ? '#4fa04c' : '#8cc152'} strokeOpacity={i % 2 ? 0.42 : 0.3} strokeWidth={i % 2 ? 5 : 1.6} />
      })}
      <Path d={`M0 230H${width}`} stroke="#79b84e" strokeWidth={4} strokeDasharray="3 5 7 4" />
    </Svg>
  )
}

const Sun = () => (
  <Svg width={92} height={92} viewBox="-46 -46 92 92">
    <Circle r={34} fill="#fff3b8" opacity={0.45} />
    {many(16, (i) => (
      <Line key={i} y1={-30} y2={i % 2 ? -36 : -42} stroke={colors.sun} strokeWidth={3} strokeLinecap="round" transform={`rotate(${i * 22.5})`} />
    ))}
    <Circle r={23} fill={colors.sun} />
    <Circle r={16} fill="#ffd676" />
  </Svg>
)

const Cloud = () => (
  <Svg width={92} height={44} viewBox="0 -8 92 44">
    <Path d="M14 34a12 12 0 0 1 2-24a19 19 0 0 1 35-3a15 15 0 0 1 23 8a10 10 0 0 1 4 19Z" fill="#ffffff" opacity={0.9} />
  </Svg>
)

/** A wheel that turns as far as the tractor drives */
function Wheel({ x, r, drive, scale, rim }) {
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${drive.value / (r * scale)}rad` }] }))
  const s = r * 2
  return (
    <Animated.View style={[{ position: 'absolute', left: (x - r) * scale, top: (100 - s) * scale, width: s * scale, height: s * scale }, turn]}>
      <Svg width={s * scale} height={s * scale} viewBox="-50 -50 100 100">
        {many(16, (i) => (
          <Rect key={i} x={-5} y={-50} width={10} height={12} rx={2} fill="#1c2420" transform={`rotate(${i * 22.5})`} />
        ))}
        <Circle r={45} fill="#27312c" />
        <Circle r={30} fill={rim} />
        <Circle r={30} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={3} />
        {many(6, (i) => (
          <Circle key={i} cy={-19} r={4.6} fill="#27312c" transform={`rotate(${i * 60})`} />
        ))}
        <Circle r={8} fill="#f3f1e4" />
      </Svg>
    </Animated.View>
  )
}

/** One cloud of fine drops behind the sprayer: it grows, goes up, and is gone */
function Mist({ breath, after, scale }) {
  const go = useAnimatedStyle(() => {
    const at = (breath.value + after) % 1
    return { opacity: at < 0.15 ? at * 6 : (1 - at) * 1.05, transform: [{ translateX: -at * 74 * scale }, { translateY: -at * 26 * scale }, { scale: 0.35 + at * 1.15 }] }
  })
  return (
    <Animated.View style={[{ position: 'absolute', left: -34 * scale, top: 14 * scale, width: 78 * scale, height: 78 * scale }, go]}>
      <Svg width="100%" height="100%" viewBox="0 0 78 78">
        <Circle cx={39} cy={39} r={30} fill="#ffffff" opacity={0.36} />
        <Circle cx={30} cy={30} r={19} fill="#ffffff" opacity={0.3} />
        {many(26, (i) => (
          <Circle key={i} cx={8 + chance(i) * 62} cy={8 + chance(i + 50) * 62} r={1.2 + chance(i + 9) * 1.5} fill="#ffffff" opacity={0.95} />
        ))}
      </Svg>
    </Animated.View>
  )
}

const LONG = 268 // of the tractor with its spray tank
/** The tractor, its driver, and the spray tank behind it. Drawn 268 x 100, the wheels stand at 100. */
function Tractor({ drive, breath, scale }) {
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: Math.sin(drive.value / 5) * 0.7 }] }))
  return (
    <>
      {[0, 0.2, 0.4, 0.6, 0.8].map((after) => (
        <Mist key={after} breath={breath} after={after} scale={scale} />
      ))}
      <Animated.View style={bob}>
        <Svg width={LONG * scale} height={100 * scale} viewBox={`0 0 ${LONG} 100`}>
          {/* Spray tank: fan, tank, frame */}
          <Path d="M20 84H146" stroke="#2c3a33" strokeWidth={5} strokeLinecap="round" />
          <Rect x={10} y={34} width={13} height={50} rx={6} fill="#33443b" />
          <Path d="M10 42L2 34M10 52L0 49M10 63L0 65M10 74L2 81" stroke="#33443b" strokeWidth={3.4} strokeLinecap="round" />
          <Rect x={24} y={32} width={88} height={46} rx={21} fill={colors.sun} />
          <Path d="M27 62Q30 78 46 78H92Q109 77 111 62Z" fill="#d8922a" />
          <Path d="M42 39H86" stroke="#ffe1a0" strokeWidth={5} strokeLinecap="round" />
          <Rect x={60} y={25} width={18} height={9} rx={3} fill="#33443b" />
          <Path d="M58 58q10 -15 10 -15q10 15 10 15a10 9 0 0 1 -20 0Z" fill="#ffffff" opacity={0.92} />
          {/* Tractor: roof, driver, bonnet */}
          <Path d="M160 18V58M206 18L212 52" stroke="#2c3a33" strokeWidth={4.4} strokeLinecap="round" />
          <Path d="M150 18q2 -9 12 -9h42q9 0 12 9Z" fill="#f3f1e4" />
          <Path d="M172 62q-2 -20 10 -21q12 1 13 21Z" fill="#5b9fce" />
          <Path d="M190 47L206 52" stroke="#5b9fce" strokeWidth={6} strokeLinecap="round" />
          <Circle cx={184} cy={33} r={7.6} fill="#a9683c" />
          <Path d="M175 31q1 -10 10 -9q9 0 8 8q-8 -3 -18 1Z" fill="#ffffff" />
          <Path d="M204 56L212 45" stroke="#1c2420" strokeWidth={3} strokeLinecap="round" />
          <Path d="M205 50H244q13 1 14 14V82H205Z" fill="#c93a2b" />
          <Path d="M205 50H244q9 0 12 7H205Z" fill="#e4604f" />
          <Path d="M218 65H242M218 71H242M218 77H242" stroke="#8c2118" strokeWidth={2.4} strokeLinecap="round" />
          <Rect x={253} y={60} width={7} height={9} rx={2.5} fill="#fff3b8" />
          <Path d="M228 50V28q0 -4 4 -5" stroke="#2c3a33" strokeWidth={4.4} fill="none" strokeLinecap="round" />
          <Path d="M150 82V72q4 -20 28 -20q24 0 30 20v10Z" fill="#c93a2b" />
          <Path d="M148 72q4 -23 30 -23q21 0 28 15" stroke="#e4604f" strokeWidth={5} fill="none" strokeLinecap="round" />
          <Rect x={196} y={76} width={56} height={9} rx={2} fill="#2c3a33" />
        </Svg>
      </Animated.View>
      <Wheel x={70} r={18} drive={drive} scale={scale} rim="#f3f1e4" />
      <Wheel x={176} r={27} drive={drive} scale={scale} rim={colors.sun} />
      <Wheel x={241} r={17} drive={drive} scale={scale} rim={colors.sun} />
    </>
  )
}

const TALL = 220
/** The farmer: orange turban, white clothes, a green cloth on the shoulder, grapes in one hand. The other arm waves. Drawn 130 x 220. */
function Farmer({ wave, breath, scale }) {
  const arm = useAnimatedStyle(() => ({ transform: [{ rotate: `${wave.value}deg` }] }))
  const chest = useAnimatedStyle(() => ({ transform: [{ translateY: Math.sin(breath.value * Math.PI * 2) * 0.8 }] }))
  const all = { width: 130 * scale, height: TALL * scale }
  // The arm turns around the shoulder, which is the middle of its own picture
  const reach = 84 * scale
  return (
    <View style={all}>
      <Svg {...all} viewBox={`0 0 130 ${TALL}`} style={StyleSheet.absoluteFill}>
        <Ellipse cx={67} cy={212} rx={40} ry={6} fill="#082c19" opacity={0.45} />
        <Path d="M50 148L47 205H61L67 160L74 205H88L85 148Z" fill="#f4f1e2" />
        <Path d="M67 160L61 205H56L62 150ZM85 148L88 205H83L78 150Z" fill="#d9d6c0" />
        <Path d="M45 211q-2 -8 6 -8h11v8ZM73 211v-8h11q9 0 8 8Z" fill="#7a4a26" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, chest]}>
        <Animated.View style={[{ position: 'absolute', left: 50 * scale - reach, top: 88 * scale - reach, width: reach * 2, height: reach * 2 }, arm]}>
          <Svg width="100%" height="100%" viewBox="-84 -84 168 168">
            <Path d="M0 0L-25 -20L-26 -50" stroke="#b0703f" strokeWidth={10.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d="M4 4L-25 -19L-25.4 -26" stroke="#ffffff" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d="M-1 10L-24 -9" stroke="#dfe2d2" strokeWidth={3.4} strokeLinecap="round" />
            <Rect x={-35} y={-39} width={19} height={7} rx={2.5} fill="#e9ebdf" />
            <Path d="M-32 -54L-36 -66M-27.5 -55L-29 -70M-23 -55L-22 -69M-19 -52L-13 -62" stroke="#b0703f" strokeWidth={4.4} strokeLinecap="round" />
            <Circle cx={-26} cy={-52} r={8} fill="#b0703f" />
          </Svg>
        </Animated.View>
        <Svg {...all} viewBox={`0 0 130 ${TALL}`}>
          {/* Arm with the grapes */}
          <Path d="M89 90L104 116L107 136" stroke="#b0703f" strokeWidth={10.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M87 86L103 115L104 122" stroke="#eceddd" strokeWidth={17} strokeLinejoin="round" fill="none" />
          <Grapes x={109} y={148} size={1.45} />
          <Path d="M108 141q-13 -8 -16 1q8 7 16 -1Z" fill={greens[2]} />
          <Circle cx={108} cy={138} r={6.6} fill="#b0703f" />
          {/* Long shirt */}
          <Path d="M52 77Q67 70 83 77Q95 81 95 94L92 164Q67 171 43 164L40 94Q40 81 52 77Z" fill="#ffffff" />
          <Path d="M95 94L92 164Q84 167 75 168Q86 130 82 79Q95 81 95 94Z" fill="#e3e6d6" />
          <Path d="M67 78V118" stroke="#c9cdb9" strokeWidth={1.8} />
          {[90, 101, 112].map((y) => (
            <Circle key={y} cx={67} cy={y} r={1.7} fill="#8d9484" />
          ))}
          {/* Cloth on the shoulder */}
          <Path d="M50 76Q43 78 42 88L45 138L58 138L59 92Q60 82 77 76L71 71Z" fill="#3a9a45" />
          <Path d="M45.4 126H58M45.6 131H58" stroke={colors.lime} strokeWidth={2.2} />
          <Path d="M46 138v6M50 138v6M54 138v6M57.500 138v6" stroke="#3a9a45" strokeWidth={1.8} />
          {/* Neck and head */}
          <Path d="M58 62H76V77Q67 87 58 77Z" fill="#9c5f33" />
          <Circle cx={48.500} cy={49} r={4.6} fill="#a5673a" />
          <Circle cx={85.500} cy={49} r={4.6} fill="#a5673a" />
          <Path d="M49 38H85V52Q84 72 67 73Q50 72 49 52Z" fill="#b97844" />
          <Path d="M49 38h5v14q-3 2 -4 5q-1 -3 -1 -5ZM85 38h-5v14q3 2 4 5q1 -3 1 -5Z" fill="#2a2320" />
          <Path d="M56 45q4 -3 7 -0.500M71 44.500q4 -2.500 7 0.500" stroke="#2a2320" strokeWidth={2.2} strokeLinecap="round" fill="none" />
          <Circle cx={60} cy={50} r={2.1} fill="#1d1714" />
          <Circle cx={74.500} cy={50} r={2.1} fill="#1d1714" />
          <Path d="M67 50q-3 6 0.500 6.500" stroke="#94582e" strokeWidth={1.8} strokeLinecap="round" fill="none" />
          <Path d="M67 59.500q-4 -3.500 -8 -0.500q-3 2 -6 0q3 5 8 4.500q4 0 6 -2q2 2 6 2q5 0.500 8 -4.500q-3 2 -6 0q-4 -3 -8 0.500Z" fill="#2a2320" />
          <Path d="M61 65q6 5 12 0q-1 4.500 -6 4.500t-6 -4.500Z" fill="#ffffff" />
          <Path d="M67 32.500v5" stroke="#c93a2b" strokeWidth={2.6} strokeLinecap="round" />
          {/* Turban */}
          <Path d="M83 32Q96 44 91 64Q86 58 85 48Z" fill="#d96f17" />
          <Path d="M46 41Q42 14 67 12Q92 14 88 41Q78 32 67 32Q56 32 46 41Z" fill="#f08a24" />
          <Path d="M46 38Q56 20 82 15M50 27Q64 17 70 12.500M55 34Q72 24 87 27M71 32Q80 29 88.500 34" stroke="#d06a14" strokeWidth={2.2} strokeLinecap="round" fill="none" />
          <Path d="M66 13q3 -10 14 -8q-2 9 -14 8Z" fill="#f6a548" />
        </Svg>
      </Animated.View>
    </View>
  )
}

const linear = Easing.linear
export default function FarmScene({ height }) {
  const { width } = useWindowDimensions()
  const still = useReducedMotion()
  const size = 0.8
  const [from, to] = [-LONG * size - 10, width + 70]
  const first = width * 0.02 // the tractor is there at once when the screen opens
  const drive = useSharedValue(first)
  const breath = useSharedValue(0.1)
  const wave = useSharedValue(0)
  const sky = useSharedValue(0)
  useFocusEffect(
    useCallback(() => {
      if (still) return undefined
      const pace = 26 // milliseconds for each step
      drive.value = first
      drive.value = withSequence(withTiming(to, { duration: (to - first) * pace, easing: linear }), withTiming(from, { duration: 0 }), withRepeat(withTiming(to, { duration: (to - from) * pace, easing: linear }), -1))
      breath.value = 0
      breath.value = withRepeat(withTiming(1, { duration: 2400, easing: linear }), -1)
      const swing = (angle) => withTiming(angle, { duration: 260, easing: Easing.inOut(Easing.quad) })
      wave.value = withDelay(500, withRepeat(withSequence(swing(-18), swing(3), swing(-18), swing(3), swing(-18), swing(0), withDelay(3600, swing(0))), -1))
      sky.value = 0
      sky.value = withRepeat(withTiming(1, { duration: 60000, easing: linear }), -1)
      return () => [drive, breath, wave, sky].forEach(cancelAnimation)
    }, [still, first, from, to, drive, breath, wave, sky]),
  )
  const going = useAnimatedStyle(() => ({ transform: [{ translateX: drive.value }] }))
  const rays = useAnimatedStyle(() => ({ transform: [{ rotate: `${sky.value * 360}deg` }] }))
  const cloud = useAnimatedStyle(() => ({ transform: [{ translateX: ((sky.value + 0.28) % 1) * (width + 110) - 100 }] }))
  const right = Math.max(0, (width - 560) / 2)
  const farmer = width < 350 ? 0.9 : 1
  return (
    <View style={{ height, overflow: 'hidden', backgroundColor: colors.vine }} aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Land width={width} height={height} />
      <Animated.View style={[{ position: 'absolute', left: width * 0.3, top: 38 }, rays]}>
        <Sun />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 62 }, cloud]}>
        <Cloud />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 0, top: ROAD - 100 * size }, going]}>
        <Tractor drive={drive} breath={breath} scale={size} />
      </Animated.View>
      <View style={{ position: 'absolute', right: right + (width < 350 ? -4 : 2), top: 316 - TALL * farmer }}>
        <Farmer wave={wave} breath={breath} scale={farmer} />
      </View>
    </View>
  )
}
