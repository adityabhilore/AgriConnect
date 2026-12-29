/** Seasons as farmers here name them, by the month they start in. */
const seasons = [
  { name: 'Summer season', from: 4, to: 5 },
  { name: 'Kharif season', from: 6, to: 10 },
  { name: 'Rabi season', from: 11, to: 3 },
]

/** The first day of a period and what to call it. `date` is today. */
export function periodStart(period, date) {
  const [year, month] = date.split('-').map(Number)
  const first = (y, m) => `${y}-${String(m).padStart(2, '0')}-01`
  if (period === 'MONTH') return { name: 'This month', from: first(year, month) }
  if (period === 'YEAR') return { name: `Year ${year}`, from: first(year, 1) }
  if (period === 'SEASON') {
    const season = seasons.find((s) => (s.from <= s.to ? month >= s.from && month <= s.to : month >= s.from || month <= s.to))
    return { name: season.name, from: first(month < season.from ? year - 1 : year, season.from) }
  }
  return { name: 'Since the beginning', from: '' }
}
