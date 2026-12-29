import { plotTitle } from './advice'
import { addDays } from './format'
import { groupsOf, isDrip } from './sprays'
import { words } from './words'

/** India time. The evening before there is still time to buy and prepare, the morning is before the best hours to spray. */
const EVENING = '19:00'
const MORNING = '06:00'
const MOST = 40 // phones keep only a limited number

const at = (date, clock) => Date.parse(`${date}T${clock}:00+05:30`)

/**
 * What the phone has to show and when, soonest first: for every day with something to give one reminder the evening before
 * and one in the morning, for all plots together. `open` is the page for a tap on it.
 */
export function remindersFor(sprays, now, lang) {
  const w = words[lang]
  const open = sprays.filter((s) => !s.doneOn)
  return [...new Set(open.map((s) => s.date))]
    .flatMap((date) => {
      const jobs = groupsOf(open.filter((s) => s.date === date)).sort((a, b) => isDrip(a[0]) - isDrip(b[0]))
      const kinds = [...new Set(jobs.map(([s]) => (isDrip(s) ? w.drip : w.spray)))]
      const lines = jobs.map((job) => {
        const products = job.reduce((sum, s) => sum + s.products.length, 0)
        return [plotTitle(job[0], lang), kinds.length > 1 && (isDrip(job[0]) ? w.drip : w.spray), products > 0 && w.products(products)].filter(Boolean).join(', ')
      })
      const reminder = (day, clock, days) => ({
        at: at(day, clock),
        title: `${w.visitIn(days)}: ${kinds.join(', ')}`,
        body: lines.join('\n'),
        open: jobs.length === 1 ? `/spray/${jobs[0][0].id}?plot=${jobs[0][0].plotId ?? ''}` : '/advice',
      })
      return [reminder(addDays(date, -1), EVENING, 1), reminder(date, MORNING, 0)]
    })
    .filter((r) => r.at > now)
    .sort((a, b) => a.at - b.at)
    .slice(0, MOST)
}
