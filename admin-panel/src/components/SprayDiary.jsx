import { useState } from 'react'
import { today } from '../lib/format'
import { useApi } from '../lib/queries'
import SprayList from './SprayList'
import { Button, Choices, Empty, Loaded, Sheet } from './ui'

const RECENT = 10

/** Every day's spray for a farmer, plot by plot: what is coming, then what was given, newest first. */
export default function SprayDiary({ farmer }) {
  const sprays = useApi(`/farmers/${farmer.id}/sprays`)
  const [picked, setPicked] = useState(null)
  const [all, setAll] = useState(false)
  return (
    <Loaded queries={sprays}>
      {(list) => {
        const plots = new Map(list.map((s) => [String(s.plotId ?? ''), s.plotLabel ? [s.plotLabel, s.variety].filter(Boolean).join(', ') : 'Whole farm']))
        const plot = plots.has(picked) ? picked : String(list.at(-1)?.plotId ?? '')
        const mine = list.filter((s) => String(s.plotId ?? '') === plot)
        const coming = mine.filter((s) => s.date >= today())
        const past = mine.filter((s) => s.date < today()).reverse()
        return (
          <Sheet className="space-y-4 px-4 py-4 sm:px-5">
            {plots.size === 1 && <h2>{plots.get(plot)}</h2>}
            {plots.size > 1 && <Choices hideLabel label="Plot" options={[...plots]} value={plot} onChange={setPicked} />}
            {list.length === 0 && (
              <Empty title="No sprays yet">
                <p>Record a visit and add the sprays for the coming days. They all stay listed here.</p>
              </Empty>
            )}
            {coming.length > 0 && (
              <div>
                <h3 className="mb-2">Today and coming days</h3>
                <SprayList sprays={coming} />
              </div>
            )}
            {past.length > 0 && (
              <div>
                <h3 className="mb-2">Previous days</h3>
                <SprayList sprays={all ? past : past.slice(0, RECENT)} />
                {!all && past.length > RECENT && (
                  <Button look="text" className="mt-2" onClick={() => setAll(true)}>
                    Show all {past.length} days
                  </Button>
                )}
              </div>
            )}
          </Sheet>
        )
      }}
    </Loaded>
  )
}
