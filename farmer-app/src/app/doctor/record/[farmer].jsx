import { useQueryClient } from '@tanstack/react-query'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { Check, Plus } from 'lucide-react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BackHandler, Pressable, View } from 'react-native'
import { Chips, DateField, DayInput, dayText, TimeFields } from '../../../components/doctor/Fields'
import { say } from '../../../components/doctor/Notice'
import SprayCard from '../../../components/doctor/SprayCard'
import { plotFacts, plotName } from '../../../components/Plots'
import { Button, Card, Heading, Input, Loaded, Note, Page, Row, T } from '../../../components/ui'
import { useAuth } from '../../../lib/auth'
import { useDoctorVisit, useFarmer, useFarmerSprays, useProducts } from '../../../lib/doctorQueries'
import { addDays, day, hoursText, today } from '../../../lib/format'
import { useLang } from '../../../lib/lang'
import { useOnline } from '../../../lib/net'
import { isDrip, sprayDay } from '../../../lib/sprays'
import { colors, tones } from '../../../lib/theme'
import { draftOf, dropDraft, keepDraft } from '../../../lib/useDrafts'
import { dropVisit, inOutbox, saveVisit } from '../../../lib/useOutbox'
import { copySpray, cropStages, dayNumber, editVisit, emptyVisit, firstProblem, nextSpray, startLabel, STEPS, stillPlanned, titleOf, visitBody } from '../../../lib/visitForm'

const LONG = 5000
const note = { minHeight: 96, textAlignVertical: 'top' }
const conditionFill = { EXCELLENT: tones.good, GOOD: tones.good, AVERAGE: tones.care, POOR: tones.bad, CRITICAL: tones.bad }

/** The four parts of a visit, in the order of the work on the farm. Each can be opened at any time. */
function Steps({ at, onChange }) {
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>
      {STEPS.map((name, i) => (
        <Pressable key={name} accessibilityRole="tab" accessibilityLabel={name} accessibilityState={{ selected: i === at }} aria-selected={i === at} onPress={() => onChange(i)} style={{ flexGrow: 1, minHeight: 50, justifyContent: 'flex-end' }}>
          <T size={17} weight={i === at ? 'bold' : 'medium'} color={i === at ? colors.lime : colors.white} center numberOfLines={1} style={{ lineHeight: 24 }}>
            {name}
          </T>
          <View style={{ height: 5, marginTop: 5, borderRadius: 3, backgroundColor: i <= at ? colors.lime : 'rgba(255, 255, 255, 0.3)' }} />
        </Pressable>
      ))}
    </View>
  )
}

function FarmStep({ farmer, visit, form, change }) {
  const { w } = useLang()
  const plot = farmer.plots.find((p) => p.id === form.plotId)
  const plots = farmer.plots.map((p) => [p.id, [plotName(p), plotFacts(p, w)].filter(Boolean).join(', ')])
  // An old visit can be about a plot that has since been removed from the farm
  if (visit?.plotId && !farmer.plots.some((p) => p.id === visit.plotId)) plots.push([visit.plotId, `${visit.plotLabel} (removed plot)`])
  const label = startLabel(plot?.cropName ?? visit?.cropName)
  const changeDate = (visitDate) => change({ visitDate, ...(!form.nextChosen && { nextVisitDate: addDays(visitDate, farmer.visitIntervalDays) }) })
  return (
    <>
      <Card leaf style={{ gap: 20 }}>
        <Chips label="Plot" options={[...plots, [null, w.wholeFarm]]} value={form.plotId} onChange={(plotId) => change({ plotId, cycleStart: farmer.plots.find((p) => p.id === plotId)?.cycleStart ?? '' })} />
        <DateField label="Visit date" value={form.visitDate} onChange={changeDate} max={today()} />
        {form.plotId ? (
          <>
            <DateField label={label} value={form.cycleStart} none="Not known" max={form.visitDate} onChange={(cycleStart) => change({ cycleStart })} />
            <DayInput label={`Day of the plot, counted from the ${label.toLowerCase()}`} value={dayNumber(form.cycleStart, form.visitDate)} onDay={(n) => change({ cycleStart: addDays(form.visitDate, -n) })} />
          </>
        ) : null}
      </Card>
      <Card style={{ gap: 20 }}>
        <Chips label={w.cropCondition} options={Object.entries(w.conditions)} value={form.farmCondition} onChange={(farmCondition) => change({ farmCondition })} fills={conditionFill} />
        <Input label={`${w.problems} (optional)`} multiline maxLength={4000} value={form.problems} onChangeText={(problems) => change({ problems })} style={note} />
        <Input label="Other observations (optional)" multiline maxLength={4000} value={form.observations} onChangeText={(observations) => change({ observations })} style={note} />
        <View style={{ gap: 10 }}>
          <Input label={`${w.stage} (optional)`} maxLength={100} value={form.cropStage} onChangeText={(cropStage) => change({ cropStage })} />
          <Chips small options={cropStages.map((s) => [s, s])} value={form.cropStage} onChange={(s) => change({ cropStage: s === form.cropStage ? '' : s })} />
        </View>
      </Card>
    </>
  )
}

/** What earlier visits have planned and the farmer has not given yet. The consultant can stop it. */
function Earlier({ sprays, stopped, toggle }) {
  if (!sprays.length) return null
  return (
    <Card color={colors.sunPale} style={{ gap: 6 }}>
      <Heading size={21}>Already planned before</Heading>
      <T size={17}>The farmer still has to give these. Tap the ones to stop.</T>
      {sprays.map((s) => {
        const off = stopped.includes(s.id)
        return (
          <Pressable key={s.id} accessibilityRole="checkbox" accessibilityLabel={`Stop ${sprayDay(s, 'en')}`} accessibilityState={{ checked: off }} aria-checked={off} onPress={() => toggle(s.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 60, paddingVertical: 6 }}>
            <View style={{ width: 30, height: 30, borderRadius: 10, borderTopRightRadius: 3, borderWidth: 2, borderColor: off ? colors.red : colors.edge, backgroundColor: off ? colors.red : colors.white, alignItems: 'center', justifyContent: 'center' }}>{off && <Check size={20} color={colors.white} strokeWidth={3.6} />}</View>
            <View style={{ flex: 1 }}>
              <T weight="bold" color={off ? colors.red : colors.ink} style={{ lineHeight: 25 }}>
                {`${sprayDay(s, 'en')}${off ? ': stop' : ''}`}
              </T>
              <T size={17} style={{ lineHeight: 23, textDecorationLine: off ? 'line-through' : 'none' }}>
                {s.products.map((p) => p.productName).join(', ')}
              </T>
            </View>
          </Pressable>
        )
      })}
    </Card>
  )
}

function PlanStep({ drip, form, change, products, earlier, open, setOpen }) {
  const own = form.sprays.filter((s) => isDrip(s) === drip)
  const start = form.plotId ? form.cycleStart : ''
  const edit = (key, update) => change((old) => ({ sprays: old.sprays.map((s) => (s.key === key ? { ...s, ...update } : s)) }))
  const add = (spray, after) => {
    change((old) => {
      const at = after ? old.sprays.findIndex((s) => s.key === after) + 1 : old.sprays.length
      return { sprays: [...old.sprays.slice(0, at), spray, ...old.sprays.slice(at)] }
    })
    setOpen(spray.key)
  }
  return (
    <>
      <Card leaf style={{ gap: 4 }}>
        <Heading>{drip ? 'Drip fertilizer until the next visit' : 'Sprays until the next visit'}</Heading>
        <T size={17} color={colors.soft}>
          {drip ? 'One for each day it is given through the drip.' : 'One for each day of spraying.'}
        </T>
      </Card>
      <Earlier sprays={earlier.filter((s) => isDrip(s) === drip)} stopped={form.stopped} toggle={(id) => change((old) => ({ stopped: old.stopped.includes(id) ? old.stopped.filter((x) => x !== id) : [...old.stopped, id] }))} />
      {own.map((s) => (
        <SprayCard
          key={s.key}
          spray={s}
          title={titleOf(form.sprays, s)}
          start={start}
          visitDate={form.visitDate}
          products={products}
          open={open === s.key}
          onOpen={() => setOpen(open === s.key ? null : s.key)}
          change={(update) => edit(s.key, update)}
          remove={() => change((old) => ({ sprays: old.sprays.filter((x) => x.key !== s.key) }))}
          copy={() => add(copySpray(s), s.key)}
        />
      ))}
      <Button quiet={own.length > 0} icon={Plus} onPress={() => add(nextSpray(form, drip))}>
        {drip ? (own.length ? 'Add the next drip fertilizer' : 'Add drip fertilizer') : own.length ? 'Add the next spray' : 'Add a spray'}
      </Button>
    </>
  )
}

function NextStep({ farmer, form, change, goTo }) {
  const { w } = useLang()
  const start = form.plotId ? form.cycleStart : ''
  const byDay = [...form.sprays].sort((a, b) => a.date.localeCompare(b.date))
  return (
    <>
      <Card leaf style={{ gap: 20 }}>
        <DateField label="Next visit" value={form.nextVisitDate} start={start} min={addDays(form.visitDate, 1)} max={addDays(form.visitDate, 365)} onChange={(nextVisitDate) => change({ nextVisitDate, nextChosen: true })} />
        <TimeFields from={form.from} to={form.to} onChange={change} />
      </Card>
      <Card style={{ gap: 12 }}>
        <Heading>{`What ${farmer.fullName} gets`}</Heading>
        {!byDay.length && <T color={colors.soft}>No spray and no drip fertilizer</T>}
        {byDay.map((s) => (
          <Pressable key={s.key} accessibilityRole="button" onPress={() => goTo(isDrip(s) ? 2 : 1, s.key)} style={{ flexDirection: 'row', gap: 12, minHeight: 48 }}>
            <View style={{ width: 7, borderRadius: 4, backgroundColor: isDrip(s) ? colors.drip : colors.vine }} />
            <View style={{ flex: 1 }}>
              <T weight="bold" style={{ lineHeight: 25 }}>
                {[titleOf(form.sprays, s), dayText(s.date, w), dayNumber(start, s.date) !== null && w.plotDay(dayNumber(start, s.date)).toLowerCase()].filter(Boolean).join(', ')}
              </T>
              <T size={17} color={s.products.length ? colors.soft : colors.red} style={{ lineHeight: 23 }}>
                {s.products.map((p) => p.productName).join(', ') || 'No products yet'}
              </T>
            </View>
          </Pressable>
        ))}
        <T weight="medium" color={colors.leaf}>
          {`Next visit: ${[dayText(form.nextVisitDate, w), hoursText(form.from, form.to)].filter(Boolean).join(', ')}`}
        </T>
      </Card>
    </>
  )
}

function Form({ farmer, products, sprays, visit, from }) {
  const me = useAuth().doctor.id
  const client = useQueryClient()
  const router = useRouter()
  // Where this form is kept: first with the drafts, and once it was sent with the visits that are on their way
  const key = useRef(from ?? (visit ? `visit-${visit.id}` : `new-${farmer.id}`))
  const fresh = () => (visit ? editVisit(visit, sprays) : emptyVisit(farmer))
  const [opened] = useState(() => {
    const sent = inOutbox(key.current, me)
    const draft = draftOf(key.current, me) ?? sent
    return { form: draft?.form ?? fresh(), at: draft?.at, sent, problem: sent?.problem }
  })
  const [form, setForm] = useState(opened.form)
  const [again, setAgain] = useState(Boolean(opened.at)) // says that an unfinished visit was opened
  const [step, setStep] = useState(0)
  const [open, setOpen] = useState(null)
  const [problem, setProblem] = useState(opened.problem)
  const [busy, setBusy] = useState(false)
  const saved = useRef(false)
  const visitId = visit?.id ?? null
  const earlier = stillPlanned(sprays, form, visitId)

  const change = useCallback((update) => {
    setForm((old) => ({ ...old, ...(typeof update === 'function' ? update(old) : update) }))
    setProblem(null)
  }, [])
  const goTo = (next, spray) => {
    setStep(next)
    setOpen(spray ?? null)
  }
  const about = { who: me, farmerId: farmer.id, farmerName: farmer.fullName, visitId, form }
  useEffect(() => {
    if (form !== opened.form && !saved.current) keepDraft({ key: key.current, who: me, farmerId: farmer.id, farmerName: farmer.fullName, visitId, form, at: Date.now() })
  }, [form, opened, me, farmer, visitId])
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        if (step === 0) return false
        setStep(step - 1)
        return true
      })
      return () => back.remove()
    }, [step]),
  )

  const startAgain = () => {
    dropDraft(key.current)
    if (opened.sent) dropVisit(key.current)
    opened.form = fresh()
    setForm(opened.form)
    setProblem(null)
    setAgain(false)
    goTo(0)
  }
  const save = async () => {
    const wrong = firstProblem(form)
    if (wrong) {
      goTo(wrong.step, wrong.spray)
      return setProblem(wrong.text)
    }
    setBusy(true)
    setProblem(null)
    const old = key.current
    if (!visitId && !inOutbox(old, me)) key.current = `new-${farmer.id}-${Date.now()}` // the next visit to this farmer is another one
    try {
      const result = await saveVisit(client, { ...about, key: key.current, body: visitBody(form, farmer.id, earlier), at: Date.now(), tries: inOutbox(key.current, me)?.tries ?? [] })
      dropDraft(old)
      if (result.state === 'refused') {
        setProblem(result.problem)
        return setBusy(false)
      }
      saved.current = true
      if (result.state === 'sent') say(`Visit saved. ${farmer.fullName} can see it now.`)
      else say('No internet. The visit is safe on this phone and is sent by itself later.', true)
      router.dismissTo(`/doctor/farmer/${farmer.id}`)
    } catch {
      key.current = old
      setProblem('This phone could not store the visit. Free some space and try again.')
      setBusy(false)
    }
  }

  const last = step === STEPS.length - 1
  return (
    <Page
      key={step}
      back
      typing
      titleSize={28}
      title={farmer.fullName}
      detail={visit ? `Correct the visit of ${day(visit.visitDate)}` : `New visit, ${farmer.villageName}`}
      head={<Steps at={step} onChange={(i) => goTo(i)} />}
      foot={
        <>
          <Note>{problem}</Note>
          <Row style={{ gap: 10 }}>
            {step > 0 && (
              <Button quiet disabled={busy} onPress={() => goTo(step - 1)} style={{ flex: 1 }}>
                Back
              </Button>
            )}
            <Button
              busy={busy}
              onPress={() => {
                if (last) return save()
                setProblem(null)
                goTo(step + 1)
              }}
              style={{ flex: 2 }}
            >
              {last ? 'Save visit' : `Next: ${STEPS[step + 1].toLowerCase()}`}
            </Button>
          </Row>
        </>
      }
    >
      {again && step === 0 && (
        <Card color={colors.lime} leaf style={{ gap: 12 }}>
          <T weight="medium">{opened.sent ? 'This visit is on the phone and not sent yet. You can change it and save it again.' : 'You had started this visit. Go on where you stopped.'}</T>
          <Pressable accessibilityRole="button" onPress={startAgain} style={{ minHeight: 48, alignSelf: 'flex-start', justifyContent: 'center' }}>
            <T weight="bold" color={colors.vine} style={{ textDecorationLine: 'underline' }}>
              {opened.sent ? 'Throw this visit away' : 'Start again'}
            </T>
          </Pressable>
        </Card>
      )}
      {step === 0 && <FarmStep farmer={farmer} visit={visit} form={form} change={change} />}
      {(step === 1 || step === 2) && <PlanStep drip={step === 2} form={form} change={change} products={products} earlier={earlier} open={open} setOpen={setOpen} />}
      {step === 3 && <NextStep farmer={farmer} form={form} change={change} goTo={goTo} />}
    </Page>
  )
}

/** A new visit to this farmer, or with `visit` a saved one to correct. `from` is one that is on the phone and not sent yet. */
export default function Record() {
  const { farmer: id, visit: visitId, from } = useLocalSearchParams()
  const farmer = useFarmer(id)
  const products = useProducts()
  const sprays = useFarmerSprays(id)
  const visit = useDoctorVisit(visitId)
  const needed = [farmer, products, sprays, ...(visitId ? [visit] : [])]
  const online = useOnline()
  const [ready, setReady] = useState(false)
  // What was kept can be old, and the form would write it back. So the newest is awaited, but not long: the field has little internet.
  const settled = !online || needed.every((q) => !q.isFetching)
  useEffect(() => {
    if (ready) return
    if (settled) return setReady(true)
    const timer = setTimeout(() => setReady(true), LONG)
    return () => clearTimeout(timer)
  }, [ready, settled])
  const missing = needed.find((q) => q.isError && q.data == null) ?? needed.find((q) => q.data == null)
  if (!missing && ready) return <Form key={`${id} ${visitId} ${from}`} farmer={farmer.data} products={products.data} sprays={sprays.data} visit={visitId ? visit.data : undefined} from={from} />
  return (
    <Page back titleSize={28} title={farmer.data?.fullName ?? 'Visit'}>
      <Loaded query={{ ...(missing ?? { isError: false }), refetch: () => Promise.all(needed.map((q) => q.refetch())) }}>{() => null}</Loaded>
      {missing?.error?.status === 0 && (
        <Card>
          <T color={colors.soft}>This farmer was not opened on this phone before. Farmers who are due in the next days are kept here by themselves. For others, open their page once while you have internet.</T>
        </Card>
      )}
    </Page>
  )
}
