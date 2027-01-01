import { useState } from 'react'
import { api } from '../lib/api'
import { day } from '../lib/format'
import { useProducts, useSaved } from '../lib/queries'
import { kindName, startFrom } from '../lib/spray'
import { useForm } from '../lib/useForm'
import { editSpray, SprayCard, sprayBody } from './SprayEditor'
import { FormDialog, Loaded } from './ui'

/** Corrects one spray of the diary, also of a day that has passed. The rest of its visit stays as it is. */
export default function EditSprayDialog({ spray: saved, onClose }) {
  const products = useProducts()
  const done = useSaved()
  const [spray, setSpray] = useState(() => editSpray(saved))
  const kind = kindName(spray)
  const form = useForm({}, async () => {
    if (spray.products.length === 0) throw new Error('Add at least one product')
    await api.put(`/sprays/${saved.id}`, sprayBody(spray))
    done(`${kind} saved. The farmer sees the change in the app.`)
    onClose()
  })
  return (
    <FormDialog wide title={`Edit ${kindName(saved).toLowerCase()}`} form={form} action="Save changes" onClose={onClose}>
      <p className="text-soft">
        From the visit on {day(saved.visitDate)}.{saved.doneOn && ` The farmer marked it as given on ${day(saved.doneOn)}.`}
      </p>
      <Loaded queries={products}>
        {(list) => (
          <SprayCard
            className="space-y-4"
            spray={spray}
            title={kind}
            path=""
            products={list}
            start={saved.day === null ? '' : startFrom(saved.date, saved.day)}
            minDate={saved.visitDate}
            error={form.fieldError}
            change={(update) => setSpray((old) => ({ ...old, ...update }))}
          />
        )}
      </Loaded>
    </FormDialog>
  )
}
