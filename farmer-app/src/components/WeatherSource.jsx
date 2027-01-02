import { Linking, View } from 'react-native'
import { useLang } from '../lib/lang'
import { colors } from '../lib/theme'
import { T } from './ui'

/** Where the weather is from, and that it can be wrong. WeatherAPI.com asks for both wherever its weather is shown. */
export default function WeatherSource({ place }) {
  const { w } = useLang()
  return (
    <View style={{ gap: 6, paddingHorizontal: 4 }}>
      <T size="tiny" color={colors.soft}>
        {w.weatherFor(place)}{' '}
        <T size="tiny" weight="medium" color={colors.vine} accessibilityRole="link" style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL('https://www.weatherapi.com/').catch(() => {})}>
          WeatherAPI.com
        </T>
      </T>
      <T size="tiny" color={colors.soft}>
        {w.forecastOnly}
      </T>
    </View>
  )
}
