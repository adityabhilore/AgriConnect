import { Tabs } from 'expo-router'
import { Droplets, House, Tractor, Wallet } from 'lucide-react-native'
import { PlotProvider } from '../../components/Plots'
import { tab, useTabOptions } from '../../components/TabBar'
import { useLang } from '../../lib/lang'
import { useTapped } from '../../lib/notify'

const looks = { index: tab(House), advice: tab(Droplets), fees: tab(Wallet), farm: tab(Tractor) }

export default function TabsLayout() {
  const { w } = useLang()
  const options = useTabOptions()
  useTapped()
  return (
    <PlotProvider>
      <Tabs screenOptions={options}>
        <Tabs.Screen name="index" options={{ title: w.tabHome, ...looks.index }} />
        <Tabs.Screen name="advice" options={{ title: w.tabAdvice, ...looks.advice }} />
        <Tabs.Screen name="fees" options={{ title: w.tabFees, ...looks.fees }} />
        <Tabs.Screen name="farm" options={{ title: w.tabFarm, ...looks.farm }} />
      </Tabs>
    </PlotProvider>
  )
}
