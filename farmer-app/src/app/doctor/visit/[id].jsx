import { useQueryClient } from '@tanstack/react-query'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { PencilLine, Trash2 } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { dayText } from '../../../components/doctor/Fields'
import { say } from '../../../components/doctor/Notice'
import { inShort, Products } from '../../../components/Sprays'
import { Button, Card, Loaded, Note, Page, Part, Row, T } from '../../../components/ui'
import { ConditionScale } from '../../../components/Visits'
import { plotTitle } from '../../../lib/advice'
import { api } from '../../../lib/api'
import { useDoctorVisit } from '../../../lib/doctorQueries'
import { day } from '../../../lib/format'
import { useLang } from '../../../lib/lang'
import { cropPhoto } from '../../../lib/photos'
import { isDrip } from '../../../lib/sprays'
import { colors } from '../../../lib/theme'
import { titleOf } from '../../../lib/visitForm'

const Said = ({ label, children }) =>
  children ? (
    <View>
      <T size={16} color={colors.soft} style={{ lineHeight: 22 }}>
        {label}
      </T>
      <T size={19} weight="medium" style={{ lineHeight: 27 }}>
        {children}
      </T>
    </View>
  ) : null

function Spray({ spray, all }) {
  const { w } = useLang()
  const drip = isDrip(spray)
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ backgroundColor: drip ? colors.drip : colors.vine, paddingHorizontal: 16, paddingVertical: 11 }}>
        <T size={20} weight="bold" color={colors.white} style={{ lineHeight: 27 }}>
          {[titleOf(all, spray), dayText(spray.date, w), spray.day !== null && w.plotDay(spray.day).toLowerCase()].filter(Boolean).join(', ')}
        </T>
        <T size={16} color={colors.white} style={{ lineHeight: 22 }}>
          {[inShort(spray, w), spray.stoppedByVisitId ? 'stopped' : spray.doneOn && `given on ${day(spray.doneOn)}`].filter(Boolean).join(', ')}
        </T>
      </View>
      <View style={{ padding: 12 }}>
        <Products spray={spray} />
      </View>
    </Card>
  )
}

/** One visit as it was saved, to read, to correct or to remove */
export default function SavedVisit() {
  const { id } = useLocalSearchParams()
  const { w } = useLang()
  const router = useRouter()
  const client = useQueryClient()
  const visit = useDoctorVisit(id)
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(null)
  const v = visit.data
  const remove = async () => {
    setBusy(true)
    setProblem(null)
    try {
      await api.delete(`/visits/${id}`)
      say('Visit deleted')
      router.dismissTo(`/doctor/farmer/${v.farmerId}`)
      client.removeQueries({ queryKey: ['doctor', 'visit', Number(id)] })
      client.invalidateQueries({ queryKey: ['doctor'] })
    } catch (e) {
      setProblem(e.status === 0 ? w.noConnection : e.message || w.failed)
      setBusy(false)
    }
  }
  return (
    <Page
      back
      photo={v && cropPhoto(v.cropName, v.variety)}
      title={v?.farmerName}
      detail={v && [dayText(v.visitDate, w), plotTitle(v, 'en'), v.day !== null && w.plotDay(v.day).toLowerCase()].filter(Boolean).join(', ')}
      query={visit}
      foot={
        v &&
        (asking ? (
          <>
            <Note tone="care">{`The visit and its sprays are removed for you and for ${v.farmerName}. This cannot be undone.`}</Note>
            <Note>{problem}</Note>
            <Row style={{ gap: 10 }}>
              <Button quiet onPress={() => setAsking(false)} style={{ flex: 1 }}>
                Keep it
              </Button>
              <Button busy={busy} onPress={remove} style={{ flex: 1, backgroundColor: colors.red }}>
                Delete visit
              </Button>
            </Row>
          </>
        ) : (
          <Row style={{ gap: 10 }}>
            <Button icon={PencilLine} onPress={() => router.push(`/doctor/record/${v.farmerId}?visit=${id}`)} style={{ flex: 1 }}>
              Edit visit
            </Button>
            <Button quiet icon={Trash2} accessibilityLabel="Delete visit" onPress={() => setAsking(true)} style={{ width: 66, paddingHorizontal: 0, paddingLeft: 10 }} />
          </Row>
        ))
      }
    >
      <Loaded query={visit}>
        {() => (
          <>
            <Card leaf style={{ gap: 16 }}>
              <ConditionScale value={v.farmCondition} />
              <Said label={w.problems}>{v.problems}</Said>
              <Said label="Other observations">{v.observations}</Said>
              <Said label={w.stage}>{v.cropStage}</Said>
            </Card>
            <Part title="Spray and drip plan">
              {v.sprays.map((s) => (
                <Spray key={s.id} spray={s} all={v.sprays} />
              ))}
              {!v.sprays.length && (
                <Card>
                  <T color={colors.soft}>Nothing was planned on this visit</T>
                </Card>
              )}
            </Part>
          </>
        )}
      </Loaded>
    </Page>
  )
}
