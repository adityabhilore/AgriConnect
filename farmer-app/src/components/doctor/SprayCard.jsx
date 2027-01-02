import { CalendarDays, ChevronDown, CopyPlus, Plus, Trash2, X } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { addDays, day, dayNumber, number, weekday } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { amount, isDrip, isStrength } from '../../lib/sprays'
import { colors, mixColor } from '../../lib/theme'
import { DOSE_LITRES, totalOf, typed, waterChoices, withProducts } from '../../lib/visitForm'
import { Tap } from '../motion'
import { Button, Card, Row, T } from '../ui'
import { Chips, DateField, Label, Pick } from './Fields'
import { Field, Full, NotePage, NumberPage } from './Full'
import ProductChooser from './ProductChooser'

/** "for 200 litres of water", or nothing when the dose is the whole amount */
const per = (p, spray) => (typed(spray.waterLitres) > 0 && !isStrength(p.unit) ? `for ${number(spray.doseLitres ?? DOSE_LITRES)} litres of water` : isStrength(p.unit) ? 'for any amount of water' : 'for the whole plot')
const ready = (p) => typed(p.dose) > 0 && Boolean(p.unit)

/** What the dose makes for all the water */
function Total({ product: p, spray }) {
  const { w } = useLang()
  const total = totalOf(p, spray)
  if (total === null || isStrength(p.unit) || !(typed(spray.waterLitres) > 0)) return null
  return (
    <T size={18} style={{ lineHeight: 25 }}>
      {`For ${number(typed(spray.waterLitres))} litres: `}
      <T size={20} weight="big" color={colors.leaf}>
        {amount(total, p.unit, w.units)}
      </T>
    </T>
  )
}

/** One product with its dose. A tap on the dose opens the large keys. */
function Product({ product: p, spray, at, open, remove }) {
  const { w } = useLang()
  return (
    <View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: colors.page, flexDirection: 'row' }}>
      <View style={{ width: 7, backgroundColor: mixColor(at) }} />
      <View style={{ flex: 1, paddingLeft: 13, paddingRight: 10, paddingBottom: 12, gap: 6 }}>
        <Row style={{ gap: 4 }}>
          <T size={20} weight="bold" style={{ flex: 1, lineHeight: 27 }}>
            {p.productName}
          </T>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${p.productName}`} onPress={remove} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
            <X size={22} color={colors.soft} strokeWidth={2.4} />
          </Pressable>
        </Row>
        <Field
          strong
          label={`Dose of ${p.productName}`}
          text={ready(p) ? `${p.dose} ${w.units[p.unit]}` : ''}
          empty="Write the dose"
          onPress={open}
          style={!ready(p) && { borderColor: colors.sun, backgroundColor: colors.sunPale }}
        />
        {ready(p) && (
          <T size={16} color={colors.soft} style={{ lineHeight: 22 }}>
            {per(p, spray)}
          </T>
        )}
        <Total product={p} spray={spray} />
      </View>
    </View>
  )
}

/**
 * One spray, or one drip fertilizer, of the plan. Closed it is a ticket with its date; a tap opens it to fill in.
 * `start` is the pruning or planting day of the plot, and `count` shows which day it is today. What is typed has a page of its own: `page` is which one is open.
 */
export default function SprayCard({ spray, title, start, visitDate, products, count: today, open, onOpen, change, remove, copy }) {
  const { w } = useLang()
  const [page, setPage] = useState(null)
  const close = () => setPage(null)
  const drip = isDrip(spray)
  const count = dayNumber(start, spray.date)
  const water = typed(spray.waterLitres)
  const [date, month] = day(spray.date).split(' ')
  const when = spray.date ? [count !== null && w.plotDay(count), w.weekdays[weekday(spray.date)]].filter(Boolean).join(', ') : 'Choose the day'
  const detail = spray.products.length ? spray.products.map((p) => p.productName).join(', ') : 'No products yet'
  const changeProduct = (id, update) => change({ products: spray.products.map((p) => (p.productId === id ? { ...p, ...update } : p)) })
  const product = page?.dose && spray.products.find((p) => p.productId === page.dose)
  // After one dose comes the next product that has none yet
  const nextEmpty = product && spray.products.find((p) => p.productId !== product.productId && !ready(p))
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <Tap accessibilityLabel={[title, day(spray.date), when, detail].filter(Boolean).join(', ')} accessibilityState={{ expanded: open }} onPress={onOpen} style={{ flexDirection: 'row', minHeight: 92 }}>
        <View style={{ width: 74, alignItems: 'center', justifyContent: 'center', backgroundColor: drip ? colors.drip : colors.vine }}>
          {spray.date ? (
            <>
              <T size={29} weight="big" color={colors.white} style={{ lineHeight: 35 }}>
                {date}
              </T>
              <T size={16} weight="medium" color={colors.white} style={{ lineHeight: 21 }}>
                {month}
              </T>
            </>
          ) : (
            <CalendarDays size={30} color={colors.white} strokeWidth={2} />
          )}
        </View>
        <View style={{ flex: 1, justifyContent: 'center', paddingLeft: 15, paddingVertical: 10 }}>
          <T size={20} weight="bold" style={{ lineHeight: 27 }}>
            {title}
          </T>
          <T size={19} weight="bold" color={!spray.date ? colors.sunDeep : drip ? colors.drip : colors.leaf} style={{ lineHeight: 26 }}>
            {when}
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
          {today}
          <DateField ask label="Day to give it" none="Choose the day" value={spray.date} onChange={(next) => change({ date: next })} start={start} min={visitDate} max={addDays(visitDate, 365)} />
          <View style={{ gap: 10 }}>
            <Label optional={drip}>Water for the plot</Label>
            <Field strong label="Water for the plot" text={water > 0 ? `${number(water)} litres` : ''} empty={drip ? 'No water' : 'Write the litres'} onPress={() => setPage({ water: true })} />
            <Chips small options={[...(drip ? [['', 'No water']] : []), ...waterChoices.map((l) => [String(l), `${number(l)} L`])]} value={spray.waterLitres} onChange={(waterLitres) => change({ waterLitres })} />
          </View>
          <View style={{ gap: 10 }}>
            <Label>Products</Label>
            {spray.products.map((p, i) => (
              <Product key={p.productId} product={p} at={i} spray={spray} open={() => setPage({ dose: p.productId })} remove={() => change({ products: spray.products.filter((x) => x.productId !== p.productId) })} />
            ))}
            <Button quiet={spray.products.length > 0} icon={Plus} onPress={() => setPage({ products: true })}>
              {spray.products.length ? 'Add more products' : 'Add products'}
            </Button>
          </View>
          {!drip && <Pick label="How to give it" none="Not specified" options={Object.entries(w.methods).filter(([key]) => key !== 'DRIP')} value={spray.applicationMethod} onChange={(applicationMethod) => change({ applicationMethod })} />}
          <View style={{ gap: 8 }}>
            <Label optional>Note for the farmer</Label>
            <Field label="Note for the farmer" text={spray.instructions.trim()} empty="Tap to write a note" onPress={() => setPage({ note: true })} />
          </View>
          <Row style={{ gap: 10 }}>
            <Button quiet icon={CopyPlus} onPress={copy} accessibilityLabel={`Copy ${title} to another day`} style={{ flex: 1, paddingHorizontal: 10 }}>
              Copy
            </Button>
            <Button quiet icon={Trash2} onPress={remove} accessibilityLabel={`Remove ${title}`} style={{ flex: 1, paddingHorizontal: 10 }}>
              Remove
            </Button>
          </Row>
        </View>
      )}
      {page && (
        <Full onClose={close}>
          {page.products && (
            <ProductChooser
              title={`Products, ${title.toLowerCase()}`}
              products={products}
              used={spray.products.map((p) => p.productId)}
              onClose={close}
              onAdd={(added) => {
                change(withProducts(spray, added))
                setPage({ dose: added[0].id }) // a product is nothing without its dose
              }}
            />
          )}
          {page.water && (
            <NumberPage
              title="Water for the plot"
              detail={title}
              about={`Doses are written for ${number(spray.doseLitres ?? DOSE_LITRES)} litres. The app works out the total.`}
              value={spray.waterLitres}
              onChange={(waterLitres) => change({ waterLitres })}
              unit="litres"
              next={['Done', close]}
              onClose={close}
            />
          )}
          {product && (
            <NumberPage
              key={product.productId}
              title={product.productName}
              detail={`Dose, ${title.toLowerCase()}`}
              about={product.unit ? per(product, spray) : 'Choose the unit'}
              value={product.dose}
              onChange={(dose) => changeProduct(product.productId, { dose })}
              unit={w.units[product.unit]}
              next={[
                !(typed(product.dose) > 0) ? 'Type the dose' : !product.unit ? 'Choose the unit' : nextEmpty ? `Next: ${nextEmpty.productName}` : 'Done',
                () => setPage(nextEmpty ? { dose: nextEmpty.productId } : null),
                !ready(product),
              ]}
              onClose={close}
            >
              <Total product={product} spray={spray} />
              <Chips small options={Object.entries(w.units)} value={product.unit} onChange={(unit) => changeProduct(product.productId, { unit })} />
            </NumberPage>
          )}
          {page.note && <NotePage title="Note for the farmer" detail={title} maxLength={2000} value={spray.instructions} onChange={(instructions) => change({ instructions })} onClose={close} />}
        </Full>
      )}
    </Card>
  )
}
