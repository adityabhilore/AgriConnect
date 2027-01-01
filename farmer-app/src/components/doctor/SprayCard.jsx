import { ChevronDown, CopyPlus, Plus, Trash2, X } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { addDays, day, number } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { amount, isDrip, isStrength } from '../../lib/sprays'
import { colors, mixColor } from '../../lib/theme'
import { dayNumber, DOSE_LITRES, totalOf, typed, waterChoices, withProducts } from '../../lib/visitForm'
import { Tap } from '../motion'
import { Button, Card, Input, Row, T } from '../ui'
import { Chips, DateField, Label, NumberField, Pick } from './Fields'
import ProductChooser from './ProductChooser'

/** One product: its dose, its unit, and what that makes for all the water */
function Product({ product: p, spray, at, change, remove }) {
  const { w } = useLang()
  const [choosing, setChoosing] = useState(!p.unit)
  const total = totalOf(p, spray)
  return (
    <View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: colors.page, flexDirection: 'row' }}>
      <View style={{ width: 7, backgroundColor: mixColor(at) }} />
      <View style={{ flex: 1, paddingLeft: 13, paddingRight: 10, paddingBottom: 12, gap: 6 }}>
        <Row style={{ gap: 4 }}>
          <T size={19} weight="bold" style={{ flex: 1, lineHeight: 26 }}>
            {p.productName}
          </T>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${p.productName}`} onPress={remove} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
            <X size={22} color={colors.soft} strokeWidth={2.4} />
          </Pressable>
        </Row>
        <Row style={{ gap: 8 }}>
          <NumberField label={`Dose of ${p.productName}`} placeholder="Dose" value={p.dose} onChangeText={(dose) => change({ dose })} style={{ flex: 1, minWidth: 0 }} />
          <Tap
            accessibilityLabel={`Unit of ${p.productName}: ${w.units[p.unit] ?? 'not chosen'}`}
            accessibilityState={{ expanded: choosing }}
            onPress={() => setChoosing(!choosing)}
            style={{ minWidth: 84, minHeight: 54, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderTopRightRadius: 4, paddingHorizontal: 12, backgroundColor: p.unit ? colors.mint : colors.sunPale }}
          >
            <T weight="bold" color={p.unit ? colors.vine : colors.sunDeep}>
              {w.units[p.unit] ?? 'Unit'}
            </T>
            <ChevronDown size={18} color={p.unit ? colors.vine : colors.sunDeep} strokeWidth={2.6} />
          </Tap>
        </Row>
        {choosing && (
          <Chips
            small
            options={Object.entries(w.units)}
            value={p.unit}
            onChange={(unit) => {
              change({ unit })
              setChoosing(false)
            }}
          />
        )}
        {total !== null && (
          <T size={17} style={{ lineHeight: 24 }}>
            <T size={19} weight="big" color={colors.leaf}>
              {amount(total, p.unit, w.units)}
            </T>
            {isStrength(p.unit) ? ' for any amount of water' : ' in all'}
          </T>
        )}
      </View>
    </View>
  )
}

/**
 * One spray, or one drip fertilizer, of the plan. Closed it is a ticket with its date; a tap opens it to fill in.
 * `start` is the pruning or planting day of the plot.
 */
export default function SprayCard({ spray, title, start, visitDate, products, open, onOpen, change, remove, copy }) {
  const { w } = useLang()
  const [adding, setAdding] = useState(false)
  const drip = isDrip(spray)
  const count = dayNumber(start, spray.date)
  const water = typed(spray.waterLitres)
  const [date, month] = day(spray.date).split(' ')
  const detail = [spray.products.length ? spray.products.map((p) => p.productName).join(', ') : 'No products yet', water > 0 && w.water(number(water))].filter(Boolean).join(', ')
  const main = drip ? colors.drip : colors.vine
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <Tap accessibilityLabel={`${title}, ${day(spray.date)}, ${detail}`} accessibilityState={{ expanded: open }} onPress={onOpen} style={{ flexDirection: 'row', minHeight: 88 }}>
        <View style={{ width: 74, alignItems: 'center', justifyContent: 'center', backgroundColor: main }}>
          <T size={29} weight="big" color={colors.white} style={{ lineHeight: 35 }}>
            {date}
          </T>
          <T size={16} weight="medium" color={colors.white} style={{ lineHeight: 21 }}>
            {month}
          </T>
        </View>
        <View style={{ flex: 1, justifyContent: 'center', paddingLeft: 15, paddingVertical: 10 }}>
          <T size={20} weight="bold" style={{ lineHeight: 27 }}>
            {[title, count !== null && w.plotDay(count).toLowerCase()].filter(Boolean).join(', ')}
          </T>
          {!open && (
            <T size={17} color={spray.products.length ? colors.soft : colors.red} style={{ lineHeight: 23 }}>
              {detail}
            </T>
          )}
        </View>
        <View style={{ justifyContent: 'center', paddingHorizontal: 14 }}>
          <ChevronDown size={24} color={colors.edge} strokeWidth={2.4} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
        </View>
      </Tap>
      {open && (
        <View style={{ padding: 16, gap: 20 }}>
          <DateField label="Day to give it" value={spray.date} onChange={(next) => change({ date: next })} start={start} min={visitDate} max={addDays(visitDate, 365)} />
          <View style={{ gap: 10 }}>
            <Row style={{ gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Label optional={drip}>Water for the plot</Label>
              </View>
              <NumberField label="Litres of water for the plot" placeholder="Litres" value={spray.waterLitres} onChangeText={(waterLitres) => change({ waterLitres })} style={{ width: 124 }} />
            </Row>
            <Chips small options={[...(drip ? [['', 'No water']] : []), ...waterChoices.map((l) => [String(l), `${number(l)} L`])]} value={spray.waterLitres} onChange={(waterLitres) => change({ waterLitres })} />
            <T size={16} color={colors.soft} style={{ lineHeight: 23 }}>
              {water > 0 ? `Write each dose for ${number(spray.doseLitres ?? DOSE_LITRES)} litres. The app works out the total.` : 'Without water: write the full amount of each product.'}
            </T>
          </View>
          <View style={{ gap: 10 }}>
            {spray.products.map((p, i) => (
              <Product
                key={p.productId}
                product={p}
                at={i}
                spray={spray}
                change={(update) => change({ products: spray.products.map((x) => (x.productId === p.productId ? { ...x, ...update } : x)) })}
                remove={() => change({ products: spray.products.filter((x) => x.productId !== p.productId) })}
              />
            ))}
            <Button quiet={spray.products.length > 0} icon={Plus} onPress={() => setAdding(true)}>
              {spray.products.length ? 'Add more products' : 'Add products'}
            </Button>
          </View>
          {!drip && <Pick label="How to give it" none="Not specified" options={Object.entries(w.methods).filter(([key]) => key !== 'DRIP')} value={spray.applicationMethod} onChange={(applicationMethod) => change({ applicationMethod })} />}
          <Input label="Note for the farmer (optional)" multiline maxLength={2000} value={spray.instructions} onChangeText={(instructions) => change({ instructions })} style={{ minHeight: 84, textAlignVertical: 'top' }} />
          <Row style={{ gap: 10 }}>
            <Button quiet icon={CopyPlus} onPress={copy} accessibilityLabel={`Copy ${title} to the next day`} style={{ flex: 1, paddingHorizontal: 10 }}>
              Copy
            </Button>
            <Button quiet icon={Trash2} onPress={remove} accessibilityLabel={`Remove ${title}`} style={{ flex: 1, paddingHorizontal: 10 }}>
              Remove
            </Button>
          </Row>
        </View>
      )}
      {adding && <ProductChooser title={`Products for ${title.toLowerCase()}`} products={products} used={spray.products.map((p) => p.productId)} onClose={() => setAdding(false)} onAdd={(added) => change(withProducts(spray, added))} />}
    </Card>
  )
}
