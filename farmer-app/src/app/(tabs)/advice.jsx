import { useRouter } from 'expo-router'
import { CalendarDays } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import Month from '../../components/Calendar'
import PlotPicker, { usePlot } from '../../components/Plots'
import ShoppingItem from '../../components/ShoppingItem'
import { KindSwitch, Ticket } from '../../components/Sprays'
import { Card, Item, List, Loaded, Page, Part, T } from '../../components/ui'
import { day, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { nowAndNext, ofKind } from '../../lib/sprays'
import { colors } from '../../lib/theme'

/** The calendar of one plot, of its sprays or its drip fertilizer. It opens on today's, or the next one. A tap on a day shows what is given then. */
function Diary({ sprays, drip, plot }) {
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
        <Month sprays={sprays} drip={drip} start={plot?.cycleStart} chosen={date} onChoose={setDate} month={month} onMonth={setMonth} />
        {chosen.map((s) => (
          <Ticket key={s.id} sorted spray={s} behind={colors.white} onPress={() => open(s)} />
        ))}
        {chosen.length === 0 && (
          <View style={{ borderRadius: 22, backgroundColor: colors.page, paddingHorizontal: 18, paddingVertical: 14 }}>
            <T size={20} weight="bold">
              {day(date, lang)}
            </T>
            <T color={colors.soft}>{drip ? (sprays.length ? w.noDripDay : w.noDrips) : sprays.length ? w.noSprayDay : w.noSprays}</T>
          </View>
        )}
      </Card>
      {coming.length > 0 && (
        <Part title={w.comingDays}>
          {coming.map((s) => (
            <Ticket key={s.id} sorted spray={s} onPress={() => open(s)} />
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
  const [drip, setDrip] = useState(false)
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
      <Loaded query={profile}>
        {() => (
          <Loaded query={sprays}>
            {() => (
              <>
                <KindSwitch sprays={own} drip={drip} onChange={setDrip} />
                <Diary key={`${plot?.id} ${drip}`} plot={plot} drip={drip} sprays={ofKind(own, drip)} />
              </>
            )}
          </Loaded>
        )}
      </Loaded>
      <List>
        <ShoppingItem first />
        <Item icon={CalendarDays} color={colors.mint} title={w.allVisits} onPress={() => router.push('/visits')} />
      </List>
    </Page>
  )
}
