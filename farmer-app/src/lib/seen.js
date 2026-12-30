import { daysBetween } from './format'

const DAYS = 15 // older advice is not news any more, also on a new phone
const KEPT = 60

/** The visits the farmer has not opened yet, newest first. `seen` are the ids of those that were opened on this phone. */
export const unseen = (visits, seen, today) =>
  visits.filter((v) => !seen.includes(v.id) && daysBetween(v.visitDate, today) <= DAYS).sort((a, b) => b.visitDate.localeCompare(a.visitDate) || b.id - a.id)

/** The ids with one more, without the oldest when there are many */
export const withSeen = (seen, id) => (seen.includes(id) ? seen : [...seen, id].slice(-KEPT))
