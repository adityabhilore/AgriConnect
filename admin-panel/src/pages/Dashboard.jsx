import { LandPlot, MapPin, Sprout, Star, UserRoundCheck, UserRoundMinus, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import VisitRows from '../components/VisitRows'
import { Rows, Sunrise } from '../components/Vineyard'
import { Button, Choices, Input, LinkButton, Loaded, Sheet } from '../components/ui'
import { useAuth } from '../lib/auth'
import { acres, day, hourInIndia, money, num, plural, today, weekday } from '../lib/format'
import { periodStart } from '../lib/period'
import { usePage, useApi } from '../lib/queries'

const SHOWN = 5
const LARGEST = 8
const periods = [['MONTH', 'This month'], ['SEASON', 'This season'], ['YEAR', 'This year'], ['ALL', 'Total'], ['DATES', 'Choose dates']]

/** One number with what it means. The whole box is a link. */
function Figure({ to, icon: Icon, label, value, ground, children }) {
  return (
    <Link to={to} className={`${ground} leafy border-ink/8 raised hover:border-vine block border px-4 py-4 sm:px-5`}>
      <span className="flex items-center gap-2.5 font-medium">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white" aria-hidden>
          <Icon size={19} className="text-vine" />
        </span>
        {label}
      </span>
      <span className="mt-1 block text-[2rem] leading-tight font-semibold [font-stretch:112%]">{value}</span>
      <span className="text-soft block">{children}</span>
    </Link>
  )
}

/** A number of today, large on the green ground */
function Today({ to, label, value, children }) {
  return (
    <Link to={to} className="group block rounded-lg focus-visible:outline-white">
      <span className="block text-5xl leading-none font-bold [font-stretch:112%] sm:text-6xl">{value}</span>
      <span className="mt-1.5 block text-lg font-semibold underline-offset-4 group-hover:underline">{label}</span>
      <span className="block text-white/90">{children}</span>
    </Link>
  )
}

const greeting = (hour) => (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening')

const Sprays = ({ count }) => (
  <div>
    <p className="text-5xl leading-none font-bold [font-stretch:112%] sm:text-6xl">{num(count)}</p>
    <p className="mt-1.5 text-lg font-semibold">Sprays today</p>
    <p className="text-white/90">planned on farms</p>
  </div>
)

/** The day of the consultant, in front of the sunrise over the vineyard */
function Head({ d }) {
  const { user } = useAuth()
  return (
    <header className="bg-vine leafy @container relative isolate mb-5 overflow-hidden px-5 pt-6 pb-6 text-white sm:px-8 sm:pt-8 sm:pb-8">
      <title>Dashboard | AgriConnect</title>
      <div className="absolute right-0 bottom-0 -z-10 hidden h-14 w-[26rem] @[54rem]:block" aria-hidden>
        <div className="from-lime h-[3px] bg-linear-to-l from-75%" />
        <Rows className="absolute top-0 -left-[17rem] h-40 w-[60rem]" />
        <Sunrise className="absolute bottom-full left-[5.5rem] h-52 w-60" />
      </div>
      <h1 className="text-3xl font-bold sm:text-4xl">
        {greeting(hourInIndia())}
        {user.fullName && `, ${user.fullName}`}
      </h1>
      <p className="mt-1 text-lg text-white/90">{weekday(today())}</p>
      {d && (
        <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-5 @[54rem]:flex @[54rem]:gap-x-12">
          <Today to="/next-visits" label="Visits today" value={num(d.visitsDueToday)}>
            {d.overdueVisits > 0 ? <strong className="text-turmeric">{num(d.overdueVisits)} late</strong> : 'none late'}, {num(d.visitsDueThisWeek)} in 7 days
          </Today>
          <Today to="/visits" label="Visits this month" value={num(d.visitsDoneThisMonth)}>
            done since {day(periodStart('MONTH', today()).from)}
          </Today>
          <Sprays count={d.spraysToday} />
          {/* On a phone the bunch hangs in the free corner */}
          <Sunrise className="relative h-28 w-32 self-end justify-self-center @[54rem]:hidden" />
        </div>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <LinkButton look="bright" to="/visits/new">
          Record visit
        </LinkButton>
        <LinkButton look="outline" to="/farmers/new">
          Register farmer
        </LinkButton>
      </div>
    </header>
  )
}

function Money({ d, period, setPeriod, dates, setDates }) {
  const { name, from } = periodStart(period, today())
  const share = d.totalFee > 0 ? Math.min(100, Math.floor((d.totalPaid / d.totalFee) * 100)) : 0
  const range = period === 'DATES' ? null : from && `since ${day(from)}`
  const bind = (key) => ({ value: dates[key], onChange: (e) => setDates((old) => ({ ...old, [key]: e.target.value })) })
  return (
    <Sheet>
      <h2 className="border-line bg-sun leafy rounded-b-none border-b px-4 py-3 sm:px-5">Payments received</h2>
      <div className="px-4 py-4 sm:px-5">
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
      <div className="border-line mt-4 border-t pt-4">
        <p className="mb-1.5">
          <strong>{share}%</strong> of all fees are received
        </p>
        <div className="bg-mint h-3 overflow-hidden rounded-full" aria-hidden>
          <div className="bg-leaf h-full rounded-full" style={{ width: `${share}%` }} />
        </div>
      </div>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3 *:rounded-xl *:px-3.5 *:py-3">
        <div className="bg-sky">
          <dt className="text-soft">All fees agreed</dt>
          <dd className="text-xl font-semibold">{money(d.totalFee)}</dd>
        </div>
        <div className="bg-mint">
          <dt className="text-soft">All fees received</dt>
          <dd className="text-xl font-semibold">{money(d.totalPaid)}</dd>
        </div>
        <div className="bg-peach">
          <dt className="text-soft">Still to collect</dt>
          <dd className="text-xl font-semibold">
            <Link to="/payments?show=DUE" className="text-pomegranate underline-offset-4 hover:underline">
              {money(d.totalOutstanding)}
            </Link>
          </dd>
          <dd className="text-soft">{d.farmersWithDues ? `from ${plural(d.farmersWithDues, 'farmer')}` : 'nothing left'}</dd>
        </div>
      </dl>
      </div>
    </Sheet>
  )
}

/** Acres as bars of one colour, with every value written next to it */
function Shares({ title, list, to, empty, ground, bar }) {
  const most = Math.max(...list.map((s) => s.acres), 0)
  const [all, setAll] = useState(false)
  return (
    <Sheet>
      <h2 className={`border-line leafy rounded-b-none border-b px-4 py-3 sm:px-5 ${ground}`}>{title}</h2>
      <div className="px-4 py-4 sm:px-5">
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
                <span className={`${bar} block h-full rounded-r-[4px]`} style={{ width: `${Math.max(1, (s.acres / most) * 100)}%` }} />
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
      </div>
    </Sheet>
  )
}

const Rating = ({ average }) => (
  <Link to="/feedback" className="border-ink/8 leafy raised hover:border-vine bg-lilac flex items-center gap-3 border px-4 py-4 sm:px-5">
    <Star size={26} className="fill-turmeric text-turmeric shrink-0" aria-hidden />
    <span className="text-lg">
      Rating from farmers: <strong>{average === null ? 'none yet' : `${average} of 5`}</strong>
    </span>
  </Link>
)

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
  const schedule = useApi('/schedule', { days: 0 })
  const due = { ...schedule, data: schedule.data?.filter((v) => v.status !== 'UNPLANNED') }
  return (
    <Loaded queries={due}>
      {(visits) => (
        <Sheet>
          <div className="border-line bg-mint leafy flex items-baseline justify-between gap-4 rounded-b-none border-b px-4 py-3 sm:px-5">
            <h2>To visit today</h2>
            <Link to="/next-visits" className="text-vine underline-offset-4 hover:underline">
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
      <Head d={dashboard.data?.totalFarmers ? dashboard.data : null} />
      <Loaded queries={dashboard}>
        {(d) =>
          d.totalFarmers === 0 ? (
            <GettingStarted d={d} />
          ) : (
            <div className="grid gap-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                <Figure to="/farmers" icon={UsersRound} label="Farmers" ground="bg-mint" value={num(d.totalFarmers)}>
                  registered in all
                </Figure>
                <Figure to="/farmers" icon={UserRoundCheck} label="Active farmers" ground="bg-fresh" value={num(d.activeFarmers)}>
                  taking your advice
                </Figure>
                <Figure to="/farmers?active=false" icon={UserRoundMinus} label="Inactive farmers" ground="bg-peach" value={num(d.inactiveFarmers)}>
                  stopped for now
                </Figure>
                <Figure to="/farmers" icon={LandPlot} label="Land" ground="bg-sun" value={num(d.totalAcres)}>
                  {d.totalAcres === 1 ? 'acre' : 'acres'} under your advice
                </Figure>
                <Figure to="/villages" icon={MapPin} label="Villages" ground="bg-sky" value={num(d.villages)}>
                  {d.villageShares.length} with farmers
                </Figure>
                <Figure to="/crops" icon={Sprout} label="Crops" ground="bg-lilac" value={num(d.crops)}>
                  {d.cropShares.length} growing now
                </Figure>
              </div>
              <div className="grid items-start gap-5 xl:grid-cols-2">
                <ToVisit />
                <div className="grid gap-5">
                  <Money d={d} period={period} setPeriod={setPeriod} dates={dates} setDates={setDates} />
                  <Rating average={d.averageRating} />
                </div>
              </div>
              <div className="grid items-start gap-5 lg:grid-cols-2">
                <Shares title="Land by crop" ground="bg-fresh" bar="bg-leaf" list={d.cropShares} to={(s) => `/farmers?crop=${s.id}`} empty="Add plots to your farmers to see their crops here." />
                <Shares title="Land by village" ground="bg-sky" bar="bg-[#2f7fa6]" list={d.villageShares} to={(s) => `/farmers?village=${s.id}`} empty="Add plots to your farmers to see their villages here." />
              </div>
            </div>
          )
        }
      </Loaded>
    </>
  )
}
