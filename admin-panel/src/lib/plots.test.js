import { expect, it } from 'vitest'
import { plotNumbers } from './plots'

const plot = (cropId, plotNumber = '') => ({ cropId, plotNumber })

it('numbers the plots of each crop', () => {
  expect(plotNumbers([plot('1'), plot('2'), plot('1'), plot('1')])).toEqual([1, 1, 2, 3])
})

it('leaves typed numbers alone and works around them', () => {
  expect(plotNumbers([plot('1'), plot(1, '1'), plot('1', 4), plot('1')])).toEqual([2, 1, 4, 3])
})
