import { View } from 'react-native'
import { colors, mixColor } from '../lib/theme'
import { Grow } from './motion'

const HEIGHT = 148
const WATER = 0.42

/** The spray tank. Water is in it, and every product that is ticked off comes on top in its own colour. */
export default function Tank({ products, poured, full }) {
  const layer = ((HEIGHT - 20) * (1 - WATER)) / products.length
  return (
    <View style={{ width: 112, alignItems: 'center' }} aria-hidden>
      <View style={{ width: 46, height: 15, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: colors.ink }} />
      <View style={{ width: 112, height: HEIGHT, borderRadius: 26, borderWidth: 5, borderColor: colors.ink, backgroundColor: colors.white, overflow: 'hidden', justifyContent: 'flex-end' }}>
        {products
          .map((p, i) => <Grow key={p.id} size={full || poured.includes(p.id) ? layer : 0} style={{ backgroundColor: mixColor(i) }} />)
          .reverse()}
        <Grow size={(HEIGHT - 20) * WATER} style={{ backgroundColor: colors.water }} />
        <View style={{ position: 'absolute', right: 0, top: 14, bottom: 10, justifyContent: 'space-between', alignItems: 'flex-end' }}>
          {Array.from({ length: 13 }, (_, i) => (
            <View key={i} style={{ width: i % 4 === 0 ? 18 : 9, height: 1.5, backgroundColor: colors.ink, opacity: 0.55 }} />
          ))}
        </View>
        <View style={{ position: 'absolute', left: 9, top: 12, bottom: 12, width: 8, borderRadius: 4, backgroundColor: 'rgba(255, 255, 255, 0.45)' }} />
      </View>
    </View>
  )
}
