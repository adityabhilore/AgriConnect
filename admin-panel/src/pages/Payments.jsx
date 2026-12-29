import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AddPaymentDialog } from '../components/PaymentDialogs'
import { Button, Choices, Empty, Loaded, PageHeader, Select, Sheet, Tag } from '../components/ui'
import { money, plural } from '../lib/format'
import { balanceStatuses } from '../lib/labels'
import { useApi, useVillages, villageOptions } from '../lib/queries'

const views = {
  DUE: { label: 'To collect', keep: (b) => b.outstanding > 0, empty: 'Nothing to collect' },
  PENDING: { label: 'Not paid', keep: (b) => b.status === 'PENDING', empty: 'Every farmer has paid something' },
  PARTIAL: { label: 'Partly paid', keep: (b) => b.status === 'PARTIAL', empty: 'No part payments' },
  PAID: { label: 'Paid', keep: (b) => b.status === 'PAID', empty: 'No farmer has paid in full yet' },
}

export default function Payments() {
  const [params, setParams] = useSearchParams()
  const [village, setVillage] = useState('')
  const [paying, setPaying] = useState(null)
  const villages = useVillages()
  const accounts = useApi('/accounts', { villageId: village })
  const view = views[params.get('show')] ? params.get('show') : 'DUE'
  return (
    <>
      <PageHeader title="Payments" />
      <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-3">
        <Choices hideLabel label="Show" options={Object.entries(views).map(([k, v]) => [k, v.label])} value={view} onChange={(show) => setParams({ show }, { replace: true })} />
        <div className="w-full sm:w-56">
          <Select label="Village" required={false} empty="All villages" options={villageOptions(villages.data ?? [])} value={village} onChange={(e) => setVillage(e.target.value)} />
        </div>
      </div>
      <Loaded queries={accounts}>
        {(all) => {
          const shown = all.filter((a) => views[view].keep(a.balance))
          const total = shown.reduce((sum, a) => sum + (view === 'PAID' ? a.balance.paid : a.balance.outstanding), 0)
          return (
            <>
              {shown.length > 0 && (
                <p className="mb-3 text-lg">
                  <strong>{money(total)}</strong> {view === 'PAID' ? 'received from' : 'to collect from'} {plural(shown.length, 'farmer')}
                </p>
              )}
              <Sheet>
                {shown.length === 0 && <Empty title={views[view].empty} />}
                <ul className="divide-line divide-y">
                  {shown.map((a) => (
                    <li key={a.farmerId} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:grid-cols-[1fr_8rem_9rem_auto] sm:px-5">
                      <div className="min-w-0">
                        <Link to={`/farmers/${a.farmerId}`} className="text-lg font-semibold underline-offset-4 hover:underline">
                          {a.fullName}
                        </Link>
                        <p className="text-soft">{a.villageName}</p>
                      </div>
                      <div className="hidden sm:block">
                        <Tag tone={balanceStatuses[a.balance.status].tone}>{balanceStatuses[a.balance.status].label}</Tag>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold">{money(Math.max(a.balance.outstanding, 0))}</p>
                        <p className="text-soft text-[0.95rem]">
                          of {money(a.balance.totalFee)}
                        </p>
                      </div>
                      {a.balance.outstanding > 0 && (
                        <Button look="quiet" className="col-span-2 sm:col-span-1" onClick={() => setPaying(a)}>
                          Add payment
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </Sheet>
            </>
          )
        }}
      </Loaded>
      {paying && (
        <AddPaymentDialog farmerId={paying.farmerId} farmerName={paying.fullName} outstanding={paying.balance.outstanding} onClose={() => setPaying(null)} />
      )}
    </>
  )
}
