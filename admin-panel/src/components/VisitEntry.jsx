import { Pencil } from 'lucide-react'
import { Link } from 'react-router'
import { day } from '../lib/format'
import { farmConditions } from '../lib/labels'
import SprayList from './SprayList'
import { Tag } from './ui'

/** One visit in a history list. `showFarmer` is for lists that mix farmers. */
export default function VisitEntry({ visit: v, showFarmer }) {
  const condition = farmConditions[v.farmCondition]
  const about = [v.plotName, v.plotLabel, v.variety, v.day !== null && `day ${v.day}`, v.cropStage].filter(Boolean).join(', ')
  return (
    <article className="space-y-3 px-4 py-4 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
            {showFarmer ? (
              <Link to={`/farmers/${v.farmerId}`} className="underline-offset-4 hover:underline">
                {v.farmerName}
              </Link>
            ) : (
              day(v.visitDate)
            )}
            <Tag tone={condition.tone}>{condition.label}</Tag>
          </h3>
          <p className="text-soft">{showFarmer ? [`${day(v.visitDate)} in ${v.villageName}`, about].filter(Boolean).join(', ') : about || 'Whole farm'}</p>
        </div>
        <Link
          to={`/visits/${v.id}/edit`}
          aria-label={`Edit visit on ${day(v.visitDate)}`}
          title="Edit visit"
          className="text-soft hover:bg-field hover:text-ink -mt-1.5 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg"
        >
          <Pencil size={19} aria-hidden />
        </Link>
      </div>
      {v.problems && (
        <p className="max-w-prose whitespace-pre-line">
          <span className="font-semibold">Problems:</span> {v.problems}
        </p>
      )}
      {v.observations && <p className="max-w-prose whitespace-pre-line">{v.observations}</p>}
      {v.sprays.length ? <SprayList sprays={v.sprays} /> : <p className="text-soft">No spray planned</p>}
      <p className="text-soft">Next visit planned for {day(v.nextVisitDate)}</p>
    </article>
  )
}
