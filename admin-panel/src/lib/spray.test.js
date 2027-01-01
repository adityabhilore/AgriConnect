import { expect, it } from 'vitest'
import { amount, dateOfDay, dayNumber, startFrom, startLabel, stillPlanned, titleOf, totalFor } from './spray'

it('counts the pruning day as day 1, as growers do', () => {
  expect(dayNumber('2026-09-01', '2026-09-01')).toBe(1)
  expect(dayNumber('2026-09-01', '2026-09-02')).toBe(2)
  expect(dayNumber('2026-12-01', '2027-01-01')).toBe(32)
  expect(dayNumber('2026-09-01', '2026-08-31')).toBeNull()
  expect(dayNumber(null, '2026-09-26')).toBeNull()
  expect(dateOfDay('2026-12-01', '32')).toBe('2027-01-01')
  expect(startFrom('2027-01-01', '32')).toBe('2026-12-01')
})

it('numbers sprays and drip fertilizer apart', () => {
  const sprays = ['SPRAY', 'DRIP', '', 'DRIP'].map((applicationMethod) => ({ applicationMethod }))
  expect(sprays.map((_, i) => titleOf(sprays, i))).toEqual(['Spray 1', 'Drip fertilizer 1', 'Spray 2', 'Drip fertilizer 2'])
})

it('works out the amount for all the water', () => {
  expect(totalFor(500, 600)).toBe(1500)
  expect(totalFor(0.1, 700)).toBe(0.35)
  expect(totalFor(2, 100, 100)).toBe(2)
  expect(totalFor(5, null)).toBe(5)
  expect(totalFor(40, 600, 200, 'PPM')).toBe(40)
  expect(amount(1500, 'PPM')).toBe('1,500 ppm')
  expect(amount(1500, 'GRAM')).toBe('1.5 kg')
  expect(amount(999, 'ML')).toBe('999 ml')
  expect(amount(2, 'KG')).toBe('2 kg')
})

it('asks grape growers for the pruning date', () => {
  expect(startLabel('Grapes')).toContain('Pruning')
  expect(startLabel('Onion')).toBe('Planting date')
})

it('finds sprays that are still to come for the same plot', () => {
  const spray = { id: 1, visitId: 1, plotId: 7, date: '2026-12-30', doneOn: null, stoppedByVisitId: null }
  const list = [
    spray,
    { ...spray, id: 2, plotId: 8 },
    { ...spray, id: 3, date: '2026-12-01' },
    { ...spray, id: 4, doneOn: '2026-12-30' },
    { ...spray, id: 5, stoppedByVisitId: 3 },
    { ...spray, id: 6, stoppedByVisitId: 2 },
    { ...spray, id: 7, visitId: 2 },
  ]
  expect(stillPlanned(list, { plotId: 7, visitId: 2, from: '2026-12-28' }).map((s) => s.id)).toEqual([1, 6])
})
