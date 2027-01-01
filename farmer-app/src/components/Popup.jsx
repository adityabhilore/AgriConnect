import { useQueryClient } from '@tanstack/react-query'
import { usePathname, useRouter } from 'expo-router'
import { CalendarDays, ClipboardList, X } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, Vibration, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLang } from '../lib/lang'
import { messageText, toShow } from '../lib/messages'
import { colors, MAX_WIDTH } from '../lib/theme'
import { setPopped, usePopped, useRead, useWatchMessages } from '../lib/useMessages'
import { Tap } from './motion'
import { T } from './Text'

const SHOWN = 12_000
const LIST = '/messages'

export const messageIcon = (kind) => (kind === 'NEXT_VISIT' ? CalendarDays : ClipboardList)

/** Comes down from above the screen */
function Drop({ children }) {
  const at = useSharedValue(0)
  useEffect(() => {
    at.value = withSpring(1, { damping: 18, stiffness: 150 })
  }, [at])
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: (at.value - 1) * 240 }] }))
  return <Animated.View style={[{ width: '100%', maxWidth: MAX_WIDTH - 24 }, move]}>{children}</Animated.View>
}

/** A new message of the consultant, over whatever page is open. A tap opens what it is about; several at once open the list. */
export default function Popup() {
  const { w, lang } = useLang()
  const client = useQueryClient()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const path = usePathname()
  const messages = useWatchMessages().data
  const last = usePopped()
  const read = useRead()
  const [news, setNews] = useState([])

  useEffect(() => {
    if (!messages || last === undefined) return
    const fresh = toShow(messages, last)
    if (!fresh.length) return
    setPopped(client, fresh[0].id)
    for (const key of ['visits', 'visit', 'sprays', 'profile']) client.invalidateQueries({ queryKey: [key] }, { cancelRefetch: false }) // the pages show it too
    if (path === LIST) return
    setNews(fresh)
    Vibration.vibrate(250)
  }, [messages, last, client, path])
  useEffect(() => {
    if (!news.length) return
    const timer = setTimeout(() => setNews([]), SHOWN)
    return () => clearTimeout(timer)
  }, [news])

  if (!news.length || path === LIST) return null
  const [first] = news
  const text = messageText(first, lang)
  const [title, lines, open] = news.length > 1 ? [w.newMessages(news.length), [text.title, text.lines[0]], LIST] : [text.title, text.lines, text.open]
  const Icon = messageIcon(first.kind)
  const go = () => {
    setNews([])
    if (open !== LIST) read([first.id])
    if (open !== path) router.push(open)
  }
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, top: insets.top + 10, alignItems: 'center' }}>
      <Drop key={first.id}>
        <View accessibilityLiveRegion="assertive" role="alert" style={{ flexDirection: 'row', alignItems: 'flex-start', borderRadius: 22, borderTopRightRadius: 6, borderWidth: 2, borderColor: colors.lime, backgroundColor: colors.white, boxShadow: '0 10px 34px rgba(8, 30, 18, 0.38)' }}>
          <Tap onPress={go} style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 13, padding: 14, paddingRight: 0 }}>
            <View style={{ width: 48, height: 48, borderRadius: 16, borderTopRightRadius: 4, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={26} color={colors.vine} strokeWidth={2.1} />
            </View>
            <View style={{ flex: 1 }}>
              <T size={20} weight="bold" style={{ lineHeight: 27 }}>
                {title}
              </T>
              {lines.map((line) => (
                <T key={line} size={17} color={colors.soft} style={{ lineHeight: 24 }}>
                  {line}
                </T>
              ))}
            </View>
          </Tap>
          <Pressable accessibilityRole="button" accessibilityLabel={w.close} onPress={() => setNews([])} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
            <X size={24} color={colors.soft} strokeWidth={2.3} />
          </Pressable>
        </View>
      </Drop>
    </View>
  )
}
