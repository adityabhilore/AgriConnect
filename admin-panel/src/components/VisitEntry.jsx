import { MapPin, Pencil } from 'lucide-react'
import { Link } from 'react-router'
import { day, timeText, weekday } from '../lib/format'
import { farmConditions } from '../lib/labels'
import SprayList from './SprayList'
import { LinkButton, Sheet } from './ui'

const conditionGround = { leaf: 'bg-leaf-tint text-leaf', turmeric: 'bg-turmeric-tint text-[#6b4a00]', pomegranate: 'bg-pomegranate-tint text-pomegranate' }

/** One thing to know about the visit: a small label, the answer in bold, and a little more under it */
function Fact({ label, more, className, children }) {
  return (
    <div className={`leafy-sm px-3 py-2 max-sm:last:odd:col-span-2 ${className}`}>
      <dt className="text-[0.95rem]">{label}</dt>
      <dd>
        <span className="block font-semibold">{children}</span>
        {more && <span className="block text-[0.95rem]">{more}</span>}
      </dd>
    </div>
  )
}

/** One visit as a card. `showFarmer` is for lists that mix farmers: the name is then the first thing to see. */
export default function VisitEntry({ visit: v, showFarmer }) {
  const condition = farmConditions[v.farmCondition]
  const plot = v.plotName || v.plotLabel
  return (
    <Sheet as="article" className="overflow-hidden">
      <header className="bg-mint flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
        {showFarmer ? (
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden className="bg-vine text-lime leafy-sm flex size-11 shrink-0 items-center justify-center text-xl font-semibold">
              {[...v.farmerName.trim()][0]?.toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2>
                <Link to={`/farmers/${v.farmerId}`} className="text-vine wrap-break-word underline-offset-4 hover:underline">
                  {v.farmerName}
                </Link>
              </h2>
              <p className="flex items-center gap-1">
                <MapPin size={16} aria-hidden className="shrink-0" /> {v.villageName}
              </p>
            </div>
          </div>
        ) : (
          <h3 className="text-vine text-lg">{weekday(v.visitDate)}</h3>
        )}
        <LinkButton look="quiet" className="shrink-0" to={`/visits/${v.id}/edit`} aria-label={`Edit visit on ${day(v.visitDate)}`}>
          <Pencil size={17} aria-hidden /> Edit
        </LinkButton>
      </header>
      <div className="space-y-4 px-4 py-4 sm:px-5">
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]">
          {showFarmer && (
            <Fact label="Visit date" className="bg-sky">
              {weekday(v.visitDate)}
            </Fact>
          )}
          <Fact label="Plot" className="bg-fresh" more={[v.plotName && v.plotLabel, v.variety].filter(Boolean).join(', ')}>
            {plot || 'Whole farm'}
          </Fact>
          {(v.day !== null || v.cropStage) && (
            <Fact label={v.day === null ? 'Crop stage' : 'Day of the plot'} className="bg-peach" more={v.day !== null && v.cropStage}>
              {v.day === null ? v.cropStage : `Day ${v.day}`}
            </Fact>
          )}
          <Fact label="Farm condition" className={conditionGround[condition.tone]}>
            {condition.label}
          </Fact>
          <Fact label="Next visit planned" className="bg-lilac" more={timeText(v.nextVisitFrom, v.nextVisitTo)}>
            {v.nextVisitDate ? weekday(v.nextVisitDate) : 'No date yet'}
          </Fact>
        </dl>
        {(v.problems || v.observations) && (
          <div className="space-y-2">
            {v.problems && (
              <p className="max-w-prose whitespace-pre-line">
                <span className="text-pomegranate font-semibold">Problems:</span> {v.problems}
              </p>
            )}
            {v.observations && (
              <p className="max-w-prose whitespace-pre-line">
                <span className="text-leaf font-semibold">Observations:</span> {v.observations}
              </p>
            )}
          </div>
        )}
        {v.sprays.length ? <SprayList sprays={v.sprays.toSorted((a, b) => a.date.localeCompare(b.date))} /> : <p className="text-soft">No spray planned</p>}
      </div>
    </Sheet>
  )
}
