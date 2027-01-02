import { useQueryClient } from '@tanstack/react-query'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { Check, Plus, SprayCan, Waves } from 'lucide-react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BackHandler, Pressable, View } from 'react-native'
import { Chips, DateField, DayInput, firm } from '../../../components/doctor/Fields'
import { NoteField } from '../../../components/doctor/Full'
import { say } from '../../../components/doctor/Notice'
import SprayCard from '../../../components/doctor/SprayCard'
import { Tap } from '../../../components/motion'
import { plotFacts, plotName } from '../../../components/Plots'
import { Button, Card, Heading, Loaded, Note, Page, Row, T } from '../../../components/ui'
import { useAuth } from '../../../lib/auth'
import { useDoctorVisit, useFarmer, useFarmerSprays, useProducts } from '../../../lib/doctorQueries'
import { day, dayNumber, today } from '../../../lib/format'
import { useLang } from '../../../lib/lang'
import { useOnline } from '../../../lib/net'
import { isDrip, sprayDay } from '../../../lib/sprays'
import { colors, tones } from '../../../lib/theme'
import { draftOf, dropDraft, keepDraft } from '../../../lib/useDrafts'
import { dropVisit, inOutbox, saveVisit } from '../../../lib/useOutbox'
import { copySpray, cropStages, editVisit, emptyVisit, firstProblem, isBlank, NO_PLOT, nextSpray, saveText, startFrom, startLabel, startName, STEPS, stillPlanned, tidy, titleOf, visitBody } from '../../../lib/visitForm'

const LONG = 5000
const conditionFill = { EXCELLENT: tones.good, GOOD: tones.good, AVERAGE: tones.care, POOR: tones.bad, CRITICAL: tones.bad }

/** The parts of a visit, in the order of the work on the farm. Each can be opened at any time. */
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
  const cropName = plot?.cropName ?? visit?.cropName
  return (
    <>
      <Card leaf style={{ gap: 20 }}>
        <Chips label="Plot" options={[...plots, [null, w.wholeFarm]]} value={form.plotId} onChange={(plotId) => change({ plotId, cycleStart: farmer.plots.find((p) => p.id === plotId)?.cycleStart ?? '' })} />
        <DateField label="Visit date" value={form.visitDate} onChange={(visitDate) => change({ visitDate })} max={today()} />
        {form.plotId ? (
          <>
            <DateField label={startLabel(cropName)} value={form.cycleStart} none="Not known" max={form.visitDate} onChange={(cycleStart) => change({ cycleStart })} />
            <DayInput label="Day of the plot" about={`The ${startName(cropName)} day is day 1`} value={dayNumber(form.cycleStart, form.visitDate)} onDay={(n) => change({ cycleStart: startFrom(form.visitDate, n) })} />
          </>
        ) : null}
      </Card>
      <Card style={{ gap: 20 }}>
        <Chips label={w.cropCondition} options={Object.entries(w.conditions)} value={form.farmCondition} onChange={(farmCondition) => change({ farmCondition })} fills={conditionFill} />
        <NoteField optional label={w.problems} maxLength={4000} value={form.problems} onChange={(problems) => change({ problems })} />
        <NoteField optional label="Other observations" maxLength={4000} value={form.observations} onChange={(observations) => change({ observations })} />
        <NoteField line optional label={w.stage} empty="Tap to choose or write" maxLength={100} choices={cropStages} value={form.cropStage} onChange={(cropStage) => change({ cropStage })} />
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
                {`${isDrip(s) ? 'Drip' : 'Spray'}, ${sprayDay(s, 'en')}${off ? ': stop' : ''}`}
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

/** Which day of the plot it is, and the pruning day it is counted from. It can be written here when it is missing. */
function Count({ form, cropName, change, drip }) {
  const { w } = useLang()
  const [open, setOpen] = useState(false)
  const count = dayNumber(form.cycleStart, form.visitDate)
  const name = startName(cropName)
  if (form.plotId === undefined) return <T color={colors.soft}>Choose the plot under Farm. Then the day is counted.</T>
  if (!form.plotId) return <T color={colors.soft}>This visit is for the whole farm, so no days are counted. Choose a plot under Farm to count them.</T>
  const field = <DateField label={startLabel(cropName)} value={form.cycleStart} none="Choose the date" max={form.visitDate} onChange={(cycleStart) => change({ cycleStart })} />
  if (count === null) {
    return (
      <View style={{ gap: 12, borderRadius: 18, borderTopRightRadius: 5, backgroundColor: colors.sunPale, padding: 14 }}>
        <T weight="medium">{`Choose the ${name} date. Then every spray and drip fertilizer shows its day.`}</T>
        {field}
      </View>
    )
  }
  return (
    <View style={{ gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${w.plotDay(count)}, ${name} ${day(form.cycleStart)}. Change`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ borderRadius: 18, borderTopRightRadius: 5, backgroundColor: drip ? colors.dripPale : colors.mint, paddingVertical: 10, paddingHorizontal: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
          <T size={31} weight="big" color={drip ? colors.drip : colors.vine} style={{ lineHeight: 40 }}>
            {firm(w.plotDay(count))}
          </T>
          <T size={17} style={{ flex: 1, lineHeight: 23 }}>
            {form.visitDate === today() ? 'today' : `on ${firm(day(form.visitDate))}`}
          </T>
          <T size={17} weight="bold" color={drip ? colors.drip : colors.vine} style={{ textDecorationLine: 'underline' }}>
            {open ? 'Close' : 'Change'}
          </T>
        </View>
        <T size={17} weight="medium" style={{ lineHeight: 24 }}>
          {`${name[0].toUpperCase()}${name.slice(1)} on ${firm(day(form.cycleStart))}`}
        </T>
      </Pressable>
      {open && field}
    </View>
  )
}

/** One of the two things that can be added. Neither is needed at every visit. */
function Add({ drip, more, onPress }) {
  const Icon = drip ? Waves : SprayCan
  const [color, fill] = drip ? [colors.drip, colors.dripPale] : [colors.vine, colors.mint]
  return (
    <Tap onPress={onPress} accessibilityLabel={`Add ${more ? 'another' : 'a'} ${drip ? 'drip fertilizer' : 'spray'}`} style={{ flex: 1, minHeight: 124, borderRadius: 24, borderTopRightRadius: 6, backgroundColor: fill, padding: 14, justifyContent: 'space-between', gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Icon size={32} color={color} strokeWidth={2} />
        <View style={{ width: 36, height: 36, borderRadius: 12, borderTopRightRadius: 3, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
          <Plus size={22} color={colors.white} strokeWidth={3} />
        </View>
      </Row>
      <T size={19} weight="bold" color={color} style={{ lineHeight: 25 }}>
        {`${more ? 'Another' : 'Add'} ${drip ? 'drip fertilizer' : 'spray'}`}
      </T>
    </Tap>
  )
}

/** What the farmer has to give: a spray, a drip fertilizer, both or nothing. It can be saved after each of them. */
function PlanStep({ form, change, cropName, products, earlier, open, setOpen, mover }) {
  const cards = useRef({})
  // The one that opens comes to the top, as the one above it closes at the same time
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => cards.current[open] && mover.current?.show(cards.current[open]), 80)
    return () => clearTimeout(timer)
  }, [open, mover])
  const start = form.plotId ? form.cycleStart : ''
  const edit = (key, update) => change((old) => ({ sprays: old.sprays.map((s) => (s.key === key ? { ...s, ...update } : s)) }))
  const add = (spray, after) => {
    change((old) => {
      const at = after ? old.sprays.findIndex((s) => s.key === after) + 1 : old.sprays.length
      return { sprays: [...old.sprays.slice(0, at), spray, ...old.sprays.slice(at)] }
    })
    setOpen(spray.key)
  }
  // A blank one of the other kind was a tap too many. One of this kind is used first, so that no second blank one comes under it.
  const addNew = (drip) => {
    const blank = form.sprays.find((s) => isBlank(s) && isDrip(s) === drip)
    change((old) => ({ sprays: old.sprays.filter((s) => s.key === blank?.key || !isBlank(s)) }))
    if (blank) setOpen(blank.key)
    else add(nextSpray(form, drip))
  }
  const has = (drip) => form.sprays.some((s) => isDrip(s) === drip)
  const choices = (
    <View style={{ gap: 12 }}>
      <T color={colors.soft} style={{ paddingHorizontal: 4 }}>
        {form.sprays.length ? 'Need something more? If not, save.' : 'Add only what is needed'}
      </T>
      <Row style={{ gap: 12, alignItems: 'stretch' }}>
        <Add more={has(false)} onPress={() => addNew(false)} />
        <Add drip more={has(true)} onPress={() => addNew(true)} />
      </Row>
    </View>
  )
  return (
    <>
      <Card leaf style={{ gap: 12 }}>
        <Count form={form} cropName={cropName} change={change} />
      </Card>
      {form.sprays.length === 0 && choices}
      <Earlier sprays={earlier} stopped={form.stopped} toggle={(id) => change((old) => ({ stopped: old.stopped.includes(id) ? old.stopped.filter((x) => x !== id) : [...old.stopped, id] }))} />
      {form.sprays.map((s) => (
        <View key={s.key} collapsable={false} ref={(view) => void (cards.current[s.key] = view)}>
          <SprayCard
            spray={s}
            count={form.plotId && <Count drip={isDrip(s)} form={form} cropName={cropName} change={change} />}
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
        </View>
      ))}
      {form.sprays.length > 0 && choices}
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
    return { form: draft ? tidy(draft.form) : fresh(), at: draft?.at, sent, problem: sent?.problem }
  })
  const [form, setForm] = useState(opened.form)
  const [again, setAgain] = useState(Boolean(opened.at)) // says that an unfinished visit was opened
  const [step, setStep] = useState(0)
  const [open, setOpen] = useState(null)
  const [problem, setProblem] = useState(opened.problem)
  const [busy, setBusy] = useState(false)
  const saved = useRef(false)
  const mover = useRef(null)
  const visitId = visit?.id ?? null
  const earlier = stillPlanned(sprays, form, visitId)

  const change = useCallback((update) => {
    setForm((old) => ({ ...old, ...(typeof update === 'function' ? update(old) : update) }))
    setProblem(null)
  }, [])
  const goTo = (next, spray) => {
    if (form.sprays.some(isBlank)) setForm(tidy)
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
    const full = tidy(form)
    const wrong = firstProblem(full)
    if (wrong) {
      goTo(wrong.step, wrong.spray)
      return setProblem(wrong.text)
    }
    setBusy(true)
    setProblem(null)
    const old = key.current
    if (!visitId && !inOutbox(old, me)) key.current = `new-${farmer.id}-${Date.now()}` // the next visit to this farmer is another one
    try {
      const result = await saveVisit(client, { ...about, key: key.current, form: full, body: visitBody(full, farmer.id, earlier), at: Date.now(), tries: inOutbox(key.current, me)?.tries ?? [] })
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
      mover={mover}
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
                if (form.plotId === undefined) return setProblem(NO_PLOT)
                setProblem(null)
                goTo(step + 1)
              }}
              style={{ flex: 2 }}
            >
              {last ? saveText(form) : `Next: ${STEPS[step + 1].toLowerCase()}`}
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
      {step === 1 && <PlanStep cropName={farmer.plots.find((p) => p.id === form.plotId)?.cropName ?? visit?.cropName} form={form} change={change} products={products} earlier={earlier} open={open} setOpen={setOpen} mover={mover} />}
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
