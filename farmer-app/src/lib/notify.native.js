import * as Notifications from 'expo-notifications'
import { useRouter } from 'expo-router'
import { useEffect } from 'react'
import { LogBox } from 'react-native'
import { colors } from './theme'

// Expo Go warns about messages sent from a server. These reminders are kept by the phone itself and do work there.
LogBox.ignoreLogs([/expo-notifications/])

// Shown also while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
})

const CHANNEL = 'reminders'
/** Android wants a named channel before it asks for permission. The name is what the farmer reads in the phone settings. */
const channel = (name) => Notifications.setNotificationChannelAsync(CHANNEL, { name, importance: Notifications.AndroidImportance.HIGH, lightColor: colors.lime })
const content = ({ title, body, open }) => ({ title, body, color: colors.vine, sound: true, data: { open } })

export const notify = {
  allowed: async () => (await Notifications.getPermissionsAsync()).granted,
  ask: async (name) => {
    await channel(name)
    return (await Notifications.requestPermissionsAsync()).granted
  },
  /** Puts these reminders in the place of all earlier ones */
  plan: async (list, name) => {
    await Notifications.cancelAllScheduledNotificationsAsync()
    if (list.length) await channel(name)
    for (const reminder of list) {
      await Notifications.scheduleNotificationAsync({ content: content(reminder), trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.at, channelId: CHANNEL } })
    }
  },
  show: (message) => Notifications.scheduleNotificationAsync({ content: content(message), trigger: { channelId: CHANNEL } }),
}

/** A tap on a reminder opens what it is about. */
export function useTapped() {
  const router = useRouter()
  const tapped = Notifications.useLastNotificationResponse()
  useEffect(() => {
    if (!tapped) return
    const { open } = tapped.notification.request.content.data ?? {}
    Notifications.clearLastNotificationResponse()
    if (open) router.push(open)
  }, [tapped, router])
}
