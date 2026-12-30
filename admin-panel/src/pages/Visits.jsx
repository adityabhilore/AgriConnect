import { useState } from 'react'
import VisitEntry from '../components/VisitEntry'
import { Empty, Input, LinkButton, Loaded, PageHeader, Pager, Select, Sheet } from '../components/ui'
import { usePage, useVillages, villageOptions } from '../lib/queries'

/** Every visit that was recorded, newest first */
export default function Visits() {
  const villages = useVillages()
  const [page, setPage] = useState(0)
  const [filters, setFilters] = useState({ villageId: '', from: '', to: '' })
  const visits = usePage('/visits', { ...filters, page })
  const bind = (name) => ({
    value: filters[name],
    onChange: (event) => {
      setPage(0)
      setFilters((old) => ({ ...old, [name]: event.target.value }))
    },
  })
  return (
    <>
      <PageHeader title="Past visits">
        <LinkButton to="/visits/new">Record visit</LinkButton>
      </PageHeader>
      <div className="mb-4 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1">
          <Select label="Village" required={false} empty="All villages" options={villageOptions(villages.data ?? [])} {...bind('villageId')} />
        </div>
        <Input label="From" type="date" required={false} {...bind('from')} />
        <Input label="To" type="date" required={false} {...bind('to')} />
      </div>
      <Loaded queries={visits}>
        {(result) => (
          <>
            {result.items.length === 0 && (
              <Sheet>
                <Empty title="No visits recorded" />
              </Sheet>
            )}
            <div className="space-y-4">
              {result.items.map((v) => (
                <VisitEntry key={v.id} visit={v} showFarmer />
              ))}
            </div>
            <Pager page={result.page} totalPages={result.totalPages} onChange={setPage} />
          </>
        )}
      </Loaded>
    </>
  )
}
