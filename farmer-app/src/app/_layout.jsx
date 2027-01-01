import { AnekDevanagari_400Regular } from '@expo-google-fonts/anek-devanagari/400Regular'
import { AnekDevanagari_500Medium } from '@expo-google-fonts/anek-devanagari/500Medium'
import { AnekDevanagari_600SemiBold } from '@expo-google-fonts/anek-devanagari/600SemiBold'
import { AnekDevanagari_700Bold } from '@expo-google-fonts/anek-devanagari/700Bold'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Keeper } from '../components/Offline'
import Opening from '../components/Opening'
import Popup from '../components/Popup'
import Undo from '../components/Undo'
import { AuthProvider, useAuth } from '../lib/auth'
import { LangProvider } from '../lib/lang'
import { colors } from '../lib/theme'

SplashScreen.preventAutoHideAsync()

const queryClient = new QueryClient({
  defaultOptions: {
    // Answers stay for the time without internet, and asking never waits for the phone to say it is online
    queries: { staleTime: 30_000, gcTime: Infinity, networkMode: 'always', retry: (count, error) => count < 1 && (error.status === 0 || error.status >= 500) },
  },
})

function Screens() {
  const { state, doctor } = useAuth()
  const farmer = state === 'in' && !doctor
  const [fontsReady, fontError] = useFonts({ AnekDevanagari_400Regular, AnekDevanagari_500Medium, AnekDevanagari_600SemiBold, AnekDevanagari_700Bold })
  const ready = state !== 'starting' && (fontsReady || fontError)
  useEffect(() => {
    if (ready) SplashScreen.hideAsync()
  }, [ready])
  if (!ready) return null
  return (
    <>
    {farmer && <Keeper />}
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.page } }}>
      <Stack.Protected guard={state === 'in' && Boolean(doctor)}>
        <Stack.Screen name="doctor" />
      </Stack.Protected>
      <Stack.Protected guard={farmer}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="visits" />
        <Stack.Screen name="messages" />
        <Stack.Screen name="shopping" />
        <Stack.Screen name="plot/[id]" />
        <Stack.Screen name="spray/[id]" />
        <Stack.Screen name="time/[date]" />
        <Stack.Screen name="weather" />
        <Stack.Screen name="mix/[id]" />
        <Stack.Screen name="season/[plot]" />
        <Stack.Screen name="visit/[id]" />
        <Stack.Screen name="feedback" />
        <Stack.Screen name="change-password" />
      </Stack.Protected>
      <Stack.Protected guard={state === 'newPassword'}>
        <Stack.Screen name="first-password" />
      </Stack.Protected>
      <Stack.Protected guard={state === 'out'}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
    {farmer && <Undo />}
    {farmer && <Popup />}
    <Opening />
    </>
  )
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <LangProvider>
          <AuthProvider>
            <Screens />
          </AuthProvider>
        </LangProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
