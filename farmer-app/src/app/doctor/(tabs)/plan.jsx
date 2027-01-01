import { useRouter } from 'expo-router'
import { Check, ChevronRight } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { Chips, dayText } from '../../../components/doctor/Fields'
import PlanSheet from '../../../components/doctor/PlanSheet'
import { Tap } from '../../../components/motion'
import { Button, Card, Input, List, Loaded, Page, Part, T } from '../../../components/ui'
import { useSchedule } from '../../../lib/doctorQueries'
import { hoursText } from '../../../lib/format'
import { useLang } from '../../../lib/lang'
import { colors } from '../../../lib/theme'
import { findFarmers } from '../../../lib/visitForm'

const FEW = 15
const groups = [
  ['OVERDUE', 'Late'],
  ['TODAY', 'Today'],
  ['UNPLANNED', 'No date yet'],
  ['UPCOMING', 'Coming'],
]

/** A farmer with the next visit. A tap chooses the farmer, the arrow opens all about them. */
function Line({ visit: v, first, chosen, onChoose }) {
  const { w } = useLang()
  const router = useRouter()
  const when = [v.status === 'UNPLANNED' ? 'Choose the day' : v.status === 'TODAY' ? w.visitIn(0) : dayText(v.nextVisitDate, w), hoursText(v.nextVisitFrom, v.nextVisitTo), v.daysOverdue > 0 && w.visitLate(v.daysOverdue)].filter(Boolean).join(', ')
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: first ? 0 : 1, borderColor: colors.line }}>
      <Tap accessibilityRole="checkbox" accessibilityLabel={v.fullName} accessibilityState={{ checked: chosen }} aria-checked={chosen} onPress={onChoose} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 78, paddingVertical: 10 }}>
        <View style={{ width: 32, height: 32, borderRadius: 11, borderTopRightRadius: 4, borderWidth: 2, borderColor: chosen ? colors.vine : colors.edge, backgroundColor: chosen ? colors.vine : colors.white, alignItems: 'center', justifyContent: 'center' }}>{chosen && <Check size={21} color={colors.lime} strokeWidth={3.6} />}</View>
        <View style={{ flex: 1 }}>
          <T size={19} weight="medium" style={{ lineHeight: 26 }}>
            {v.fullName}
          </T>
          <T size={17} color={v.daysOverdue > 0 ? colors.red : colors.leaf} weight="medium" style={{ lineHeight: 23 }}>
            {when}
          </T>
          <T size={16} color={colors.soft} style={{ lineHeight: 22 }}>
            {v.villageName}
          </T>
        </View>
      </Tap>
      <Pressable accessibilityRole="button" accessibilityLabel={`Open ${v.fullName}`} onPress={() => router.push(`/doctor/farmer/${v.farmerId}`)} style={{ width: 48, height: 64, alignItems: 'flex-end', justifyContent: 'center' }}>
        <ChevronRight size={25} color={colors.edge} strokeWidth={2.3} />
      </Pressable>
    </View>
  )
}

function Group({ title, visits, chosen, toggle }) {
  const [shown, setShown] = useState(FEW)
  if (!visits.length) return null
  return (
    <Part title={`${title} (${visits.length})`}>
      <List>
        {visits.slice(0, shown).map((v, i) => (
          <Line key={v.farmerId} first={i === 0} visit={v} chosen={chosen.includes(v.farmerId)} onChoose={() => toggle(v.farmerId)} />
        ))}
      </List>
      {visits.length > shown && (
        <Button quiet onPress={() => setShown(shown + FEW)}>
          {`Show more of ${visits.length}`}
        </Button>
      )}
    </Part>
  )
}

/** Every farmer with the day of the next visit. One or several can be given another day. */
export default function NextVisits() {
  const schedule = useSchedule()
  const [village, setVillage] = useState(null)
  const [text, setText] = useState('')
  const [chosen, setChosen] = useState([])
  const [planning, setPlanning] = useState(false)
  const all = schedule.data ?? []
  const villages = [...new Map(all.map((v) => [v.villageId, v.villageName]))].sort((a, b) => a[1].localeCompare(b[1]))
  const found = findFarmers(all, text, village)
  const toggle = (id) => setChosen((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]))
  const picked = all.filter((v) => chosen.includes(v.farmerId))
  return (
    <Page
      tab
      typing
      title="Next visits"
      detail="Tap farmers to give them a new day"
      query={schedule}
      foot={picked.length > 0 && <Button onPress={() => setPlanning(true)}>{picked.length === 1 ? `Plan the visit to ${picked[0].fullName}` : `Plan the visits to ${picked.length} farmers`}</Button>}
    >
      <Card leaf style={{ gap: 14 }}>
        <Input label="Name or village" value={text} onChangeText={setText} autoCorrect={false} />
        {villages.length > 1 && villages.length <= 12 && <Chips small options={[[null, 'All'], ...villages]} value={village} onChange={setVillage} />}
      </Card>
      <Loaded query={schedule}>
        {() =>
          found.length ? (
            groups.map(([status, title]) => <Group key={`${status} ${village} ${text}`} title={title} visits={found.filter((v) => v.status === status)} chosen={chosen} toggle={toggle} />)
          ) : (
            <Card>
              <T color={colors.soft}>No farmer found</T>
            </Card>
          )
        }
      </Loaded>
      {planning && picked.length > 0 && (
        <PlanSheet farmers={picked.map((v) => ({ id: v.farmerId, name: v.fullName, from: v.nextVisitFrom, to: v.nextVisitTo }))} date={picked.length === 1 ? picked[0].nextVisitDate : null} onClose={() => setPlanning(false)} onDone={() => setChosen([])} />
      )}
    </Page>
  )
}
