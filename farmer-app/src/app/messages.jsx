import { useRouter } from 'expo-router'
import { ChevronRight } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { messageIcon } from '../components/Popup'
import { Card, Dot, Heading, Loaded, Page, Row, T } from '../components/ui'
import { day, indiaTime, today } from '../lib/format'
import { useLang } from '../lib/lang'
import { messageText, unreadIds } from '../lib/messages'
import { colors } from '../lib/theme'
import { useMessages, useRead } from '../lib/useMessages'

function Message({ message: m, isNew }) {
  const { w, lang } = useLang()
  const router = useRouter()
  const { title, lines, open } = messageText(m, lang)
  const [date, clock] = indiaTime(Date.parse(m.createdAt)).split('T')
  const [hour, minute] = clock.split(':')
  return (
    <Card leaf={isNew} onPress={() => router.push(open)} style={[{ padding: 14 }, isNew && { borderWidth: 2, borderColor: colors.lime }]}>
      <Row style={{ alignItems: 'flex-start' }}>
        <Dot icon={messageIcon(m.kind)} color={isNew ? colors.lime : colors.mint} />
        <View style={{ flex: 1 }}>
          <T size={20} weight="bold" style={{ lineHeight: 27 }}>
            {title}
          </T>
          {lines.map((line) => (
            <T key={line} size={18} style={{ lineHeight: 26 }}>
              {line}
            </T>
          ))}
          <Row style={{ flexWrap: 'wrap', columnGap: 10, rowGap: 2, marginTop: 4 }}>
            {isNew && (
              <View style={{ borderRadius: 12, borderTopRightRadius: 4, paddingHorizontal: 10, backgroundColor: colors.lime }}>
                <T size={16} weight="bold" style={{ lineHeight: 24 }}>
                  {w.newVisit}
                </T>
              </View>
            )}
            <T size={16} color={colors.soft} style={{ flexShrink: 1, lineHeight: 24 }}>
              {`${date === today() ? w.visitIn(0) : day(date, lang)}, ${w.time(Number(hour), minute)}`}
            </T>
          </Row>
        </View>
        <ChevronRight size={24} color={colors.edge} strokeWidth={2.2} style={{ marginTop: 12 }} />
      </Row>
    </Card>
  )
}

/** What the consultant did, newest first. Opening the page marks all of it as read. */
export default function Messages() {
  const { w } = useLang()
  const messages = useMessages()
  const read = useRead()
  const [news, setNews] = useState([]) // those that were new when they came on this page stay marked until it is left
  const { data } = messages
  useEffect(() => {
    const ids = unreadIds(data ?? [])
    if (!ids.length) return
    setNews((before) => [...new Set([...before, ...ids])])
    read(ids)
  }, [data, read])
  return (
    <Page back title={w.messages} query={messages}>
      <Loaded query={messages}>
        {(list) => {
          if (!list.length) {
            return (
              <Card style={{ gap: 4 }}>
                <Heading>{w.noMessages}</Heading>
                <T color={colors.soft}>{w.noMessagesWhy}</T>
              </Card>
            )
          }
          return list.map((m) => <Message key={m.id} message={m} isNew={news.includes(m.id)} />)
        }}
      </Loaded>
    </Page>
  )
}
