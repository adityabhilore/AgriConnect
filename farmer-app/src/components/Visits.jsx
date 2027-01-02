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
    <Card>
      <Row style={{ gap: 16 }}>
        <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: next.late ? colors.sun : colors.lime, alignItems: 'center', justifyContent: 'center' }}>
          <CalendarDays size={26} color={colors.ink} strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <T color={colors.soft}>
            {w.nextVisit}
          </T>
          <T size="title" weight="big">
            {next.date}
          </T>
          {next.time !== '' && (
            <T size="lead" weight="bold">
              {next.time}
            </T>
          )}
          <T size="lead" weight="medium" color={next.late ? colors.red : colors.leaf}>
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
        <T color={colors.soft}>
          {w.cropCondition}
        </T>
        <T size="page" weight="big">
          {w.conditions[value]}
        </T>
      </View>
      <Row style={{ gap: 5 }} aria-hidden>
        {steps.map((step, i) => (
          <View key={step} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: i <= at ? fills[at] : colors.line }} />
        ))}
      </Row>
    </View>
  )
}
