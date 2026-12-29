import { useRouter } from 'expo-router'
import { Bell, CalendarDays, ChevronRight, KeyRound, LogOut, Star } from 'lucide-react-native'
import { useState } from 'react'
import { Image, Linking, View } from 'react-native'
import Doctor from '../../components/Doctor'
import FarmScene from '../../components/FarmScene'
import LanguagePicker from '../../components/LanguagePicker'
import { plotDay, plotFacts, plotName } from '../../components/Plots'
import { Button, Card, Dot, Item, List, Loaded, Note, Page, Part, Row, Shade, T } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { day, daysBetween, hoursText, number, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { cropPhoto } from '../../lib/photos'
import { useOnline } from '../../lib/net'
import { useProfile } from '../../lib/queries'
import { colors } from '../../lib/theme'
import { useReminders } from '../../lib/useReminders'

/** A plot on a photo of its crop. Two next to each other; a single one gets the full width. */
function Plot({ plot, wide }) {
  const { w } = useLang()
  const router = useRouter()
  const count = plotDay(plot)
  const facts = [plotFacts(plot, w), count >= 0 && w.plotDay(count)].filter(Boolean)
  return (
    <Card
      onPress={() => router.push(`/plot/${plot.id}`)}
      accessibilityLabel={[plotName(plot), ...facts].join(', ')}
      style={{ flexGrow: 1, flexBasis: wide ? '100%' : '45%', height: wide ? 190 : 210, padding: 0, overflow: 'hidden', justifyContent: 'flex-end' }}
    >
      <Image source={cropPhoto(plot.cropName, plot.variety)} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" aria-hidden />
      <Shade top={0} bottom={0.88} from={0.25} />
      <Row style={{ padding: 16, paddingBottom: 12, gap: 4 }}>
        <View style={{ flex: 1 }}>
          <T size={23} weight="bold" color={colors.white} style={{ lineHeight: 30 }}>
            {plotName(plot)}
          </T>
          {facts.map((fact) => (
            <T key={fact} size={16} color={colors.white} style={{ lineHeight: 22 }}>
              {fact}
            </T>
          ))}
        </View>
        <ChevronRight size={26} color={colors.lime} strokeWidth={2.6} />
      </Row>
    </Card>
  )
}

/** Lime and to the right when it is on */
const Toggle = ({ on }) => (
  <View style={{ width: 62, height: 36, borderRadius: 13, borderTopRightRadius: 4, borderWidth: 2, borderColor: on ? colors.vine : colors.edge, backgroundColor: on ? colors.vine : colors.white, padding: 3, alignItems: on ? 'flex-end' : 'flex-start' }}>
    <View style={{ width: 26, height: 26, borderRadius: 9, borderTopRightRadius: 3, backgroundColor: on ? colors.lime : colors.edge }} />
  </View>
)

function Land({ farmer: f }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const total = f.plots.reduce((sum, p) => sum + p.areaAcres, 0)
  const days = daysBetween(today(), f.nextVisitDate)
  return (
    <>
      <Card leaf onPress={() => router.push('/visits')}>
        <Row>
          <Dot icon={CalendarDays} color={colors.lime} size={56} />
          <View style={{ flex: 1 }}>
            <T size={22} weight="big" style={{ lineHeight: 32 }}>
              {`${w.nextVisit}: ${days < 0 ? w.visitLate(-days) : w.visitIn(days)}`}
            </T>
            <T size={17}>{`${[day(f.nextVisitDate, lang), hoursText(f.nextVisitFrom, f.nextVisitTo, lang)].filter(Boolean).join(', ')}. ${w.visitEvery(f.visitIntervalDays)}`}</T>
          </View>
        </Row>
      </Card>
      {f.plots.length === 0 && <T color={colors.soft}>{w.noPlots}</T>}
      {f.plots.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          {f.plots.map((plot, i) => (
            <Plot key={plot.id} plot={plot} wide={i === 0 && f.plots.length % 2 === 1} />
          ))}
        </View>
      )}
      {f.plots.length > 1 && (
        <Row style={{ justifyContent: 'space-between', borderRadius: 18, backgroundColor: colors.mint, paddingHorizontal: 20, paddingVertical: 10 }}>
          <T size={19} weight="medium">
            {w.totalLand}
          </T>
          <T size={25} weight="big">
            {w.acres(total, number(total))}
          </T>
        </Row>
      )}
    </>
  )
}

export default function MyFarm() {
  const { w } = useLang()
  const { logout } = useAuth()
  const router = useRouter()
  const profile = useProfile()
  const online = useOnline()
  const reminders = useReminders()
  const [asking, setAsking] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const f = profile.data
  const warn = (text, button, onPress) => (
    <>
      <Note tone="care">{text}</Note>
      <Button quiet onPress={onPress}>
        {button}
      </Button>
    </>
  )
  const warning = asking && !online ? warn(w.logoutOffline, w.logoutAnyway, logout) : blocked && !reminders.on && warn(w.remindersBlocked, w.openSettings, () => Linking.openSettings())
  return (
    <Page tab foot={warning} scene={<FarmScene height={360} />} sceneHeight={360} shade={0.25} title={w.tabFarm} detail={f && [f.villageName, f.taluka, f.district].filter(Boolean).join(', ')} query={profile}>
      <Loaded query={profile}>{(farmer) => <Land farmer={farmer} />}</Loaded>
      <Doctor />
      <Part title={w.language}>
        <LanguagePicker />
      </Part>
      <List>
        <Item
          first
          icon={Bell}
          title={w.reminders}
          detail={w.remindersWhen}
          accessibilityRole="switch"
          role="switch"
          accessibilityState={{ checked: reminders.on }}
          aria-checked={reminders.on}
          accessibilityLabel={w.reminders}
          onPress={async () => setBlocked(!(await reminders.turn(!reminders.on)))}
        >
          <Toggle on={reminders.on} />
        </Item>
        <Item icon={Star} title={w.giveFeedback} onPress={() => router.push('/feedback')} />
        <Item icon={KeyRound} title={w.changePassword} onPress={() => router.push('/change-password')} />
        <Item icon={LogOut} color={colors.redPale} title={w.logout} onPress={() => (online ? logout() : setAsking(true))} />
      </List>
    </Page>
  )
}
