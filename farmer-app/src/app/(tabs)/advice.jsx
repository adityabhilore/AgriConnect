import { useRouter } from 'expo-router'
import { CalendarDays } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import Month from '../../components/Calendar'
import PlotPicker, { usePlot } from '../../components/Plots'
import { Ticket } from '../../components/Sprays'
import { Card, Item, List, Loaded, Page, Part, T } from '../../components/ui'
import { day, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { nowAndNext } from '../../lib/sprays'
import { colors } from '../../lib/theme'

/** One plot's calendar. It opens on today's spray, or the next one. A tap on a day shows its spray under the month. */
function Diary({ sprays, plot }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const { now, next } = nowAndNext(sprays, today())
  const [date, setDate] = useState((now[0] ?? next[0])?.date ?? today())
  const [month, setMonth] = useState(date.slice(0, 7))
  const open = (spray) => router.push(`/spray/${spray.id}?plot=${plot?.id ?? ''}`)
  const chosen = sprays.filter((s) => s.date === date)
  const coming = sprays.filter((s) => s.date > today() && s.date !== date)
  return (
    <>
      <Card style={{ gap: 14 }}>
        <Month sprays={sprays} start={plot?.cycleStart} chosen={date} onChoose={setDate} month={month} onMonth={setMonth} />
        {chosen.map((s) => (
          <Ticket key={s.id} spray={s} behind={colors.white} onPress={() => open(s)} />
        ))}
        {chosen.length === 0 && (
          <View style={{ borderRadius: 22, backgroundColor: colors.page, paddingHorizontal: 18, paddingVertical: 14 }}>
            <T size={20} weight="bold">
              {day(date, lang)}
            </T>
            <T color={colors.soft}>{sprays.length ? w.noSprayDay : w.noSprays}</T>
          </View>
        )}
      </Card>
      {coming.length > 0 && (
        <Part title={w.comingDays}>
          {coming.map((s) => (
            <Ticket key={s.id} spray={s} onPress={() => open(s)} />
          ))}
        </Part>
      )}
    </>
  )
}

export default function SprayDiary() {
  const { w } = useLang()
  const router = useRouter()
  const { profile, sprays, plot, own, refresh } = usePlot()
  return (
    <Page
      tab
      title={w.tabAdvice}
      head={
        plot ? (
          <View style={{ marginTop: 10 }}>
            <PlotPicker />
          </View>
        ) : (
          profile.data && <T color={colors.white}>{w.noPlots}</T>
        )
      }
      query={refresh}
    >
      <Loaded query={profile}>{() => <Loaded query={sprays}>{() => <Diary key={plot?.id} plot={plot} sprays={own} />}</Loaded>}</Loaded>
      <List>
        <Item first icon={CalendarDays} color={colors.mint} title={w.allVisits} onPress={() => router.push('/visits')} />
      </List>
    </Page>
  )
}
