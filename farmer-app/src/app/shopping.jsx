import { Check, PackageCheck, Send } from 'lucide-react-native'
import { useState } from 'react'
import { Share, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Pop, Tap } from '../components/motion'
import { Button, Card, Dot, Loaded, Page, Part, Row, Switch, T } from '../components/ui'
import { shoppingToShare } from '../lib/advice'
import { day } from '../lib/format'
import { useLang } from '../lib/lang'
import { useProfile } from '../lib/queries'
import { amount } from '../lib/sprays'
import { colors } from '../lib/theme'
import { useShopping } from '../lib/useShopping'

const TEETH = 26
const torn = `M0 0H${TEETH}${Array.from({ length: TEETH }, (_, i) => `L${TEETH - i - 0.5} 1L${TEETH - i - 1} 0`).join('')}Z`

/** A slip of paper for the shop, torn off at the bottom */
const Slip = ({ children }) => (
  <View>
    <Card style={{ paddingVertical: 6, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottomWidth: 0 }}>{children}</Card>
    <Svg width="100%" height={11} viewBox={`0 0 ${TEETH} 1`} preserveAspectRatio="none" style={{ marginTop: -1 }} aria-hidden>
      <Path d={torn} fill={colors.white} />
    </Svg>
  </View>
)

/** One product with its box to tick, the days it is for, and how much of it */
function Line({ item, first, have, onPress }) {
  const { w, lang } = useLang()
  const much = amount(item.total, item.unit, w.units)
  const dates = item.dates.slice(0, 3).map((date) => day(date, lang).replace(' ', '\u00a0'))
  const more = item.dates.length - dates.length
  const when = `${dates.join(', ')}${more > 0 ? ` +${more}` : ''}`
  return (
    <Tap
      role="checkbox"
      aria-checked={have}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: have }}
      accessibilityLabel={`${item.name}, ${much}, ${when}`}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 74, paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderColor: have ? colors.white : colors.line }}
    >
      <View style={{ width: 34, height: 34, borderRadius: 11, borderTopRightRadius: 3, borderWidth: 2, borderColor: have ? colors.leaf : colors.edge, backgroundColor: have ? colors.leaf : colors.white, alignItems: 'center', justifyContent: 'center' }}>
        {have && (
          <Pop>
            <Check size={23} color={colors.white} strokeWidth={3.2} />
          </Pop>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <T size={19} weight="medium" color={have ? colors.soft : colors.ink} style={{ lineHeight: 26 }}>
          {item.name}
        </T>
        <T size={16} color={colors.soft} style={{ lineHeight: 22 }}>
          {when}
        </T>
      </View>
      <T size={22} weight="bold" color={have ? colors.soft : colors.ink}>
        {much}
      </T>
    </Tap>
  )
}

function Lists({ buy, have, mark }) {
  const { w } = useLang()
  return (
    <>
      {buy.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Slip>
            {buy.map((item, i) => (
              <Line key={item.id} first={i === 0} item={item} have={false} onPress={() => mark(item, true)} />
            ))}
          </Slip>
          <T size={17} color={colors.soft} center>
            {w.tickBought}
          </T>
        </View>
      ) : (
        <Card>
          <Row>
            <Dot icon={PackageCheck} color={colors.lime} size={56} />
            <T size={20} weight="bold" style={{ flex: 1 }}>
              {have.length ? w.allBought : w.nothingToBuy}
            </T>
          </Row>
        </Card>
      )}
      {have.length > 0 && (
        <Part title={w.bought}>
          <Card color={colors.mint} style={{ paddingVertical: 6 }}>
            {have.map((item, i) => (
              <Line key={item.id} first={i === 0} item={item} have onPress={() => mark(item, false)} />
            ))}
          </Card>
        </Part>
      )}
    </>
  )
}

/** All products for the coming days, added up over the plots, to tick in the shop or to send to it */
export default function Shopping() {
  const { w, lang } = useLang()
  const [days, setDays] = useState(15)
  const { sprays, buy, have, mark } = useShopping(days)
  const profile = useProfile()
  const send = () => Share.share({ message: shoppingToShare(buy, [w.shoppingList, profile.data?.fullName].filter(Boolean).join(', '), lang) }).catch(() => {})
  return (
    <Page
      back
      title={w.shoppingList}
      detail={buy?.length ? w.toBuy(buy.length) : '\u00a0'}
      query={sprays}
      foot={
        buy?.length > 0 && (
          <Button onPress={send} icon={Send}>
            {w.sendToShop}
          </Button>
        )
      }
    >
      <Card leaf style={{ padding: 10 }}>
        <Switch label={w.shoppingList} options={[[7, w.days(7)], [15, w.days(15)], [0, w.allDays]]} value={days} onChange={setDays} />
      </Card>
      <Loaded query={sprays}>{() => buy && <Lists buy={buy} have={have} mark={mark} />}</Loaded>
    </Page>
  )
}
