import { api } from '../lib/api'
import { units } from '../lib/labels'
import { categoryOptions, useProducts, useSaved } from '../lib/queries'
import { isStrength } from '../lib/spray'
import { useForm } from '../lib/useForm'
import ChooseOrType from './ChooseOrType'
import { FormDialog, Input, Select } from './ui'

/** Adds a product, or edits it when `product` has an id. */
export default function ProductDialog({ product, onClose, onSaved }) {
  const saved = useSaved()
  const isNew = !product?.id
  const categories = categoryOptions(useProducts().data ?? [])
  const form = useForm({ name: '', type: '', active: 'true', ...product, defaultUnit: product?.defaultUnit ?? '' }, async (v) => {
    const body = { name: v.name, type: v.type, defaultUnit: v.defaultUnit || null, active: String(v.active) === 'true' }
    const result = await (isNew ? api.post('/products', body) : api.put(`/products/${product.id}`, body))
    saved('Product saved')
    onSaved?.(result)
    onClose()
  })
  return (
    <FormDialog title={isNew ? 'Add product' : 'Edit product'} form={form} action="Save product" onClose={onClose}>
      <Input label="Product name" autoFocus maxLength={150} hint="Check the spelling. Farmers will see this name." {...form.bind('name')} />
      <ChooseOrType
        label="Category"
        empty="Choose a category"
        newLabel="Type a new category…"
        maxLength={60}
        options={categories}
        {...form.bind('type')}
        onChange={(type) => form.set('type', type)}
      />
      <Select
        label="Usual unit"
        optional
        empty="No usual unit"
        options={units}
        hint={isStrength(form.values.defaultUnit) && 'ppm is the strength of the water: 1 ppm is 1 gram in 1,000 litres. It stays the same for any amount of water.'}
        {...form.bind('defaultUnit')}
      />
      {!isNew && (
        <Select label="Status" options={[['true', 'In use'], ['false', 'Not in use']]} {...form.bind('active')} value={String(form.values.active)} />
      )}
    </FormDialog>
  )
}
