import { useRouter } from 'expo-router'
import { CalendarPlus, ClipboardPlus } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import Due from '../../../components/doctor/Due'
import { dayText } from '../../../components/doctor/Fields'
import Unsent from '../../../components/doctor/Unsent'
import { Tap } from '../../../components/motion'
import { Button, Card, Item, List, Loaded, Page, Part, Row, T } from '../../../components/ui'
import { useAuth } from '../../../lib/auth'
import { useSchedule } from '../../../lib/doctorQueries'
import { daysBetween, number, today } from '../../../lib/format'
import { useLang } from '../../../lib/lang'
import { farmPhoto } from '../../../lib/photos'
import { colors } from '../../../lib/theme'
import { useOutbox } from '../../../lib/useOutbox'

const FEW = 10
const open = (all) => all.filter((v) => v.status === 'UNPLANNED').length

/** How many, with what it is about under it */
const Count = ({ n, children, color, onPress }) => (
  <Tap onPress={onPress} accessibilityLabel={`${n} ${children}`} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
    <T size={32} weight="big" color={color} style={{ lineHeight: 39 }}>
      {number(n)}
    </T>
    <T size={16} color={colors.soft} center style={{ lineHeight: 21 }}>
      {children}
    </T>
  </Tap>
)
const Line = () => <View style={{ width: 1, height: 42, backgroundColor: colors.line }} />

function Visits({ title, visits, waiting }) {
  const [shown, setShown] = useState(FEW)
  if (!visits.length) return null
  return (
    <Part title={title}>
      {visits.slice(0, shown).map((v) => (
        <Due key={v.farmerId} visit={v} waiting={waiting.has(v.farmerId)} />
      ))}
      {visits.length > shown && (
        <Button quiet onPress={() => setShown(shown + FEW)}>
          {`Show ${Math.min(FEW, visits.length - shown)} more of ${visits.length}`}
        </Button>
      )}
    </Part>
  )
}

/** Whom to visit now. The day of the consultant starts here. */
export default function Today() {
  const { w } = useLang()
  const router = useRouter()
  const { doctor } = useAuth()
  const schedule = useSchedule()
  const waiting = new Set(useOutbox(doctor?.id)
    .filter((v) => !v.problem)
    .map((v) => v.farmerId))
  const plan = () => router.navigate('/doctor/plan')
  return (
    <Page tab photo={farmPhoto} sceneHeight={250} title={doctor?.fullName} detail={dayText(today(), w)} query={schedule}>
      <Card leaf style={{ gap: 16 }}>
        <Row style={{ gap: 4 }}>
          <Count n={schedule.data?.filter((v) => v.status === 'TODAY').length ?? 0} color={colors.leaf} onPress={plan}>
            today
          </Count>
          <Line />
          <Count n={schedule.data?.filter((v) => v.status === 'OVERDUE').length ?? 0} color={colors.red} onPress={plan}>
            late
          </Count>
          <Line />
          <Count n={schedule.data?.filter((v) => v.status === 'UPCOMING' && daysBetween(today(), v.nextVisitDate) <= 7).length ?? 0} color={colors.ink} onPress={plan}>
            next 7 days
          </Count>
        </Row>
        <Button icon={ClipboardPlus} onPress={() => router.navigate('/doctor/farmers')}>
          Record a visit
        </Button>
      </Card>
      <Unsent />
      <Loaded query={schedule}>
        {(all) => (
          <>
            <Visits title="Visits today" visits={all.filter((v) => v.status === 'TODAY')} waiting={waiting} />
            <Visits title="Late" visits={all.filter((v) => v.status === 'OVERDUE').sort((a, b) => a.daysOverdue - b.daysOverdue)} waiting={waiting} />
            {open(all) > 0 && (
              <List>
                <Item first icon={CalendarPlus} color={colors.lime} title={open(all) === 1 ? '1 farmer has no next visit' : `${number(open(all))} farmers have no next visit`} detail="Choose the day under Next visits" onPress={plan} />
              </List>
            )}
            {!all.some((v) => v.status === 'TODAY' || v.status === 'OVERDUE') && (
              <Card>
                <T color={colors.soft}>No visit is due today.</T>
              </Card>
            )}
          </>
        )}
      </Loaded>
    </Page>
  )
}
