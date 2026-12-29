import { useLocalSearchParams, useRouter } from 'expo-router'
import { Check } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Pop, Tap } from '../../components/motion'
import { DoneMark, useListen } from '../../components/Sprays'
import Tank from '../../components/Tank'
import { Button, Card, Heading, Loaded, Note, Page, Row, T } from '../../components/ui'
import { plotTitle } from '../../lib/advice'
import { number, today } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { fills, share, tankSizes, usualTank } from '../../lib/mix'
import { useSprays } from '../../lib/queries'
import { amount, isStrength, sprayDay } from '../../lib/sprays'
import { storage } from '../../lib/storage'
import { colors, mixColor } from '../../lib/theme'

const KEY = 'agriconnect.tank'
const FEW = 6 // more tanks than this are counted, not shown one by one

function Sizes({ size, onSize }) {
  const { w } = useLang()
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={w.yourTank} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {tankSizes.map((litres) => {
        const chosen = litres === size
        return (
          <Tap
            key={litres}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            aria-checked={chosen}
            accessibilityLabel={w.litres(litres)}
            onPress={() => onSize(litres)}
            style={{ minWidth: 70, minHeight: 50, paddingHorizontal: 12, borderRadius: 25, backgroundColor: chosen ? colors.vine : colors.mint, alignItems: 'center', justifyContent: 'center' }}
          >
            <T size={20} weight="bold" color={chosen ? colors.white : colors.vine}>
              {number(litres)}
            </T>
          </Tap>
        )
      })}
    </View>
  )
}

/** One product to pour in. A tap ticks it off, so nothing is forgotten or put in twice. */
function Pour({ product: p, color, value, done, marked, onPress }) {
  return (
    <Tap
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      aria-checked={done}
      accessibilityLabel={`${p.productName}, ${value}`}
      onPress={onPress}
      style={{ minHeight: 78, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: marked ? colors.lime : colors.page }}
    >
      <View style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 4, borderColor: color, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
        <Pop on={done} style={{ position: 'absolute' }}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
            <Check size={26} color={colors.white} strokeWidth={4} />
          </View>
        </Pop>
      </View>
      <T size={19} weight="medium" style={{ flex: 1, lineHeight: 26 }}>
        {p.productName}
      </T>
      <T size={27} weight="big">
        {value}
      </T>
    </Tap>
  )
}

/** Tank by tank: how much water and how much of each product */
function Mixing({ spray, size, onSize }) {
  const { w } = useLang()
  const router = useRouter()
  const listen = useListen()
  const [tank, setTank] = useState(0)
  const [poured, setPoured] = useState([])
  const tanks = fills(spray.waterLitres, size)
  const finished = tank >= tanks.length
  const litres = tanks[Math.min(tank, tanks.length - 1)]
  const move = (to) => {
    listen.stop()
    setTank(to)
    setPoured([])
  }
  const tick = (id) => setPoured(poured.includes(id) ? poured.filter((p) => p !== id) : [...poured, id])
  const toSay = () => [
    { item: null, text: `${w.tankOf(tank + 1, tanks.length)}. ${w.sayWater(number(litres))}.` },
    ...spray.products.map((p) => ({ item: p.id, text: `${p.productName}, ${amount(share(p, spray, litres), p.unit, w.spokenUnits)}.` })),
  ]
  return (
    <>
      <Card leaf style={{ gap: 12 }}>
        <T weight="medium">{w.yourTank}</T>
        <Sizes size={size} onSize={(to) => (move(0), onSize(to))} />
      </Card>
      <Card style={{ gap: 16 }}>
        {tanks.length > 1 && tanks.length <= FEW && (
          <View style={{ flexDirection: 'row', gap: 6 }} aria-hidden>
            {tanks.map((_, i) => (
              <View key={i} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i < tank ? colors.leaf : i === tank ? colors.lime : colors.line }} />
            ))}
          </View>
        )}
        <Row style={{ gap: 20 }}>
          <Tank key={Math.min(tank, tanks.length - 1)} products={spray.products} poured={poured} full={finished} />
          <View style={{ flex: 1, gap: 8, alignItems: 'flex-start' }}>
            {finished ? (
              <Heading size={27} accessibilityLiveRegion="polite">
                {w.allTanksReady(tanks.length)}
              </Heading>
            ) : (
              <>
                <View>
                  <Heading size={27}>{w.tankOf(tank + 1, tanks.length)}</Heading>
                  <T color={colors.soft}>{w.water(number(litres))}</T>
                </View>
                {listen.button(toSay)}
              </>
            )}
          </View>
        </Row>
        {finished ? (
          <View style={{ gap: 12 }}>
            {spray.date <= today() ? <DoneMark spray={spray} /> : <Note tone="care">{w.mixEarly}</Note>}
            <Button quiet onPress={() => move(0)}>
              {w.startAgain}
            </Button>
            {spray.doneOn && (
              <Button quiet onPress={() => router.dismissTo('/')}>
                {w.tabHome}
              </Button>
            )}
          </View>
        ) : (
          <>
            {listen.note}
            <T size={17} color={colors.soft}>
              {w.tickPoured}
            </T>
            <View style={{ gap: 8 }}>
              {spray.products.map((p, i) => (
                <Pour key={p.id} product={p} color={mixColor(i)} value={amount(share(p, spray, litres), p.unit, w.units)} done={poured.includes(p.id)} marked={listen.item === p.id} onPress={() => tick(p.id)} />
              ))}
            </View>
            <Button quiet={poured.length < spray.products.length} onPress={() => move(tank + 1)}>
              {w.tankReady}
            </Button>
          </>
        )}
      </Card>
      {spray.products.some((p) => isStrength(p.unit)) && <Note tone="care">{w.ppmInfo}</Note>}
      <Note tone="care">{w.mixSafely}</Note>
    </>
  )
}

export default function Mix() {
  const { id } = useLocalSearchParams()
  const { w, lang } = useLang()
  const sprays = useSprays()
  const [size, setSize] = useState(null)
  const spray = sprays.data?.find((s) => String(s.id) === id)
  useEffect(() => {
    storage.get(KEY).then(
      (saved) => setSize((now) => now ?? (tankSizes.includes(Number(saved)) ? Number(saved) : 0)),
      () => setSize((now) => now ?? 0),
    )
  }, [])
  const choose = (litres) => {
    setSize(litres)
    storage.set(KEY, String(litres)).catch(() => {}) // only means it is asked again next time
  }
  return (
    <Page back title={w.mixTank} detail={spray && `${[spray.date === today() && w.visitIn(0), sprayDay(spray, lang)].filter(Boolean).join(', ')}\n${plotTitle(spray, lang)}, ${w.water(number(spray.waterLitres))}`}>
      <Loaded query={sprays}>
        {() =>
          spray && size !== null ? (
            <Mixing spray={spray} size={size || usualTank(spray.waterLitres)} onSize={choose} />
          ) : (
            <Card>
              <T>{spray ? w.loading : w.noSprays}</T>
            </Card>
          )
        }
      </Loaded>
    </Page>
  )
}
