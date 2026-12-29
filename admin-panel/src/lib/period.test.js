import { expect, it } from 'vitest'
import { periodStart } from './period'

it('finds the season a day is in', () => {
  const season = (date) => Object.values(periodStart('SEASON', date)).join(' ')
  expect(season('2026-12-28')).toBe('Rabi season 2026-11-01')
  expect(season('2027-03-31')).toBe('Rabi season 2026-11-01')
  expect(season('2027-04-01')).toBe('Summer season 2027-04-01')
  expect(season('2027-10-31')).toBe('Kharif season 2027-06-01')
})

it('starts months and years on the first', () => {
  expect(periodStart('MONTH', '2026-02-14').from).toBe('2026-02-01')
  expect(periodStart('YEAR', '2026-02-14').from).toBe('2026-01-01')
  expect(periodStart('ALL', '2026-02-14').from).toBe('')
})
