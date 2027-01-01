import { Stack } from 'expo-router'
import { useEffect, useState } from 'react'
import DoctorKeeper from '../../components/doctor/DoctorKeeper'
import Notice from '../../components/doctor/Notice'
import { English } from '../../lib/lang'
import { colors } from '../../lib/theme'
import { loadDrafts } from '../../lib/useDrafts'
import { loadOutbox } from '../../lib/useOutbox'

/** Everything the consultant ("the doctor") sees. It opens instead of the farmer's screens when a consultant logs in. */
export default function DoctorLayout() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    Promise.all([loadDrafts(), loadOutbox()]).then(() => setReady(true))
  }, [])
  if (!ready) return null
  return (
    <English>
      <DoctorKeeper />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.page } }} />
      <Notice />
    </English>
  )
}
