import { day, number } from './format'
import { amount, sprayDay } from './sprays'
import { words } from './words'

/**
 * Sprays as short passages for reading aloud. `item` is the id of the spray product a passage is about.
 * The amount said is the one to pour in for all the water, because that is what the farmer measures.
 */
export function spraysToSpeak(sprays, title, lang) {
  const w = words[lang]
  const passage = (lines, item = null) => ({
    item,
    text: `${lines.filter(Boolean).map((line) => line.replace(/[.।\s]+$/, '')).join('. ')}.`,
  })
  return [
    passage([title]),
    ...sprays.flatMap((s) => [
      passage([
        sprayDay(s, lang),
        s.waterLitres && w.sayWater(number(s.waterLitres)),
        s.applicationMethod && s.applicationMethod !== 'OTHER' && w.methods[s.applicationMethod],
      ]),
      ...s.products.map((p) => passage([`${p.productName}, ${amount(p.total, p.unit, w.spokenUnits)}`], p.id)),
      ...(s.instructions ? [passage([s.instructions])] : []),
    ]),
  ]
}

/** Short text to send, for example to the shop that sells the products. */
export function spraysToShare(sprays, title, lang) {
  const w = words[lang]
  return [
    title,
    ...sprays.flatMap((s) => [
      `${sprayDay(s, lang)}${s.waterLitres ? `, ${w.water(number(s.waterLitres))}` : ''}`,
      ...s.products.map((p, i) => `${i + 1}. ${p.productName}: ${amount(p.total, p.unit, w.units)}`),
      ...(s.instructions ? [s.instructions] : []),
    ]),
  ].join('\n')
}

/** The products still to buy as a numbered list, to send to the shop */
export const shoppingToShare = (items, title, lang) =>
  [title, ...items.map((item, i) => `${i + 1}. ${item.name}: ${amount(item.total, item.unit, words[lang].units)}`)].join('\n')

/** "Grapes 1, Sonaka". A name that the consultant gave to the plot stands for the crop and its number. */
export const plotTitle = (from, lang) => [from.plotName || from.plotLabel || words[lang].wholeFarm, from.variety].filter(Boolean).join(', ')

export const visitTitle = (visit, lang) => [plotTitle(visit, lang), words[lang].visitOn(day(visit.visitDate, lang))].join(', ')

/** Marathi and Hindi use the same script, so one voice can stand in for the other. */
const voiceOrder = { en: ['en-IN', 'en'], mr: ['mr', 'hi'], hi: ['hi', 'mr'] }

export function pickVoice(voices, lang) {
  for (const wanted of voiceOrder[lang]) {
    const found = voices.find((v) => v.language?.replace('_', '-').toLowerCase().startsWith(wanted.toLowerCase()))
    if (found) return found
  }
  return null
}
