import { Clock, Phone } from 'lucide-react'
import { Link } from 'react-router'
import { agoText, dueText, timeText } from '../lib/format'
import { Button, LinkButton, Tag } from './ui'

/** Farmers who are waiting for a visit. `onMove` adds buttons to change the day and the time. */
export default function VisitRows({ visits, onMove }) {
  return (
    <ul className="divide-line divide-y">
      {visits.map((v) => (
        <li key={v.farmerId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
          <div className="min-w-48 flex-1">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <Link to={`/farmers/${v.farmerId}`} className="text-lg font-semibold underline-offset-4 hover:underline">
                {v.fullName}
              </Link>
              {onMove && v.nextVisitDate && !v.nextVisitFrom && (
                <button type="button" aria-label={`Add a time for ${v.fullName}`} onClick={() => onMove([v])} className="text-vine inline-flex min-h-8 items-center gap-1.5 underline underline-offset-4">
                  <Clock size={16} aria-hidden /> Add time
                </button>
              )}
              {v.nextVisitFrom && (
                <span className="bg-lime/45 leafy-sm inline-flex items-center gap-1.5 px-2.5 py-0.5 font-semibold whitespace-nowrap">
                  <Clock size={16} aria-hidden /> {timeText(v.nextVisitFrom, v.nextVisitTo)}
                </span>
              )}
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
              className="border-line hover:border-vine inline-flex size-11 items-center justify-center leafy-sm border bg-white"
            >
              <Phone size={19} aria-hidden />
            </a>
            {onMove && (
              <Button look="quiet" aria-label={v.nextVisitDate ? `Change the day or time for ${v.fullName}` : `Choose the day for ${v.fullName}`} title={v.nextVisitDate ? 'Change the day or time' : 'Choose the day'} onClick={() => onMove([v])}>
                {v.nextVisitDate ? 'Change' : 'Choose day'}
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
