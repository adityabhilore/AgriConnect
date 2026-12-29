import { acres, money } from '../lib/format'
import { startLabel } from '../lib/spray'
import ChooseOrType from './ChooseOrType'
import { Input, Select } from './ui'

export const newPlot = (startDate) => ({
  cropId: '',
  variety: '',
  plotNumber: '',
  name: '',
  cycleStart: '',
  areaAcres: '',
  feePerAcre: '',
  startDate,
})

export const plotBody = (plot) => ({
  cropId: Number(plot.cropId),
  variety: plot.variety,
  plotNumber: plot.plotNumber === '' ? null : Number(plot.plotNumber),
  name: plot.name,
  cycleStart: plot.cycleStart || null,
  areaAcres: Number(plot.areaAcres),
  feePerAcre: plot.feePerAcre === '' ? null : Number(plot.feePerAcre),
  startDate: plot.startDate || null,
})

export function FeeSum({ area, fee }) {
  if (!(area > 0) || fee === '' || fee === null || fee === undefined) return null
  return (
    <p className="bg-leaf-tint text-leaf rounded-lg px-4 py-2.5">
      {acres(area)} at {money(fee)} is <strong>{money(Math.round(area * fee * 100) / 100)}</strong> a year
    </p>
  )
}

/** What identifies a plot: name, variety, number and day 0. Shared by adding and editing. */
export function PlotIdentity({ crop, bind, set, autoNumber }) {
  return (
    <>
      <Input label="Plot name" optional maxLength={100} placeholder="Near the well" hint="The farmer sees this name in the app. Without one, the app shows the crop and its number." {...bind('name')} />
      <ChooseOrType
        key={crop?.id}
        label="Variety"
        optional
        empty="No variety"
        newLabel="Type another variety…"
        maxLength={100}
        options={(crop?.varieties ?? []).map((v) => [v, v])}
        {...bind('variety')}
        onChange={(variety) => set('variety', variety)}
      />
      <Input
        label="Plot number"
        optional={autoNumber !== undefined}
        type="number"
        inputMode="numeric"
        min="1"
        max="99"
        step="1"
        placeholder={autoNumber && String(autoNumber)}
        hint={`Shown as ${crop?.name ?? 'Grapes'} 1, ${crop?.name ?? 'Grapes'} 2 when there are more plots of this crop`}
        {...bind('plotNumber')}
      />
      <Input label={startLabel(crop?.name)} optional type="date" hint="This is day 0. Spray days are counted from it." {...bind('cycleStart')} />
    </>
  )
}

/** Crop, land and fee for a new plot. `bind(name)` gives the props for one field. */
export default function PlotFields({ plot, crops, bind, change, autoNumber = 1 }) {
  const crop = crops.find((c) => String(c.id) === String(plot.cropId))
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Crop"
          empty="Choose a crop"
          options={crops.filter((c) => c.active).map((c) => [c.id, c.name])}
          {...bind('cropId')}
          onChange={(e) => change({ cropId: e.target.value, variety: '', feePerAcre: crops.find((c) => String(c.id) === e.target.value)?.feePerAcre ?? '' })}
        />
        <Input label="Area in acres" type="number" inputMode="decimal" min="0.001" step="0.001" {...bind('areaAcres')} />
        <PlotIdentity crop={crop} bind={bind} set={(name, value) => change({ [name]: value })} autoNumber={autoNumber} />
        <Input label="Fee per acre" prefix="₹" type="number" inputMode="decimal" min="0" step="0.01" {...bind('feePerAcre')} />
        <Input label="Fee year starts" type="date" {...bind('startDate')} />
      </div>
      <FeeSum area={plot.areaAcres} fee={plot.feePerAcre} />
    </>
  )
}
