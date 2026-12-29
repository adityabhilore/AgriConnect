import { Mic, Plus, Square } from 'lucide-react'
import { useState } from 'react'
import { plural } from '../lib/format'
import { typeLabel } from '../lib/labels'
import { sameName, searchProducts } from '../lib/match'
import { categoryOptions } from '../lib/queries'
import { useSpeech } from '../lib/useSpeech'
import ProductDialog from './ProductDialog'
import { Button, Choices, Dialog, inputClass } from './ui'

/**
 * Picks one or more products by category, by typing or by speaking. Nothing is chosen automatically
 * after speaking: the consultant always taps the right name. `used` are ids that are already in the spray.
 */
export default function ProductChooser({ title, products, used, onAdd, onClose }) {
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [heard, setHeard] = useState(false)
  const [chosen, setChosen] = useState([])
  const [adding, setAdding] = useState(false)
  const speech = useSpeech((text) => {
    setSearch(text.replace(/[.।]+$/, ''))
    setCategory('')
    setHeard(true)
  })

  const active = products.filter((p) => p.active)
  const categories = categoryOptions(active).filter(([type]) => active.some((p) => p.type === type))
  const name = search.trim()
  const shown = searchProducts(active, name).filter((p) => !category || p.type === category)
  const exists = products.some((p) => sameName(p.name, name))
  const toggle = (product) =>
    setChosen((old) => (old.some((p) => p.id === product.id) ? old.filter((p) => p.id !== product.id) : [...old, product]))

  return (
    <Dialog title={title} onClose={onClose}>
      <div className="space-y-3">
        <div className="flex gap-2">
          <input
            type="search"
            aria-label="Find a product"
            autoComplete="off"
            placeholder={speech.supported ? 'Type or speak the name' : 'Type the name'}
            className={inputClass()}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setHeard(false)
            }}
          />
          {speech.supported && (
            <button
              type="button"
              onClick={speech.toggle}
              aria-label={speech.listening ? 'Stop listening' : 'Speak the product name'}
              title={speech.listening ? 'Stop listening' : 'Speak the product name'}
              className={`inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-white ${speech.listening ? 'bg-pomegranate animate-pulse' : 'bg-grape hover:bg-grape-deep'}`}
            >
              {speech.listening ? <Square size={18} aria-hidden /> : <Mic size={21} aria-hidden />}
            </button>
          )}
        </div>
        <div role="status" className="empty:hidden">
          {speech.listening && <p className="text-pomegranate font-medium">Listening… say the product name</p>}
          {speech.error && !speech.listening && <p className="text-pomegranate">{speech.error}</p>}
          {heard && !speech.listening && (
            <p>
              Heard <strong>{name}</strong>. {shown.length ? 'Tap the right product.' : 'It is not in your list yet.'}
            </p>
          )}
        </div>
        {categories.length > 1 && <Choices slide hideLabel label="Category" options={[['', 'All'], ...categories]} value={category} onChange={setCategory} />}
        <ul className="border-line divide-line max-h-[38dvh] divide-y overflow-y-auto rounded-lg border">
          {shown.map((p) => {
            const already = used.includes(p.id)
            return (
              <li key={p.id}>
                <label className={`flex min-h-12 items-center gap-3 px-3 py-2 ${already ? 'text-soft' : 'hover:bg-grape-tint cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    className="accent-grape size-5 shrink-0"
                    disabled={already}
                    checked={already || chosen.some((c) => c.id === p.id)}
                    onChange={() => toggle(p)}
                  />
                  <span className="flex-1 font-medium">{p.name}</span>
                  <span className="text-soft">{typeLabel(p.type)}</span>
                </label>
              </li>
            )
          })}
          {shown.length === 0 && (
            <li className="text-soft px-3 py-3">
              {active.length === 0
                ? 'Your product list is empty. Add your first product here.'
                : exists && name
                  ? 'This product is in another category or marked as not in use.'
                  : 'No product found.'}
            </li>
          )}
          {!(name && exists) && (
            <li>
              <button type="button" onClick={() => setAdding(true)} className="text-grape hover:bg-grape-tint flex min-h-12 w-full items-center gap-2 px-3 py-2 text-left font-medium -outline-offset-2">
                <Plus size={19} aria-hidden /> {name ? `Add “${name}” as a new product` : 'Add a new product'}
              </button>
            </li>
          )}
        </ul>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            disabled={chosen.length === 0}
            onClick={() => {
              onAdd(chosen)
              onClose()
            }}
          >
            {chosen.length ? `Add ${plural(chosen.length, 'product')}` : 'Choose products'}
          </Button>
          <Button look="quiet" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
      {adding && (
        <ProductDialog
          product={{ name, type: category }}
          onClose={() => setAdding(false)}
          onSaved={(product) => {
            toggle(product)
            setSearch('')
          }}
        />
      )}
    </Dialog>
  )
}
