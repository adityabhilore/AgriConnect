import { CloudSun, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button, Empty, FormDialog, IconButton, Input, Loaded, PageHeader, Sheet } from '../components/ui'
import { api } from '../lib/api'
import { plural } from '../lib/format'
import { useApi, useSaved, useVillages } from '../lib/queries'
import { useForm } from '../lib/useForm'

/** For a village without weather of its own: villages with almost the same name. A tap takes over the right spelling. */
function Similar({ village: v, name, onChoose }) {
  const similar = useApi('/villages/similar', { name: v.name, taluka: v.taluka, district: v.district }, { enabled: !v.weatherVillage })
  if (!similar.data?.length) return null
  return (
    <div className="bg-sun leafy-sm grid gap-2 p-3">
      <p id="similar">Is it one of these? Then the farmers get the weather of the village.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-labelledby="similar">
        {similar.data.map((other) => (
          <button key={other} type="button" aria-pressed={other === name} onClick={() => onChoose(other)} className="border-line leafy-sm aria-pressed:bg-vine min-h-11 border bg-white px-4 font-medium aria-pressed:text-white">
            {other}
          </button>
        ))}
      </div>
    </div>
  )
}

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
      {village && <Similar village={village} name={form.values.name} onChoose={(name) => form.set('name', name)} />}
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

/** Where the farmers' weather is from. When it is not the village itself, a tap opens the name to correct it. */
function WeatherFrom({ village: v, onEdit }) {
  if (v.weatherVillage) {
    return (
      <p className="text-soft flex items-center gap-1.5">
        <CloudSun size={18} className="text-vine shrink-0" aria-hidden /> Village weather
      </p>
    )
  }
  const none = !v.weatherPlace
  return (
    <button type="button" onClick={onEdit} className="bg-turmeric-tint leafy-sm flex min-h-10 items-center gap-1.5 px-2.5 py-1.5 text-left">
      <CloudSun size={18} className="shrink-0" aria-hidden />
      <span>
        {none ? 'No weather.' : `${v.weatherPlace} weather.`} <span className="underline underline-offset-4">{none && !v.taluka ? 'Write the taluka' : 'Check the name'}</span>
      </span>
    </button>
  )
}

const MANY = 8 // from here on a search field helps

function VillageCard({ village: v, onEdit, onDelete }) {
  return (
    <li className="border-line leafy raised flex items-start gap-3 border bg-white p-4 pr-2">
      <span className="bg-sky leafy-sm flex size-12 shrink-0 items-center justify-center" aria-hidden>
        <MapPin size={23} className="text-[#1d5876]" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg break-words">{v.name}</h3>
        {v.farmerCount > 0 ? (
          <Link to={`/farmers?village=${v.id}`} className="text-vine inline-flex min-h-9 items-center underline underline-offset-4">
            {plural(v.farmerCount, 'farmer')}
          </Link>
        ) : (
          <p className="text-soft inline-flex min-h-9 items-center">No farmers yet</p>
        )}
        <WeatherFrom village={v} onEdit={onEdit} />
      </div>
      <div className="-mt-1 flex">
        <IconButton label={`Edit ${v.name}`} onClick={onEdit}>
          <Pencil size={19} aria-hidden />
        </IconButton>
        <IconButton label={`Delete ${v.name}`} onClick={onDelete}>
          <Trash2 size={19} aria-hidden />
        </IconButton>
      </div>
    </li>
  )
}

/** "Niphad taluka, Nashik district" */
const areaOf = (v) => [v.taluka && `${v.taluka} taluka`, v.district && `${v.district} district`].filter(Boolean).join(', ') || 'Taluka not written'

export default function Villages() {
  const villages = useVillages()
  const [dialog, setDialog] = useState(null)
  const [search, setSearch] = useState('')
  const close = () => setDialog(null)
  return (
    <>
      <PageHeader title="Villages">
        <Button onClick={() => setDialog({ type: 'edit' })}>
          <Plus size={20} aria-hidden /> Add village
        </Button>
      </PageHeader>
      <Loaded queries={villages}>
        {(list) => {
          const wanted = search.trim().toLowerCase()
          const shown = list.filter((v) => `${v.name} ${v.taluka} ${v.district}`.toLowerCase().includes(wanted))
          const areas = [...Map.groupBy(shown, areaOf)].sort(([a], [b]) => a.localeCompare(b))
          return (
            <>
              {list.length === 0 && (
                <Sheet>
                  <Empty title="No villages yet">
                    <p>Add the villages you visit. Farmers and visits are then grouped by village.</p>
                  </Empty>
                </Sheet>
              )}
              {list.length > MANY && (
                <div className="mb-5 max-w-sm">
                  <Input label="Find a village or taluka" type="search" required={false} value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              )}
              {list.length > 0 && shown.length === 0 && (
                <Sheet>
                  <Empty title="No village found" />
                </Sheet>
              )}
              <div className="grid grid-cols-1 gap-7">
                {areas.map(([area, inArea]) => (
                  <section key={area}>
                    <h2>{area}</h2>
                    <p className="text-soft mb-3">
                      {plural(inArea.length, 'village')}, {plural(inArea.reduce((sum, v) => sum + v.farmerCount, 0), 'farmer')}
                    </p>
                    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {inArea.map((v) => (
                        <VillageCard key={v.id} village={v} onEdit={() => setDialog({ type: 'edit', village: v })} onDelete={() => setDialog({ type: 'delete', village: v })} />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </>
          )
        }}
      </Loaded>
      {dialog?.type === 'edit' && <VillageDialog village={dialog.village} onClose={close} />}
      {dialog?.type === 'delete' && <DeleteDialog village={dialog.village} onClose={close} />}
    </>
  )
}
