import { Pressable, View } from 'react-native'
import { useLang } from '../lib/lang'
import { colors } from '../lib/theme'
import { languages } from '../lib/words'
import { T } from './ui'

export default function LanguagePicker() {
  const { lang, setLang } = useLang()
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', padding: 5, borderRadius: 18, backgroundColor: colors.mint }}>
      {Object.entries(languages).map(([code, name]) => {
        const chosen = code === lang
        return (
          <Pressable
            key={code}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            aria-checked={chosen}
            onPress={() => setLang(code)}
            style={{ flex: 1, minHeight: 50, borderRadius: 14, backgroundColor: chosen ? colors.vine : undefined, alignItems: 'center', justifyContent: 'center' }}
          >
            <T size={19} weight="bold" color={chosen ? colors.white : colors.vine}>
              {name}
            </T>
          </Pressable>
        )
      })}
    </View>
  )
}
