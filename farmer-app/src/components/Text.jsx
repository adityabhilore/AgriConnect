import { Text } from 'react-native'
import { colors, fonts } from '../lib/theme'

/** All text. Devanagari needs tall lines, and the letters stand a little high on them. Large phone text may grow it, but not break it. */
export function T({ size = 18, weight = 'normal', color = colors.ink, center, style, ...props }) {
  const heading = weight === 'bold' || weight === 'big'
  return <Text maxFontSizeMultiplier={1.25} style={[{ fontFamily: fonts[weight], fontSize: size, lineHeight: Math.round(size * (heading ? 1.32 : 1.45)), color }, heading && { paddingTop: Math.round(size * 0.17) }, center && { textAlign: 'center' }, style]} {...props} />
}
