import { useLocalSearchParams, useRouter } from 'expo-router'
import { Bug, CalendarDays, Eye, Sprout, Star } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import Doctor from '../../components/Doctor'
import { KindSwitch, Ticket } from '../../components/Sprays'
import { Card, Heading, Item, List, Loaded, Page, Part, Row, T } from '../../components/ui'
import { ConditionScale, faces, moods, nextVisitText } from '../../components/Visits'
import { plotTitle, visitTitle } from '../../lib/advice'
import { day } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { cropPhoto } from '../../lib/photos'
import { allVisits, useFeedback, useProfile, useVisit, useVisits } from '../../lib/queries'
import { ofKind } from '../../lib/sprays'
import { colors, pales, tones } from '../../lib/theme'
import { useOpened } from '../../lib/useSeen'

/** One thing the consultant wrote down. A problem stands on red, so it is seen first. */
const Seen = ({ icon: Icon, label, problem, children }) => (
  <Row style={[{ alignItems: 'flex-start', gap: 14 }, problem && { padding: 16, borderRadius: 18, borderTopRightRadius: 5, backgroundColor: pales.bad }]}>
    <Icon size={26} color={problem ? tones.bad : colors.leaf} strokeWidth={2} style={{ marginTop: 2 }} />
    <View style={{ flex: 1 }}>
      <T size={16} color={problem ? tones.bad : colors.soft} style={{ lineHeight: 22 }}>
        {label}
      </T>
      <T size={problem ? 20 : 19} weight={problem ? 'bold' : 'medium'} style={{ lineHeight: 28 }}>
        {children}
      </T>
    </View>
  </Row>
)

/** The sprays and the drip fertilizer of this visit, with how many of them are given */
function Advice({ sprays }) {
  const { w } = useLang()
  const router = useRouter()
  const drips = ofKind(sprays, true)
  const both = drips.length > 0 && drips.length < sprays.length
  const [chosen, setChosen] = useState(false)
  const drip = both ? chosen : drips.length > 0
  const list = ofKind(sprays, drip).sort((a, b) => a.date.localeCompare(b.date))
  const given = list.filter((s) => s.doneOn).length
  return (
    <Part title={w.whatToUse}>
      {both && <KindSwitch sprays={sprays} drip={drip} onChange={setChosen} />}
      {sprays.length === 0 ? (
        <Card>
          <T color={colors.soft}>{w.noProducts}</T>
        </Card>
      ) : (
        <T size={18} weight="medium" color={drip ? colors.drip : colors.leaf} style={{ marginLeft: 4 }}>
          {drip ? w.dripCount(given, list.length) : w.sprayCount(given, list.length)}
        </T>
      )}
      {list.map((s) => (
        <Ticket key={s.id} sorted={both} spray={s} onPress={() => router.push(`/spray/${s.id}`)} />
      ))}
    </Part>
  )
}

/** One visit: what the consultant saw, what to use, and what comes next */
export default function Visit() {
  const { id } = useLocalSearchParams()
  const { w, lang } = useLang()
  const router = useRouter()
  const visit = useVisit(id)
  const visits = useVisits()
  const profile = useProfile()
  const feedback = useFeedback()
  const v = visit.data
  useOpened(v?.id)
  const rated = feedback.data?.items.find((f) => f.visitId === v?.id)
  // Only the last visit tells when the next one is. The date can have moved since, so it comes from the profile.
  const last = v && visits.data && allVisits(visits.data)[0]?.visitDate === v.visitDate
  const next = last && profile.data?.nextVisitDate && nextVisitText(profile.data, w, lang)
  return (
    <Page
      back
      photo={v && cropPhoto(v.cropName, v.variety)}
      title={v && w.visitOn(day(v.visitDate, lang))}
      detail={v && [plotTitle(v, lang), v.day !== null && w.plotDay(v.day)].filter(Boolean).join(', ')}
      query={{ refetch: () => Promise.all([visit, visits, profile, feedback].map((q) => q.refetch())) }}
    >
      <Loaded query={visit}>
        {() => (
          <>
            <Card leaf style={{ gap: 18 }}>
              <Heading>{w.observations}</Heading>
              <ConditionScale value={v.farmCondition} />
              {v.problems && (
                <Seen problem icon={Bug} label={w.problems}>
                  {v.problems}
                </Seen>
              )}
              {v.observations && (
                <Seen icon={Eye} label={w.otherNotes}>
                  {v.observations}
                </Seen>
              )}
              {v.cropStage && (
                <Seen icon={Sprout} label={w.stage}>
                  {v.cropStage}
                </Seen>
              )}
            </Card>
            <Advice sprays={v.sprays} />
            <List>
              {next && <Item first icon={CalendarDays} color={colors.mint} title={`${w.nextVisit}: ${next.date}`} detail={[next.time, next.when].filter(Boolean).join(', ')} tone={next.late ? 'bad' : undefined} />}
              <Item
                first={!next}
                icon={rated ? faces[rated.rating - 1] : Star}
                color={rated && moods[rated.rating - 1]}
                title={rated ? `${w.yourFeedback}: ${w.ratings[rated.rating - 1]}` : w.rateVisit}
                detail={rated?.comment}
                onPress={() => router.push(`/feedback?visit=${v.id}`)}
              />
            </List>
            <Doctor about={visitTitle(v, lang)} />
          </>
        )}
      </Loaded>
    </Page>
  )
}
