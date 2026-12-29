import { ImagePlus, X } from 'lucide-react'
import { useId, useState } from 'react'
import { today } from '../lib/format'
import { paymentMethods } from '../lib/labels'
import { smallPhoto } from '../lib/photo'
import { ErrorNote, IconButton, Input, Select } from './ui'

function PhotoField({ value, onChange, error }) {
  const id = useId()
  const [problem, setProblem] = useState(null)
  const choose = async (event) => {
    const file = event.target.files[0]
    event.target.value = '' // so the same picture can be chosen again
    if (!file) return
    setProblem(null)
    try {
      onChange(await smallPhoto(file))
    } catch (e) {
      setProblem(e.message)
    }
  }
  return (
    <div>
      <p className="mb-1 font-medium">
        Payment photo <span className="text-soft font-normal">(optional)</span>
      </p>
      {value ? (
        <div className="flex items-start gap-2">
          <img src={`data:image/jpeg;base64,${value}`} alt="Chosen payment" className="border-line max-h-40 rounded-lg border" />
          <IconButton label="Remove photo" onClick={() => onChange('')}>
            <X size={20} aria-hidden />
          </IconButton>
        </div>
      ) : (
        <label
          htmlFor={id}
          className="has-focus-visible:outline-grape hover:border-grape flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[#8d9489] bg-white px-4 py-2 has-focus-visible:outline-3"
        >
          <input id={id} type="file" accept="image/*" className="sr-only" onChange={choose} />
          <ImagePlus size={22} className="text-grape shrink-0" aria-hidden />
          <span>Add a photo of the UPI screen or receipt</span>
        </label>
      )}
      <div className="mt-2 empty:hidden">
        <ErrorNote>{problem ?? error}</ErrorNote>
      </div>
    </div>
  )
}

export const newPayment = () => ({ amount: '', paidOn: today(), method: 'CASH', reference: '', note: '', photo: '' })
export const paymentBody = (payment) => ({ ...payment, amount: Number(payment.amount), photo: payment.photo || null })

/** One payment. `bind(name)` gives the props for one field. */
export default function PaymentFields({ payment, bind, set, amountLabel = 'Amount', amountHint, optional, autoFocus }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={amountLabel}
          optional={optional}
          prefix="₹"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          autoFocus={autoFocus}
          hint={amountHint}
          {...bind('amount')}
        />
        <Select label="Paid by" options={paymentMethods} {...bind('method')} />
        <Input label="Received on" type="date" max={today()} {...bind('paidOn')} />
        {payment.method !== 'CASH' && (
          <Input label="Transaction number" optional maxLength={100} {...bind('reference')} />
        )}
      </div>
      <PhotoField value={payment.photo} onChange={(photo) => set('photo', photo)} error={bind('photo').error} />
      <Input label="Note" optional maxLength={300} {...bind('note')} />
    </>
  )
}
