import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button, Empty, FormDialog, IconButton, Input, Loaded, PageHeader, Sheet } from '../components/ui'
import { api } from '../lib/api'
import { plural } from '../lib/format'
import { useSaved, useVillages } from '../lib/queries'
import { useForm } from '../lib/useForm'

export function VillageDialog({ village, onClose, onSaved }) {
  const saved = useSaved()
  const form = useForm({ name: '', taluka: '', district: '', ...village }, async ({ name, taluka, district }) => {
    const body = { name, taluka, district }
    const result = village ? await api.put(`/villages/${village.id}`, body) : await api.post('/villages', body)
    saved('Village saved')
    onSaved?.(result)
    onClose()
  })
  return (
    <FormDialog title={village ? 'Edit village' : 'Add village'} form={form} action="Save village" onClose={onClose}>
      <Input label="Village name" autoFocus maxLength={100} {...form.bind('name')} />
      <Input label="Taluka" optional maxLength={100} {...form.bind('taluka')} />
      <Input label="District" optional maxLength={100} {...form.bind('district')} />
    </FormDialog>
  )
}

function DeleteDialog({ village, onClose }) {
  const saved = useSaved()
  const form = useForm({}, async () => {
    await api.delete(`/villages/${village.id}`)
    saved('Village deleted')
    onClose()
  })
  return (
    <FormDialog title={`Delete ${village.name}?`} form={form} action="Delete village" look="danger" onClose={onClose}>
      <p>A village can be deleted only when no farmers are registered in it.</p>
    </FormDialog>
  )
}

export default function Villages() {
  const villages = useVillages()
  const [dialog, setDialog] = useState(null)
  const close = () => setDialog(null)
  return (
    <>
      <PageHeader title="Villages">
        <Button onClick={() => setDialog({ type: 'edit' })}>
          <Plus size={20} aria-hidden /> Add village
        </Button>
      </PageHeader>
      <Loaded queries={villages}>
        {(list) => (
          <Sheet>
            {list.length === 0 && (
              <Empty title="No villages yet">
                <p>Add the villages you visit. Farmers and visits are then grouped by village.</p>
              </Empty>
            )}
            <ul className="divide-line divide-y">
              {list.map((v) => (
                <li key={v.id} className="flex items-center gap-2 py-2.5 pr-2 pl-4 sm:pl-5">
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-semibold">{v.name}</p>
                    <p className="text-soft">{[v.taluka, v.district].filter(Boolean).join(', ')}</p>
                  </div>
                  <Link to={`/farmers?village=${v.id}`} className="text-grape px-2 underline-offset-4 hover:underline">
                    {plural(v.farmerCount, 'farmer')}
                  </Link>
                  <IconButton label={`Edit ${v.name}`} onClick={() => setDialog({ type: 'edit', village: v })}>
                    <Pencil size={19} aria-hidden />
                  </IconButton>
                  <IconButton label={`Delete ${v.name}`} onClick={() => setDialog({ type: 'delete', village: v })}>
                    <Trash2 size={19} aria-hidden />
                  </IconButton>
                </li>
              ))}
            </ul>
          </Sheet>
        )}
      </Loaded>
      {dialog?.type === 'edit' && <VillageDialog village={dialog.village} onClose={close} />}
      {dialog?.type === 'delete' && <DeleteDialog village={dialog.village} onClose={close} />}
    </>
  )
}
