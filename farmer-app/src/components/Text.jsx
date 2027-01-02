import { Text } from 'react-native'
import { colors, fonts, sizes } from '../lib/theme'

/** All text, in one of the `sizes` by name. The letters stand a little high on their lines. Large phone text may grow it, but not break it. */
export function T({ size = 'text', weight = 'normal', color = colors.ink, center, style, ...props }) {
  const [fontSize, lineHeight] = sizes[size]
  const heading = weight === 'bold' || weight === 'big'
  return <Text maxFontSizeMultiplier={1.3} style={[{ fontFamily: fonts[weight], fontSize, lineHeight, color }, heading && { paddingTop: Math.round(fontSize * 0.15) }, center && { textAlign: 'center' }, style]} {...props} />
}
