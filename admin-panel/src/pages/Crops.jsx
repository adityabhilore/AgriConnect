import { Pencil, Plus, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button, Empty, FormDialog, IconButton, Input, Loaded, PageHeader, Select, Sheet, Tag, Textarea } from '../components/ui'
import { api } from '../lib/api'
import { cropPhoto } from '../lib/crops'
import { acres, money, plural } from '../lib/format'
import { useCrops, useSaved } from '../lib/queries'
import { isGrape } from '../lib/spray'
import { useForm } from '../lib/useForm'

/** @param name fills in the name of a new crop */
export function CropDialog({ crop, name = '', onClose }) {
  const saved = useSaved()
  const form = useForm({ name, feePerAcre: '', active: 'true', ...crop, varieties: crop?.varieties.join(', ') ?? '' }, async (v) => {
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

/** One crop: its photo, what a year of advice costs, and who grows it */
function CropCard({ crop: c, onEdit }) {
  return (
    <li className="border-line leafy raised flex flex-col overflow-hidden border bg-white">
      <div className={`${c.active ? 'bg-mint' : 'bg-field'} flex gap-3 p-4 pr-2`}>
        <img src={cropPhoto(c.name)} alt="" width="68" height="68" className="leafy-sm size-17 shrink-0 object-cover" />
        <div className="min-w-0 flex-1">
          <h2 className="break-words">{c.name}</h2>
          <p className="mt-0.5">
            <span className="block text-2xl leading-tight font-semibold [font-stretch:112%]">{money(c.feePerAcre)}</span> per acre
          </p>
          {!c.active && <Tag tone="turmeric">Not in use</Tag>}
        </div>
        <IconButton label={`Edit ${c.name}`} className="-mt-2 bg-white hover:bg-white" onClick={onEdit}>
          <Pencil size={19} aria-hidden />
        </IconButton>
      </div>
      <div className="flex-1 space-y-3 p-4">
        {c.farmerCount > 0 ? (
          <Link to={`/farmers?crop=${c.id}`} className="text-vine inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline">
            <UsersRound size={19} aria-hidden />
            <span>
              <strong>{plural(c.farmerCount, 'farmer')}</strong>, {acres(c.acres)}
            </span>
          </Link>
        ) : (
          <p className="text-soft flex min-h-11 items-center">No farmer grows it yet</p>
        )}
        <div>
          <h3 className="text-soft font-normal">Varieties</h3>
          {c.varieties.length > 0 ? (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {c.varieties.map((v) => (
                <li key={v} className="bg-fresh leafy-sm px-2.5 py-0.5 font-medium">
                  {v}
                </li>
              ))}
            </ul>
          ) : (
            <p>None added</p>
          )}
        </div>
      </div>
    </li>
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
        {(list) =>
          list.length === 0 ? (
            <Sheet>
              <Empty title="No crops yet">
                <p>Add each crop you advise on with your fee per acre for one year, for example Grapes at ₹10,000.</p>
              </Empty>
            </Sheet>
          ) : (
            <>
              <p className="text-soft -mt-2 mb-4 max-w-prose">The fee is for one acre for one year. The yearly fee of every plot is worked out from it.</p>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {/* Crops that are no longer used come last */}
                {[...list.filter((c) => c.active), ...list.filter((c) => !c.active)].map((c) => (
                  <CropCard key={c.id} crop={c} onEdit={() => setDialog({ crop: c })} />
                ))}
              </ul>
            </>
          )
        }
      </Loaded>
      {dialog && <CropDialog crop={dialog.crop} onClose={() => setDialog(null)} />}
    </>
  )
}
