import { usePathname } from 'expo-router'
import { Check } from 'lucide-react-native'
import { useEffect } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLang } from '../lib/lang'
import { isDrip, sprayDay } from '../lib/sprays'
import { colors, MAX_WIDTH } from '../lib/theme'
import { forgetLast, useLast, useMark } from '../lib/useMarks'
import { Rise } from './motion'
import { T } from './Text'

const SHOWN = 8000
const TABS = ['/', '/advice', '/fees', '/farm']

/** After "Given" in a list: says what was marked, and takes it back when it was the wrong one */
export default function Undo() {
  const { w, lang } = useLang()
  const insets = useSafeAreaInsets()
  const path = usePathname()
  const spray = useLast()
  const mark = useMark()
  useEffect(() => {
    if (!spray) return
    const timer = setTimeout(forgetLast, SHOWN)
    return () => clearTimeout(timer)
  }, [spray])
  useEffect(() => forgetLast, [path])
  if (!spray) return null
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 14, right: 14, bottom: insets.bottom + (TABS.includes(path) ? 84 : 16), alignItems: 'center' }}>
      <Rise key={spray.id} style={{ width: '100%', maxWidth: MAX_WIDTH - 28 }}>
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, borderRadius: 20, paddingLeft: 14, paddingRight: 8, paddingVertical: 8, backgroundColor: colors.ink, boxShadow: '0 8px 28px rgba(8, 30, 18, 0.35)' }}>
          <Check size={26} strokeWidth={3.2} color={colors.lime} />
          <View style={{ flex: 1 }}>
            <T size="lead" weight="bold" color={colors.white}>
              {isDrip(spray) ? w.doneDrip : w.done}
            </T>
            <T color={colors.white}>
              {sprayDay(spray, lang)}
            </T>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              mark(spray, false)
              forgetLast()
            }}
            style={{ minHeight: 50, justifyContent: 'center', borderRadius: 14, borderWidth: 2, borderColor: colors.lime, paddingHorizontal: 16 }}
          >
            <T size="lead" weight="bold" color={colors.lime}>
              {w.undo}
            </T>
          </Pressable>
        </View>
      </Rise>
    </View>
  )
}
