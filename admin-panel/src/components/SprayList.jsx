import { today, day, num } from '../lib/format'
import { applicationMethods, typeLabel } from '../lib/labels'
import { amount, isDrip, isStrength, kindName } from '../lib/spray'
import { Tag } from './ui'

export const sprayDay = (spray) => (spray.day === null ? day(spray.date) : `Day ${spray.day}`)

function State({ spray }) {
  if (spray.stoppedByVisitId) return <Tag>Stopped</Tag>
  if (spray.doneOn) return <Tag tone="leaf">Given {day(spray.doneOn)}</Tag>
  if (spray.date < today()) return <Tag tone="turmeric">Not marked as given</Tag>
  return spray.date === today() ? <Tag tone="turmeric">Today</Tag> : null
}

/** Sprays day by day: what to mix, for how much water, and whether the farmer gave it. */
export default function SprayList({ sprays }) {
  return (
    <ul className="divide-line border-line divide-y border-y">
      {sprays.map((s) => (
        <li key={s.id} className={`py-3 ${s.stoppedByVisitId ? 'text-soft' : ''}`}>
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-lg font-semibold">{sprayDay(s)}</span>
            {s.day !== null && <span className="text-soft">{day(s.date)}</span>}
            <Tag tone={isDrip(s) ? 'leaf' : 'plain'}>{kindName(s)}</Tag>
            <State spray={s} />
          </p>
          <ul>
            {s.products.map((p) => (
              <li key={p.id} className="grid grid-cols-[1fr_auto] gap-x-4 py-0.5">
                <span>
                  <span className="font-medium">{p.productName}</span> <span className="text-soft">{typeLabel(p.productType)}</span>
                </span>
                <span className="text-right whitespace-nowrap">
                  <span className="font-semibold">{amount(p.total, p.unit)}</span>
                  {s.waterLitres !== null && s.waterLitres !== s.doseLitres && !isStrength(p.unit) && (
                    <span className="text-soft block text-[0.95rem]">
                      {amount(p.dose, p.unit)} per {num(s.doseLitres)} litres
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <p>
            {[s.applicationMethod && !['SPRAY', 'DRIP'].includes(s.applicationMethod) && applicationMethods[s.applicationMethod], s.waterLitres !== null && `${num(s.waterLitres)} litres of water`]
              .filter(Boolean)
              .join(', ')}
          </p>
          {s.instructions && (
            <p className="whitespace-pre-line">
              <span className="font-semibold">Note:</span> {s.instructions}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}
