import { Download, FileSpreadsheet, TriangleAlert } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button, ErrorNote, Input, LinkButton, Loaded, PageHeader, Sheet, Tag } from '../components/ui'
import { api } from '../lib/api'
import { download, makeExcel, readExcel } from '../lib/excel'
import { farmerBody, newPassword, passwordSheets, readFarmers, templateSheets } from '../lib/farmersFile'
import { acres, addDays, day, money, plural, today } from '../lib/format'
import { useCrops, useSaved, useVillages } from '../lib/queries'
import { CropDialog } from './Crops'

const AT_ONCE = 3 // how many farmers are sent at the same time
const FEW = 10

function Step({ number, title, ground, children }) {
  return (
    <li className={`border-line leafy raised flex flex-col gap-3 border p-4 sm:p-5 ${ground}`}>
      <h2 className="flex items-center gap-3">
        <span className="bg-vine flex size-9 shrink-0 items-center justify-center rounded-full text-lg text-white" aria-hidden>
          {number}
        </span>
        {title}
      </h2>
      {children}
    </li>
  )
}

function Steps({ villages, crops, onFile, busy }) {
  return (
    <ol className="grid gap-4 lg:grid-cols-3">
      <Step number={1} title="Get the sheet" ground="bg-mint">
        <p>It has the right columns and lets you choose from your own villages and crops.</p>
        <Button className="mt-auto self-start" onClick={() => download('AgriConnect farmers.xlsx', makeExcel(templateSheets(villages, crops)))}>
          <Download size={20} aria-hidden /> Download the sheet
        </Button>
      </Step>
      <Step number={2} title="Write your farmers" ground="bg-sun">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>One row for each plot. The second page of the sheet shows an example.</li>
          <li>For another plot of the same farmer, leave the name and number empty in the next row.</li>
          <li>Name, mobile number and village are needed. The rest can stay empty.</li>
        </ul>
      </Step>
      <Step number={3} title="Choose the file" ground="bg-sky">
        <p>First you see what was understood. Nothing is saved before you say so.</p>
        <label className="leafy-sm border-vine has-focus-visible:outline-vine mt-auto flex min-h-14 cursor-pointer items-center justify-center gap-2 border-2 border-dashed bg-white px-4 font-medium has-focus-visible:outline-3 has-focus-visible:outline-offset-2">
          <FileSpreadsheet size={21} aria-hidden /> {busy ? 'Reading…' : 'Choose Excel file'}
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files[0]
              e.target.value = '' // so the same file can be chosen again after a correction
              if (file) onFile(file)
            }}
          />
        </label>
      </Step>
    </ol>
  )
}

const Count = ({ value, label, ground }) => (
  <div className={`leafy-sm flex-1 px-4 py-3 ${ground}`}>
    <dd className="text-2xl font-semibold">{value}</dd>
    <dt>{label}</dt>
  </div>
)

/** A long list shows its start, and all of it after a tap */
function LongList({ items, few = FEW, children }) {
  const [all, setAll] = useState(false)
  return (
    <>
      <ul className="divide-line divide-y">{(all ? items : items.slice(0, few)).map(children)}</ul>
      {items.length > few && !all && (
        <div className="border-line border-t px-4 py-1 sm:px-5">
          <Button look="text" onClick={() => setAll(true)}>
            Show all {items.length}
          </Button>
        </div>
      )}
    </>
  )
}

const plotText = (p) => [p.name, `${p.cropName}${p.variety ? ` ${p.variety}` : ''}`, acres(p.areaAcres), `${money(p.feePerAcre)} an acre`, p.cycleStart && `from ${day(p.cycleStart)}`].filter(Boolean).join(', ')

function FarmerRow({ farmer: f }) {
  return (
    <li className="grid gap-x-5 gap-y-1 px-4 py-3 sm:px-5 lg:grid-cols-[1fr_1.6fr_11rem]">
      <span>
        <span className="block text-lg font-semibold">{f.fullName}</span>
        <span className="text-soft">
          {f.villageName}, {f.mobile}
        </span>
      </span>
      <span>
        {f.plots.length === 0 && <span className="text-soft">No land written</span>}
        {f.plots.map((p, i) => (
          <span key={i} className="block">
            {plotText(p)}
          </span>
        ))}
        <span className="text-soft block">
          First visit {day(f.firstVisit)}, then every {plural(f.visitDays, 'day')}
        </span>
      </span>
      {f.fee > 0 && (
        <span className="lg:text-right">
          <span className="font-semibold">{money(f.fee)}</span>
          <span className="text-soft block">{f.paid > 0 ? `${money(f.paid)} paid on ${day(f.paidOn)}` : 'nothing paid yet'}</span>
        </span>
      )}
    </li>
  )
}

/** What is wrong, row by row */
function Problems({ farmers, newCrops, onAddCrop }) {
  if (farmers.length === 0) return null
  const list = farmers.flatMap((f) => f.problems.map((p) => ({ ...p, name: f.fullName }))).sort((a, b) => a.row - b.row)
  return (
    <Sheet>
      <div className="bg-pomegranate-tint leafy rounded-b-none px-4 py-4 sm:px-5">
        <h2 className="flex items-center gap-2">
          <TriangleAlert size={22} className="text-pomegranate" aria-hidden /> {plural(farmers.length, 'farmer needs', 'farmers need')} a correction
        </h2>
        <p className="mt-1">Correct these rows in Excel, save it, and choose the file again. Farmers that are added already are then left out by themselves.</p>
      </div>
      {newCrops.length > 0 && (
        <div className="border-line flex flex-wrap items-center gap-2 border-b px-4 py-3 sm:px-5">
          <span>Not in your crops:</span>
          {newCrops.map((name) => (
            <Button key={name} look="quiet" onClick={() => onAddCrop(name)}>
              Add {name}
            </Button>
          ))}
        </div>
      )}
      <LongList items={list}>
        {(p) => (
          <li key={`${p.row} ${p.text}`} className="grid gap-x-4 px-4 py-2.5 sm:grid-cols-[5rem_1fr] sm:px-5">
            <span className="font-semibold">Row {p.row}</span>
            <span>
              {p.name && <span className="text-soft">{p.name}: </span>}
              {p.text}
            </span>
          </li>
        )}
      </LongList>
    </Sheet>
  )
}

/**
 * Sends new villages and then the farmers, a few at a time. Each farmer is saved whole or not at all.
 * Without a connection it stops; the same plan can go on later, and nobody is added twice.
 */
async function sendAll(plan, onProgress) {
  for (const village of plan.newVillages) {
    if (!village.id) village.id = (await api.post('/villages', { name: village.name, taluka: village.taluka, district: village.district })).id
  }
  const waiting = plan.farmers.filter((f) => !f.done && !f.refused)
  let stopped = null
  const worker = async () => {
    while (waiting.length && !stopped) {
      const farmer = waiting.shift()
      farmer.password ??= newPassword()
      try {
        await api.post('/farmers', farmerBody(farmer, farmer.village.id))
        farmer.done = true
      } catch (error) {
        if (error.status === 409 && farmer.unsure) farmer.done = true // it was saved, only the answer was lost
        else if (error.status === 0 || error.status === 401 || error.status >= 500) {
          farmer.unsure = true
          stopped ??= error
        } else farmer.refused = Object.values(error.fields)[0] ?? error.message
      }
      onProgress()
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))
  if (stopped) throw stopped
}

const savePasswords = (farmers) => download(`AgriConnect logins ${today()}.xlsx`, makeExcel(passwordSheets(farmers)))

function Result({ plan, onAgain }) {
  const added = plan.farmers.filter((f) => f.done)
  const refused = plan.farmers.filter((f) => f.refused)
  return (
    <div className="grid gap-5">
      <Sheet className="space-y-4 p-4 sm:p-6">
        <h2>{added.length ? `${plural(added.length, 'farmer')} added` : 'No farmer was added'}</h2>
        {added.length > 0 && (
          <>
            <p className="max-w-prose">
              Every farmer has a first password. The list was put in your downloads: keep it safe and give each farmer only their own. They choose their own password at the first login.{' '}
              <strong>The passwords cannot be seen again after you leave this page.</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => savePasswords(added)}>
                <Download size={20} aria-hidden /> Download the list again
              </Button>
              <LinkButton to="/farmers" look="quiet">
                Go to the farmers
              </LinkButton>
              <Button look="quiet" onClick={onAgain}>
                Choose another file
              </Button>
            </div>
          </>
        )}
        {added.length === 0 && (
          <Button look="quiet" onClick={onAgain}>
            Choose another file
          </Button>
        )}
      </Sheet>
      {refused.length > 0 && (
        <Sheet>
          <h2 className="px-4 pt-4 pb-2 sm:px-5">{plural(refused.length, 'farmer was', 'farmers were')} not added</h2>
          <LongList items={refused}>
            {(f) => (
              <li key={f.row} className="px-4 py-2.5 sm:px-5">
                <span className="font-semibold">Row {f.row}</span> {f.fullName}: {f.refused}
              </li>
            )}
          </LongList>
        </Sheet>
      )}
      {added.length > 0 && (
        <Sheet>
          <h2 className="px-4 pt-4 pb-2 sm:px-5">First passwords</h2>
          <LongList items={added}>
            {(f) => (
              <li key={f.mobile} className="grid grid-cols-[1fr_auto] gap-4 px-4 py-2.5 sm:px-5">
                <span>
                  <span className="font-semibold">{f.fullName}</span> <span className="text-soft">{f.mobile}</span>
                </span>
                <span className="font-semibold tracking-wider">{f.password}</span>
              </li>
            )}
          </LongList>
        </Sheet>
      )}
    </div>
  )
}

function Import({ villages, crops }) {
  const saved = useSaved()
  const [file, setFile] = useState(null) // { name, rows, registered }
  const [settings, setSettings] = useState({ visitDays: '15', firstVisit: addDays(today(), 15) })
  const [error, setError] = useState(null)
  const [reading, setReading] = useState(false)
  const [plan, setPlan] = useState(null) // what is being saved; it no longer changes with the lists
  const [state, setState] = useState('choose') // saving, stopped, done
  const [progress, setProgress] = useState(0)
  const [addCrop, setAddCrop] = useState(null)

  const read = useMemo(
    () => file && readFarmers(file.rows, { villages, crops, registered: file.registered }, { visitDays: Number(settings.visitDays), firstVisit: settings.firstVisit || today() }),
    [file, villages, crops, settings],
  )

  // The passwords are only here, so closing the page asks first
  useEffect(() => {
    if (!plan) return
    const ask = (event) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [plan])

  const open = async (chosen) => {
    setReading(true)
    setError(null)
    setFile(null)
    try {
      const rows = await readExcel(chosen)
      const first = readFarmers(rows, { villages, crops }, { visitDays: 15, firstVisit: today() })
      if (first.error) throw new Error(first.error)
      const registered = await api.post('/farmers/registered', { mobiles: [...new Set(first.farmers.map((f) => f.mobile))].filter(Boolean) })
      setFile({ name: chosen.name, rows, registered })
    } catch (e) {
      setError(e.message)
    } finally {
      setReading(false)
    }
  }

  const send = async (what) => {
    setPlan(what)
    setState('saving')
    setError(null)
    const count = () => setProgress(what.farmers.filter((f) => f.done || f.refused).length)
    count()
    try {
      await sendAll(what, count)
      const added = what.farmers.filter((f) => f.done)
      setState('done')
      saved(`${plural(added.length, 'farmer')} added`)
      if (added.length) savePasswords(added)
    } catch (e) {
      setError(e.message)
      setState('stopped')
    }
  }

  const again = () => {
    setPlan(null)
    setFile(null)
    setState('choose')
  }

  if (state === 'done') return <Result plan={plan} onAgain={again} />
  if (plan) {
    const total = plan.farmers.length
    return (
      <Sheet className="max-w-2xl space-y-4 p-4 sm:p-6">
        <h2>{state === 'saving' ? 'Adding the farmers' : 'It stopped before the end'}</h2>
        <progress className="accent-vine h-4 w-full" max={total} value={progress} aria-label="Farmers added" />
        <p className="text-lg" role="status">
          {progress} of {total}
        </p>
        {state === 'saving' ? (
          <p className="text-soft">Keep this page open until it is finished.</p>
        ) : (
          <>
            <ErrorNote>{error}</ErrorNote>
            <p>What is added stays. Go on when the connection is back; nobody is added twice.</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => send(plan)}>Go on</Button>
              {plan.farmers.some((f) => f.done) && (
                <Button look="quiet" onClick={() => setState('done')}>
                  Stop here and see the passwords
                </Button>
              )}
            </div>
          </>
        )}
      </Sheet>
    )
  }

  const steps = <Steps villages={villages} crops={crops} onFile={open} busy={reading} />
  if (!file) {
    return (
      <div className="grid gap-5">
        {steps}
        <ErrorNote>{error}</ErrorNote>
      </div>
    )
  }

  const ready = read.farmers.filter((f) => !f.registered && !f.problems.length)
  const wrong = read.farmers.filter((f) => f.problems.length)
  const registered = read.farmers.filter((f) => f.registered)
  const set = (name) => ({ value: settings[name], onChange: (e) => setSettings((old) => ({ ...old, [name]: e.target.value })) })
  const fees = ready.reduce((sum, f) => sum + f.fee, 0)
  return (
    <div className="grid gap-5">
      <Sheet className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="break-all">{file.name}</h2>
          <Button look="text" onClick={again}>
            Choose another file
          </Button>
        </div>
        <dl className="flex flex-wrap gap-3">
          <Count value={ready.length} label="ready to add" ground="bg-mint" />
          {wrong.length > 0 && <Count value={wrong.length} label="need a correction" ground="bg-pomegranate-tint" />}
          {registered.length > 0 && <Count value={registered.length} label="registered before, left out" ground="bg-lilac" />}
          {fees > 0 && <Count value={money(fees)} label="fees for one year" ground="bg-sun" />}
        </dl>
        {read.unknown.length > 0 && (
          <p className="bg-turmeric-tint rounded-lg px-4 py-2.5">
            {plural(read.unknown.length, 'column was', 'columns were')} not understood and {read.unknown.length === 1 ? 'is' : 'are'} left out: {read.unknown.join(', ')}
          </p>
        )}
        {read.newVillages.length > 0 && (
          <div>
            <h3>{plural(read.newVillages.length, 'new village')} will be added</h3>
            <p className="text-soft mb-2">Look for typing mistakes before you go on.</p>
            <ul className="flex flex-wrap gap-2">
              {read.newVillages.map((v) => (
                <li key={`${v.name} ${v.taluka} ${v.district}`}>
                  <Tag tone={v.like ? 'turmeric' : 'leaf'}>
                    {v.name}
                    {v.taluka && ` (${v.taluka})`}
                    {v.like && `, or did you mean ${v.like}?`}
                  </Tag>
                </li>
              ))}
            </ul>
          </div>
        )}
        {ready.length > 0 && (
          <>
            <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
              <Input label="Visit every how many days" type="number" inputMode="numeric" min="1" max="365" step="1" hint="For farmers without a number in the file" {...set('visitDays')} />
              <Input label="First visit on" type="date" hint="For farmers without a date in the file" {...set('firstVisit')} />
            </div>
            <Button onClick={() => send({ farmers: ready.map((f) => ({ ...f })), newVillages: read.newVillages })}>Add {plural(ready.length, 'farmer')}</Button>
          </>
        )}
      </Sheet>
      <Problems farmers={wrong} newCrops={read.newCrops} onAddCrop={setAddCrop} />
      {ready.length > 0 && (
        <Sheet>
          <h2 className="px-4 pt-4 pb-2 sm:px-5">Ready to add</h2>
          <LongList items={ready}>{(f) => <FarmerRow key={f.row} farmer={f} />}</LongList>
        </Sheet>
      )}
      {registered.length > 0 && (
        <Sheet>
          <h2 className="px-4 pt-4 pb-2 sm:px-5">Registered before</h2>
          <LongList items={registered} few={5}>
            {(f) => (
              <li key={f.row} className="px-4 py-2.5 sm:px-5">
                {f.fullName} <span className="text-soft">{f.mobile}</span>
              </li>
            )}
          </LongList>
        </Sheet>
      )}
      {addCrop && <CropDialog name={addCrop} onClose={() => setAddCrop(null)} />}
    </div>
  )
}

export default function ImportFarmers() {
  const villages = useVillages()
  const crops = useCrops()
  return (
    <>
      <PageHeader title="Add farmers from Excel" back={{ to: '/farmers', label: 'farmers' }} />
      <Loaded queries={[villages, crops]}>{(v, c) => <Import villages={v} crops={c} />}</Loaded>
    </>
  )
}
