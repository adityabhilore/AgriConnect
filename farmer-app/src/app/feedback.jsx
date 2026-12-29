import { useQueryClient } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { Angry, Frown, Laugh, Meh, Smile } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { Tap } from '../components/motion'
import { Button, Card, Heading, Input, Item, List, Note, Page, Part, Row, T } from '../components/ui'
import { api } from '../lib/api'
import { errorText, useLang } from '../lib/lang'
import { useFeedback } from '../lib/queries'
import { colors } from '../lib/theme'

/** From bad to very good */
const faces = [Angry, Frown, Meh, Smile, Laugh]
const moods = ['#f3b3aa', '#f8cf9b', '#f6e39c', '#c8ea5a', '#8fcf7d']

export default function Feedback() {
  const { visit } = useLocalSearchParams()
  const { w } = useLang()
  const queryClient = useQueryClient()
  const past = useFeedback()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [message, setMessage] = useState(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const choose = (n) => {
    setRating(n)
    setMessage(null)
  }
  const send = async () => {
    if (!rating) return setMessage(w.chooseRating)
    setBusy(true)
    setMessage(null)
    try {
      await api.post('/me/feedback', { rating, comment, visitId: visit ? Number(visit) : null })
      queryClient.invalidateQueries({ queryKey: ['feedback'] })
      setSent(true)
    } catch (e) {
      setMessage(errorText(e, w))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page back title={visit ? w.rateVisit : w.giveFeedback}>
      {sent ? (
        <Card>
          <Note tone="good">{w.feedbackSent}</Note>
        </Card>
      ) : (
        <Card leaf style={{ gap: 20 }}>
          <View style={{ gap: 14 }}>
            <Heading>{w.howWasIt}</Heading>
            <Row style={{ justifyContent: 'space-between', gap: 0, marginHorizontal: -8 }}>
              {faces.map((Face, i) => {
                const chosen = rating === i + 1
                return (
                  <Tap key={w.ratings[i]} accessibilityRole="button" accessibilityLabel={`${i + 1}: ${w.ratings[i]}`} accessibilityState={{ selected: chosen }} onPress={() => choose(i + 1)} style={{ width: 62, height: 62, borderRadius: 31, borderWidth: 4, borderColor: chosen ? colors.vine : colors.white, backgroundColor: moods[i], alignItems: 'center', justifyContent: 'center' }}>
                    <Face size={36} color={colors.ink} strokeWidth={1.8} />
                  </Tap>
                )
              })}
            </Row>
            {rating > 0 && (
              <T size={26} weight="big" center>
                {w.ratings[rating - 1]}
              </T>
            )}
          </View>
          <Input label={w.comment} value={comment} onChangeText={setComment} multiline maxLength={1000} style={{ minHeight: 120, textAlignVertical: 'top' }} />
          <Note>{message}</Note>
          <Button onPress={send} busy={busy}>
            {w.sendFeedback}
          </Button>
        </Card>
      )}
      {past.data?.items.length > 0 && (
        <Part title={w.yourFeedback}>
          <List>
          {past.data.items.map((f, i) => (
            <Item key={f.id} first={i === 0} icon={faces[f.rating - 1]} color={moods[f.rating - 1]} title={w.ratings[f.rating - 1]} detail={f.comment} />
          ))}
          </List>
        </Part>
      )}
    </Page>
  )
}
