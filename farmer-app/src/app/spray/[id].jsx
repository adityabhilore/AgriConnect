import { useLocalSearchParams, useRouter } from 'expo-router'
import { CalendarDays, Clock, Share2 } from 'lucide-react-native'
import { Share } from 'react-native'
import Doctor from '../../components/Doctor'
import { Products, SprayButtons, useListen } from '../../components/Sprays'
import { Card, Heading, Item, List, Loaded, Page, T } from '../../components/ui'
import { plotTitle, spraysToShare, spraysToSpeak } from '../../lib/advice'
import { number, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { useSprays } from '../../lib/queries'
import { forPlot, isDrip, ofKind, sprayDay } from '../../lib/sprays'
import { useSprayTime } from '../../lib/useSprayTime'
import { colors } from '../../lib/theme'

/** "600 litres of water, Give by drip" */
const how = (spray, w) => [spray.waterLitres > 0 && w.water(number(spray.waterLitres)), spray.applicationMethod && w.methods[spray.applicationMethod]].filter(Boolean).join(', ')

/** The sprays of one day for one plot, or its drip fertilizer of that day */
export default function SprayPage() {
  const { id, plot } = useLocalSearchParams()
  const { w, lang } = useLang()
  const router = useRouter()
  const sprays = useSprays()
  const listen = useListen()
  const opened = sprays.data?.find((s) => String(s.id) === id)
  const time = useSprayTime(opened?.date)
  if (!opened) {
    return (
      <Page back query={sprays}>
        <Loaded query={sprays}>
          {() => (
            <Card>
              <T>{w.noSprays}</T>
            </Card>
          )}
        </Loaded>
      </Page>
    )
  }
  const plotId = Number(plot) || opened.plotId
  const drip = isDrip(opened)
  const day = ofKind(sprays.data, drip).filter((s) => s.date === opened.date)
  const list = plotId ? forPlot(day, plotId) : day.filter((s) => !s.plotId)
  const single = list.length === 1
  const isToday = opened.date === today()
  const titleToday = drip ? w.todayDrip : w.todaySpray
  const own = list.find((s) => s.plotId) ?? opened // one for the whole farm does not know the plot
  const title = `${isToday ? titleToday : drip ? w.drip : w.spray}, ${plotTitle(own, lang)}`
  return (
    <Page
      back
      right={listen.button(() => spraysToSpeak(list, title, lang))}
      title={isToday ? titleToday : sprayDay(opened, lang)}
      detail={[plotTitle(own, lang), single && how(opened, w)].filter(Boolean).join(', ')}
      foot={single && <SprayButtons spray={opened} />}
      query={sprays}
    >
      {list.map((spray, i) => (
        <Card key={spray.id} leaf={i === 0} style={{ gap: 12, padding: 14 }}>
          {i === 0 && listen.note}
          {!single && <Heading>{how(spray, w)}</Heading>}
          <Products spray={spray} item={listen.item} />
          {!single && <SprayButtons spray={spray} />}
        </Card>
      ))}
      <List>
        {time && !drip && <Item first icon={Clock} color={colors.mint} title={w.sprayHours} detail={[time.title, time.detail].filter(Boolean).join(', ')} onPress={() => router.push(`/time/${opened.date}`)} />}
        <Item first={!time || drip} icon={CalendarDays} color={colors.mint} title={w.seeVisit} onPress={() => router.push(`/visit/${opened.visitId}`)} />
        <Item icon={Share2} color={colors.mint} title={w.share} onPress={() => Share.share({ message: spraysToShare(list, title, lang) }).catch(() => {})} />
      </List>
      <Doctor about={`${drip ? w.drip : w.spray}, ${plotTitle(own, lang)}, ${sprayDay(opened, lang)}`} />
    </Page>
  )
}
