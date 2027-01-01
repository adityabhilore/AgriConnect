import { plotTitle } from './advice'
import { day, hoursText, weekday } from './format'
import { words } from './words'

/** Short pieces stay on one line */
const whole = (text) => text.replaceAll(' ', '\u00a0')

/** "Thu, 7 Jan, 11 to 11:30 am" */
const plan = (m, w, lang) => [w.weekdays[weekday(m.nextVisitDate)], whole(day(m.nextVisitDate, lang)), hoursText(m.nextVisitFrom, m.nextVisitTo, lang).replace(/ (?=[ap]m)/g, '\u00a0')].filter(Boolean).join(', ')

/** A message of the server in the farmer's language. `open` is the page for a tap on it. */
export function messageText(m, lang) {
  const w = words[lang]
  if (m.kind === 'NEXT_VISIT') return { title: w.visitPlanned, lines: [plan(m, w, lang)], open: '/visits' }
  return {
    title: m.kind === 'VISIT_NEW' ? w.visitSaved : w.visitChanged,
    lines: [`${plotTitle(m, lang)}, ${whole(w.visitOn(day(m.visitDate, lang)))}`, m.nextVisitDate && `${w.nextVisit}: ${plan(m, w, lang)}`].filter(Boolean),
    open: `/visit/${m.visitId}`,
  }
}

/** Those that have not popped up on this phone yet. `last` is the id of the newest one that has. */
export const toShow = (messages, last) => messages.filter((m) => !m.read && m.id > last)

export const unreadIds = (messages, visitId) => messages.filter((m) => !m.read && (visitId === undefined || m.visitId === visitId)).map((m) => m.id)
