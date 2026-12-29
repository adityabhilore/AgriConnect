import { useRouter } from 'expo-router'
import { ShoppingBasket } from 'lucide-react-native'
import { useLang } from '../lib/lang'
import { colors } from '../lib/theme'
import { useShopping } from '../lib/useShopping'
import { Item } from './ui'

/**
 * The way to the shopping list, with how much is still to buy for the next 15 days.
 * Hidden for now: no screen shows it until it is decided whether farmers need the list. To bring it back, put it in a List on Home.
 */
export default function ShoppingItem({ color = colors.mint, ...props }) {
  const { w } = useLang()
  const router = useRouter()
  const { buy, have } = useShopping(15)
  const detail = buy && (buy.length ? w.toBuyIn(buy.length, 15) : have.length ? w.allBought : w.nothingToBuy)
  return <Item icon={ShoppingBasket} color={color} title={w.shoppingList} detail={detail} onPress={() => router.push('/shopping')} {...props} />
}
