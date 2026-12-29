import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import ProductDialog from '../components/ProductDialog'
import { Button, Empty, IconButton, Input, Loaded, PageHeader, Select, Sheet, Tag } from '../components/ui'
import { typeLabel, units } from '../lib/labels'
import { searchProducts } from '../lib/match'
import { categoryOptions, useProducts } from '../lib/queries'

export default function Products() {
  const products = useProducts()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [dialog, setDialog] = useState(null)
  return (
    <>
      <PageHeader title="Products">
        <Button onClick={() => setDialog({})}>
          <Plus size={20} aria-hidden /> Add product
        </Button>
      </PageHeader>
      <Loaded queries={products}>
        {(list) => {
          const categories = categoryOptions(list).filter(([type]) => list.some((p) => p.type === type))
          const shown = searchProducts(list, search).filter((p) => !category || p.type === category)
          return (
            <>
              {list.length > 0 && (
                <div className="mb-4 grid max-w-2xl gap-3 sm:grid-cols-2">
                  <Input label="Find a product" type="search" required={false} value={search} onChange={(e) => setSearch(e.target.value)} />
                  <Select label="Category" required={false} empty="All categories" options={categories} value={category} onChange={(e) => setCategory(e.target.value)} />
                </div>
              )}
              <Sheet>
                {list.length === 0 && (
                  <Empty title="No products yet">
                    <p>Add the fertilizers, pesticides and fungicides you recommend. You can also add them while recording a visit.</p>
                  </Empty>
                )}
                {list.length > 0 && shown.length === 0 && <Empty title="No product found" />}
                <ul className="divide-line divide-y">
                  {shown.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 py-2.5 pr-2 pl-4 sm:pl-5">
                      <div className="min-w-0 flex-1">
                        <p>
                          <span className="text-lg font-semibold">{p.name}</span> {!p.active && <Tag>Not in use</Tag>}
                        </p>
                        <p className="text-soft">{typeLabel(p.type)}</p>
                      </div>
                      {p.defaultUnit && (
                        <p className="bg-sky leafy-sm px-2.5 py-0.5 font-medium">
                          <span className="sr-only">Usual unit </span>
                          {units[p.defaultUnit]}
                        </p>
                      )}
                      <IconButton label={`Edit ${p.name}`} onClick={() => setDialog({ product: p })}>
                        <Pencil size={19} aria-hidden />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              </Sheet>
            </>
          )
        }}
      </Loaded>
      {dialog && <ProductDialog product={dialog.product} onClose={() => setDialog(null)} />}
    </>
  )
}
