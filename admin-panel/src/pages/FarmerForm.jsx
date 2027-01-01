import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import PaymentFields, { newPayment, paymentBody } from '../components/PaymentFields'
import PlotFields, { newPlot, plotBody } from '../components/PlotFields'
import TimeFields from '../components/TimeFields'
import { Button, Empty, ErrorNote, FormDialog, IconButton, Input, LinkButton, Loaded, PageHeader, Select, Sheet } from '../components/ui'
import { api } from '../lib/api'
import { cleanMobile, money, today, visitTime } from '../lib/format'
import { plotNumbers } from '../lib/plots'
import { useApi, useCrops, useSaved, useVillages, villageOptions } from '../lib/queries'
import { useForm } from '../lib/useForm'
import { VillageDialog } from './Villages'

function PersonFields({ form, villages }) {
  const [addingVillage, setAddingVillage] = useState(false)
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Full name" maxLength={120} {...form.bind('fullName')} />
        <Input label="Mobile number" type="tel" inputMode="tel" hint="The farmer logs in with this number" {...form.bind('mobile')} />
        <div>
          <Select label="Village" empty="Choose a village" options={villageOptions(villages)} {...form.bind('villageId')} />
          <Button look="text" onClick={() => setAddingVillage(true)}>
            Add a new village
          </Button>
        </div>
        <Input label="Address" optional maxLength={300} {...form.bind('address')} />
      </div>
      {addingVillage && <VillageDialog onClose={() => setAddingVillage(false)} onSaved={(v) => form.set('villageId', v.id)} />}
    </>
  )
}

const Sum = ({ label, children }) => (
  <div>
    <dt className="text-soft">{label}</dt>
    <dd className="text-xl font-semibold">{children}</dd>
  </div>
)

const intervalProps = { type: 'number', inputMode: 'numeric', min: 1, max: 365, step: 1 }

function NewFarmerForm({ villages, crops }) {
  const navigate = useNavigate()
  const saved = useSaved()
  const [plots, setPlots] = useState([{ key: 1, ...newPlot(today()) }])
  const [payment, setPayment] = useState(newPayment)
  const numbers = plotNumbers(plots)
  const form = useForm(
    { fullName: '', mobile: '', password: '', villageId: '', address: '', visitIntervalDays: 15, firstVisitDate: today() },
    async (v) => {
      const farmer = await api.post('/farmers', {
        ...v,
        mobile: cleanMobile(v.mobile),
        villageId: Number(v.villageId),
        visitIntervalDays: Number(v.visitIntervalDays),
        plots: plots.map((plot, i) => plotBody({ ...plot, plotNumber: numbers[i] })),
        firstPayment: Number(payment.amount) > 0 ? paymentBody(payment) : null,
      })
      saved(`${farmer.fullName} registered`)
      navigate(`/farmers/${farmer.id}`, { replace: true })
    },
  )
  const changePlot = (key, change) => setPlots((old) => old.map((p) => (p.key === key ? { ...p, ...change } : p)))
  const total = plots.reduce((sum, p) => sum + (Number(p.areaAcres) || 0) * (Number(p.feePerAcre) || 0), 0)

  const paid = Number(payment.amount) || 0

  return (
    <form onSubmit={form.submit} className="grid max-w-3xl gap-5">
      <Sheet className="space-y-4 p-4 sm:p-6">
        <h2>Farmer</h2>
        <PersonFields form={form} villages={villages} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First password" minLength={6} hint="At least 6 characters. Give it to the farmer to log in." {...form.bind('password')} />
        </div>
      </Sheet>
      <Sheet className="space-y-4 p-4 sm:p-6">
        <h2>Visits</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Visit every how many days" {...intervalProps} {...form.bind('visitIntervalDays')} />
          <Input label="First visit on" type="date" {...form.bind('firstVisitDate')} />
        </div>
      </Sheet>
      <Sheet>
        <h2 className="px-4 pt-4 sm:px-6 sm:pt-6">Land and crops</h2>
        {crops.length === 0 && (
          <Empty title="No crops to choose from yet">
            <p>Add your crops and fees first, or save the farmer now and add the land later.</p>
            <LinkButton look="quiet" to="/crops">
              Go to crops and fees
            </LinkButton>
          </Empty>
        )}
        <div className="divide-line divide-y">
          {plots.map((plot, index) => (
            <fieldset key={plot.key} aria-label={`Plot ${index + 1}`} className="space-y-4 p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold">Plot {index + 1}</span>
                <IconButton label={`Remove plot ${index + 1}`} onClick={() => setPlots((old) => old.filter((p) => p.key !== plot.key))}>
                  <Trash2 size={19} aria-hidden />
                </IconButton>
              </div>
              <PlotFields
                plot={plot}
                crops={crops}
                change={(change) => changePlot(plot.key, change)}
                autoNumber={numbers[index]}
                bind={(name) => ({
                  value: plot[name],
                  onChange: (e) => changePlot(plot.key, { [name]: e.target.value }),
                  error: form.fieldError(`plots[${index}].${name}`),
                })}
              />
            </fieldset>
          ))}
        </div>
        {crops.length > 0 && (
          <div className="border-line flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 sm:px-6">
            <Button look="quiet" onClick={() => setPlots((old) => [...old, { key: Math.max(0, ...old.map((p) => p.key)) + 1, ...newPlot(today()) }])}>
              <Plus size={19} aria-hidden /> {plots.length ? 'Add another plot' : 'Add plot'}
            </Button>
            {total > 0 && (
              <p className="text-lg">
                Yearly fee <strong>{money(total)}</strong>
              </p>
            )}
          </div>
        )}
      </Sheet>
      {total > 0 && (
        <Sheet className="space-y-4 p-4 sm:p-6">
          <h2>Payment</h2>
          <dl className="grid grid-cols-3 gap-4">
            <Sum label="Total fee">{money(total)}</Sum>
            <Sum label="Paid now">{money(paid)}</Sum>
            <Sum label="Remaining">{money(total - paid)}</Sum>
          </dl>
          <PaymentFields
            payment={payment}
            set={(name, value) => setPayment((old) => ({ ...old, [name]: value }))}
            bind={(name) => ({
              value: payment[name],
              onChange: (e) => setPayment((old) => ({ ...old, [name]: e.target.value })),
              error: form.fieldError(`firstPayment.${name}`),
            })}
            amountLabel="Paid now"
            amountHint="Leave empty if nothing is paid yet"
            optional
          />
        </Sheet>
      )}
      <ErrorNote>{form.error}</ErrorNote>
      <div>
        <Button type="submit" busy={form.saving}>
          Register farmer
        </Button>
      </div>
    </form>
  )
}

export function NewFarmer() {
  const villages = useVillages()
  const crops = useCrops()
  return (
    <>
      <PageHeader title="Register farmer" back={{ to: '/farmers', label: 'farmers' }} />
      <Loaded queries={[villages, crops]}>
        {(v, c) => <NewFarmerForm villages={v} crops={c} />}
      </Loaded>
    </>
  )
}

function ResetPasswordDialog({ farmer, onClose }) {
  const saved = useSaved()
  const form = useForm({ password: '' }, async (v) => {
    await api.post(`/farmers/${farmer.id}/reset-password`, v)
    saved('New password set')
    onClose()
  })
  return (
    <FormDialog title={`New password for ${farmer.fullName}`} form={form} action="Set password" onClose={onClose}>
      <p>The old password stops working and the farmer is logged out.</p>
      <Input label="New password" autoFocus minLength={6} hint="At least 6 characters. Give it to the farmer." {...form.bind('password')} />
    </FormDialog>
  )
}

function EditFarmerForm({ farmer, villages }) {
  const navigate = useNavigate()
  const saved = useSaved()
  const [resetting, setResetting] = useState(false)
  const [time, setTime] = useState(visitTime(farmer))
  const { fullName, mobile, villageId, address, visitIntervalDays, active } = farmer
  const form = useForm({ fullName, mobile, villageId, address, visitIntervalDays, nextVisitDate: farmer.nextVisitDate ?? '', active }, async (v) => {
    await api.put(`/farmers/${farmer.id}`, {
      ...v,
      mobile: cleanMobile(v.mobile),
      villageId: Number(v.villageId),
      visitIntervalDays: Number(v.visitIntervalDays),
      nextVisitDate: v.nextVisitDate || null,
      nextVisitFrom: time.from || null,
      nextVisitTo: time.to || null,
    })
    saved('Farmer saved')
    navigate(`/farmers/${farmer.id}`, { replace: true })
  })
  return (
    <>
      <form onSubmit={form.submit} className="grid max-w-3xl gap-5">
        <Sheet className="space-y-4 p-4 sm:p-6">
          <PersonFields form={form} villages={villages} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Visit every how many days" {...intervalProps} {...form.bind('visitIntervalDays')} />
            <Input label="Next visit on" optional type="date" {...form.bind('nextVisitDate')} />
            <TimeFields value={time} onChange={setTime} />
            <Select
              label="Status"
              options={[['true', 'Active'], ['false', 'Inactive']]}
              hint="An inactive farmer cannot log in and is left out of your visits. All records are kept."
              value={String(form.values.active)}
              onChange={(e) => form.set('active', e.target.value === 'true')}
            />
          </div>
        </Sheet>
        <ErrorNote>{form.error}</ErrorNote>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={form.saving}>
            Save farmer
          </Button>
          <Button look="quiet" onClick={() => setResetting(true)}>
            Set new password
          </Button>
        </div>
      </form>
      {resetting && <ResetPasswordDialog farmer={farmer} onClose={() => setResetting(false)} />}
    </>
  )
}

export function EditFarmer() {
  const { id } = useParams()
  const farmer = useApi(`/farmers/${id}`)
  const villages = useVillages()
  return (
    <Loaded queries={[farmer, villages]}>
      {(f, v) => (
        <>
          <PageHeader title={`Edit ${f.fullName}`} back={{ to: `/farmers/${id}`, label: 'farmer' }} />
          <EditFarmerForm farmer={f} villages={v} />
        </>
      )}
    </Loaded>
  )
}
