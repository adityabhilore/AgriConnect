import { useRouter } from 'expo-router'
import { CloudDownload, CloudOff, KeyRound, LogOut, Monitor } from 'lucide-react-native'
import { useState } from 'react'
import { Button, Item, List, Note, Page } from '../../../components/ui'
import { useAuth } from '../../../lib/auth'
import { useFarmers, useProducts } from '../../../lib/doctorQueries'
import { number } from '../../../lib/format'
import { useLang } from '../../../lib/lang'
import { useOnline } from '../../../lib/net'
import { colors } from '../../../lib/theme'
import { useOutbox } from '../../../lib/useOutbox'

export default function Account() {
  const { w } = useLang()
  const router = useRouter()
  const online = useOnline()
  const { doctor, logout } = useAuth()
  const farmers = useFarmers().data
  const products = useProducts().data
  const unsent = useOutbox(doctor?.id).length
  const [asking, setAsking] = useState(false)
  const visits = unsent === 1 ? '1 visit is' : `${unsent} visits are`
  const warning = asking && (
    <>
      <Note tone="care">{[unsent > 0 && `${visits} not sent yet. They stay on this phone and are sent when you log in here again.`, !online && w.logoutOffline].filter(Boolean).join(' ')}</Note>
      <Button quiet onPress={logout}>
        {w.logoutAnyway}
      </Button>
    </>
  )
  return (
    <Page tab foot={warning} title={doctor?.fullName} detail={doctor?.mobile.replace(/(\d{5})/, '$1 ')}>
      <List>
        <Item first icon={CloudDownload} title="Works without internet" detail={farmers ? `${number(farmers.length)} farmers and ${number(products?.length ?? 0)} products are on this phone, with all about the farmers who are due` : 'Open the app once with internet'} />
        {unsent > 0 && <Item icon={CloudOff} color={colors.sunPale} title={`${visits} not sent yet`} detail="See Today" onPress={() => router.navigate('/doctor')} />}
        <Item icon={Monitor} title="In the web panel" detail="New farmers, plots, fees, payments and feedback" />
      </List>
      <List>
        <Item first icon={KeyRound} title={w.changePassword} onPress={() => router.push('/doctor/password')} />
        <Item icon={LogOut} color={colors.redPale} title={w.logout} onPress={() => (online && !unsent ? logout() : setAsking(true))} />
      </List>
    </Page>
  )
}
