import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AddPaymentDialog } from '../components/PaymentDialogs'
import { Button, Choices, Empty, Input, Loaded, PageHeader, Select, Sheet, Tag } from '../components/ui'
import { cropPhoto } from '../lib/crops'
import { acres, money, plural } from '../lib/format'
import { balanceStatuses } from '../lib/labels'
import { byCrop, NO_CROP, totals } from '../lib/payments'
import { useApi, useVillages, villageOptions } from '../lib/queries'

const views = {
  ALL: { label: 'All', keep: () => true, empty: 'No farmers here' },
  DUE: { label: 'Left to pay', keep: (b) => b.outstanding > 0, empty: 'Nothing left to pay' },
  PENDING: { label: 'Not paid', keep: (b) => b.status === 'PENDING', empty: 'Every farmer has paid something' },
  PARTIAL: { label: 'Partly paid', keep: (b) => b.status === 'PARTIAL', empty: 'No part payments' },
  PAID: { label: 'Paid', keep: (b) => b.status === 'PAID', empty: 'No farmer has paid in full yet' },
}

const Paid = ({ share }) => (
  <div className="h-2.5 overflow-hidden rounded-full bg-[#dfe7da]" aria-hidden>
    <div className="bg-leaf h-full rounded-full" style={{ width: `${share}%` }} />
  </div>
)

const Box = ({ label, ground, value, children }) => (
  <div className={`${ground} border-ink/8 leafy border px-4 py-3.5 sm:px-5`}>
    <dt className="font-medium">{label}</dt>
    <dd className="mt-0.5 text-[1.7rem] leading-tight font-semibold break-words [font-stretch:112%]">{value}</dd>
    <dd className="text-soft">{children}</dd>
  </div>
)

/** The farmers of each crop. One tap shows only their payments. */
function CropChoice({ crops, total, value, onChange }) {
  const box = (key, name, count, photo) => (
    <button
      key={key}
      type="button"
      aria-pressed={value === key}
      onClick={() => onChange(value === key ? '' : key)}
      className="border-line leafy-sm hover:border-vine aria-pressed:border-vine aria-pressed:bg-mint flex min-h-16 shrink-0 items-center gap-3 border bg-white py-2 pr-4 pl-2 text-left aria-pressed:ring-1 aria-pressed:ring-[var(--color-vine)]"
    >
      {photo ? <img src={photo} alt="" width="48" height="48" className="leafy-sm size-12 object-cover" /> : <span className="w-1" />}
      <span>
        <span className="block font-semibold">{name}</span>
        <span className="text-soft block whitespace-nowrap">{plural(count, 'farmer')}</span>
      </span>
    </button>
  )
  return (
    <section>
      <h2 className="mb-2.5">Registered farmers by crop</h2>
      <div className="-mx-1 flex gap-2.5 overflow-x-auto p-1 sm:flex-wrap">
        {box('', 'All crops', total)}
        {crops.map((c) => box(c.name, c.name === NO_CROP ? 'No crop now' : c.name, c.farmers, c.name !== NO_CROP && cropPhoto(c.name)))}
      </div>
    </section>
  )
}

const Sum = ({ label, className = '', children }) => (
  <div className={`lg:text-right ${className}`}>
    <dt className="text-soft lg:sr-only">{label}</dt>
    <dd className="text-lg font-semibold">{children}</dd>
  </div>
)

/** On a wide screen the rows line up under one heading; on a phone each sum has its own label */
const columns = 'lg:grid-cols-[1.5fr_7rem_7rem_7rem_9.5rem]'

function Account({ account: a, onPay }) {
  const { totalFee, paid, outstanding, status } = a.balance
  const share = totalFee > 0 ? Math.min(100, Math.floor((paid / totalFee) * 100)) : 0
  return (
    <li className={`grid items-center gap-x-5 gap-y-3 px-4 py-4 sm:px-5 ${columns}`}>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Link to={`/farmers/${a.farmerId}`} className="text-lg font-semibold underline-offset-4 hover:underline">
            {a.fullName}
          </Link>
          <Tag tone={balanceStatuses[status].tone}>{balanceStatuses[status].label}</Tag>
        </p>
        <p className="text-soft">{[a.villageName, ...a.crops, a.acres > 0 && acres(a.acres)].filter(Boolean).join(', ')}</p>
        {totalFee > 0 && (
          <div className="mt-2 flex items-center gap-3">
            <div className="flex-1">
              <Paid share={share} />
            </div>
            <span className="text-soft whitespace-nowrap">{share}% paid</span>
          </div>
        )}
      </div>
      <dl className="grid grid-cols-3 gap-3 lg:contents">
        <Sum label="Total fee">{money(totalFee)}</Sum>
        <Sum label="Paid" className="text-leaf">
          {money(paid)}
        </Sum>
        <Sum label="Left to pay" className={outstanding > 0 ? 'text-pomegranate' : ''}>
          {money(Math.max(outstanding, 0))}
          {outstanding < 0 && <span className="text-soft block text-[0.95rem] font-normal">{money(-outstanding)} in advance</span>}
        </Sum>
      </dl>
      {outstanding > 0 && (
        <Button look="quiet" className="px-3!" aria-label={`Add payment of ${a.fullName}`} onClick={onPay}>
          <Plus size={18} aria-hidden /> Add payment
        </Button>
      )}
    </li>
  )
}

export default function Payments() {
  const [params, setParams] = useSearchParams()
  const [village, setVillage] = useState('')
  const [crop, setCrop] = useState('')
  const [search, setSearch] = useState('')
  const [paying, setPaying] = useState(null)
  const villages = useVillages()
  const accounts = useApi('/accounts', { villageId: village })
  const view = views[params.get('show')] ? params.get('show') : 'ALL'
  return (
    <>
      <PageHeader title="Payments" />
      <Loaded queries={accounts}>
        {(all) => {
          const crops = byCrop(all)
          const chosen = crops.some((c) => c.name === crop) ? crop : ''
          const ofCrop = all.filter((a) => !chosen || (a.crops.length ? a.crops : [NO_CROP]).includes(chosen))
          const sum = totals(ofCrop)
          const wanted = search.trim().toLowerCase()
          const shown = ofCrop.filter((a) => views[view].keep(a.balance) && (a.fullName.toLowerCase().includes(wanted) || a.mobile.includes(wanted)))
          const count = (key) => ofCrop.filter((a) => views[key].keep(a.balance)).length
          return (
            <div className="grid gap-6 *:min-w-0">
              <dl className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <Box label="Registered farmers" ground="bg-lilac" value={ofCrop.length}>
                  {chosen === NO_CROP ? 'without a crop now' : chosen ? `growing ${chosen}` : 'in all crops'}
                </Box>
                <Box label="Total fee" ground="bg-sky" value={money(sum.totalFee)}>
                  of these farmers
                </Box>
                <Box label="Paid" ground="bg-mint" value={money(sum.paid)}>
                  {sum.totalFee > 0 ? `${sum.share}% of the total` : 'nothing yet'}
                </Box>
                <Box label="Left to pay" ground="bg-peach" value={money(sum.left)}>
                  {sum.owing ? `from ${plural(sum.owing, 'farmer')}` : 'nothing left'}
                </Box>
              </dl>
              {all.length > 0 && <CropChoice crops={crops} total={all.length} value={chosen} onChange={setCrop} />}
              <section>
                <div className="mb-4 grid gap-3">
                  <Choices hideLabel label="Show" options={Object.entries(views).map(([k, v]) => [k, `${v.label} (${count(k)})`])} value={view} onChange={(show) => setParams({ show }, { replace: true })} />
                  <div className="grid grid-cols-2 gap-3 sm:max-w-lg">
                    <Input label="Name or mobile" type="search" required={false} value={search} onChange={(e) => setSearch(e.target.value)} />
                    <Select label="Village" required={false} empty="All villages" options={villageOptions(villages.data ?? [])} value={village} onChange={(e) => setVillage(e.target.value)} />
                  </div>
                </div>
                <Sheet>
                  {shown.length === 0 && <Empty title={wanted ? 'No farmer found' : views[view].empty} />}
                  {shown.length > 0 && (
                    <div className={`border-line bg-field leafy hidden gap-x-5 rounded-b-none border-b px-5 py-2.5 font-medium lg:grid ${columns}`} aria-hidden>
                      <span>Farmer</span>
                      <span className="text-right">Total fee</span>
                      <span className="text-right">Paid</span>
                      <span className="text-right">Left to pay</span>
                    </div>
                  )}
                  <ul className="divide-line divide-y">
                    {shown.map((a) => (
                      <Account key={a.farmerId} account={a} onPay={() => setPaying(a)} />
                    ))}
                  </ul>
                </Sheet>
              </section>
            </div>
          )
        }}
      </Loaded>
      {paying && (
        <AddPaymentDialog farmerId={paying.farmerId} farmerName={paying.fullName} outstanding={paying.balance.outstanding} onClose={() => setPaying(null)} />
      )}
    </>
  )
}
