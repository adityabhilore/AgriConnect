import { useLocalSearchParams, useRouter } from 'expo-router'
import { CalendarDays, ClipboardList, ClipboardPlus, MessageCircle, Phone, Sprout } from 'lucide-react-native'
import { useState } from 'react'
import { dayText, firm } from '../../../components/doctor/Fields'
import PlanSheet from '../../../components/doctor/PlanSheet'
import Unsent from '../../../components/doctor/Unsent'
import { Way } from '../../../components/Doctor'
import { plotDay, plotFacts, plotName } from '../../../components/Plots'
import { KindSwitch, Products, Ticket } from '../../../components/Sprays'
import { Button, Card, Condition, Item, List, Loaded, Page, Part, Row, T } from '../../../components/ui'
import { nextVisitText } from '../../../components/Visits'
import { plotTitle } from '../../../lib/advice'
import { useFarmer, useFarmerSprays, useFarmerVisits } from '../../../lib/doctorQueries'
import { call, whatsapp } from '../../../lib/doctor'
import { money, today } from '../../../lib/format'
import { useLang } from '../../../lib/lang'
import { cropPhoto } from '../../../lib/photos'
import { ofKind } from '../../../lib/sprays'
import { colors } from '../../../lib/theme'

const FEW = 5

/** What the farmer was told to give: first what is still to come, and the days before on request. A tap shows the products. */
function Diary({ sprays }) {
  const [drip, setDrip] = useState(false)
  const [open, setOpen] = useState(null)
  const [past, setPast] = useState(false)
  const own = ofKind(sprays, drip).filter((s) => !s.stoppedByVisitId)
  const coming = own.filter((s) => s.date >= today())
  const before = own.filter((s) => s.date < today()).reverse()
  const shown = past ? [...coming, ...before] : [...coming, ...before.slice(0, coming.length ? 0 : FEW)]
  return (
    <Part title="Spray and drip plan">
      <KindSwitch sprays={sprays} drip={drip} onChange={setDrip} />
      {!own.length && (
        <Card>
          <T color={colors.soft}>{drip ? 'No drip fertilizer written yet' : 'No spray written yet'}</T>
        </Card>
      )}
      {shown.map((s) => (
        <Card key={s.id} style={{ padding: 0, overflow: 'hidden' }}>
          <Ticket plain sorted behind={colors.white} spray={s} onPress={() => setOpen(open === s.id ? null : s.id)} />
          {open === s.id && (
            <Card style={{ borderWidth: 0, boxShadow: undefined, gap: 10 }}>
              <T size={17} color={colors.soft}>
                {plotTitle(s, 'en')}
              </T>
              <Products spray={s} />
            </Card>
          )}
        </Card>
      ))}
      {shown.length < own.length && (
        <Button quiet onPress={() => setPast(true)}>
          {`Show ${own.length - shown.length} earlier`}
        </Button>
      )}
    </Part>
  )
}

/** All about one farmer that is needed on the farm */
export default function Farmer() {
  const { id } = useLocalSearchParams()
  const { w } = useLang()
  const router = useRouter()
  const farmer = useFarmer(id)
  const sprays = useFarmerSprays(id)
  const visits = useFarmerVisits(id)
  const [planning, setPlanning] = useState(false)
  const f = farmer.data
  const next = f?.nextVisitDate && nextVisitText(f, w, 'en')
  return (
    <Page
      back
      title={f?.fullName}
      detail={f && [f.villageName, f.taluka].filter(Boolean).join(', ')}
      query={{ refetch: () => Promise.all([farmer, sprays, visits].map((q) => q.refetch())) }}
      foot={
        f?.active && (
          <Button icon={ClipboardPlus} onPress={() => router.push(`/doctor/record/${id}`)}>
            Record visit
          </Button>
        )
      }
    >
      <Loaded query={farmer}>
        {() => (
          <>
            <Card leaf style={{ gap: 14 }}>
              <T size={19}>{f.mobile.replace(/(\d{5})/, '$1 ')}</T>
              <Row style={{ gap: 10 }}>
                <Way icon={Phone} fill={colors.vine} color={colors.white} onPress={() => call(f)}>
                  {w.call}
                </Way>
                <Way icon={MessageCircle} fill={colors.mint} color={colors.vine} onPress={() => whatsapp(f, '')}>
                  {w.whatsapp}
                </Way>
              </Row>
            </Card>
            <Unsent farmerId={f.id} />
            <List>
              <Item
                first
                icon={CalendarDays}
                color={next?.late ? colors.sun : colors.lime}
                title={`${w.nextVisit}: ${next ? next.date : 'no date yet'}`}
                detail={next ? [next.time, next.when].filter(Boolean).join(', ') : 'Tap to choose the day, now or later'}
                tone={next?.late ? 'bad' : undefined}
                accessibilityLabel={next ? `${w.nextVisit}: ${next.date}. Change` : `${w.nextVisit}: no date yet. Choose`}
                onPress={f.active ? () => setPlanning(true) : undefined}
              />
              {f.plots.map((p) => (
                <Item key={p.id} photo={cropPhoto(p.cropName, p.variety)} title={plotName(p)} detail={[plotFacts(p, w), plotDay(p) >= 0 && firm(w.plotDay(plotDay(p)).toLowerCase())].filter(Boolean).join(', ')} />
              ))}
              {!f.plots.length && <Item icon={Sprout} title="No plots yet" detail="Plots are added in the web panel" />}
              {f.balance?.outstanding > 0 && <Item icon={ClipboardList} title={w.toPay} value={money(f.balance.outstanding)} />}
            </List>
            <Loaded query={sprays}>{(all) => <Diary sprays={all} />}</Loaded>
            <Part title="Past visits">
              <Loaded query={visits}>
                {({ items }) =>
                  items.length ? (
                    <List>
                      {items.map((v, i) => (
                        <Item key={v.id} first={i === 0} title={dayText(v.visitDate, w)} detail={[plotTitle(v, 'en'), v.problems].filter(Boolean).join(', ').slice(0, 90)} onPress={() => router.push(`/doctor/visit/${v.id}`)}>
                          <Condition value={v.farmCondition} />
                        </Item>
                      ))}
                    </List>
                  ) : (
                    <Card>
                      <T color={colors.soft}>No visit yet</T>
                    </Card>
                  )
                }
              </Loaded>
            </Part>
            {planning && <PlanSheet farmers={[{ id: f.id, name: f.fullName, from: f.nextVisitFrom, to: f.nextVisitTo }]} date={f.nextVisitDate} onClose={() => setPlanning(false)} />}
          </>
        )}
      </Loaded>
    </Page>
  )
}
