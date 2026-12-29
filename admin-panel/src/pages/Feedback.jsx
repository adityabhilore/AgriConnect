import { Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button, Empty, Loaded, PageHeader, Pager, Sheet } from '../components/ui'
import { day, num, plural } from '../lib/format'
import { useApi, usePage } from '../lib/queries'

function Stars({ rating, size = 20 }) {
  return (
    <span role="img" aria-label={`${rating} of 5 stars`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} aria-hidden className={n <= Math.round(rating) ? 'fill-turmeric text-[#b07f00]' : 'text-[#8d9489]'} />
      ))}
    </span>
  )
}

const dateOf = (instant) => day(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(instant)))

/** The average, and how often each rating was given. A tap on a row shows only that feedback. */
function Summary({ summary, rating, onRating }) {
  const most = Math.max(...summary.counts, 1)
  return (
    <Sheet className="overflow-hidden lg:sticky lg:top-9">
      <div className="bg-sun px-4 py-5 sm:px-5">
        <p className="text-5xl leading-none font-bold [font-stretch:112%]">
          {num(summary.average)} <span className="text-xl font-medium">of 5</span>
        </p>
        <div className="mt-2.5 mb-1.5">
          <Stars rating={summary.average} size={24} />
        </div>
        <p>from {plural(summary.total, 'rating')}</p>
      </div>
      <ul className="p-2" aria-label="Show one rating">
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = summary.counts[stars - 1]
          return (
            <li key={stars}>
              <button
                type="button"
                aria-pressed={rating === stars}
                aria-label={`${stars} stars, ${count} times`}
                disabled={count === 0}
                onClick={() => onRating(rating === stars ? null : stars)}
                className="hover:enabled:bg-field aria-pressed:bg-mint leafy-sm grid min-h-11 w-full grid-cols-[2.4rem_1fr_2rem] items-center gap-3 px-3 -outline-offset-2"
              >
                <span className="flex items-center gap-1 font-medium">
                  {stars} <Star size={16} className="fill-turmeric text-[#b07f00]" aria-hidden />
                </span>
                <span className="bg-field h-2.5 rounded-full" aria-hidden>
                  {count > 0 && <span className="bg-turmeric block h-full rounded-full" style={{ width: `${Math.max(4, (count / most) * 100)}%` }} />}
                </span>
                <span className="text-right font-semibold">{num(count)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}

/** Red asks for a call to the farmer, green is good */
const ground = (rating) => (rating <= 2 ? 'bg-pomegranate-tint' : rating === 3 ? 'bg-sun' : 'bg-mint')

const Entry = ({ entry: f }) => (
  <li className="border-line leafy raised overflow-hidden border bg-white">
    <div className={`${ground(f.rating)} flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5`}>
      <p>
        <Link to={`/farmers/${f.farmerId}`} className="text-lg font-semibold underline-offset-4 hover:underline">
          {f.farmerName}
        </Link>
        <span className="block">{f.villageName}</span>
      </p>
      <Stars rating={f.rating} />
    </div>
    <div className="px-4 py-3.5 sm:px-5">
      {f.comment ? <p className="max-w-prose text-lg whitespace-pre-line">{f.comment}</p> : <p className="text-soft">No comment, only stars</p>}
      <p className="text-soft mt-1.5">
        {dateOf(f.createdAt)}
        {f.visitDate && `, about the visit on ${day(f.visitDate)}`}
      </p>
    </div>
  </li>
)

export default function Feedback() {
  const [{ page, rating }, setView] = useState({ page: 0, rating: null })
  const summary = useApi('/feedback/summary')
  const feedback = usePage('/feedback', { page, rating: rating ?? '' })
  return (
    <>
      <PageHeader title="Feedback" />
      <Loaded queries={[summary, feedback]}>
        {(all, result) =>
          all.total === 0 ? (
            <Sheet>
              <Empty title="No feedback yet">
                <p>Farmers can rate your service from their app. Their ratings and comments appear here.</p>
              </Empty>
            </Sheet>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-[19rem_1fr]">
              <Summary summary={all} rating={rating} onRating={(stars) => setView({ page: 0, rating: stars })} />
              <div>
                {rating && (
                  <p className="mb-3 flex items-center gap-3">
                    Only feedback with {plural(rating, 'star')}
                    <Button look="text" onClick={() => setView({ page: 0, rating: null })}>
                      Show all
                    </Button>
                  </p>
                )}
                <ul className="grid gap-4">
                  {result.items.map((f) => (
                    <Entry key={f.id} entry={f} />
                  ))}
                </ul>
                <Pager page={result.page} totalPages={result.totalPages} onChange={(to) => setView({ page: to, rating })} />
              </div>
            </div>
          )
        }
      </Loaded>
    </>
  )
}
