/** Finds products by typed or spoken names. Speech often returns "calcium night rate" or odd spacing. */
const normalize = (text) =>
  text
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}\p{N}]/gu, '')

function pairs(text) {
  const counts = new Map()
  for (let i = 0; i < text.length - 1; i++) {
    const pair = text.slice(i, i + 2)
    counts.set(pair, (counts.get(pair) ?? 0) + 1)
  }
  return counts
}

/** 1 for the same text, 0 for nothing in common (Dice coefficient over letter pairs). */
export function similarity(a, b) {
  const x = normalize(a)
  const y = normalize(b)
  if (!x || !y) return 0
  if (x === y) return 1
  if (x.length < 2 || y.length < 2) return 0
  const yPairs = pairs(y)
  let shared = 0
  for (const [pair, count] of pairs(x)) shared += Math.min(count, yPairs.get(pair) ?? 0)
  return (2 * shared) / (x.length + y.length - 2)
}

const CLOSE_ENOUGH = 0.45

/** Best matches first. An empty search returns everything in its original order. */
export function searchProducts(products, search) {
  const wanted = normalize(search)
  if (!wanted) return products
  return products
    .map((product) => {
      const name = normalize(product.name)
      const score = name.startsWith(wanted) ? 2 : name.includes(wanted) ? 1.5 : similarity(name, wanted)
      return { product, score }
    })
    .filter(({ score }) => score >= CLOSE_ENOUGH)
    .sort((a, b) => b.score - a.score)
    .map(({ product }) => product)
}

export const sameName = (a, b) => normalize(a) === normalize(b)
