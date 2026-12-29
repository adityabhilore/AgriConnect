import { useState } from 'react'
import { Link } from 'react-router'
import VisitRows from '../components/VisitRows'
import { Button, Choices, Input, LinkButton, Loaded, PageHeader, Sheet } from '../components/ui'
import { acres, day, money, num, plural, today, weekday } from '../lib/format'
import { periodStart } from '../lib/period'
import { usePage, useApi } from '../lib/queries'

const SHOWN = 5
const LARGEST = 8
const periods = [['MONTH', 'This month'], ['SEASON', 'This season'], ['YEAR', 'This year'], ['ALL', 'Total'], ['DATES', 'Choose dates']]

/** One number with what it means. The whole box is a link. */
function Figure({ to, label, value, children }) {
  return (
    <Link to={to} className="hover:bg-grape-tint block bg-white px-4 py-3.5 -outline-offset-2 sm:px-5">
      <span className="block font-medium">{label}</span>
      <span className="block text-3xl leading-tight font-semibold [font-stretch:112%]">{value}</span>
      <span className="text-soft block">{children}</span>
    </Link>
  )
}

function Money({ d, period, setPeriod, dates, setDates }) {
  const { name, from } = periodStart(period, today())
  const range = period === 'DATES' ? null : from && `since ${day(from)}`
  const bind = (key) => ({ value: dates[key], onChange: (e) => setDates((old) => ({ ...old, [key]: e.target.value })) })
  return (
    <Sheet className="px-4 py-4 sm:px-5">
      <h2 className="mb-3">Payments received</h2>
      <Choices hideLabel label="Payments of" options={periods} value={period} onChange={setPeriod} />
      {period === 'DATES' && (
        <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
          <Input label="From" type="date" required={false} {...bind('from')} />
          <Input label="To" type="date" required={false} {...bind('to')} />
        </div>
      )}
      <p className="text-leaf mt-3 text-4xl font-semibold [font-stretch:112%]">{money(d.received)}</p>
      <p className="text-soft">
        {[period === 'DATES' ? 'Between the chosen dates' : name, range, plural(d.paymentsReceived, 'payment')].filter(Boolean).join(', ')}
      </p>
      <dl className="border-line mt-4 grid gap-x-8 gap-y-3 border-t pt-3 sm:grid-cols-3">
        <div>
          <dt className="text-soft">All fees agreed</dt>
          <dd className="text-xl font-semibold">{money(d.totalFee)}</dd>
        </div>
        <div>
          <dt className="text-soft">All fees received</dt>
          <dd className="text-xl font-semibold">{money(d.totalPaid)}</dd>
        </div>
        <div>
          <dt className="text-soft">Still to collect</dt>
          <dd className="text-xl font-semibold">
            <Link to="/payments" className="text-pomegranate underline-offset-4 hover:underline">
              {money(d.totalOutstanding)}
            </Link>
          </dd>
          <dd className="text-soft">{d.farmersWithDues ? `from ${plural(d.farmersWithDues, 'farmer')}` : 'nothing left'}</dd>
        </div>
      </dl>
    </Sheet>
  )
}

/** Acres as bars of one colour, with every value written next to it */
function Shares({ title, list, to, empty }) {
  const most = Math.max(...list.map((s) => s.acres), 0)
  const [all, setAll] = useState(false)
  return (
    <Sheet className="px-4 py-4 sm:px-5">
      <h2 className="mb-3">{title}</h2>
      {list.length === 0 && <p className="text-soft">{empty}</p>}
      <ul className="space-y-3">
        {(all ? list : list.slice(0, LARGEST)).map((s) => (
          <li key={s.id}>
            <Link to={to(s)} className="group block">
              <span className="flex items-baseline justify-between gap-4">
                <span className="font-medium underline-offset-4 group-hover:underline">{s.name}</span>
                <span>
                  <strong>{acres(s.acres)}</strong> <span className="text-soft">{plural(s.farmers, 'farmer')}</span>
                </span>
              </span>
              <span aria-hidden className="mt-1 block h-2">
                <span className="bg-leaf block h-full rounded-r-[4px]" style={{ width: `${Math.max(1, (s.acres / most) * 100)}%` }} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!all && list.length > LARGEST && (
        <Button look="text" className="mt-2" onClick={() => setAll(true)}>
          Show all {list.length}
        </Button>
      )}
    </Sheet>
  )
}

function GettingStarted({ d }) {
  const steps = [
    { done: d.villages > 0, to: '/villages', text: 'Add the villages you visit' },
    { done: d.crops > 0, to: '/crops', text: 'Add crops with your yearly fee per acre' },
    { done: d.products > 0, to: '/products', text: 'Add the products you recommend' },
    { done: false, to: '/farmers/new', text: 'Register your first farmer' },
  ]
  const next = steps.find((s) => !s.done)
  return (
    <Sheet className="p-5 sm:p-6">
      <h2>Set up in four steps</h2>
      <ol className="mt-4 mb-5 list-decimal space-y-2 pl-6">
        {steps.map((s) => (
          <li key={s.to} className={s.done ? 'text-soft line-through' : ''}>
            {s.text}
          </li>
        ))}
      </ol>
      <LinkButton to={next.to}>{next.text}</LinkButton>
    </Sheet>
  )
}

function ToVisit() {
  const due = useApi('/schedule', { days: 0 })
  return (
    <Loaded queries={due}>
      {(visits) => (
        <Sheet>
          <div className="border-line flex items-baseline justify-between gap-4 border-b px-4 py-3 sm:px-5">
            <h2>To visit today</h2>
            <Link to="/next-visits" className="text-grape underline-offset-4 hover:underline">
              {visits.length > SHOWN ? `See all ${visits.length}` : 'Next visits'}
            </Link>
          </div>
          {visits.length ? <VisitRows visits={visits.slice(0, SHOWN)} /> : <p className="text-soft px-4 py-4 sm:px-5">No visits are due today.</p>}
        </Sheet>
      )}
    </Loaded>
  )
}

export default function Dashboard() {
  const [period, setPeriod] = useState('YEAR')
  const [dates, setDates] = useState({ from: periodStart('YEAR', today()).from, to: today() })
  const range = period === 'DATES' ? dates : { from: periodStart(period, today()).from }
  const dashboard = usePage('/dashboard', range) // keeps the old numbers while another period loads
  return (
    <>
      <PageHeader title="Dashboard">
        <LinkButton look="quiet" to="/farmers/new">
          Register farmer
        </LinkButton>
        <LinkButton to="/visits/new">Record visit</LinkButton>
      </PageHeader>
      <p className="text-soft -mt-3 mb-5">
        {weekday(today())}
        {dashboard.data?.spraysToday > 0 && `, ${plural(dashboard.data.spraysToday, 'spray')} planned on farms today`}
      </p>
      <Loaded queries={dashboard}>
        {(d) =>
          d.totalFarmers === 0 ? (
            <GettingStarted d={d} />
          ) : (
            <div className="grid gap-5">
              <div className="border-line bg-line grid grid-cols-2 gap-px overflow-hidden rounded-xl border sm:grid-cols-4">
                <Figure to="/farmers" label="Farmers" value={num(d.totalFarmers)}>
                  registered in all
                </Figure>
                <Figure to="/farmers" label="Active farmers" value={num(d.activeFarmers)}>
                  taking your advice
                </Figure>
                <Figure to="/farmers?active=false" label="Inactive farmers" value={num(d.inactiveFarmers)}>
                  stopped for now
                </Figure>
                <Figure to="/farmers" label="Land" value={num(d.totalAcres)}>
                  {d.totalAcres === 1 ? 'acre' : 'acres'} under your advice
                </Figure>
                <Figure to="/villages" label="Villages" value={num(d.villages)}>
                  {d.villageShares.length} with farmers
                </Figure>
                <Figure to="/crops" label="Crops" value={num(d.crops)}>
                  {d.cropShares.length} growing now
                </Figure>
                <Figure to="/next-visits" label="Visits today" value={num(d.visitsDueToday)}>
                  {d.overdueVisits > 0 ? <span className="text-pomegranate font-medium">{num(d.overdueVisits)} late</span> : 'none late'}, {num(d.visitsDueThisWeek)} in 7 days
                </Figure>
                <Figure to="/visits" label="Visits this month" value={num(d.visitsDoneThisMonth)}>
                  done since {day(periodStart('MONTH', today()).from)}
                </Figure>
              </div>
              <Money d={d} period={period} setPeriod={setPeriod} dates={dates} setDates={setDates} />
              <div className="grid items-start gap-5 lg:grid-cols-2">
                <Shares title="Land by crop" list={d.cropShares} to={(s) => `/farmers?crop=${s.id}`} empty="Add plots to your farmers to see their crops here." />
                <Shares title="Land by village" list={d.villageShares} to={(s) => `/farmers?village=${s.id}`} empty="Add plots to your farmers to see their villages here." />
              </div>
              <ToVisit />
              <p>
                <Link to="/feedback" className="underline-offset-4 hover:underline">
                  Rating from farmers: <strong>{d.averageRating === null ? 'none yet' : `${d.averageRating} of 5`}</strong>
                </Link>
              </p>
            </div>
          )
        }
      </Loaded>
    </>
  )
}
