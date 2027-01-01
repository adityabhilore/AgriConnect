/**
 * How a grape vine grows after the fruit pruning, by days. The days for shoots, flowers, soft and ripe berries are those
 * for Thompson Seedless at Pune in the guidelines of the Indian Government's plant variety authority (PPV&FRA).
 * Cold, the variety and the plot move them, so the app calls them the usual days.
 */
const guideline = [
  { key: 'buds', from: 0 },
  { key: 'shoots', from: 15 },
  { key: 'flowers', from: 37 },
  { key: 'set', from: 43 },
  { key: 'green', from: 60 },
  { key: 'soft', from: 91 },
  { key: 'ripe', from: 121, to: 150 },
]
// The guidelines count the days after the pruning. Growers, and this app, call the pruning day itself day 1.
const stages = guideline.map(({ key, from, to }, i) => ({ key, from: from + 1, to: to ? to + 1 : guideline[i + 1].from }))

/**
 * The stages of a plot, and which one it is in (`now`), or null when they are not known: for other crops,
 * without a pruning date, after harvest, and after the April pruning, which grows canes and not fruit.
 */
export function season(kind, cycleStart, day) {
  if (kind !== 'grape' && kind !== 'darkgrape') return null
  if (!cycleStart || day < 0) return null
  const month = Number(cycleStart.slice(5, 7))
  if (month < 8) return null
  const now = stages.findIndex((s) => day <= s.to)
  return now < 0 ? null : { stages, now }
}
