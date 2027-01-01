import { describe, expect, it } from 'vitest'
import { pickVoice, shoppingToShare, spraysToShare, spraysToSpeak } from './advice'
import { cropKind } from './crops'
import { addDays, cleanMobile, day, daysBetween, hoursText, indiaTime, money, monthAndDay, number, today, weekday } from './format'
import { amount, canMix, dueToday, forPlot, groupsOf, nextToGive, nowAndNext, ofKind, sprayDay, typeName } from './sprays'
import { marked, tryLater, withMark } from './marks'
import { messageText, toShow, unreadIds } from './messages'
import { fills, share, usualTank } from './mix'
import { remindersFor } from './reminders'
import { season } from './season'
import { unseen, withSeen } from './seen'
import { shopping, tick } from './shopping'
import { colors, contrast, pales, textOn, tones } from './theme'
import { bestTime, compass, dayParts, drying, hoursOf, mainReason, rate, skySign, sprayHours, strongestGust, weatherNow } from './weather'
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
  it('tells the time in India in each language', () => {
    expect(indiaTime(Date.parse('2026-12-29T09:15:00Z'))).toBe('2026-12-29T14:45')
    expect([0, 9, 12, 14, 19].map((h) => words.en.time(h, '45'))).toEqual(['12:45 am', '9:45 am', '12:45 pm', '2:45 pm', '7:45 pm'])
    expect(['en', 'mr', 'hi'].map((lang) => monthAndDay('2026-12-29', lang))).toEqual(['Dec 29', '29 डिसें', '29 दिस'])
    expect(words.mr.time(14, '45')).toBe('दुपारी 2:45')
    expect(words.hi.time(22, '05')).toBe('रात 10:05')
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
    expect(amount(1500, 'PPM', words.mr.units)).toBe('1,500 पीपीएम')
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
  it('keeps ppm the same in every tank', () => expect(share({ total: 40, unit: 'PPM' }, { waterLitres: 600 }, 15)).toBe(40))
  it('keeps small amounts of kilograms', () => expect(share({ total: 1, unit: 'KG' }, { waterLitres: 600 }, 15)).toBe(0.025))
  it('starts with a drum, or the largest tank that gets full', () => expect([100, 200, 450, 600, 5000].map(usualTank)).toEqual([200, 200, 400, 600, 1000]))
})

describe('season', () => {
  const stage = (day, kind = 'grape', cut = '2026-10-10') => {
    const s = season(kind, cut, day)
    return s && s.stages[s.now].key
  }
  it('follows the vine after the fruit pruning', () => {
    expect([1, 15, 16, 37, 38, 43, 44, 61, 91, 92, 121, 122, 151].map((d) => stage(d))).toEqual(
      ['buds', 'buds', 'shoots', 'shoots', 'flowers', 'flowers', 'set', 'green', 'green', 'soft', 'soft', 'ripe', 'ripe'])
  })
  it('says nothing when it does not know', () => {
    expect([stage(152), stage(20, 'onion'), stage(20, 'grape', '2026-04-10'), stage(-1), stage(20, 'grape', null)]).toEqual(Array(5).fill(null))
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
  it('puts the day together in few parts', () => {
    const day = sprayHours(Array.from({ length: 24 }, (_, h) => at(h, { wind: h >= 11 && h < 16 ? 20 : 5, humidity: h < 8 ? 97 : 65 })), '2026-12-29')
    expect(dayParts(day).map((p) => [p.level, p.from, p.to, p.why, p.wind])).toEqual([['care', 6, 8, 'wet', 5], ['good', 8, 11, undefined, 5], ['bad', 11, 16, 'wind', 20], ['good', 16, 19, undefined, 5]])
    expect(dayParts(day, 12).map((p) => [p.level, p.from])).toEqual([['bad', 12], ['good', 16]])
    expect(dayParts(day, 19)).toEqual([])
  })
})

describe('spray and drip fertilizer', () => {
  const all = [
    { id: 1, plotId: 7, date: '2026-12-29', applicationMethod: 'SPRAY', waterLitres: 200, products: [1], doneOn: '2026-12-29' },
    { id: 2, plotId: 7, date: '2026-12-29', applicationMethod: 'DRIP', waterLitres: 200, products: [1] },
    { id: 3, plotId: 8, date: '2026-12-29', applicationMethod: null, products: [1] },
    { id: 4, plotId: 7, date: '2026-12-31', applicationMethod: 'SPRAY', products: [1] },
  ]
  const ids = (list) => list.map((s) => s.id)
  it('keeps the two kinds apart', () => {
    expect(ids(ofKind(all, true))).toEqual([2])
    expect(ids(ofKind(all, false))).toEqual([1, 3, 4])
    expect(groupsOf(all.slice(0, 3)).map(ids)).toEqual([[1], [2], [3]])
  })
  it('mixes a spray but not drip fertilizer', () => expect(all.map(canMix)).toEqual([true, false, false, false]))
  it('finds what is still to be given', () => {
    expect(nextToGive(ofKind(forPlot(all, 7), false), '2026-12-29').id).toBe(4)
    expect(nextToGive(ofKind(forPlot(all, 8), true), '2026-12-29')).toBeUndefined()
  })
})

describe('shopping list', () => {
  const today = '2026-12-29'
  const p = (productId, total, unit) => ({ productId, productName: `P${productId}`, total, unit })
  const all = [
    { id: 1, date: '2026-12-28', products: [p(1, 900, 'GRAM')] },
    { id: 2, date: today, doneOn: today, products: [p(1, 900, 'GRAM')] },
    { id: 3, date: today, products: [p(1, 700, 'GRAM'), p(2, 100, 'ML')] },
    { id: 4, date: today, products: [p(1, 1.5, 'KG'), p(1, 2, 'BAG')] },
    { id: 5, date: '2027-01-05', products: [p(1, 300, 'GRAM')] },
    { id: 6, date: '2027-01-06', products: [p(3, 1, 'LITRE')] },
  ]
  const lines = (items) => items.map((i) => [i.name, i.total, i.unit, i.dates.length])
  it('does not add up strengths', () => {
    const sprays = [all[2], all[3]].map((s) => ({ ...s, products: [p(1, 40, 'PPM')] }))
    expect(lines(shopping(sprays, [], today).buy)).toEqual([['P1', 40, 'PPM', 1]])
  })
  it('adds up what is still to be given, and keeps other units apart', () => {
    expect(lines(shopping(all, [], today, 7).buy)).toEqual([['P1', 2500, 'GRAM', 2], ['P2', 100, 'ML', 1], ['P1', 2, 'BAG', 1]])
    expect(lines(shopping(all, [], today).buy).at(-1)).toEqual(['P3', 1000, 'ML', 1])
  })
  it('asks only for the rest when a part is bought', () => {
    const [first] = shopping(all, [], today, 1).buy
    const bought = tick([], first, true, all, today)
    expect(lines(shopping(all, bought, today, 7).have)).toEqual([['P1', 2200, 'GRAM', 1]])
    expect(lines(shopping(all, bought, today, 7).buy)[2]).toEqual(['P1', 300, 'GRAM', 1])
    expect(tick(bought, first, false, all, today)).toEqual([])
  })
  it('asks again when the amount changes, and forgets sprays that are over', () => {
    const bought = tick(['1:1:900GRAM', '99:1:5KG'], shopping(all, [], today).buy[1], true, all, today)
    expect(bought).toEqual(['3:2:100ML'])
    const changed = all.map((s) => (s.id === 3 ? { ...s, products: [p(2, 200, 'ML')] } : s))
    expect(shopping(changed, bought, today).have).toEqual([])
  })
  it('makes a list for the shop', () => {
    expect(shoppingToShare(shopping(all, [], today, 1).buy, 'Shopping list, Ramesh', 'en')).toBe('Shopping list, Ramesh\n1. P1: 2.2 kg\n2. P2: 100 ml\n3. P1: 2 bag')
  })
})

describe('marks without internet', () => {
  const given = { id: 1, done: true, on: '2026-12-29', waiting: true }
  it('shows the last tap at once', () => {
    const all = [{ id: 1, doneOn: null }, { id: 2, doneOn: '2026-12-28' }, { id: 3, doneOn: null }]
    const marks = withMark(withMark([given], { id: 2, done: false, on: '2026-12-29' }), given)
    expect(marks).toHaveLength(2)
    expect(marked(all, marks).map((s) => [s.doneOn, s.waiting])).toEqual([['2026-12-29', true], [null, false], [null, undefined]])
  })
  it('sends again only when that can help', () => expect([0, 401, 429, 500, 503, 400, 404].filter((status) => tryLater({ status }))).toEqual([0, 401, 429, 500, 503]))
})

describe('reminders', () => {
  const s = (id, date, more) => ({ id, date, plotId: 7, plotName: 'River field', applicationMethod: 'SPRAY', products: [1, 2], ...more })
  const now = Date.parse('2026-12-29T14:00:00+05:30')
  const when = (r) => new Date(r.at + 5.5 * 36e5).toISOString().slice(0, 16)
  const of = (sprays, lang = 'en') => remindersFor(sprays, now, lang)
  it('comes the evening before and in the morning', () => {
    expect(of([s(1, '2026-12-31')]).map((r) => [when(r), r.title, r.body, r.open])).toEqual([
      ['2026-12-30T19:00', 'Tomorrow: Spray', 'River field, 2 products', '/spray/1?plot=7'],
      ['2026-12-31T06:00', 'Today: Spray', 'River field, 2 products', '/spray/1?plot=7'],
    ])
  })
  it('does not come for what is over or given', () => {
    expect(of([s(1, '2026-12-29'), s(2, '2026-12-28'), s(3, '2026-12-31', { doneOn: '2026-12-29' })])).toEqual([])
    expect(of([s(1, '2026-12-30')]).map(when)).toEqual(['2026-12-29T19:00', '2026-12-30T06:00'])
  })
  it('is one for all plots of a day', () => {
    const [first, ...rest] = of([s(1, '2026-12-31', { applicationMethod: 'DRIP', products: [1] }), s(2, '2026-12-31', { plotId: 8, plotName: 'Near the well' })], 'mr')
    expect(rest).toHaveLength(1)
    expect(first).toMatchObject({ title: 'उद्या: फवारणी, ड्रिप खत', open: '/advice' })
    expect(first.body.split('\n')).toEqual(['Near the well, फवारणी, 2 औषधे व खते', 'River field, ड्रिप खत, 1 औषध किंवा खत'])
  })
  it('keeps to what a phone can hold, the soonest first', () => {
    const many = Array.from({ length: 30 }, (_, i) => s(i, addDays('2026-12-31', 29 - i)))
    expect(of(many)).toHaveLength(40)
    expect(when(of(many)[0])).toBe('2026-12-30T19:00')
  })
})

describe('the time of a visit', () => {
  it('says it in each language', () => {
    expect(['en', 'mr', 'hi'].map((lang) => hoursText('11:00:00', '11:30:00', lang))).toEqual(['11 to 11:30 am', 'सकाळी 11 ते 11:30', 'सुबह 11 से 11:30 बजे'])
    expect(['en', 'mr', 'hi'].map((lang) => hoursText('11:30:00', '12:15:00', lang))).toEqual(['11:30 am to 12:15 pm', 'सकाळी 11:30 ते दुपारी 12:15', 'सुबह 11:30 से दोपहर 12:15 बजे'])
    expect(['en', 'mr', 'hi'].map((lang) => hoursText('16:00:00', null, lang))).toEqual(['4 pm', 'संध्याकाळी 4', 'शाम 4 बजे'])
  })
  it('is empty without a time', () => expect([hoursText(null, null), hoursText(undefined, undefined, 'mr')]).toEqual(['', '']))
})

describe('the weather now', () => {
  const hours = [
    { time: '2026-12-29T14:00', temperature: 28, wind: 6, sky: 1 },
    { time: '2026-12-29T15:00', temperature: 30, wind: 10, sky: 61 },
  ]
  const now = { time: '2026-12-29T14:30', temperature: 29.6, wind: 9, sky: 2 }
  it('shows what was measured in the last hour', () => expect(weatherNow({ now, hours }, '2026-12-29T14:45')).toBe(now))
  it('works it out when there is no fresh measurement', () => {
    expect(weatherNow({ hours }, '2026-12-29T14:45')).toMatchObject({ temperature: 29.5, wind: 9, sky: 1 })
    expect(weatherNow({ now: { ...now, time: '2026-12-29T09:00' }, hours }, '2026-12-29T14:30').temperature).toBe(29)
  })
  it('says nothing rather than something wrong', () => expect(weatherNow({ hours }, '2026-12-29T16:10')).toBeNull())
  it('names the direction of the wind', () => {
    expect([0, 22, 23, 90, 180, 337, 338, 360, 85 + 180, -90].map(compass)).toEqual([0, 0, 1, 2, 4, 7, 0, 0, 6, 6])
  })
  it('gives the hours of one day, by night too', () => {
    const three = [{ time: '2026-12-29T23:00', gust: 9 }, { time: '2026-12-30T00:00', gust: null }, { time: '2026-12-30T21:00', gust: 14 }]
    expect(hoursOf(three, '2026-12-30').map((h) => h.at)).toEqual([0, 21])
    expect(hoursOf(three, '2026-12-30', 5).map((h) => h.at)).toEqual([21])
    expect([strongestGust(three), strongestGust([three[1]]), strongestGust([])]).toEqual([14, undefined, undefined])
  })
  it('knows the sky by day and by night', () => expect([skySign(0, 12), skySign(1, 22), skySign(2, 12), skySign(45, 7), skySign(63, 12), skySign(95, 12)]).toEqual(['sun', 'moon', 'cloudSun', 'fog', 'rain', 'storm']))
})

describe('new advice', () => {
  const visit = (id, visitDate) => ({ id, visitDate })
  const list = [visit(9, '2026-12-30'), visit(8, '2026-12-30'), visit(7, '2026-12-15'), visit(3, '2026-12-14')]
  const ids = (seen, today = '2026-12-30') => unseen(list, seen, today).map((v) => v.id)
  it('is what was not opened, for fifteen days', () => {
    expect([ids([]), ids([9]), ids([9, 8, 7]), ids([], '2027-01-20')]).toEqual([[9, 8, 7], [8, 7], [], []])
  })
  it('shows the newest first', () => expect(unseen([...list].reverse(), [], '2026-12-30').map((v) => v.id)).toEqual([9, 8, 7]))
  it('remembers what was opened, but not for ever', () => {
    const many = Array.from({ length: 60 }, (_, i) => i)
    expect(withSeen([1, 2], 3)).toEqual([1, 2, 3])
    expect(withSeen(many, 5)).toBe(many)
    expect(withSeen(many, 99)).toEqual([...many.slice(1), 99])
  })
})

describe('messages', () => {
  const text = (m, lang) => JSON.parse(JSON.stringify(messageText(m, lang)).replaceAll('\u00a0', ' '))
  const year = today().slice(0, 4)
  const visit = { id: 7, kind: 'VISIT_NEW', visitId: 3, visitDate: `${year}-01-05`, plotLabel: 'Grapes 1', variety: 'Sonaka', plotName: 'River field', nextVisitDate: '2027-01-14', nextVisitFrom: '11:00:00', nextVisitTo: '11:30:00', read: false }
  it('tells a visit with its plot and the next day', () => {
    const { title, lines, open } = text(visit, 'en')
    expect([title, lines[0], open]).toEqual(['New advice from your farm doctor', 'River field, Sonaka, Visit on 5 Jan', '/visit/3'])
    expect(lines[1]).toMatch(/^Next visit: Thu, 14 Jan.*, 11 to 11:30 am$/)
    expect(text({ ...visit, kind: 'VISIT_CHANGED', nextVisitDate: null }, 'en')).toMatchObject({ title: 'Your farm doctor changed the advice', lines: [lines[0]] })
  })
  it('tells a planned visit, also without a time', () => {
    const plan = { id: 8, kind: 'NEXT_VISIT', visitId: null, nextVisitDate: '2027-01-14', nextVisitFrom: null, nextVisitTo: null, read: false }
    expect(text(plan, 'en')).toMatchObject({ open: '/visits' })
    expect(text(plan, 'en').lines[0]).toMatch(/^Thu, 14 Jan/)
    expect(text({ ...plan, nextVisitFrom: '16:00:00' }, 'mr').lines[0]).toContain('संध्याकाळी 4')
  })
  it('pops up what is unread and newer than the last one', () => {
    const list = [{ id: 9, read: false }, { id: 8, read: true }, { id: 7, read: false, visitId: 3 }, { id: 2, read: false }]
    expect(toShow(list, 2).map((m) => m.id)).toEqual([9, 7])
    expect(unreadIds(list)).toEqual([9, 7, 2])
    expect(unreadIds(list, 3)).toEqual([7])
  })
})
