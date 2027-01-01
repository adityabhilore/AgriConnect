import { useQueryClient } from '@tanstack/react-query'
import { Check, Plus, Search, X } from 'lucide-react-native'
import { useState } from 'react'
import { Keyboard, Pressable, ScrollView, TextInput, View } from 'react-native'
import { addProduct } from '../../lib/doctorQueries'
import { useLang } from '../../lib/lang'
import { sameName, searchProducts } from '../../lib/match'
import { typeName } from '../../lib/sprays'
import { colors, fonts } from '../../lib/theme'
import { Tap } from '../motion'
import { Button, Input, Note, Row, T } from '../ui'
import { Chips } from './Fields'
import { FullPage } from './Full'

const MOST = 40 // names drawn at once; typing finds the others

const Box = ({ on, off }) => (
  <View style={{ width: 32, height: 32, borderRadius: 11, borderTopRightRadius: 4, borderWidth: 2, borderColor: on ? colors.vine : colors.edge, backgroundColor: on ? colors.vine : colors.white, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.4 : 1 }}>
    {on && <Check size={21} color={colors.lime} strokeWidth={3.6} />}
  </View>
)

/** A product that is not in the list yet. It goes into the list of the web panel too, so it needs internet. */
function NewProduct({ name, types, onAdded, onCancel }) {
  const { w } = useLang()
  const client = useQueryClient()
  const [product, setProduct] = useState({ name, type: null, defaultUnit: null })
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)
  const change = (update) => {
    setProduct((old) => ({ ...old, ...update }))
    setProblem(null)
  }
  const save = async () => {
    Keyboard.dismiss()
    if (!product.name.trim()) return setProblem('Write the name of the product')
    if (!product.type) return setProblem('Choose a category')
    setBusy(true)
    setProblem(null)
    try {
      onAdded(await addProduct(client, product))
    } catch (e) {
      setProblem(e.status === 0 ? 'A new product needs internet. Choose one from your list, or write it in the note of the spray.' : e.message || w.failed)
      setBusy(false)
    }
  }
  return (
    <FullPage
      title="New product"
      onClose={onCancel}
      foot={
        <>
          <Note>{problem}</Note>
          <Button onPress={save} busy={busy}>
            Add to my products
          </Button>
        </>
      }
    >
      <Input label="Name" value={product.name} onChangeText={(text) => change({ name: text })} maxLength={150} />
      <Chips
        small
        label="Category"
        options={types.map((t) => [t, typeName(t, w)])}
        value={product.type}
        onChange={(type) => {
          Keyboard.dismiss()
          change({ type })
        }}
      />
      <Chips small optional label="Usual unit" options={Object.entries(w.units)} value={product.defaultUnit} onChange={(unit) => change({ defaultUnit: unit === product.defaultUnit ? null : unit })} />
    </FullPage>
  )
}

/** The categories in one line that moves sideways, so that the products start high on the screen */
const Categories = ({ options, value, onChange }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
    {options.map(([key, text]) => {
      const chosen = key === value
      return (
        <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: chosen }} aria-checked={chosen} onPress={() => onChange(key)} style={{ minHeight: 44, justifyContent: 'center', borderRadius: 15, borderTopRightRadius: 4, paddingHorizontal: 14, backgroundColor: chosen ? colors.vine : colors.mint }}>
          <T size={17} weight="bold" color={chosen ? colors.white : colors.vine} style={{ lineHeight: 24 }}>
            {text}
          </T>
        </Pressable>
      )
    })}
  </ScrollView>
)

/** Picks one or more products, by category or by typing. What is typed shows its products right under it. `used` are the ids that the spray already has. */
export default function ProductChooser({ title, products, used, onAdd, onClose }) {
  const { w } = useLang()
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [focused, setFocused] = useState(false)
  const [chosen, setChosen] = useState([])
  const [adding, setAdding] = useState(false)
  const active = products.filter((p) => p.active)
  const inUse = [...new Set(active.map((p) => p.type))]
  const name = search.trim()
  // Typing looks in all categories: who types a name knows the product
  const found = name ? searchProducts(active, name) : active.filter((p) => !category || p.type === category)
  const exists = name !== '' && products.some((p) => sameName(p.name, name))
  const toggle = (product) => setChosen((old) => (old.some((p) => p.id === product.id) ? old.filter((p) => p.id !== product.id) : [...old, product]))

  if (adding) {
    return (
      <NewProduct
        name={name}
        types={[...new Set([...Object.keys(w.types), ...inUse])]}
        onCancel={() => setAdding(false)}
        onAdded={(product) => {
          toggle(product)
          setSearch('')
          setAdding(false)
        }}
      />
    )
  }
  const addNew = !exists && (
    <Tap onPress={() => setAdding(true)} style={{ minHeight: 58, justifyContent: 'center' }}>
      <Row style={{ gap: 10 }}>
        <Plus size={23} color={colors.vine} strokeWidth={2.6} />
        <T weight="bold" color={colors.vine} style={{ flex: 1 }}>
          {name ? `Add “${name}” as a new product` : 'Add a new product'}
        </T>
      </Row>
    </Tap>
  )
  return (
    <FullPage
      title={title}
      onClose={onClose}
      action={[
        chosen.length ? `Add ${chosen.length}` : 'Add',
        () => {
          Keyboard.dismiss()
          onAdd(chosen)
        },
        !chosen.length,
      ]}
      top={
        <>
          <Row style={{ gap: 10, minHeight: 58, borderRadius: 18, borderTopRightRadius: 5, borderWidth: 2, borderColor: focused ? colors.vine : colors.edge, paddingLeft: 14, paddingRight: 4 }}>
            <Search size={23} color={colors.vine} strokeWidth={2.4} />
            <TextInput
              accessibilityLabel="Find a product"
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
              placeholder="Type the product name"
              placeholderTextColor={colors.soft}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              returnKeyType="search"
              style={{ flex: 1, minWidth: 0, minHeight: 54, paddingVertical: 8, fontFamily: fonts.medium, fontSize: 21, color: colors.ink, outlineStyle: 'none' }}
            />
            {search !== '' && (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear what is typed" onPress={() => setSearch('')} style={{ width: 48, height: 52, alignItems: 'center', justifyContent: 'center' }}>
                <X size={23} color={colors.soft} strokeWidth={2.6} />
              </Pressable>
            )}
          </Row>
          {name === '' && inUse.length > 1 && <Categories options={[['', w.allDays], ...inUse.map((t) => [t, typeName(t, w)])]} value={category} onChange={setCategory} />}
          {chosen.length > 0 && (
            <T size={17} weight="medium" color={colors.leaf} numberOfLines={2} style={{ lineHeight: 23 }}>
              {`Chosen: ${chosen.map((p) => p.name).join(', ')}`}
            </T>
          )}
        </>
      }
    >
      <View style={{ marginTop: -8 }}>
        {found.slice(0, MOST).map((p) => {
          const already = used.includes(p.id)
          const on = already || chosen.some((c) => c.id === p.id)
          return (
            <Tap
              key={p.id}
              accessibilityRole="checkbox"
              accessibilityLabel={p.name}
              accessibilityState={{ checked: on, disabled: already }}
              aria-checked={on}
              disabled={already}
              onPress={() => toggle(p)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 5, borderBottomWidth: 1, borderColor: colors.line }}
            >
              <Box on={on} off={already} />
              <View style={{ flex: 1 }}>
                <T size={20} weight="medium" style={{ lineHeight: 26 }}>
                  {p.name}
                </T>
                <T size={16} color={colors.soft} style={{ lineHeight: 21 }}>
                  {already ? 'Already in this one' : typeName(p.type, w)}
                </T>
              </View>
            </Tap>
          )
        })}
        {found.length > MOST && (
          <T color={colors.soft} style={{ paddingVertical: 12 }}>
            {`${found.length - MOST} more. Type the name to find them.`}
          </T>
        )}
        {!found.length && (
          <T color={colors.soft} style={{ paddingVertical: 12 }}>
            {exists ? 'This product is marked as not in use in the web panel.' : name ? `No product with “${name}” in your list.` : 'No product yet'}
          </T>
        )}
        {addNew}
      </View>
    </FullPage>
  )
}
