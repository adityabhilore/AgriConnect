import { useRouter } from 'expo-router'
import { Bell as Sign } from 'lucide-react-native'
import { View } from 'react-native'
import { useLang } from '../lib/lang'
import { unreadIds } from '../lib/messages'
import { colors } from '../lib/theme'
import { useMessages } from '../lib/useMessages'
import { Pop, Tap } from './motion'
import { T } from './Text'

/** Opens the messages. The number says how many are new. */
export default function Bell() {
  const { w } = useLang()
  const router = useRouter()
  const count = unreadIds(useMessages().data ?? []).length
  return (
    <Tap
      onPress={() => router.push('/messages')}
      accessibilityLabel={count ? `${w.messages}, ${w.newMessages(count)}` : w.messages}
      style={{ width: 52, height: 52, marginLeft: 'auto', borderRadius: 17, borderTopRightRadius: 5, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}
    >
      <Sign size={27} color={colors.vine} fill={count ? colors.lime : 'transparent'} strokeWidth={2.1} />
      {count > 0 && (
        <Pop style={{ position: 'absolute', top: -7, right: -7 }}>
          <View style={{ minWidth: 27, height: 27, borderRadius: 14, paddingHorizontal: 6, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
            <T size={15} weight="bold" color={colors.white} style={{ lineHeight: 21 }}>
              {count}
            </T>
          </View>
        </Pop>
      )}
    </Tap>
  )
}
