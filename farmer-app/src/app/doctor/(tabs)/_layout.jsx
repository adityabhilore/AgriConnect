import { Tabs } from 'expo-router'
import { CalendarDays, House, UserRound, Users } from 'lucide-react-native'
import { tab, useTabOptions } from '../../../components/TabBar'

const looks = { index: tab(House), farmers: tab(Users), plan: tab(CalendarDays), account: tab(UserRound) }

export default function DoctorTabs() {
  const options = useTabOptions()
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'Today', ...looks.index }} />
      <Tabs.Screen name="farmers" options={{ title: 'Farmers', ...looks.farmers }} />
      <Tabs.Screen name="plan" options={{ title: 'Next visits', ...looks.plan }} />
      <Tabs.Screen name="account" options={{ title: 'Account', ...looks.account }} />
    </Tabs>
  )
}
