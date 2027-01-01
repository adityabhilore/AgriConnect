import { CalendarPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import TimeFields from '../components/TimeFields'
import VisitRows from '../components/VisitRows'
import { Button, Empty, ErrorNote, FormDialog, Input, LinkButton, Loaded, PageHeader, Select, Sheet } from '../components/ui'
import { api } from '../lib/api'
import { addDays, day, dueText, plural, timeText, today, visitTime, weekday } from '../lib/format'
import { useApi, useSaved, useVillages, villageOptions } from '../lib/queries'
import { useForm } from '../lib/useForm'

const FAR = 1000 // days, to list every planned visit

const names = (visits) => [...new Set(visits.map((v) => v.villageName))].join(', ')

/** The times of the farmers who have one, as the server takes them. `times` is { farmerId: { from, to } }. */
const timesBody = (times) =>
  Object.entries(times)
    .filter(([, time]) => time.from)
    .map(([farmerId, { from, to }]) => ({ farmerId: Number(farmerId), from, to: to || null }))

/** Changes the day, and for one farmer also the time. Several farmers who are moved together keep their own times. */
function MoveDialog({ visits, onClose }) {
  const saved = useSaved()
  const one = visits.length === 1 ? visits[0] : null
  const [time, setTime] = useState(visitTime(one))
  // A visit still to come opens on its own day, so that a time can be added without moving it
  const start = one?.status === 'UPCOMING' ? one.nextVisitDate : addDays(today(), 1)
  const form = useForm({ date: start }, async ({ date }) => {
    const times = one ? { [one.farmerId]: time } : Object.fromEntries(visits.map((v) => [v.farmerId, visitTime(v)]))
    await api.post('/schedule', { date, farmerIds: visits.map((v) => v.farmerId), times: timesBody(times) })
    const when = [day(date), one && timeText(time.from, time.to)].filter(Boolean).join(', ')
    saved(one && (date === one.nextVisitDate || !one.nextVisitDate) ? `Visit to ${one.fullName}: ${when}` : `${plural(visits.length, 'visit')} moved to ${when}`)
    onClose()
  })
  const title = one ? `Visit to ${one.fullName}` : `${visits[0].nextVisitDate ? 'Move' : 'Plan'} ${visits.length} visits`
  return (
    <FormDialog title={title} form={form} action={form.values.date === one?.nextVisitDate || !visits[0].nextVisitDate ? 'Save' : 'Move'} onClose={onClose}>
      {!one && <p>{visits.map((v) => v.fullName).join(', ')}</p>}
      <Input label={visits[0].nextVisitDate ? 'New date' : 'Date'} type="date" min={today()} max={addDays(today(), 365)} {...form.bind('date')} />
      {one ? <TimeFields value={time} onChange={setTime} /> : visits.some((v) => v.nextVisitFrom) && <p className="text-soft">Every farmer keeps the time you gave.</p>}
    </FormDialog>
  )
}

function DaySheet({ title, note, visits, onMove, children }) {
  return (
    <Sheet>
      <div className="border-line leafy bg-mint flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-b-none border-b py-2.5 pr-2 pl-4 sm:pl-5">
        <div>
          <h2>{title}</h2>
          <p className="text-soft">{note}</p>
        </div>
        {visits.length > 1 && (
          <Button look="text" className="px-3 max-sm:-ml-3" onClick={() => onMove(visits)}>
            {visits[0].nextVisitDate ? 'Move' : 'Plan'} all {visits.length}
          </Button>
        )}
      </div>
      <VisitRows visits={visits} onMove={onMove} />
      {children}
    </Sheet>
  )
}

/** Farmers visited today, so the consultant sees who is covered and who is left */
function Covered({ visits }) {
  const farmers = [...new Map(visits.map((v) => [v.farmerId, v])).values()]
  if (farmers.length === 0) return null
  return (
    <p className="border-line text-leaf border-t px-4 py-3 sm:px-5">
      <strong>{plural(farmers.length, 'farmer')} covered today:</strong>{' '}
      {farmers.map((v, i) => (
        <span key={v.farmerId}>
          {i > 0 && ', '}
          <Link to={`/farmers/${v.farmerId}`} className="underline underline-offset-4">
            {v.farmerName}
          </Link>
        </span>
      ))}
    </p>
  )
}

export default function NextVisits() {
  const [village, setVillage] = useState('')
  const [moving, setMoving] = useState(null)
  const villages = useVillages()
  const schedule = useApi('/schedule', { days: FAR, villageId: village })
  const done = useApi('/visits', { from: today(), to: today(), villageId: village, size: 100 })
  return (
    <>
      <PageHeader title="Next visits">
        <LinkButton to="/next-visits/plan">
          <CalendarPlus size={20} aria-hidden /> Plan a visit day
        </LinkButton>
      </PageHeader>
      <div className="mb-4 sm:w-64">
        <Select label="Village" required={false} empty="All villages" options={villageOptions(villages.data ?? [])} value={village} onChange={(e) => setVillage(e.target.value)} />
      </div>
      <Loaded queries={[schedule, done]}>
        {(visits, covered) => {
          const late = visits.filter((v) => v.status === 'OVERDUE')
          const now = visits.filter((v) => v.status === 'TODAY')
          const open = visits.filter((v) => v.status === 'UNPLANNED')
          const days = Map.groupBy(visits.filter((v) => v.status === 'UPCOMING'), (v) => v.nextVisitDate)
          return (
            <div className="grid gap-5">
              {visits.length === 0 && covered.items.length === 0 && (
                <Sheet>
                  <Empty title="No visits planned">
                    <p>Register farmers first. Then choose a day and the farmers to visit.</p>
                  </Empty>
                </Sheet>
              )}
              {late.length > 0 && <DaySheet title="Not covered yet" note={`${plural(late.length, 'farmer')} in ${names(late)}. Visit them or move them to another day.`} visits={late} onMove={setMoving} />}
              {(now.length > 0 || covered.items.length > 0) && (
                <DaySheet title={`Today, ${weekday(today())}`} note={now.length ? `${plural(now.length, 'farmer')} left in ${names(now)}` : 'Everyone planned for today is covered'} visits={now} onMove={setMoving}>
                  <Covered visits={covered.items} />
                </DaySheet>
              )}
              {open.length > 0 && <DaySheet title="No date yet" note={`${plural(open.length, 'farmer')} in ${names(open)}. Choose the day of the next visit.`} visits={open} onMove={setMoving} />}
              {[...days].map(([date, list]) => (
                <DaySheet key={date} title={weekday(date)} note={`${dueText(date)}, ${plural(list.length, 'farmer')} in ${names(list)}`} visits={list} onMove={setMoving} />
              ))}
            </div>
          )
        }}
      </Loaded>
      {moving && <MoveDialog visits={moving} onClose={() => setMoving(null)} />}
    </>
  )
}

function PlanForm({ farmers }) {
  const navigate = useNavigate()
  const saved = useSaved()
  const villages = useVillages()
  const [village, setVillage] = useState('')
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState([])
  const [times, setTimes] = useState({}) // only those that were changed here
  const timeOf = (f) => times[f.farmerId] ?? visitTime(f)
  const form = useForm({ date: addDays(today(), 1) }, async ({ date }) => {
    if (chosen.length === 0) throw new Error('Choose at least one farmer')
    await api.post('/schedule', { date, farmerIds: chosen, times: timesBody(Object.fromEntries(farmers.filter((f) => chosen.includes(f.farmerId)).map((f) => [f.farmerId, timeOf(f)]))) })
    saved(`${plural(chosen.length, 'visit')} planned for ${day(date)}`)
    navigate('/next-visits')
  })
  const wanted = search.trim().toLowerCase()
  const shown = farmers.filter(
    (f) => (!village || String(f.villageId) === village) && (f.fullName.toLowerCase().includes(wanted) || f.mobile.includes(wanted)),
  )
  const everyone = shown.length > 0 && shown.every((f) => chosen.includes(f.farmerId))
  const toggle = (id) => setChosen((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]))
  const toggleAll = () => {
    const ids = shown.map((f) => f.farmerId)
    setChosen((old) => (everyone ? old.filter((id) => !ids.includes(id)) : [...new Set([...old, ...ids])]))
  }
  return (
    <form onSubmit={form.submit} className="grid max-w-3xl gap-5">
      <Sheet className="grid gap-4 p-4 sm:grid-cols-3 sm:p-6">
        <Input label="Visit date" type="date" min={today()} max={addDays(today(), 365)} {...form.bind('date')} />
        <Select label="Village" required={false} empty="All villages" options={villageOptions(villages.data ?? [])} value={village} onChange={(e) => setVillage(e.target.value)} />
        <Input label="Name or mobile" type="search" required={false} value={search} onChange={(e) => setSearch(e.target.value)} />
      </Sheet>
      <Sheet>
        {shown.length === 0 ? (
          <Empty title="No farmers here">
            <p>Choose another village or name.</p>
          </Empty>
        ) : (
          <>
            <label className="border-line flex min-h-12 cursor-pointer items-center gap-3 border-b px-4 font-medium sm:px-5">
              <input type="checkbox" className="accent-vine size-5" checked={everyone} onChange={toggleAll} />
              Choose all {plural(shown.length, 'farmer')}
            </label>
            <ul className="divide-line divide-y">
              {shown.map((f) => (
                <li key={f.farmerId}>
                  <label className="hover:bg-field flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2 sm:px-5">
                    <input type="checkbox" className="accent-vine size-5 shrink-0" checked={chosen.includes(f.farmerId)} onChange={() => toggle(f.farmerId)} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-semibold">{f.fullName}</span>
                      <span className="text-soft">{[f.villageName, f.crops].filter(Boolean).join(', ')}</span>
                    </span>
                    <span className={`text-right ${f.status === 'OVERDUE' ? 'text-pomegranate font-medium' : 'text-soft'}`}>
                      {f.nextVisitDate ? `now ${day(f.nextVisitDate)}` : 'no date yet'}
                      {f.nextVisitDate && <span className="block text-[0.95rem]">{dueText(f.nextVisitDate)}</span>}
                      {f.nextVisitFrom && <span className="block text-[0.95rem]">{timeText(f.nextVisitFrom, f.nextVisitTo)}</span>}
                    </span>
                  </label>
                  {chosen.includes(f.farmerId) && (
                    <div className="max-w-sm px-4 pt-2 pb-3.5 pl-12 sm:pl-13">
                      <TimeFields name={f.fullName} value={timeOf(f)} onChange={(time) => setTimes((old) => ({ ...old, [f.farmerId]: time }))} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Sheet>
      <ErrorNote>{form.error}</ErrorNote>
      <div className="bg-field sticky bottom-20 z-10 -mx-1 px-1 py-2 lg:bottom-0">
        <Button type="submit" busy={form.saving} className="max-sm:w-full">
          {chosen.length ? `Plan ${plural(chosen.length, 'farmer')}${form.values.date ? ` for ${day(form.values.date)}` : ''}` : 'Choose farmers to plan'}
        </Button>
      </div>
    </form>
  )
}

export function PlanVisits() {
  const farmers = useApi('/schedule', { days: FAR })
  return (
    <>
      <PageHeader title="Plan a visit day" back={{ to: '/next-visits', label: 'next visits' }} />
      <Loaded queries={farmers}>{(list) => <PlanForm farmers={list} />}</Loaded>
    </>
  )
}
