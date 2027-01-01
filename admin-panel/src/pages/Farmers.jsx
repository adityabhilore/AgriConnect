import { FileSpreadsheet, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Empty, Input, LinkButton, Loaded, PageHeader, Pager, Select, Sheet, Tag } from '../components/ui'
import { acres, day, daysBetween, money, plural, today } from '../lib/format'
import { useCrops, usePage, useVillages, villageOptions } from '../lib/queries'

export default function Farmers() {
  const [params, setParams] = useSearchParams()
  const villages = useVillages()
  const crops = useCrops()
  const [search, setSearch] = useState(params.get('search') ?? '')

  const filters = {
    search: params.get('search') ?? '',
    villageId: params.get('village') ?? '',
    cropId: params.get('crop') ?? '',
    active: params.get('active') ?? 'true',
    page: Number(params.get('page') ?? 0),
  }
  const farmers = usePage('/farmers', filters)

  const change = (name, value) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old)
        if (value) next.set(name, value)
        else next.delete(name)
        if (name !== 'page') next.delete('page')
        return next
      },
      { replace: true },
    )

  // Search after a short pause in typing
  useEffect(() => {
    if (search.trim() === filters.search) return
    const timer = setTimeout(() => change('search', search.trim()), 300)
    return () => clearTimeout(timer)
  })

  const filtered = filters.search || filters.villageId || filters.cropId || filters.active !== 'true'

  return (
    <>
      <PageHeader title="Farmers">
        <LinkButton to="/farmers/excel" look="quiet">
          <FileSpreadsheet size={20} aria-hidden /> Add from Excel
        </LinkButton>
        <LinkButton to="/farmers/new">
          <Plus size={20} aria-hidden /> Add farmer
        </LinkButton>
      </PageHeader>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <Input label="Name or mobile" type="search" required={false} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select label="Village" required={false} empty="All villages" options={villageOptions(villages.data ?? [])} value={filters.villageId} onChange={(e) => change('village', e.target.value)} />
        <Select label="Crop" required={false} empty="All crops" options={(crops.data ?? []).map((c) => [c.id, c.name])} value={filters.cropId} onChange={(e) => change('crop', e.target.value)} />
        <div className="col-span-2 sm:col-span-1">
          <Select label="Status" required={false} options={[['true', 'Active'], ['false', 'Inactive']]} value={filters.active} onChange={(e) => change('active', e.target.value === 'true' ? '' : 'false')} />
        </div>
      </div>
      <Loaded queries={farmers}>
        {(result) => (
          <>
            <Sheet>
              {result.items.length === 0 ? (
                filtered ? (
                  <Empty title="No farmers match">
                    <p>Try another name, village or crop.</p>
                  </Empty>
                ) : (
                  <Empty title="No farmers yet">
                    <p>Register a farmer with their land and crops. The yearly fee is worked out for you.</p>
                    <div className="flex flex-wrap gap-2">
                      <LinkButton to="/farmers/new">Add farmer</LinkButton>
                      <LinkButton to="/farmers/excel" look="quiet">
                        Add many from Excel
                      </LinkButton>
                    </div>
                  </Empty>
                )
              ) : (
                <ul className="divide-line divide-y">
                  {result.items.map((f) => (
                    <li key={f.id}>
                      <Link
                        to={`/farmers/${f.id}`}
                        className="hover:bg-field grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-4 py-3.5 -outline-offset-2 sm:px-5 lg:grid-cols-[1.3fr_1.3fr_9rem_9rem] lg:items-center"
                      >
                        <span className="min-w-0">
                          <span className="block text-lg font-semibold">{f.fullName}</span>
                          <span className="text-soft">{f.villageName}, {f.mobile}</span>
                        </span>
                        <span className="order-3 lg:order-none">
                          {f.crops.length ? `${f.crops.join(', ')}, ${acres(f.totalAcres)}` : <span className="text-soft">No crops added</span>}
                        </span>
                        <span className="order-4 text-right lg:order-none lg:text-left">
                          {f.active && f.nextVisitDate && daysBetween(f.nextVisitDate, today()) > 0 ? (
                            <Tag tone="pomegranate">Visit late</Tag>
                          ) : (
                            <span className="text-soft">{f.nextVisitDate ? `Visit ${day(f.nextVisitDate)}` : 'No visit planned'}</span>
                          )}
                        </span>
                        <span className="text-right">
                          {f.balance.outstanding > 0 ? (
                            <>
                              <span className="font-semibold">{money(f.balance.outstanding)}</span>
                              <span className="text-soft block">to collect</span>
                            </>
                          ) : (
                            f.balance.status === 'PAID' && <Tag tone="leaf">Paid</Tag>
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Sheet>
            {result.totalItems > 0 && <p className="text-soft mt-3">{plural(result.totalItems, 'farmer')}</p>}
            <Pager page={result.page} totalPages={result.totalPages} onChange={(page) => change('page', page ? String(page) : '')} />
          </>
        )}
      </Loaded>
    </>
  )
}
