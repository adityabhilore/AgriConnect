import { daysBetween, today } from '../lib/format'

const MAX_BEADS = 24

/**
 * One bead per day of the visit cycle, like berries on a bunch: days since the last visit
 * are filled, days still to go are empty, and every late day adds a red one.
 */
export default function DayBeads({ last, next }) {
  if (!last || !next) return null
  const cycle = daysBetween(last, next)
  const passed = Math.max(0, daysBetween(last, today()))
  const total = Math.max(cycle, passed)
  if (cycle < 1) return null
  // Long cycles are scaled down so the row always fits
  const scale = Math.min(1, MAX_BEADS / total)
  const beads = Array.from({ length: Math.round(total * scale) }, (_, i) => {
    const dayNumber = (i + 1) / scale
    if (dayNumber > cycle + 0.5) return 'bg-pomegranate'
    if (dayNumber <= passed) return 'bg-leaf'
    return 'border border-[#8d9489]'
  })
  return (
    <span aria-hidden className="flex flex-wrap gap-1">
      {beads.map((style, i) => (
        <span key={i} className={`size-2 rounded-full ${style}`} />
      ))}
    </span>
  )
}
