import { useQuery } from '@tanstack/react-query'
import { useCallback } from 'react'
import { api } from '../lib/api'
import { day, money } from '../lib/format'
import { useSaved } from '../lib/queries'
import { useForm } from '../lib/useForm'
import PaymentFields, { newPayment, paymentBody } from './PaymentFields'
import { Dialog, FormDialog, Input, Loaded } from './ui'

export function AddPaymentDialog({ farmerId, farmerName, outstanding, onClose }) {
  const saved = useSaved()
  const form = useForm(newPayment(), async (v) => {
    await api.post(`/farmers/${farmerId}/payments`, paymentBody(v))
    saved(`${money(v.amount)} received from ${farmerName}`)
    onClose()
  })
  return (
    <FormDialog title={`Payment from ${farmerName}`} form={form} action="Save payment" onClose={onClose}>
      <PaymentFields payment={form.values} bind={form.bind} set={form.set} amountHint={`${money(outstanding)} to collect`} autoFocus />
    </FormDialog>
  )
}

/** The address of the photo lives as long as the picture on the page */
function Picture({ blob, alt }) {
  const show = useCallback(
    (picture) => {
      const address = URL.createObjectURL(blob)
      picture.src = address
      return () => URL.revokeObjectURL(address)
    },
    [blob],
  )
  return <img ref={show} alt={alt} className="mx-auto max-h-[70dvh] rounded-lg" />
}

export function PaymentPhotoDialog({ farmerId, payment, onClose }) {
  const path = `/farmers/${farmerId}/payments/${payment.id}/photo`
  const photo = useQuery({ queryKey: [path], queryFn: () => api.blob(path), staleTime: Infinity })
  const title = `${money(payment.amount)} on ${day(payment.paidOn)}`
  return (
    <Dialog title={title} onClose={onClose}>
      <Loaded queries={photo}>{(blob) => <Picture blob={blob} alt={`Payment photo, ${title}`} />}</Loaded>
    </Dialog>
  )
}

export function CancelPaymentDialog({ farmerId, payment, onClose }) {
  const saved = useSaved()
  const form = useForm({ reason: '' }, async ({ reason }) => {
    await api.post(`/farmers/${farmerId}/payments/${payment.id}/void`, { reason })
    saved('Payment cancelled')
    onClose()
  })
  return (
    <FormDialog title="Cancel this payment?" form={form} action="Cancel payment" look="danger" onClose={onClose}>
      <p>
        {money(payment.amount)} received on {day(payment.paidOn)} will no longer count. It stays in your records as cancelled, and the
        farmer will not see it.
      </p>
      <Input label="Reason" autoFocus maxLength={300} placeholder="Wrong amount entered" {...form.bind('reason')} />
    </FormDialog>
  )
}
