import { describe, expect, it } from 'vitest'
import { sameName, searchProducts, nearlySame } from './match'

const products = ['Calcium Nitrate', 'Magnesium Sulphate', 'Potassium Nitrate', 'Mancozeb', 'कॅल्शियम नायट्रेट'].map(
  (name, id) => ({ id, name }),
)
const names = (search) => searchProducts(products, search).map((p) => p.name)

describe('searchProducts', () => {
  it('returns everything for an empty search', () => {
    expect(names('  ')).toHaveLength(5)
  })
  it('puts names that start with the search first', () => {
    expect(names('ma')[0]).toBe('Magnesium Sulphate')
    expect(names('nitrate').slice(0, 2)).toEqual(['Calcium Nitrate', 'Potassium Nitrate'])
  })
  it.each([
    ['calcium night rate', 'Calcium Nitrate'],
    ['magnesium sulfate', 'Magnesium Sulphate'],
    ['man cozeb', 'Mancozeb'],
    ['manco zeb.', 'Mancozeb'],
    ['कॅल्शियम', 'कॅल्शियम नायट्रेट'],
  ])('understands "%s"', (heard, expected) => {
    expect(names(heard)[0]).toBe(expected)
  })
  it('does not guess when nothing is close', () => {
    expect(names('urea')).toEqual([])
  })
})

it('sameName ignores case, spaces and punctuation', () => {
  expect(sameName('Man-cozeb ', 'mancozeb')).toBe(true)
  expect(sameName('Mancozeb', 'Mancozeb M45')).toBe(false)
})

it('notices a typing mistake in a name', () => {
  expect([['Niphad', 'Nipahd'], ['Wadgaon', 'Vadgaon'], ['Pimpalgaon', 'Pimplgon'], ['Ozar', 'Ozarr']].map(([a, b]) => nearlySame(a, b))).toEqual([true, true, true, true])
  expect([['Niphad', 'niphad '], ['Ozar', 'Sinnar'], ['Mohadi', 'Dindori'], ['Ner', 'Neri']].map(([a, b]) => nearlySame(a, b))).toEqual([false, false, false, false])
})
