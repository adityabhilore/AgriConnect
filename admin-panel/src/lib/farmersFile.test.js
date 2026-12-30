import { readSheet } from 'read-excel-file/node'
import { expect, it } from 'vitest'
import { makeExcel } from './excel'
import { columns, farmerBody, newPassword, passwordSheets, readDate, readFarmers, readNumber, templateSheets } from './farmersFile'
import { addDays, today } from './format'

const known = {
  villages: [{ id: 1, name: 'Niphad', taluka: 'Niphad', district: 'Nashik' }, { id: 2, name: 'Wadgaon', taluka: 'Sinnar', district: '' }, { id: 3, name: 'Wadgaon', taluka: 'Dindori', district: '' }],
  crops: [{ id: 7, name: 'Grapes', feePerAcre: 10000, active: true, varieties: ['Sonaka'] }, { id: 8, name: 'Onion', feePerAcre: 8000, active: false, varieties: [] }],
}
const settings = { visitDays: 15, firstVisit: '2027-01-10' }
const heads = ['Name', 'Mobile No.', 'Village', 'Taluka', 'Crop', 'Area (acres)', 'Fee per acre', 'Plot name', 'Paid']
const read = (rows, more = {}, titles = heads) => readFarmers([titles, ...rows], { ...known, ...more }, settings)
const problems = (result) => result.farmers.flatMap((f) => f.problems.map((p) => `${p.row}: ${p.text}`))

it('reads a farmer with two plots, the second row without a name', () => {
  const { farmers, newVillages } = read([
    ['Ramesh Patil', 9876543210, 'niphad', null, 'grapes', 2, null, 'Near the well', '₹5,000'],
    [null, null, null, null, 'Grapes', '1.5 acres', 9000, null, null],
    [],
    ['Suresh', '+91 98765 43211', 'Niphad', null, null, null, null, null, null],
  ])
  expect(problems({ farmers })).toEqual([])
  expect(newVillages).toEqual([])
  expect(farmers).toHaveLength(2)
  const [ramesh, suresh] = farmers
  expect(ramesh).toMatchObject({ mobile: '9876543210', fee: 33500, paid: 5000, visitDays: 15, firstVisit: '2027-01-10', village: { id: 1 } })
  expect(suresh).toMatchObject({ row: 5, mobile: '9876543211', plots: [], fee: 0 })
  const body = farmerBody({ ...ramesh, password: '123456' }, 1)
  expect(body.plots).toEqual([
    { cropId: 7, variety: null, name: 'Near the well', areaAcres: 2, feePerAcre: 10000, cycleStart: null, startDate: null },
    { cropId: 7, variety: null, name: null, areaAcres: 1.5, feePerAcre: 9000, cycleStart: null, startDate: null },
  ])
  expect(body.firstPayment).toMatchObject({ amount: 5000, method: 'OTHER', paidOn: today() })
})

it('puts rows with the same number together', () => {
  const { farmers } = read([['Ramesh', '9876543210', 'Niphad', '', 'Grapes', 2], ['Suresh', '9876543211', 'Niphad'], ['ramesh ', '9876543210', 'Niphad', '', 'Grapes', 3]])
  expect(farmers.map((f) => f.plots.length)).toEqual([2, 0])
})

it('tells every mistake with its row', () => {
  expect(
    problems(
      read([
        ['', '9876543210', 'Niphad'],
        ['Anil', '12345', 'Niphad'],
        ['Sunil', '9876543212', ''],
        ['Vijay', '9876543213', 'Niphad', '', 'Mango', 2],
        ['Ajay', '9876543214', 'Niphad', '', 'Grapes', 'two'],
        ['Sanjay', '9876543214', 'Niphad'],
        ['Kiran', '9876543215', 'Niphad', '', 'Grapes', 1, '', '', 20000],
        ['Mohan', '9876543216', 'Niphad', '', 'Grapes', 1],
        ['', '', '', '', 'Grapes', 1],
        ['Rohan', '9876543217', 'Wadgaon'],
        ['Sohan', '9876543218', 'Niphad', '', 'Onion', 1],
      ]),
    ),
  ).toEqual([
    '2: The name is missing.',
    '3: The mobile number 12345 is not right. It has 10 digits and starts with 6, 7, 8 or 9.',
    '4: The village is missing.',
    '5: The crop Mango is not in your list yet.',
    '6: Acres "two" was not understood. Write a number like 2 or 1.5.',
    '7: Sanjay has the same mobile number as Ajay in row 6.',
    '8: Paid so far (20000) is more than the yearly fee (10000).',
    '10: This plot is the same as in row 9. Delete one, or give each its own plot name.',
    '11: There is more than one village Wadgaon. Write its taluka and district.',
    '12: The crop Onion is not in use. Change that in Crops and fees.',
  ])
})

it('finds new villages once, and warns about a name that is almost known', () => {
  const { newVillages, farmers } = read([['A', '9876543210', 'Ozar', ''], ['B', '9876543211', 'ozar', 'Niphad'], ['C', '9876543212', 'Nipahd', ''], ['D', '9876543213', 'Wadgaon', 'Sinnar'], ['E', '12', 'Nowhere']])
  expect(newVillages).toMatchObject([{ name: 'Ozar', taluka: 'Niphad' }, { name: 'Nipahd', like: 'Niphad' }])
  expect(farmers[0].village).toBe(farmers[1].village)
  expect(farmers[3].village.id).toBe(2)
})

it('leaves out who is registered, and names unknown columns and crops', () => {
  const result = read([['A', '9876543210', 'Niphad', 5], ['B', '9876543211', 'Niphad', 6, 'Mango', 1], ['C', '9876543212', 'Niphad', 7, 'mango', 2]], { registered: ['9876543210'] }, ['Name', 'Mobile', 'Village', 'Cows', 'Crop', 'Acre'])
  expect(result.farmers[0]).toMatchObject({ registered: true, problems: [] })
  expect(result.unknown).toEqual(['Cows'])
  expect(result.newCrops).toEqual(['Mango'])
})

it('explains a file that is not a list of farmers', () => {
  expect(readFarmers([['Date', 'Amount'], [1, 2]], known, settings).error).toMatch('were not found')
  expect(readFarmers([['Name', 'Mobile']], known, settings).error).toMatch('no farmers')
  expect(readFarmers([], known, settings).error).toMatch('were not found')
})

it('reads dates with the day first', () => {
  expect(['5/10/2026', '05-10-26', '2026-10-05', '5 Oct 2026', '५/१०/२०२६', new Date('2026-10-05T00:00:00Z'), 46300].map(readDate)).toEqual(Array(7).fill('2026-10-05'))
  expect(['31/2/2026', '10/15/2026', 'soon'].map(readDate)).toEqual([undefined, undefined, undefined])
  expect(readDate('')).toBe(null)
})

it('reads numbers as people write them', () => {
  expect([2, '2.5 acre', '₹10,000', 'Rs. 500/-', '१२', ''].map(readNumber)).toEqual([2, 2.5, 10000, 500, 12, null])
  expect(['two', '-5', '1.2.3'].map(readNumber)).toEqual([undefined, undefined, undefined])
})

it('makes a sheet that can be read back, with the example understood', async () => {
  const sheets = templateSheets(known.villages, known.crops)
  expect(await readSheet(Buffer.from(makeExcel(sheets)))).toEqual([columns.map((c) => c.title)])
  const rows = await readSheet(Buffer.from(makeExcel([sheets[1]])))
  const { farmers } = readFarmers(rows, known, settings)
  expect(problems({ farmers })).toEqual([])
  expect(farmers.map((f) => [f.fullName, f.plots.length, f.paid])).toEqual([['Ramesh Patil', 2, 5000], ['Suresh Jadhav', 1, 0]])
})

it('keeps the first zero of a password and letters like & in names', async () => {
  const rows = await readSheet(Buffer.from(makeExcel(passwordSheets([{ fullName: 'A & B <विजय>', villageName: 'Niphad', mobile: '9876543210', password: '012345' }]))))
  expect(rows[1]).toEqual(['A & B <विजय>', 'Niphad', '9876543210', '012345'])
  expect(newPassword()).toMatch(/^[1-9]\d{5}$/)
})

it('does not take a pruning date of long ago', () => {
  const titles = ['Name', 'Mobile', 'Village', 'Crop', 'Acres', 'Pruning date']
  const text = (date) => problems(read([['A', '9876543210', 'Niphad', 'Grapes', 1, date]], {}, titles))
  expect(text(addDays(today(), -100))).toEqual([])
  expect(text('1/1/2006')).toEqual(['2: Pruning or planting date 1/1/2006 is too far from today.'])
})
