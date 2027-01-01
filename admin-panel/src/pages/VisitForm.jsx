import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import SprayEditor, { editSpray, sprayBody } from '../components/SprayEditor'
import { sprayDay } from '../components/SprayList'
import TimeFields from '../components/TimeFields'
import { Button, Choices, Empty, ErrorNote, FormDialog, Input, LinkButton, Loaded, PageHeader, Select, Sheet, Textarea } from '../components/ui'
import { api } from '../lib/api'
import { acres, addDays, day, timeText, today, visitTime } from '../lib/format'
import { farmConditions } from '../lib/labels'
import { useApi, usePage, useProducts, useSaved, useVillages, villageOptions } from '../lib/queries'
import { dayNumber, kindName, startFrom, startLabel, stillPlanned, titleOf } from '../lib/spray'
import { useForm } from '../lib/useForm'

const stages = ['After pruning', 'Sprouting', 'Vegetative growth', 'Flowering', 'Fruit setting', 'Fruit growth', 'Ripening', 'Ready to harvest', 'After harvest']

function ChooseFarmer() {
  const [, setParams] = useSearchParams()
  const [village, setVillage] = useState('')
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const villages = useVillages()
  const farmers = usePage('/farmers', { villageId: village, search })
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 300)
    return () => clearTimeout(timer)
  }, [text])
  return (
    <div className="max-w-2xl">
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <Select label="Village" required={false} empty="All villages" options={villageOptions(villages.data ?? [])} value={village} onChange={(e) => setVillage(e.target.value)} />
        <Input label="Name or mobile" type="search" required={false} value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <Loaded queries={farmers}>
        {(result) => (
          <Sheet>
            {result.items.length === 0 && (
              <Empty title={village || search ? 'No farmers match' : 'No farmers yet'}>
                {!village && !search && <LinkButton to="/farmers/new">Add farmer</LinkButton>}
              </Empty>
            )}
            <ul className="divide-line divide-y">
              {result.items.map((f) => (
                <li key={f.id}>
                  <button type="button" onClick={() => setParams({ farmer: f.id }, { replace: true })} className="hover:bg-field flex min-h-14 w-full items-center justify-between gap-4 px-4 py-2.5 text-left -outline-offset-2 sm:px-5">
                    <span className="text-lg font-semibold">{f.fullName}</span>
                    <span className="text-soft text-right">
                      {f.villageName}
                      {f.crops.length > 0 && <span className="block">{f.crops.join(', ')}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {result.totalPages > 1 && <p className="text-soft border-line border-t px-4 py-3 sm:px-5">Showing {result.items.length} of {result.totalItems}. Choose a village or type a name to find others.</p>}
          </Sheet>
        )}
      </Loaded>
    </div>
  )
}

function DeleteVisitDialog({ visit, onClose }) {
  const navigate = useNavigate()
  const saved = useSaved()
  const form = useForm({}, async () => {
    await api.delete(`/visits/${visit.id}`)
    navigate(`/farmers/${visit.farmerId}`, { replace: true })
    saved('Visit deleted')
  })
  return (
    <FormDialog title="Delete this visit?" form={form} action="Delete visit" look="danger" onClose={onClose}>
      <p>The visit on {day(visit.visitDate)} and its sprays are removed for you and for {visit.farmerName}. This cannot be undone.</p>
    </FormDialog>
  )
}

function PlotChoice({ farmer, visit, value, onChange }) {
  const options = farmer.plots.map((p) => [String(p.id), [p.name, p.label, p.variety, acres(p.areaAcres)].filter(Boolean).join(', ')])
  // An old visit can be about a plot that has since been removed from the farm
  if (visit?.plotId && !farmer.plots.some((p) => p.id === visit.plotId)) {
    options.push([String(visit.plotId), `${visit.plotLabel} (removed plot)`])
  }
  return <Choices label="Plot" options={[...options, ['', 'Whole farm']]} value={String(value)} onChange={onChange} />
}

/** The day of the plot and day 1, two ways to say the same thing */
function DayFields({ cropName, start, visitDate, onChange, error }) {
  const today = dayNumber(start, visitDate)
  return (
    <>
      <Input
        label="Day of the plot"
        optional
        type="number"
        inputMode="numeric"
        min="1"
        max="1000"
        step="1"
        hint={`Counted from the ${startLabel(cropName).toLowerCase()}, which is day 1`}
        value={today ?? ''}
        onChange={(e) => {
          if (e.target.value === '') onChange('')
          else if (visitDate && Number(e.target.value) >= 1 && Number(e.target.value) <= 1000) onChange(startFrom(visitDate, e.target.value))
        }}
      />
      <Input label={startLabel(cropName)} optional type="date" value={start} onChange={(e) => onChange(e.target.value)} error={error} />
    </>
  )
}

/** Sprays from earlier visits that are still to come. The consultant can call them off. */
function EarlierSprays({ sprays, stopped, onToggle }) {
  if (sprays.length === 0) return null
  return (
    <div className="border-line bg-turmeric-tint border-t px-4 py-4 sm:px-6">
      <h3>Already planned on an earlier visit</h3>
      <p>The farmer still has to give these. Tick the ones to stop.</p>
      <ul className="mt-2">
        {sprays.map((s) => (
          <li key={s.id}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" className="accent-pomegranate size-5 shrink-0" checked={stopped.includes(s.id)} onChange={() => onToggle(s.id)} />
              <span className={stopped.includes(s.id) ? 'line-through' : ''}>
                <strong>{sprayDay(s)}</strong>
                {s.day !== null && `, ${day(s.date)}`}, {kindName(s).toLowerCase()}: {s.products.map((p) => p.productName).join(', ')}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}

function VisitForm({ farmer, products, allSprays, visit }) {
  const navigate = useNavigate()
  const saved = useSaved()
  const [deleting, setDeleting] = useState(false)
  // Until the consultant picks a date, the next visit follows the visit date
  const [nextChosen, setNextChosen] = useState(Boolean(visit))
  const [time, setTime] = useState(visitTime(visit))
  const [sprays, setSprays] = useState(() => (visit?.sprays ?? []).map(editSpray))
  const [stopped, setStopped] = useState(() => (visit ? allSprays.filter((s) => s.stoppedByVisitId === visit.id).map((s) => s.id) : []))
  const firstPlot = farmer.plots.length === 1 ? farmer.plots[0] : null
  const form = useForm(
    {
      plotId: visit ? (visit.plotId ?? '') : (firstPlot?.id ?? (farmer.plots.length ? null : '')),
      visitDate: visit?.visitDate ?? today(),
      cycleStart: (visit ? visit.cycleStart : firstPlot?.cycleStart) ?? '',
      cropStage: visit?.cropStage ?? '',
      farmCondition: visit?.farmCondition ?? 'GOOD',
      problems: visit?.problems ?? '',
      observations: visit?.observations ?? '',
      nextVisitDate: visit ? (visit.nextVisitDate ?? '') : addDays(today(), farmer.visitIntervalDays),
    },
    async (v) => {
      if (v.plotId === null) throw new Error('Choose the plot you visited')
      const empty = sprays.findIndex((s) => s.products.length === 0)
      if (empty >= 0) throw new Error(`Add products to ${titleOf(sprays, empty).toLowerCase()}, or remove it`)
      const body = {
        ...v,
        farmerId: farmer.id,
        plotId: v.plotId === '' ? null : Number(v.plotId),
        cycleStart: v.cycleStart || null,
        nextVisitDate: v.nextVisitDate || null,
        nextVisitFrom: time.from || null,
        nextVisitTo: time.to || null,
        sprays: sprays.map(sprayBody),
        stopSprayIds: stopped.filter((id) => earlier.some((s) => s.id === id)),
      }
      await (visit ? api.put(`/visits/${visit.id}`, body) : api.post('/visits', body))
      saved(`Visit saved. ${farmer.fullName} can see it now.`)
      navigate(`/farmers/${farmer.id}`, { replace: true })
    },
  )
  const { plotId, visitDate, cycleStart, nextVisitDate } = form.values
  const plot = farmer.plots.find((p) => String(p.id) === String(plotId))
  const cropName = plot?.cropName ?? visit?.cropName
  const start = plotId ? cycleStart : ''
  const nextDay = dayNumber(start, nextVisitDate)
  const earlier = plotId === null ? [] : stillPlanned(allSprays, { plotId: Number(plotId), visitId: visit?.id, from: visitDate })

  const changeVisitDate = (date) =>
    form.setValues((v) => ({
      ...v,
      visitDate: date,
      nextVisitDate: nextChosen || !date ? v.nextVisitDate : addDays(date, farmer.visitIntervalDays),
    }))
  const choosePlot = (id) =>
    form.setValues((v) => ({ ...v, plotId: id, cycleStart: farmer.plots.find((p) => String(p.id) === id)?.cycleStart ?? '' }))

  return (
    <>
      <form onSubmit={form.submit} className="grid max-w-4xl gap-5">
        <Sheet className="space-y-5 p-4 sm:p-6">
          <h2>What you saw</h2>
          <PlotChoice farmer={farmer} visit={visit} value={plotId} onChange={choosePlot} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Visit date" type="date" max={today()} {...form.bind('visitDate')} onChange={(e) => changeVisitDate(e.target.value)} />
            {plotId && (
              <DayFields cropName={cropName} start={cycleStart} visitDate={visitDate} onChange={(date) => form.set('cycleStart', date)} error={form.fieldError('cycleStart')} />
            )}
            <Input label="Crop stage" optional maxLength={100} list="crop-stages" {...form.bind('cropStage')} />
            <datalist id="crop-stages">
              {stages.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <Choices
            label="Farm condition"
            options={Object.entries(farmConditions).map(([k, c]) => [k, c.label])}
            value={form.values.farmCondition}
            onChange={(value) => form.set('farmCondition', value)}
          />
          <Textarea label="Problems found" optional rows={2} maxLength={4000} placeholder="Downy mildew on lower leaves" {...form.bind('problems')} />
          <Textarea label="Other observations" optional rows={2} maxLength={4000} {...form.bind('observations')} />
        </Sheet>

        <Sheet className="space-y-4 p-4 sm:p-6">
          <h2>Next visit</h2>
          <div className="max-w-80 space-y-4">
            <Input
              label="Date"
              optional
              type="date"
              min={visitDate ? addDays(visitDate, 1) : undefined}
              hint="Not sure yet? Leave it empty and choose the day later under Next visits."
              {...form.bind('nextVisitDate')}
              onChange={(e) => {
                setNextChosen(true)
                form.set('nextVisitDate', e.target.value)
              }}
            />
            {nextVisitDate && <TimeFields value={time} onChange={setTime} />}
          </div>
        </Sheet>

        <Sheet>
          <div className="px-4 pt-4 pb-3 sm:px-6 sm:pt-6">
            <h2>Spray and drip fertilizer</h2>
            <p className="text-soft mt-1">
              Add only what is needed: a spray, a drip fertilizer, both or nothing. Each has its own day.
              {nextVisitDate && ` The next visit is on ${nextDay === null ? '' : `day ${nextDay}, `}${day(nextVisitDate)}${time.from ? `, ${timeText(time.from, time.to)}` : ''}.`} The farmer sees it in the app.
            </p>
          </div>
          <EarlierSprays
            sprays={earlier}
            stopped={stopped}
            onToggle={(id) => setStopped((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]))}
          />
          <SprayEditor sprays={sprays} onChange={setSprays} products={products} start={start} visitDate={visitDate} error={form.fieldError} />
        </Sheet>

        <ErrorNote>{form.error}</ErrorNote>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={form.saving} className="max-sm:w-full">
            Save visit
          </Button>
          {visit && (
            <Button look="quiet" onClick={() => setDeleting(true)}>
              Delete visit
            </Button>
          )}
        </div>
      </form>
      {deleting && <DeleteVisitDialog visit={visit} onClose={() => setDeleting(false)} />}
    </>
  )
}

function NewVisitFor({ farmerId }) {
  const farmer = useApi(`/farmers/${farmerId}`)
  const products = useProducts()
  const sprays = useApi(`/farmers/${farmerId}/sprays`)
  return (
    <Loaded queries={[farmer, products, sprays]}>
      {(f, p, s) => (
        <>
          <PageHeader title={`Visit to ${f.fullName}`} back={{ to: `/farmers/${f.id}`, label: 'farmer' }} />
          <VisitForm farmer={f} products={p} allSprays={s} />
        </>
      )}
    </Loaded>
  )
}

export function NewVisit() {
  const [params] = useSearchParams()
  const farmerId = params.get('farmer')
  if (farmerId) return <NewVisitFor key={farmerId} farmerId={farmerId} />
  return (
    <>
      <PageHeader title="Which farmer did you visit?" />
      <ChooseFarmer />
    </>
  )
}

function EditVisitLoaded({ visit }) {
  const farmer = useApi(`/farmers/${visit.farmerId}`)
  const products = useProducts()
  const sprays = useApi(`/farmers/${visit.farmerId}/sprays`)
  return (
    <Loaded queries={[farmer, products, sprays]}>
      {(f, p, s) => (
        <>
          <PageHeader title={`Edit visit to ${f.fullName}`} back={{ to: `/farmers/${f.id}`, label: 'farmer' }} />
          <VisitForm farmer={f} products={p} allSprays={s} visit={visit} />
        </>
      )}
    </Loaded>
  )
}

export function EditVisit() {
  const { id } = useParams()
  const visit = useApi(`/visits/${id}`)
  return <Loaded queries={visit}>{(v) => <EditVisitLoaded visit={v} />}</Loaded>
}
