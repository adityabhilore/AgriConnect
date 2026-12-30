import { Droplet, Pencil, SprayCan, Waves } from 'lucide-react'
import { today, day, num } from '../lib/format'
import { applicationMethods, typeLabel } from '../lib/labels'
import { amount, isDrip, isStrength, kindName } from '../lib/spray'
import { Button, Tag } from './ui'

export const sprayDay = (spray) => (spray.day === null ? day(spray.date) : `Day ${spray.day}`)

function State({ spray }) {
  if (spray.stoppedByVisitId) return <Tag>Stopped</Tag>
  if (spray.doneOn) return <Tag tone="leaf">Given {day(spray.doneOn)}</Tag>
  if (spray.date < today()) return <Tag tone="turmeric">Not marked as given</Tag>
  return spray.date === today() ? <Tag tone="turmeric">Today</Tag> : null
}

/** The product in green and right beside it how much, in yellow. Only as wide as the names are, so the two stay together. */
function Products({ spray: s }) {
  const stopped = Boolean(s.stoppedByVisitId)
  return (
    <table>
      <thead className="sr-only">
        <tr>
          <th scope="col">Product</th>
          <th scope="col">Quantity</th>
        </tr>
      </thead>
      <tbody className="divide-line divide-y">
        {s.products.map((p) => (
          <tr key={p.id} className="align-top">
            <td className="min-w-32 py-2 pr-4 sm:min-w-40 sm:pr-5">
              <span className={`block font-semibold ${stopped ? '' : 'text-leaf'}`}>{p.productName}</span>
              <span className="text-soft block text-[0.95rem]">{typeLabel(p.productType)}</span>
            </td>
            <td className="py-2">
              <span className={`leafy-sm inline-block px-2.5 py-0.5 font-semibold whitespace-nowrap ${stopped ? 'bg-field' : 'bg-sun text-ink'}`}>{amount(p.total, p.unit)}</span>
              {s.waterLitres !== null && s.waterLitres !== s.doseLitres && !isStrength(p.unit) && (
                <span className="text-soft block text-[0.95rem]">
                  {amount(p.dose, p.unit)} per {num(s.doseLitres)} litres
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const ground = (s) => (s.stoppedByVisitId ? 'bg-field' : isDrip(s) ? 'bg-sky' : 'bg-mint')

/** Sprays day by day: what to mix, for how much water, and whether the farmer gave it. Green is a spray, blue goes through the drip. */
export default function SprayList({ sprays, onEdit }) {
  return (
    <div className="@container">
      <ul className="grid gap-3 @3xl:grid-cols-2">
        {sprays.map((s) => {
          const Icon = isDrip(s) ? Waves : SprayCan
          const other = s.applicationMethod && !['SPRAY', 'DRIP'].includes(s.applicationMethod) && applicationMethods[s.applicationMethod]
          return (
            <li key={s.id} className={`leafy-sm overflow-hidden border ${s.date === today() && !s.stoppedByVisitId ? 'border-turmeric' : 'border-line'} ${s.stoppedByVisitId ? 'text-soft' : ''}`}>
              <div className={`flex min-h-12 items-center justify-between gap-3 py-1 pr-1 pl-3 ${ground(s)}`}>
                <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 py-1">
                  <Icon size={20} aria-hidden className="shrink-0" />
                  <span className="text-lg font-semibold">{sprayDay(s)}</span>
                  {s.day !== null && <span>{day(s.date)}</span>}
                  <span className="font-medium">{kindName(s)}</span>
                  <State spray={s} />
                </p>
                {onEdit && !s.stoppedByVisitId && (
                  <Button look="text" className="shrink-0 px-2.5" aria-label={`Edit ${kindName(s).toLowerCase()} on ${day(s.date)}`} onClick={() => onEdit(s)}>
                    <Pencil size={17} aria-hidden /> Edit
                  </Button>
                )}
              </div>
              <div className="space-y-2 px-3 pt-1 pb-3">
                <Products spray={s} />
                {(other || s.waterLitres !== null) && (
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {other && <span className="font-medium">{other}</span>}
                    {s.waterLitres !== null && (
                      <span className="inline-flex items-center gap-1.5">
                        <Droplet size={18} aria-hidden className={s.stoppedByVisitId ? '' : 'text-[#1f6a94]'} />
                        <span>
                          <strong className="font-semibold">{num(s.waterLitres)} litres</strong> of water
                        </span>
                      </span>
                    )}
                  </p>
                )}
                {s.instructions && (
                  <p className={`leafy-sm max-w-prose px-3 py-2 whitespace-pre-line ${s.stoppedByVisitId ? 'bg-field' : 'bg-fresh'}`}>
                    <span className="font-semibold">Note:</span> {s.instructions}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
