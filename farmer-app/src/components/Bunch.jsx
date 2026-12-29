import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { colors } from '../lib/theme'
import { Pop } from './motion'

const ripe = { grape: '#a9cb33', darkgrape: '#6d2f8a' }

/** Rows of a bunch that is wide at the top and ends in one berry: 2 3 2 1, 3 4 3 2 1 and so on */
export function rows(count) {
  let wide = 2
  while (wide - 1 + (wide * (wide + 1)) / 2 < count) wide++
  const all = []
  for (let left = count, i = 0; left > 0; i++) {
    const size = Math.min(left, i === 0 ? wide - 1 : wide + 1 - i)
    all.push(size)
    left -= size
  }
  return all
}

function Berry({ state, size, color, after }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: state === 'today' ? colors.sunPale : colors.page, borderWidth: state === 'today' ? 2.5 : 1.5, borderColor: state === 'today' ? colors.sun : '#a9bfa6' }}>
      <View style={{ width: size * 0.42, height: size * 0.42, borderRadius: size, borderWidth: 1, borderColor: state === 'today' ? colors.sun : '#c3d3bf' }} />
      <Pop on={state === 'given'} after={after} style={{ position: 'absolute', left: -1.5, top: -1.5, width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: colors.white, backgroundColor: color }}>
        <View style={{ position: 'absolute', left: size * 0.22, top: size * 0.15, width: size * 0.3, height: size * 0.2, borderRadius: size, backgroundColor: 'rgba(255, 255, 255, 0.55)', transform: [{ rotate: '-30deg' }] }} />
      </Pop>
    </View>
  )
}

/** One berry for every spray of the season. A spray that is given colours its berry. */
export default function Bunch({ states, kind, width = 124 }) {
  const lines = rows(states.length)
  const size = Math.min(30, (width * 1.02) / Math.max(...lines))
  let at = 0
  return (
    <View style={{ width, alignItems: 'center' }} aria-hidden>
      <Svg width={64} height={26} style={{ marginBottom: -5 }}>
        <Path d="M31 26 C32 17 31 9 35 1" stroke="#7a5a36" strokeWidth={4} strokeLinecap="round" fill="none" />
        <Path d="M33 15 C40 2 53 2 62 5 C58 17 46 22 33 15 Z" fill={colors.leaf} />
      </Svg>
      {lines.map((count, row) => (
        <View key={row} style={{ flexDirection: 'row', marginTop: row ? -size * 0.13 : 0 }}>
          {states.slice(at, (at += count)).map((state, i) => (
            <Berry key={i} state={state} size={size} color={ripe[kind]} after={350 + (at - count + i) * 45} />
          ))}
        </View>
      ))}
    </View>
  )
}
