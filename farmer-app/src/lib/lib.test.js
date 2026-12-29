import { describe, expect, it } from 'vitest'
import { pickVoice, spraysToShare, spraysToSpeak } from './advice'
import { cropKind } from './crops'
import { addDays, cleanMobile, day, daysBetween, firstName, money, number, partOfDay, today, weekday } from './format'
import { amount, dueToday, forPlot, nowAndNext, sprayDay, typeName } from './sprays'
import { fills, share, usualTank } from './mix'
import { season } from './season'
import { colors, contrast, pales, textOn, tones } from './theme'
import { bestTime, drying, mainReason, rate, sprayHours } from './weather'
import { words } from './words'

const shape = (value) => {
  if (Array.isArray(value)) return `list of ${value.length}`
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
  return typeof value
}

describe('words', () => {
  it.each(['mr', 'hi'])('%s has every text that English has', (lang) => {
    expect(shape(words[lang])).toEqual(shape(words.en))
  })
  it.each(['mr', 'hi'])('%s has no text left in English', (lang) => {
    const texts = (v) => (typeof v === 'string' ? [v] : typeof v === 'function' ? [v('1', '1')] : Object.values(v).flatMap(texts))
    expect(texts(words[lang]).filter((t) => !/[\u0900-\u097f]/.test(t) && t !== 'UPI')).toEqual([])
  })
})

describe('format', () => {
  it('uses the date in India', () => {
    const now = Date.parse('2026-12-28T20:00:00Z')
    expect(today(now)).toBe('2026-12-29')
  })
  it('writes rupees the Indian way', () => {
    expect([0, 700, 7000, 28000, 164000, 1234567, 12345678].map(money)).toEqual(
      ['₹0', '₹700', '₹7,000', '₹28,000', '₹1,64,000', '₹12,34,567', '₹1,23,45,678'])
    expect(money(7000.5)).toBe('₹7,000.50')
  })
  it('drops needless zeros', () => {
    expect([2, 1.5, 0.025, 1200].map((n) => number(n))).toEqual(['2', '1.5', '0.025', '1,200'])
  })
  it('names months in each language', () => {
    expect(day('2020-01-07', 'en')).toBe('7 Jan 2020')
    expect(day('2020-01-07', 'mr')).toBe('7 जाने 2020')
  })
  it('greets by the first name', () => {
    expect(['Aditya Shete', 'aditya', 'Shri. Ramesh Patil', 'श्री रमेश पाटील', 'R. K. Patil', ' Shrikant  Jadhav '].map(firstName)).toEqual(['Aditya', 'aditya', 'Ramesh', 'रमेश', 'R. K. Patil', 'Shrikant'])
  })
  it('knows the part of the day in India', () => {
    expect(['04:00', '11:59', '12:00', '16:59', '17:00', '23:30', '03:59'].map((t) => partOfDay(Date.parse(`2026-12-29T${t}:00+05:30`)))).toEqual([0, 0, 1, 1, 2, 2, 2])
  })
  it('cleans mobile numbers', () => expect(cleanMobile('+91 98765 43210')).toBe('9876543210'))
})

const spray = {
  id: 1, plotId: 7, date: '2020-01-07', day: 25, waterLitres: 600, doseLitres: 200, applicationMethod: 'SPRAY', instructions: 'Morning only.',
  products: [
    { id: 11, productName: 'Calcium Nitrate', dose: 500, unit: 'GRAM', total: 1500 },
    { id: 12, productName: 'Mancozeb', dose: 100, unit: 'ML', total: 300 },
  ],
}

describe('sprays', () => {
  it('says big amounts in kilograms and litres', () => {
    expect(amount(1500, 'GRAM', words.en.units)).toBe('1.5 kg')
    expect(amount(300, 'ML', words.mr.units)).toBe('300 मिली')
    expect(amount(1500, 'KG', words.en.units)).toBe('1,500 kg')
  })
  it('shows a category the consultant typed as it is', () => {
    expect(typeName('FUNGICIDE', words.mr)).toBe('बुरशीनाशक')
    expect(typeName('Plant booster', words.mr)).toBe('Plant booster')
  })
  it('names the day', () => {
    expect(sprayDay(spray, 'en')).toBe('Day 25, 7 Jan 2020')
    expect(sprayDay({ ...spray, day: null }, 'en')).toBe('7 Jan 2020')
  })
  it('shows all of today, else only the next day', () => {
    const on = (id, date, plotId = 7) => ({ id, date, plotId })
    const list = [on(1, '2020-01-05'), on(2, '2020-01-07'), on(3, '2020-01-07', null), on(4, '2020-01-09'), on(5, '2020-01-09', 8)]
    const ids = ({ now, next }) => [now.map((s) => s.id), next.map((s) => s.id)]
    expect(ids(nowAndNext(forPlot(list, 7), '2020-01-07'))).toEqual([[2, 3], []])
    expect(ids(nowAndNext(forPlot(list, 7), '2020-01-08'))).toEqual([[], [4]])
    expect(ids(nowAndNext(forPlot(list, 7), '2020-01-10'))).toEqual([[], []])
  })
})

describe('today', () => {
  it('is due until it is marked as given', () => {
    const on = (date, doneOn = null) => [{ plotId: 7, date, doneOn }]
    expect([on('2020-01-07'), on('2020-01-07', '2020-01-07'), on('2020-01-08')].map((list) => dueToday(list, 7, '2020-01-07'))).toEqual([true, false, false])
    expect(dueToday(on('2020-01-07'), 8, '2020-01-07')).toBe(false)
  })
})

describe('advice', () => {
  it('reads the amount for all the water', () => {
    const said = (lang) => spraysToSpeak([spray], 'Grapes 1, Sonaka', lang).map((p) => p.text).join(' ')
    expect(said('en')).toBe(
      'Grapes 1, Sonaka. Day 25, 7 Jan 2020. Use 600 litres of water. Spray. Calcium Nitrate, 1.5 kilogram. ' +
      'Mancozeb, 300 millilitre. Morning only.')
    expect(said('mr')).toContain('600 लिटर पाणी वापरा. फवारणी करा')
  })
  it('knows which product each passage is about', () => {
    expect(spraysToSpeak([spray], 'x', 'en').map((p) => p.item)).toEqual([null, null, 11, 12, null])
  })
  it('shares a numbered list', () => {
    expect(spraysToShare([spray], 'Grapes 1', 'en')).toBe(
      'Grapes 1\nDay 25, 7 Jan 2020, 600 litres of water\n1. Calcium Nitrate: 1.5 kg\n2. Mancozeb: 300 ml\nMorning only.')
  })
  it('uses a Hindi voice when there is no Marathi one', () => {
    const voices = [{ language: 'en-US' }, { language: 'hi_IN' }]
    expect(pickVoice(voices, 'mr')).toBe(voices[1])
    expect(pickVoice(voices, 'en')).toBe(voices[0])
    expect(pickVoice([{ language: 'en-US' }], 'mr')).toBeNull()
  })
})

describe('crops', () => {
  it('recognises crops in all languages', () => {
    expect(['Grapes', 'द्राक्षे', 'अंगूर', 'कांदा', 'डाळिंब', 'Sugarcane', 'हिरवी मिरची', 'केळी', 'गेहूं', 'हरा आम'].map((name) => cropKind(name))).toEqual(
      ['grape', 'grape', 'grape', 'onion', 'pomegranate', 'cane', 'chilli', 'banana', 'grain', 'mango'])
  })
  it('shows a field, not another crop, when there is no photo', () => {
    expect([null, 'Spinach', 'Garlic', 'Soybean', 'आमला'].map((name) => cropKind(name))).toEqual(Array(5).fill('field'))
  })
  it('knows the black grapes', () => {
    expect([['Grapes', 'Sharad'], ['द्राक्षे', 'जंबो'], ['Grapes', 'Sonaka'], ['Onion', 'Black']].map((c) => cropKind(...c))).toEqual(['darkgrape', 'darkgrape', 'grape', 'onion'])
  })
})

describe('colours', () => {
  it('keeps text readable in sunlight', () => {
    const c = colors
    const pairs = [
      ...[c.white, c.page, c.mint].flatMap((back) => [c.ink, c.soft, c.vine, ...Object.values(tones)].map((text) => [text, back])),
      ...[c.lime, c.sun, c.sunPale, c.redPale].map((back) => [c.ink, back]),
      ...[c.vine, c.leaf, c.ink].map((back) => [c.white, back]),
      ...Object.keys(tones).map((tone) => [tones[tone], pales[tone]]),
      [c.lime, c.vine],
    ]
    expect(contrast(c.edge, c.white)).toBeGreaterThan(3)
    for (const [a, b] of pairs) expect(contrast(a, b), `${a} on ${b}`).toBeGreaterThan(4.5)
    expect([c.vine, c.sun, c.lime].map(textOn)).toEqual([c.white, c.ink, c.ink])
  })
  it('moves days across months', () => {
    expect([addDays('2026-12-31', 1), addDays('2027-03-01', -1), weekday('2026-12-29')]).toEqual(['2027-01-01', '2027-02-28', 2])
  })
  it('counts days across months', () => expect(daysBetween('2026-12-28', '2027-01-06')).toBe(9))
})

describe('mixing', () => {
  it('fills tank by tank, the last one with what is left', () => {
    expect(fills(600, 200)).toEqual([200, 200, 200])
    expect(fills(500, 200)).toEqual([200, 200, 100])
    expect(fills(150, 200)).toEqual([150])
    expect(fills(600, 15)).toHaveLength(40)
  })
  it('shares each product so that all tanks together hold the whole amount', () => {
    const [nitrate, mancozeb] = spray.products
    expect(share(nitrate, spray, 200)).toBe(500)
    expect(share(nitrate, spray, 15)).toBe(37.5)
    expect(fills(600, 400).map((l) => share(mancozeb, spray, l))).toEqual([200, 100])
    for (const size of [15, 20, 200, 400, 500, 1000]) {
      expect(fills(600, size).reduce((sum, l) => sum + share(nitrate, spray, l), 0)).toBeCloseTo(nitrate.total, 5)
    }
  })
  it('keeps small amounts of kilograms', () => expect(share({ total: 1, unit: 'KG' }, { waterLitres: 600 }, 15)).toBe(0.025))
  it('starts with a drum, or the largest tank that gets full', () => expect([100, 200, 450, 600, 5000].map(usualTank)).toEqual([200, 200, 400, 600, 1000]))
})

describe('season', () => {
  const stage = (day, kind = 'grape', cut = '2026-10-10') => {
    const s = season(kind, cut, day)
    return s && s.stages[s.now].key
  }
  it('follows the vine after the fruit pruning', () => {
    expect([0, 14, 15, 36, 37, 42, 43, 60, 90, 91, 120, 121, 150].map((d) => stage(d))).toEqual(
      ['buds', 'buds', 'shoots', 'shoots', 'flowers', 'flowers', 'set', 'green', 'green', 'soft', 'soft', 'ripe', 'ripe'])
  })
  it('says nothing when it does not know', () => {
    expect([stage(151), stage(20, 'onion'), stage(20, 'grape', '2026-04-10'), stage(-1), stage(20, 'grape', null)]).toEqual(Array(5).fill(null))
  })
  it('has no gap and no overlap', () => {
    const { stages } = season('grape', '2026-10-10', 1)
    stages.slice(1).forEach((s, i) => expect(s.from).toBe(stages[i].to + 1))
  })
})

describe('weather', () => {
  const fine = { temperature: 22, humidity: 65, wind: 5, rain: 0, rainChance: 0 }
  const at = (h, more) => ({ time: `2026-12-29T${String(h).padStart(2, '0')}:00`, ...fine, ...more })
  it('knows how fast drops dry', () => {
    expect(drying({ temperature: 20, humidity: 50 })).toBeCloseTo(6.3, 0) // Stull's own example: 13.7 degrees
    expect(drying({ temperature: 30, humidity: 99 })).toBeLessThan(0.6)
  })
  it('rates an hour', () => {
    const of = (more, later) => Object.values(rate({ ...fine, ...more }, later)).join(' ')
    expect([of(), of({ wind: 16 }), of({ wind: 13 }), of({ rainChance: 60 }), of({ rain: 0.5 }), of({ rainChance: 40 }), of({ temperature: 38, humidity: 25 }), of({ humidity: 96 })]).toEqual(
      ['good', 'bad wind', 'care wind', 'bad rain', 'bad rain', 'care rain', 'bad dry', 'care wet'])
  })
  it('warns when rain comes within three hours', () => {
    expect(rate(fine, [fine, fine, { ...fine, rainChance: 80 }]).level).toBe('bad')
    expect(rate(fine, [fine, fine, fine, { ...fine, rainChance: 80 }]).level).toBe('good')
  })
  it('finds the longest good time that is still to come', () => {
    const day = sprayHours(Array.from({ length: 24 }, (_, h) => at(h, { wind: h >= 11 && h < 16 ? 20 : 5 })), '2026-12-29')
    expect(day.map((h) => h.at)).toEqual([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18])
    expect([bestTime(day), bestTime(day, 9), bestTime(day, 12), bestTime(day.slice(5, 10))]).toEqual([{ from: 6, to: 11 }, { from: 16, to: 19 }, { from: 16, to: 19 }, null])
    expect(mainReason(day)).toBe('wind')
    expect(sprayHours([at(6)], '2026-12-30')).toEqual([])
  })
})
