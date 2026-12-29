import { Phone } from 'lucide-react'
import { Link } from 'react-router'
import { agoText, dueText } from '../lib/format'
import { Button, LinkButton, Tag } from './ui'

/** Farmers who are waiting for a visit. `onMove` adds a button to change the date. */
export default function VisitRows({ visits, onMove }) {
  return (
    <ul className="divide-line divide-y">
      {visits.map((v) => (
        <li key={v.farmerId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
          <div className="min-w-48 flex-1">
            <p className="flex flex-wrap items-center gap-x-2.5">
              <Link to={`/farmers/${v.farmerId}`} className="text-lg font-semibold underline-offset-4 hover:underline">
                {v.fullName}
              </Link>
              {v.status === 'OVERDUE' && <Tag tone="pomegranate">{dueText(v.nextVisitDate)}</Tag>}
            </p>
            <p className="text-soft">
              {[v.villageName, v.crops, v.lastVisitDate ? `visited ${agoText(v.lastVisitDate)}` : 'first visit'].filter(Boolean).join(', ')}
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href={`tel:+91${v.mobile}`}
              aria-label={`Call ${v.fullName}`}
              title={`Call ${v.mobile}`}
              className="border-line hover:border-grape inline-flex size-11 items-center justify-center rounded-lg border bg-white"
            >
              <Phone size={19} aria-hidden />
            </a>
            {onMove && (
              <Button look="quiet" aria-label={`Move the visit to ${v.fullName}`} onClick={() => onMove([v])}>
                Move
              </Button>
            )}
            <LinkButton look="quiet" to={`/visits/new?farmer=${v.farmerId}`} aria-label={`Record visit to ${v.fullName}`}>
              Record
            </LinkButton>
          </div>
        </li>
      ))}
    </ul>
  )
}
