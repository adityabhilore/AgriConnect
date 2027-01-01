import { CopyPlus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { num, weekday } from '../lib/format'
import { applicationMethods, typeLabel, units } from '../lib/labels'
import { amount, dateOfDay, DOSE_LITRES, dayNumber, isDrip, isStrength, titleOf, totalFor, waterChoices } from '../lib/spray'
import ProductChooser from './ProductChooser'
import { Button, IconButton, Input, Select, Textarea } from './ui'

let nextKey = 1
const newKey = () => `new-${nextKey++}`

export const newSpray = (date, waterLitres = DOSE_LITRES) => ({
  key: newKey(),
  id: null,
  date,
  waterLitres,
  doseLitres: DOSE_LITRES,
  applicationMethod: 'SPRAY',
  instructions: '',
  products: [],
})

/** Fertilizer for the drip is weighed for the whole plot, so it starts without water */
const newDrip = (date) => ({ ...newSpray(date, ''), applicationMethod: 'DRIP' })

/** A saved spray in the shape the form works with */
export const editSpray = (s) => ({
  ...s,
  key: `saved-${s.id}`,
  waterLitres: s.waterLitres ?? '',
  doseLitres: s.doseLitres ?? DOSE_LITRES,
  applicationMethod: s.applicationMethod ?? '',
  instructions: s.instructions ?? '',
})

export const sprayBody = (s) => ({
  id: s.id,
  date: s.date,
  waterLitres: s.waterLitres === '' ? null : Number(s.waterLitres),
  doseLitres: s.waterLitres === '' ? null : Number(s.doseLitres),
  applicationMethod: s.applicationMethod || null,
  instructions: s.instructions,
  products: s.products.map((p) => ({ productId: p.productId, dose: Number(p.dose), unit: p.unit })),
})

function ProductRow({ product: p, spray, path, error, change, remove }) {
  const water = Number(spray.waterLitres)
  return (
    <li className="border-line grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-2 border-t py-3 sm:grid-cols-[minmax(0,16rem)_15rem_8rem_auto] sm:justify-start">
      <p className="min-w-0 sm:pt-2">
        <span className="text-leaf font-semibold">{p.productName}</span> <span className="text-soft">{typeLabel(p.productType)}</span>
      </p>
      <div className="order-3 col-span-2 grid grid-cols-2 gap-2 sm:order-none sm:col-span-1">
        <Input
          label={<span className="sr-only">{`Dose of ${p.productName}`}</span>}
          placeholder="Dose"
          type="number"
          inputMode="decimal"
          min="0.001"
          step="0.001"
          autoFocus={p.isFirstNew}
          value={p.dose}
          onChange={(e) => change({ dose: e.target.value })}
          error={error(`${path}.dose`)}
        />
        <Select
          label={<span className="sr-only">{`Unit for ${p.productName}`}</span>}
          empty="Unit"
          options={units}
          value={p.unit}
          onChange={(e) => change({ unit: e.target.value })}
          error={error(`${path}.unit`)}
        />
      </div>
      <p className="order-4 col-span-2 sm:order-none sm:col-span-1 sm:pt-2">
        {p.dose > 0 && p.unit && (
          <>
            <strong className="bg-sun leafy-sm inline-block px-2 font-semibold whitespace-nowrap">{amount(totalFor(p.dose, water, spray.doseLitres, p.unit), p.unit)}</strong>{' '}
            {isStrength(p.unit) ? <span className="text-soft">for any water</span> : 'in all'}
          </>
        )}
      </p>
      <IconButton label={`Remove ${p.productName}`} className="-mt-1.5 sm:mt-0" onClick={remove}>
        <Trash2 size={19} aria-hidden />
      </IconButton>
    </li>
  )
}

/** All fields of one spray. `path` is where its errors are, "sprays[0]." in a visit. Copy and remove are only for a visit. */
export function SprayCard({ spray, title, path, products, start, minDate, error, change, remove, copy, className = 'space-y-4 px-4 py-4 sm:px-6' }) {
  const [choosing, setChoosing] = useState(false)
  const drip = isDrip(spray)
  const dayValue = dayNumber(start, spray.date)
  const changeProduct = (id, update) => change({ products: spray.products.map((p) => (p.productId === id ? { ...p, ...update } : p)) })
  return (
    <fieldset aria-label={title} className={className}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-lg font-semibold">
          {title}
          {spray.date && (
            <span className="text-soft font-normal">
              {dayValue !== null && ` on day ${dayValue}`}, {weekday(spray.date)}
            </span>
          )}
        </span>
        {copy && (
          <div className="flex">
            <IconButton label={`Copy ${title.toLowerCase()} to another day`} onClick={copy}>
              <CopyPlus size={19} aria-hidden />
            </IconButton>
            <IconButton label={`Remove ${title.toLowerCase()}`} onClick={remove}>
              <Trash2 size={19} aria-hidden />
            </IconButton>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {start && (
          <Input
            label="Day of the plot"
            type="number"
            inputMode="numeric"
            min={dayNumber(start, minDate) ?? 1}
            max="1000"
            step="1"
            value={dayValue ?? ''}
            onChange={(e) => e.target.value !== '' && Number(e.target.value) <= 1000 && change({ date: dateOfDay(start, e.target.value) })}
          />
        )}
        <Input label="Date" type="date" min={minDate} value={spray.date} onChange={(e) => change({ date: e.target.value })} error={error(`${path}date`)} />
        <Select
          label="How to give it"
          required={false}
          empty="Not specified"
          options={applicationMethods}
          value={spray.applicationMethod}
          onChange={(e) => change({ applicationMethod: e.target.value })}
        />
      </div>
      <div>
        <div className="grid items-end gap-3 sm:grid-cols-[10rem_1fr]">
          <Input
            label="Water for the plot"
            optional
            type="number"
            inputMode="decimal"
            min="1"
            step="0.01"
            placeholder="Litres"
            value={spray.waterLitres}
            onChange={(e) => change({ waterLitres: e.target.value })}
            error={error(`${path}waterLitres`)}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Usual water quantities">
            {waterChoices.map((litres) => (
              <Button key={litres} look={Number(spray.waterLitres) === litres ? 'main' : 'quiet'} aria-pressed={Number(spray.waterLitres) === litres} className="px-3!" onClick={() => change({ waterLitres: litres })}>
                {num(litres)} L
              </Button>
            ))}
          </div>
        </div>
        <p className="text-soft mt-2">
          {spray.waterLitres
            ? `Write each dose for ${num(spray.doseLitres)} litres. The total for ${num(spray.waterLitres)} litres is worked out for you.`
            : 'No water: write the full amount of each product.'}
        </p>
      </div>
      <div>
        <ul>
          {spray.products.map((p, i) => (
            <ProductRow
              key={p.productId}
              product={p}
              spray={spray}
              path={`${path}products[${i}]`}
              error={error}
              change={(update) => changeProduct(p.productId, update)}
              remove={() => change({ products: spray.products.filter((x) => x.productId !== p.productId) })}
            />
          ))}
        </ul>
        <Button look="quiet" onClick={() => setChoosing(true)}>
          <Plus size={19} aria-hidden /> Add products
        </Button>
        {error(`${path}products`) && <p className="text-pomegranate mt-1">{error(`${path}products`)}</p>}
      </div>
      <Textarea
        label={drip ? 'Note for the drip fertilizer' : 'Note for the spray'}
        optional
        rows={2}
        maxLength={2000}
        hint="The farmer sees this note in the app."
        placeholder={drip ? 'Give it with the evening water, then run clean water for 15 minutes' : 'Spray early in the morning'}
        value={spray.instructions}
        onChange={(e) => change({ instructions: e.target.value })}
      />
      {choosing && (
        <ProductChooser
          title={`Products for ${title.toLowerCase()}`}
          products={products}
          used={spray.products.map((p) => p.productId)}
          onClose={() => setChoosing(false)}
          onAdd={(added) =>
            change({
              products: [
                ...spray.products,
                ...added.map((p, i) => ({
                  productId: p.id,
                  productName: p.name,
                  productType: p.type,
                  dose: '',
                  unit: p.defaultUnit ?? '',
                  isFirstNew: i === 0,
                })),
              ],
            })
          }
        />
      )}
    </fieldset>
  )
}

/** The day-wise schedule until the next visit. `start` is the plot's day 1, if days are counted. */
export default function SprayEditor({ sprays, onChange, products, start, visitDate, error }) {
  const last = (drip) => sprays.findLast((s) => isDrip(s) === drip)
  // Neither is given every day. The first one is for the day of the visit, for another one the consultant chooses the day.
  const dayFor = (drip) => (last(drip) ? '' : visitDate)
  return (
    <>
      <div className="divide-line border-line divide-y border-t empty:hidden">
        {sprays.map((spray, index) => (
          <SprayCard
            key={spray.key}
            spray={spray}
            title={titleOf(sprays, index)}
            path={`sprays[${index}].`}
            products={products}
            start={start}
            minDate={visitDate}
            error={error}
            change={(update) => onChange((old) => old.map((s) => (s.key === spray.key ? { ...s, ...update } : s)))}
            remove={() => onChange((old) => old.filter((s) => s.key !== spray.key))}
            copy={() =>
              onChange((old) => [
                ...old.slice(0, index + 1),
                { ...spray, key: newKey(), id: null, date: '', products: spray.products.map((p) => ({ ...p, isFirstNew: false })) },
                ...old.slice(index + 1),
              ])
            }
          />
        ))}
      </div>
      <div className="border-line flex flex-wrap gap-2 border-t px-4 py-4 sm:px-6">
        <Button look="quiet" onClick={() => onChange((old) => [...old, newSpray(dayFor(false), last(false)?.waterLitres)])}>
          <Plus size={19} aria-hidden /> {last(false) ? 'Add another spray' : 'Add a spray'}
        </Button>
        <Button look="quiet" onClick={() => onChange((old) => [...old, newDrip(dayFor(true))])}>
          <Plus size={19} aria-hidden /> {last(true) ? 'Add another drip fertilizer' : 'Add drip fertilizer'}
        </Button>
      </div>
    </>
  )
}
