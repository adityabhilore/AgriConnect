/**
 * One green family, from the dark of a vine leaf to the lime of a green grape. Lime is for the one thing to do next.
 * Amber means today or careful, red means missed or wrong, blue is for drip fertilizer, and nothing else has a colour of its own.
 */
export const colors = {
  white: '#ffffff',
  page: '#f1f5ee',
  ink: '#10241a',
  soft: '#4f6157',
  line: '#dfe8da',
  edge: '#7d8d82',
  vine: '#124a30',
  leaf: '#24733a',
  mint: '#deeed8',
  lime: '#c8ea5a',
  sun: '#f6b43c',
  sunPale: '#fdefcf',
  sunDeep: '#7d4a00',
  red: '#a8231b',
  redPale: '#fbe3df',
  water: '#7cc4ea',
  drip: '#1b6290',
  dripPale: '#dcedf7',
}

/** Text of messages and short labels, and what is behind them. Colour never says it alone. */
export const tones = { good: colors.leaf, care: colors.sunDeep, bad: colors.red }
export const pales = { good: colors.mint, care: colors.sunPale, bad: colors.redPale }

/** Good, doubtful and bad hours to spray */
export const levels = { good: '#3a9a45', care: colors.sun, bad: '#b4c0b6' }

/** The products of a spray keep their colour from the list to the tank */
export const mixColors = ['#2f8f4a', '#e8871e', '#2b78b8', '#b4483c', '#7a62b3', '#97760f']
export const mixColor = (i) => mixColors[i % mixColors.length]

/** Anek Devanagari, drawn in India for Marathi, Hindi and English together */
export const fonts = { normal: 'AnekDevanagari_400Regular', medium: 'AnekDevanagari_500Medium', bold: 'AnekDevanagari_600SemiBold', big: 'AnekDevanagari_700Bold' }
/** The only sizes of text, with the height of their lines. `tiny` is for a word next to a number, `text` is the smallest to read, `hero` is the one number of a screen. */
export const sizes = { tiny: [14, 20], text: [16, 24], lead: [18, 26], title: [21, 29], page: [28, 36], hero: [44, 54] }
export const MAX_WIDTH = 560 // keeps the app phone-shaped on tablets and in the browser

/** A card lies flat on the page, with a fine edge */
export const raised = { borderWidth: 1, borderColor: 'rgba(18, 74, 48, 0.1)', boxShadow: '0 1px 2px rgba(16, 50, 32, 0.05)' }

const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [dark, bright] = [light(a), light(b)].sort((x, y) => x - y)
  return (bright + 0.05) / (dark + 0.05)
}
/** White or dark text, whichever reads better on this colour */
export const textOn = (color) => (contrast(color, colors.white) > contrast(color, colors.ink) ? colors.white : colors.ink)
