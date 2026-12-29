import { useRouter } from 'expo-router'
import { CalendarDays, ChevronRight, KeyRound, LogOut, Star } from 'lucide-react-native'
import { Image, Linking, View } from 'react-native'
import LanguagePicker from '../../components/LanguagePicker'
import { plotDay } from '../../components/Plots'
import { Card, Dot, Item, List, Loaded, Page, Part, Row, Shade, T } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { cropKind } from '../../lib/crops'
import { day, daysBetween, number, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { cropPhoto, tractor } from '../../lib/photos'
import { useProfile } from '../../lib/queries'
import { season } from '../../lib/season'
import { colors } from '../../lib/theme'

/** A plot on a photo of its crop. Two next to each other; a single one gets the full width. */
function Plot({ plot, wide }) {
  const { w } = useLang()
  const router = useRouter()
  const count = plotDay(plot)
  const known = season(cropKind(plot.cropName, plot.variety), plot.cycleStart, count)
  const facts = [[plot.variety, plot.name].filter(Boolean).join(', '), [w.acres(plot.areaAcres, number(plot.areaAcres)), count >= 0 && w.plotDay(count)].filter(Boolean).join(', ')].filter(Boolean)
  return (
    <Card
      onPress={known ? () => router.push(`/season/${plot.id}`) : undefined}
      accessibilityLabel={[plot.label, ...facts].join(', ')}
      style={{ flexGrow: 1, flexBasis: wide ? '100%' : '45%', height: wide ? 190 : 210, padding: 0, overflow: 'hidden', justifyContent: 'flex-end' }}
    >
      <Image source={cropPhoto(plot.cropName, plot.variety)} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" aria-hidden />
      <Shade top={0} bottom={0.88} from={0.25} />
      <Row style={{ padding: 16, paddingBottom: 12, gap: 4 }}>
        <View style={{ flex: 1 }}>
          <T size={23} weight="bold" color={colors.white} style={{ lineHeight: 30 }}>
            {plot.label}
          </T>
          {facts.map((fact) => (
            <T key={fact} size={16} color={colors.white} style={{ lineHeight: 22 }}>
              {fact}
            </T>
          ))}
        </View>
        {known && <ChevronRight size={26} color={colors.lime} strokeWidth={2.6} />}
      </Row>
    </Card>
  )
}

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
            <T size={17}>{`${day(f.nextVisitDate, lang)}. ${w.visitEvery(f.visitIntervalDays)}`}</T>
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
  const f = profile.data
  return (
    <Page tab photo={tractor} sceneHeight={360} title={f?.fullName} detail={f && [f.mobile, [f.address, f.villageName, f.taluka, f.district].filter(Boolean).join(', ')].join('\n')} query={profile}>
      <Loaded query={profile}>{(farmer) => <Land farmer={farmer} />}</Loaded>
      <Part title={w.language}>
        <LanguagePicker />
      </Part>
      <List>
        <Item first icon={Star} title={w.giveFeedback} onPress={() => router.push('/feedback')} />
        <Item icon={KeyRound} title={w.changePassword} onPress={() => router.push('/change-password')} />
        <Item icon={LogOut} color={colors.redPale} title={w.logout} onPress={logout} />
      </List>
      <T size={14} color={colors.soft} center>
        Photos: Ashlyak{' '}
        <T size={14} color={colors.soft} accessibilityRole="link" style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL('https://commons.wikimedia.org/wiki/File:Grape_Garden.JPG').catch(() => {})}>
          (CC BY-SA 3.0)
        </T>
        , Sharath G., Loifotos, Pexels
      </T>
    </Page>
  )
}
