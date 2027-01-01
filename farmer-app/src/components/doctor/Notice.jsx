import { CircleCheck, CloudOff } from 'lucide-react-native'
import { useEffect, useSyncExternalStore } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, MAX_WIDTH } from '../../lib/theme'
import { Rise } from '../motion'
import { T } from '../Text'

const SHOWN = 6000
const listeners = new Set()
let notice = null
const show = (next) => {
  notice = next
  listeners.forEach((tell) => tell())
}
const subscribe = (tell) => {
  listeners.add(tell)
  return () => listeners.delete(tell)
}
/** Says for a moment what has happened, over whatever page is open. `waiting` is for what has not reached the server. */
export const say = (text, waiting = false) => show({ text, waiting, key: Date.now() })

export default function Notice() {
  const insets = useSafeAreaInsets()
  const shown = useSyncExternalStore(subscribe, () => notice, () => notice)
  useEffect(() => {
    if (!shown) return
    const timer = setTimeout(() => show(null), SHOWN)
    return () => clearTimeout(timer)
  }, [shown])
  if (!shown) return null
  const Sign = shown.waiting ? CloudOff : CircleCheck
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 14, right: 14, top: insets.top + 10, alignItems: 'center' }}>
      <Rise key={shown.key} style={{ width: '100%', maxWidth: MAX_WIDTH - 28 }}>
        <View accessibilityLiveRegion="polite" role="status" style={{ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 66, borderRadius: 20, borderTopRightRadius: 6, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: shown.waiting ? colors.sun : colors.lime, boxShadow: '0 8px 28px rgba(8, 30, 18, 0.35)' }}>
          <Sign size={26} strokeWidth={2.4} color={colors.ink} />
          <T size={18} weight="medium" style={{ flex: 1, lineHeight: 25 }}>
            {shown.text}
          </T>
        </View>
      </Rise>
    </View>
  )
}
