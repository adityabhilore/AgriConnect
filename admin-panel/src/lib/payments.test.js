import { expect, it } from 'vitest'
import { byCrop, NO_CROP, totals } from './payments'

const account = (crops, totalFee, paid) => ({ crops, balance: { totalFee, paid, outstanding: totalFee - paid } })
const list = [account(['Grapes', 'Onion'], 15000, 5000), account(['Grapes'], 10000, 12000), account([], 2000, 0), account(['Onion'], 5000, 5000), account(['Grapes'], 0, 0)]

it('counts the farmers of each crop', () => {
  expect(byCrop(list)).toEqual([
    { name: 'Grapes', farmers: 3 },
    { name: 'Onion', farmers: 2 },
    { name: NO_CROP, farmers: 1 },
  ])
})

it('adds up fees, and does not set an advance against the dues of others', () => {
  expect(totals(list)).toEqual({ totalFee: 32000, paid: 22000, left: 12000, owing: 2, share: 68 })
  expect(totals([])).toEqual({ totalFee: 0, paid: 0, left: 0, owing: 0, share: 0 })
})
