import { Pencil, Phone, Plus } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import DayBeads from '../components/DayBeads'
import { AddPaymentDialog, CancelPaymentDialog, PaymentPhotoDialog } from '../components/PaymentDialogs'
import { AddPlotDialog, EditPlotDialog, RemovePlotDialog, RenewPlotDialog } from '../components/PlotDialogs'
import SprayDiary from '../components/SprayDiary'
import VisitEntry from '../components/VisitEntry'
import { Button, Choices, Empty, LinkButton, Loaded, PageHeader, Pager, Sheet, Tag } from '../components/ui'
import { acres, day, daysBetween, dueText, money, plural, timeText, today } from '../lib/format'
import { balanceStatuses, paymentMethods } from '../lib/labels'
import { useApi, useCrops, usePage } from '../lib/queries'
import { dayNumber, startLabel } from '../lib/spray'

function VisitHistory({ farmer }) {
  const [page, setPage] = useState(0)
  const visits = usePage('/visits', { farmerId: farmer.id, page, size: 5 })
  return (
    <Loaded queries={visits}>
      {(result) => (
        <div className="space-y-4">
          <Sheet className="divide-line divide-y">
            <div className="space-y-2 px-4 py-3.5 sm:px-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2>Past visits</h2>
                <span className="text-soft">{plural(result.totalItems, 'visit')}</span>
              </div>
              {farmer.active && (
                <>
                  {page === 0 && <DayBeads last={result.items[0]?.visitDate} next={farmer.nextVisitDate} />}
                  {farmer.nextVisitDate ? (
                    <p>
                      Next visit {day(farmer.nextVisitDate)}, {farmer.nextVisitFrom && <strong>{timeText(farmer.nextVisitFrom, farmer.nextVisitTo)}, </strong>}
                      <span className={daysBetween(farmer.nextVisitDate, today()) > 0 ? 'text-pomegranate font-semibold' : 'text-soft'}>
                        {dueText(farmer.nextVisitDate)}
                      </span>
                    </p>
                  ) : (
                    <p className="text-soft">The next visit has no date yet. Choose one under Next visits.</p>
                  )}
                </>
              )}
            </div>
            {result.items.length === 0 && (
              <Empty title="No visits yet">
                <p>Record the first visit to start this farm's history.</p>
              </Empty>
            )}
          </Sheet>
          {result.items.map((v) => (
            <VisitEntry key={v.id} visit={v} />
          ))}
          <Pager page={result.page} totalPages={result.totalPages} onChange={setPage} />
        </div>
      )}
    </Loaded>
  )
}

function Plots({ farmer, open }) {
  return (
    <Sheet>
      <div className="flex items-center justify-between gap-4 py-2 pr-2 pl-4 sm:pl-5">
        <h2>Land and crops</h2>
        <Button look="text" className="px-3" onClick={() => open('addPlot')}>
          <Plus size={19} aria-hidden /> Add plot
        </Button>
      </div>
      {farmer.plots.length === 0 && <p className="text-soft px-4 pb-4 sm:px-5">Add the farmer's crops and acres to work out the yearly fee.</p>}
      <ul className="divide-line border-line divide-y border-t empty:hidden">
        {farmer.plots.map((p) => {
          const ended = daysBetween(p.feeEndDate, today()) > 0
          return (
            <li key={p.id} className="px-4 py-3 sm:px-5">
              <div className="flex items-baseline justify-between gap-4">
                <p>
                  <span className="text-lg font-semibold">{p.name || p.label}</span> {[p.name && p.label, p.variety, acres(p.areaAcres)].filter(Boolean).join(', ')}
                </p>
                <p className="font-semibold whitespace-nowrap">{money(p.totalFee)}</p>
              </div>
              {p.cycleStart && (
                <p>
                  {dayNumber(p.cycleStart, today()) !== null && <strong>Day {dayNumber(p.cycleStart, today())} today, </strong>}
                  {startLabel(p.cropName).toLowerCase()} {day(p.cycleStart)}
                </p>
              )}
              <p className="text-soft">
                {money(p.feePerAcre)} per acre, {day(p.feeStartDate)} to {day(p.feeEndDate)}
              </p>
              {ended && <Tag tone="turmeric">Fee year has ended</Tag>}
              <div className="-mb-1 flex gap-4">
                <Button look="text" onClick={() => open('editPlot', p)}>Edit</Button>
                <Button look="text" onClick={() => open('renewPlot', p)}>Renew</Button>
                <Button look="text" onClick={() => open('removePlot', p)}>Remove</Button>
              </div>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}

function Money({ account, open }) {
  const { balance, payments, agreements } = account
  const status = balanceStatuses[balance.status]
  const past = agreements.length
  return (
    <Sheet>
      <div className="space-y-3 px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-4">
          <h2>Fees and payments</h2>
          <Tag tone={status.tone}>{status.label}</Tag>
        </div>
        <div>
          <p className="text-3xl font-semibold [font-stretch:112%]">{money(Math.abs(balance.outstanding))}</p>
          <p className="text-soft">{balance.outstanding < 0 ? 'paid in advance' : 'to collect'}</p>
        </div>
        <p>
          {money(balance.paid)} received of {money(balance.totalFee)}
        </p>
        {balance.outstanding > 0 && (
          <Button className="w-full" onClick={() => open('addPayment')}>
            Add payment
          </Button>
        )}
      </div>
      {payments.length > 0 && (
        <ul aria-label="Payments" className="divide-line border-line divide-y border-t">
          {payments.map((p) => (
            <li key={p.id} className="px-4 py-2.5 sm:px-5">
              <div className="flex items-center justify-between gap-3">
                <p className={p.voided ? 'text-soft' : ''}>
                  <span className={p.voided ? 'line-through' : 'font-semibold'}>{money(p.amount)}</span> {day(p.paidOn)}, {paymentMethods[p.method]}
                </p>
                <div className="flex gap-3">
                  {p.hasPhoto && (
                    <Button look="text" className="text-[0.95rem]" onClick={() => open('photo', p)}>
                      Photo
                    </Button>
                  )}
                  {!p.voided && (
                    <Button look="text" className="text-[0.95rem]" onClick={() => open('cancelPayment', p)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
              {(p.reference || p.note) && <p className="text-soft text-[0.95rem]">{[p.reference, p.note].filter(Boolean).join(', ')}</p>}
              {p.voided && <p className="text-soft text-[0.95rem]">Cancelled: {p.voidReason}</p>}
            </li>
          ))}
        </ul>
      )}
      {past > 0 && (
        <details className="border-line border-t px-4 py-3 sm:px-5">
          <summary className="text-vine font-medium">Fee agreements ({past})</summary>
          <ul className="mt-2 space-y-2">
            {agreements.map((a) => (
              <li key={a.id} className={a.cancelled ? 'text-soft line-through' : ''}>
                {a.cropName}, {acres(a.areaAcres)}: <span className="font-semibold">{money(a.totalFee)}</span>
                <span className="text-soft block text-[0.95rem]">
                  {day(a.startDate)} to {day(a.endDate)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Sheet>
  )
}

export default function FarmerDetail() {
  const { id } = useParams()
  const farmerQuery = useApi(`/farmers/${id}`)
  const accountQuery = useApi(`/farmers/${id}/account`)
  const crops = useCrops()
  const [show, setShow] = useState('SPRAYS')
  const [dialog, setDialog] = useState(null)
  const open = (type, item) => setDialog({ type, item })
  const close = () => setDialog(null)

  return (
    <Loaded queries={[farmerQuery, accountQuery, crops]}>
      {(farmer, account, cropList) => (
        <>
          <PageHeader title={farmer.fullName} back={{ to: '/farmers', label: 'farmers' }}>
            <LinkButton look="quiet" to={`/farmers/${id}/edit`}>
              <Pencil size={18} aria-hidden /> Edit
            </LinkButton>
            {farmer.active && <LinkButton to={`/visits/new?farmer=${id}`}>Record visit</LinkButton>}
          </PageHeader>
          <div className="-mt-3 mb-5 flex flex-wrap items-center gap-x-5 gap-y-1">
            <a href={`tel:+91${farmer.mobile}`} className="text-vine inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline">
              <Phone size={18} aria-hidden /> {farmer.mobile}
            </a>
            <span>{[farmer.address, farmer.villageName, farmer.taluka, farmer.district].filter(Boolean).join(', ')}</span>
            {!farmer.active && <Tag>Inactive, cannot log in</Tag>}
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
            <div className="space-y-4">
              <Choices hideLabel label="Show" options={[['SPRAYS', 'Spray diary'], ['VISITS', 'Past visits']]} value={show} onChange={setShow} />
              {show === 'SPRAYS' ? <SprayDiary farmer={farmer} /> : <VisitHistory farmer={farmer} />}
            </div>
            <div className="grid gap-5">
              <Money account={account} open={open} />
              <Plots farmer={farmer} open={open} />
            </div>
          </div>
          {dialog?.type === 'addPayment' && (
            <AddPaymentDialog farmerId={id} farmerName={farmer.fullName} outstanding={account.balance.outstanding} onClose={close} />
          )}
          {dialog?.type === 'cancelPayment' && <CancelPaymentDialog farmerId={id} payment={dialog.item} onClose={close} />}
          {dialog?.type === 'photo' && <PaymentPhotoDialog farmerId={id} payment={dialog.item} onClose={close} />}
          {dialog?.type === 'addPlot' && <AddPlotDialog farmerId={id} plots={farmer.plots} crops={cropList} onClose={close} />}
          {dialog?.type === 'editPlot' && <EditPlotDialog farmerId={id} plot={dialog.item} crops={cropList} onClose={close} />}
          {dialog?.type === 'renewPlot' && <RenewPlotDialog farmerId={id} plot={dialog.item} crops={cropList} onClose={close} />}
          {dialog?.type === 'removePlot' && <RemovePlotDialog farmerId={id} plot={dialog.item} onClose={close} />}
        </>
      )}
    </Loaded>
  )
}
