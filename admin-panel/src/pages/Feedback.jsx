import { Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Empty, Loaded, PageHeader, Pager, Sheet } from '../components/ui'
import { day } from '../lib/format'
import { usePage } from '../lib/queries'

function Stars({ rating }) {
  return (
    <span role="img" aria-label={`${rating} of 5 stars`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={19} aria-hidden className={n <= rating ? 'fill-turmeric text-[#b07f00]' : 'text-[#8d9489]'} />
      ))}
    </span>
  )
}

const dateOf = (instant) => day(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(instant)))

export default function Feedback() {
  const [page, setPage] = useState(0)
  const feedback = usePage('/feedback', { page })
  return (
    <>
      <PageHeader title="Feedback" />
      <Loaded queries={feedback}>
        {(result) => (
          <>
            <Sheet>
              {result.items.length === 0 && (
                <Empty title="No feedback yet">
                  <p>Farmers can rate your service from their app. Their ratings and comments appear here.</p>
                </Empty>
              )}
              <ul className="divide-line divide-y">
                {result.items.map((f) => (
                  <li key={f.id} className="space-y-1.5 px-4 py-4 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <p>
                        <Link to={`/farmers/${f.farmerId}`} className="text-lg font-semibold underline-offset-4 hover:underline">
                          {f.farmerName}
                        </Link>
                        <span className="text-soft">, {f.villageName}</span>
                      </p>
                      <Stars rating={f.rating} />
                    </div>
                    {f.comment && <p className="max-w-prose whitespace-pre-line">{f.comment}</p>}
                    <p className="text-soft text-[0.95rem]">
                      {dateOf(f.createdAt)}
                      {f.visitDate && `, about the visit on ${day(f.visitDate)}`}
                    </p>
                  </li>
                ))}
              </ul>
            </Sheet>
            <Pager page={result.page} totalPages={result.totalPages} onChange={setPage} />
          </>
        )}
      </Loaded>
    </>
  )
}
