import { Angry, CalendarDays, Frown, Laugh, Meh, Smile } from 'lucide-react-native'
import { View } from 'react-native'
import { day, daysBetween, hoursText, today, weekday } from '../lib/format'
import { useLang } from '../lib/lang'
import { colors } from '../lib/theme'
import { Card, Row, T } from './ui'

/** The five ratings a farmer can give, from bad to very good */
export const faces = [Angry, Frown, Meh, Smile, Laugh]
export const moods = ['#f3b3aa', '#f8cf9b', '#f6e39c', '#c8ea5a', '#8fcf7d']

/** "Thu, 7 Jan", "11 to 11:30 am" when the consultant gave a time, and "In 9 days" */
export function nextVisitText({ nextVisitDate: date, nextVisitFrom, nextVisitTo }, w, lang) {
  const days = daysBetween(today(), date)
  return { late: days < 0, when: days < 0 ? w.visitLate(-days) : w.visitIn(days), time: hoursText(nextVisitFrom, nextVisitTo, lang), date: `${w.weekdays[weekday(date)]}, ${day(date, lang)}` }
}

/** The day the consultant comes next, as the first thing on the list of visits */
export function NextVisit({ farmer }) {
  const { w, lang } = useLang()
  const next = nextVisitText(farmer, w, lang)
  return (
    <Card leaf>
      <Row style={{ gap: 16 }}>
        <View style={{ width: 56, height: 56, borderRadius: 18, borderTopRightRadius: 4, backgroundColor: next.late ? colors.sun : colors.lime, alignItems: 'center', justifyContent: 'center' }}>
          <CalendarDays size={29} color={colors.ink} strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <T size={17} color={colors.soft} style={{ lineHeight: 23 }}>
            {w.nextVisit}
          </T>
          <T size={25} weight="big" style={{ lineHeight: 32 }}>
            {next.date}
          </T>
          {next.time !== '' && (
            <T size={21} weight="bold" style={{ lineHeight: 29 }}>
              {next.time}
            </T>
          )}
          <T size={18} weight="medium" color={next.late ? colors.red : colors.leaf} style={{ lineHeight: 25 }}>
            {next.when}
          </T>
        </View>
      </Row>
    </Card>
  )
}

const steps = ['CRITICAL', 'POOR', 'AVERAGE', 'GOOD', 'EXCELLENT']
const fills = [colors.red, '#d9622b', colors.sun, '#5aa845', colors.leaf]

/** The condition of the farm as five steps from critical to excellent, with its name */
export function ConditionScale({ value }) {
  const { w } = useLang()
  const at = steps.indexOf(value)
  return (
    <View accessible accessibilityLabel={`${w.cropCondition}: ${w.conditions[value]}`} style={{ gap: 10 }}>
      <View>
        <T size={17} color={colors.soft} style={{ lineHeight: 23 }}>
          {w.cropCondition}
        </T>
        <T size={28} weight="big" style={{ lineHeight: 36 }}>
          {w.conditions[value]}
        </T>
      </View>
      <Row style={{ gap: 5 }} aria-hidden>
        {steps.map((step, i) => (
          <View key={step} style={{ flex: 1, height: 14, borderRadius: 7, borderTopRightRadius: 3, backgroundColor: i <= at ? fills[at] : colors.line }} />
        ))}
      </Row>
    </View>
  )
}
