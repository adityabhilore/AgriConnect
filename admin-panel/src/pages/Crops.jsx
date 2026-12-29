import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, Empty, FormDialog, IconButton, Input, Loaded, PageHeader, Select, Sheet, Tag, Textarea } from '../components/ui'
import { api } from '../lib/api'
import { money } from '../lib/format'
import { useCrops, useSaved } from '../lib/queries'
import { isGrape } from '../lib/spray'
import { useForm } from '../lib/useForm'

function CropDialog({ crop, onClose }) {
  const saved = useSaved()
  const form = useForm({ name: '', feePerAcre: '', active: 'true', ...crop, varieties: crop?.varieties.join(', ') ?? '' }, async (v) => {
    const body = { name: v.name, feePerAcre: Number(v.feePerAcre), active: String(v.active) === 'true', varieties: v.varieties.split(/[,،\n]/) }
    await (crop ? api.put(`/crops/${crop.id}`, body) : api.post('/crops', body))
    saved('Crop saved')
    onClose()
  })
  const canSuggest = isGrape(form.values.name) && !form.values.varieties.trim()
  return (
    <FormDialog title={crop ? 'Edit crop' : 'Add crop'} form={form} action="Save crop" onClose={onClose}>
      <Input label="Crop name" autoFocus maxLength={100} {...form.bind('name')} />
      <Input
        label="Fee per acre for one year"
        prefix="₹"
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        hint={crop && 'A new fee applies to new and renewed plots. Fees already agreed stay the same.'}
        {...form.bind('feePerAcre')}
      />
      <div>
        <Textarea
          label="Varieties"
          optional
          rows={2}
          placeholder="Sonaka, RK, SSN, Thompson"
          hint="Write a comma between them. You choose one when you register a plot."
          {...form.bind('varieties')}
        />
        {canSuggest && (
          <Button look="text" onClick={() => form.set('varieties', 'Thompson, Sonaka, RK, SSN')}>
            Fill in the common grape varieties
          </Button>
        )}
      </div>
      {crop && (
        <Select label="Status" options={[['true', 'In use'], ['false', 'Not in use']]} {...form.bind('active')} value={String(form.values.active)} />
      )}
    </FormDialog>
  )
}

export default function Crops() {
  const crops = useCrops()
  const [dialog, setDialog] = useState(null)
  return (
    <>
      <PageHeader title="Crops and fees">
        <Button onClick={() => setDialog({})}>
          <Plus size={20} aria-hidden /> Add crop
        </Button>
      </PageHeader>
      <Loaded queries={crops}>
        {(list) => (
          <Sheet>
            {list.length === 0 && (
              <Empty title="No crops yet">
                <p>Add each crop you advise on with your fee per acre for one year, for example Grapes at ₹10,000.</p>
              </Empty>
            )}
            <ul className="divide-line divide-y">
              {list.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5 pr-2 pl-4 sm:pl-5">
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-semibold">
                      {c.name} {!c.active && <Tag>Not in use</Tag>}
                    </p>
                    {c.varieties.length > 0 && <p className="text-soft">{c.varieties.join(', ')}</p>}
                  </div>
                  <p>
                    <span className="font-semibold">{money(c.feePerAcre)}</span> <span className="text-soft">per acre</span>
                  </p>
                  <IconButton label={`Edit ${c.name}`} onClick={() => setDialog({ crop: c })}>
                    <Pencil size={19} aria-hidden />
                  </IconButton>
                </li>
              ))}
            </ul>
          </Sheet>
        )}
      </Loaded>
      {dialog && <CropDialog crop={dialog.crop} onClose={() => setDialog(null)} />}
    </>
  )
}
