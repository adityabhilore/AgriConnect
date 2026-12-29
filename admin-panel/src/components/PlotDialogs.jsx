import { api } from '../lib/api'
import { addDays, day, money, today } from '../lib/format'
import { plotNumbers } from '../lib/plots'
import { useSaved } from '../lib/queries'
import { useForm } from '../lib/useForm'
import PlotFields, { FeeSum, newPlot, plotBody, PlotIdentity } from './PlotFields'
import { FormDialog, Input } from './ui'

export function AddPlotDialog({ farmerId, crops, plots, onClose }) {
  const saved = useSaved()
  const form = useForm(newPlot(today()), async (plot) => {
    await api.post(`/farmers/${farmerId}/plots`, plotBody(plot))
    saved('Plot added')
    onClose()
  })
  return (
    <FormDialog title="Add plot" form={form} action="Add plot" onClose={onClose}>
      <PlotFields
        plot={form.values}
        crops={crops}
        bind={form.bind}
        change={(change) => form.setValues((v) => ({ ...v, ...change }))}
        autoNumber={plotNumbers([...plots, form.values]).at(-1)}
      />
    </FormDialog>
  )
}

export function EditPlotDialog({ farmerId, plot, crops, onClose }) {
  const saved = useSaved()
  const { name, areaAcres, feePerAcre, plotNumber } = plot
  const initial = { name, areaAcres, feePerAcre, plotNumber, variety: plot.variety ?? '', cycleStart: plot.cycleStart ?? '' }
  const form = useForm(initial, async (v) => {
    await api.put(`/farmers/${farmerId}/plots/${plot.id}`, {
      name: v.name,
      variety: v.variety,
      plotNumber: Number(v.plotNumber),
      cycleStart: v.cycleStart || null,
      areaAcres: Number(v.areaAcres),
      feePerAcre: Number(v.feePerAcre),
    })
    saved('Plot saved')
    onClose()
  })
  return (
    <FormDialog title={`Edit ${plot.label}`} form={form} action="Save plot" onClose={onClose}>
      <Input label="Area in acres" type="number" inputMode="decimal" min="0.001" step="0.001" {...form.bind('areaAcres')} />
      <Input
        label="Fee per acre"
        prefix="₹"
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        hint={`Changes the fee for the year ${day(plot.feeStartDate)} to ${day(plot.feeEndDate)}`}
        {...form.bind('feePerAcre')}
      />
      <PlotIdentity crop={crops.find((c) => c.id === plot.cropId)} bind={form.bind} set={form.set} />
      <FeeSum area={form.values.areaAcres} fee={form.values.feePerAcre} />
    </FormDialog>
  )
}

export function RenewPlotDialog({ farmerId, plot, crops, onClose }) {
  const saved = useSaved()
  const currentFee = crops.find((c) => c.id === plot.cropId)?.feePerAcre ?? plot.feePerAcre
  const form = useForm({ feePerAcre: currentFee, startDate: addDays(plot.feeEndDate, 1) }, async (v) => {
    await api.post(`/farmers/${farmerId}/plots/${plot.id}/renew`, { feePerAcre: Number(v.feePerAcre), startDate: v.startDate })
    saved('Fee renewed for one more year')
    onClose()
  })
  return (
    <FormDialog title={`Renew fee for ${plot.label}`} form={form} action="Renew for one year" onClose={onClose}>
      <p>
        The current year ends on {day(plot.feeEndDate)}. The new year's fee is added to what the farmer has to pay.
      </p>
      <Input label="Fee per acre" prefix="₹" type="number" inputMode="decimal" min="0" step="0.01" {...form.bind('feePerAcre')} />
      <Input label="New year starts" type="date" min={addDays(plot.feeEndDate, 1)} {...form.bind('startDate')} />
      <FeeSum area={plot.areaAcres} fee={form.values.feePerAcre} />
    </FormDialog>
  )
}

export function RemovePlotDialog({ farmerId, plot, onClose }) {
  const saved = useSaved()
  const form = useForm({ cancelFee: false }, async ({ cancelFee }) => {
    await api.delete(`/farmers/${farmerId}/plots/${plot.id}?cancelFee=${cancelFee}`)
    saved('Plot removed')
    onClose()
  })
  return (
    <FormDialog title={`Remove ${plot.label}?`} form={form} action="Remove plot" look="danger" onClose={onClose}>
      <p>Past visits and sprays for this plot are kept.</p>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="accent-grape mt-1 size-5"
          checked={form.values.cancelFee}
          onChange={(e) => form.set('cancelFee', e.target.checked)}
        />
        <span>Also cancel its fee of {money(plot.totalFee)}, because the plot was added by mistake or no service was given</span>
      </label>
    </FormDialog>
  )
}
