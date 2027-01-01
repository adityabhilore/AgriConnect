import { useFocusEffect, useRouter } from 'expo-router'
import { MapPin, X } from 'lucide-react-native'
import { useCallback, useMemo, useState } from 'react'
import { BackHandler, Pressable, View } from 'react-native'
import { firm } from '../../../components/doctor/Fields'
import { Button, Card, Input, Item, List, Loaded, Page, Row, T } from '../../../components/ui'
import { useFarmers } from '../../../lib/doctorQueries'
import { day, number } from '../../../lib/format'
import { useLang } from '../../../lib/lang'
import { colors } from '../../../lib/theme'
import { findFarmers } from '../../../lib/visitForm'

const FEW = 30
const count = (n) => `${number(n)} ${n === 1 ? 'farmer' : 'farmers'}`

/** The villages that have farmers, by name */
const villagesOf = (farmers) => {
  const all = new Map()
  for (const f of farmers) all.set(f.villageId, { id: f.villageId, name: f.villageName, farmers: (all.get(f.villageId)?.farmers ?? 0) + 1 })
  return [...all.values()].sort((a, b) => a.name.localeCompare(b.name))
}

function Farmers({ farmers, oneVillage }) {
  const { w } = useLang()
  const router = useRouter()
  const [shown, setShown] = useState(FEW)
  if (!farmers.length) {
    return (
      <Card>
        <T color={colors.soft}>No farmer found. New farmers are added in the web panel.</T>
      </Card>
    )
  }
  return (
    <>
      <List>
        {farmers.slice(0, shown).map((f, i) => (
          <Item key={f.id} first={i === 0} title={f.fullName} detail={[!oneVillage && f.villageName, f.crops.join(', '), f.nextVisitDate && `${w.nextVisit.toLowerCase()} ${firm(day(f.nextVisitDate))}`].filter(Boolean).join(', ')} onPress={() => router.push(`/doctor/farmer/${f.id}`)} />
        ))}
      </List>
      {farmers.length > shown && (
        <Button quiet onPress={() => setShown(shown + FEW)}>
          {`Show more of ${number(farmers.length)}`}
        </Button>
      )}
    </>
  )
}

/** First the village, then the farmer. A name or a number finds a farmer at once. */
export default function FarmersTab() {
  const query = useFarmers()
  const [village, setVillage] = useState(null)
  const [text, setText] = useState('')
  const villages = useMemo(() => villagesOf(query.data ?? []), [query.data])
  const chosen = villages.find((v) => v.id === village)
  const search = text.trim()
  const found = useMemo(() => findFarmers(query.data ?? [], search, village), [query.data, search, village])
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        if (village === null) return false
        setVillage(null)
        return true
      })
      return () => back.remove()
    }, [village]),
  )
  return (
    <Page tab typing title="Farmers" detail={query.data && (chosen ? `${chosen.name}: ${count(chosen.farmers)}` : `${count(query.data.length)} in ${number(villages.length)} ${villages.length === 1 ? 'village' : 'villages'}`)} query={query}>
      <Card leaf style={{ gap: 14 }}>
        <Input label="Name or mobile number" value={text} onChangeText={setText} autoCorrect={false} />
        {chosen && (
          <Row style={{ gap: 10, borderRadius: 15, borderTopRightRadius: 4, backgroundColor: colors.mint, paddingLeft: 14 }}>
            <MapPin size={22} color={colors.vine} strokeWidth={2.2} />
            <T weight="bold" color={colors.vine} style={{ flex: 1 }}>
              {chosen.name}
            </T>
            <Pressable accessibilityRole="button" accessibilityLabel="All villages" onPress={() => setVillage(null)} style={{ width: 54, height: 52, alignItems: 'center', justifyContent: 'center' }}>
              <X size={23} color={colors.vine} strokeWidth={2.5} />
            </Pressable>
          </Row>
        )}
      </Card>
      <Loaded query={query}>
        {() =>
          chosen || search ? (
            <Farmers key={`${village} ${search}`} farmers={found} oneVillage={village !== null} />
          ) : villages.length ? (
            <View style={{ gap: 12 }}>
              <T size={24} weight="bold" accessibilityRole="header" style={{ marginLeft: 4 }}>
                Choose the village
              </T>
              <List>
                {villages.map((v, i) => (
                  <Item key={v.id} first={i === 0} icon={MapPin} title={v.name} detail={count(v.farmers)} onPress={() => setVillage(v.id)} />
                ))}
              </List>
            </View>
          ) : (
            <Farmers farmers={[]} />
          )
        }
      </Loaded>
    </Page>
  )
}
