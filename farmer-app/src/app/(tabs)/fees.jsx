import { Check, Leaf } from 'lucide-react-native'
import { View } from 'react-native'
import { Ruler } from '../../components/Geometry'
import { Item, List, Loaded, Page, Part, T } from '../../components/ui'
import { day, money, number } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { useAccount } from '../../lib/queries'
import { colors } from '../../lib/theme'

/** What is left to pay, and how much of the year's fee is paid */
function Balance({ balance: b }) {
  const { w } = useLang()
  const done = b.totalFee > 0 && b.outstanding <= 0
  return (
    <View style={{ marginTop: 12 }}>
      <T size={19} color={colors.white}>
        {b.outstanding < 0 ? w.paidAhead : done ? w.allPaid : w.toPay}
      </T>
      <T size={54} weight="big" color={colors.lime} numberOfLines={1} adjustsFontSizeToFit style={{ lineHeight: 66 }}>
        {money(done && b.outstanding === 0 ? b.paid : Math.abs(b.outstanding))}
      </T>
      {b.totalFee > 0 && (
        <View style={{ gap: 8, marginTop: 6 }}>
          <Ruler share={b.paid / b.totalFee} />
          <T weight="medium" color={colors.white}>{w.paidOf(money(b.paid), money(b.totalFee))}</T>
        </View>
      )}
    </View>
  )
}

export default function Fees() {
  const { w, lang } = useLang()
  const account = useAccount()
  return (
    <Page tab title={w.tabFees} head={account.data && <Balance balance={account.data.balance} />} query={account}>
      <Loaded query={account}>
        {({ agreements, payments }) => (
          <>
            <List style={{ paddingTop: 16 }}>
              <T size={24} weight="bold" accessibilityRole="header">
                {w.payments}
              </T>
              {payments.length === 0 && (
                <T color={colors.soft} style={{ paddingBottom: 14 }}>
                  {w.noPayments}
                </T>
              )}
              {payments.map((p, i) => (
                <Item key={p.id} first={i === 0} icon={Check} color={colors.mint} title={day(p.paidOn, lang)} detail={[w.payWays[p.method], p.reference].filter(Boolean).join(', ')} value={money(p.amount)} />
              ))}
            </List>
            {agreements.length > 0 && (
              <Part title={w.yearlyFees}>
                <List>
                  {agreements.map((a, i) => (
                    <Item
                      key={a.id}
                      first={i === 0}
                      icon={Leaf}
                      color={colors.mint}
                      title={a.cropName}
                      detail={`${w.feeLine(w.acres(a.areaAcres, number(a.areaAcres)), money(a.feePerAcre))}\n${w.dateRange(day(a.startDate, lang), day(a.endDate, lang))}`}
                      value={money(a.totalFee)}
                    />
                  ))}
                </List>
              </Part>
            )}
          </>
        )}
      </Loaded>
    </Page>
  )
}
