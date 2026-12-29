import { isStrength } from './sprays'

/** Sizes of pumps, drums and tractor tanks, in litres */
export const tankSizes = [15, 20, 200, 400, 500, 600, 1000]

/** The largest drum or tank that the water fills, else the drum */
export const usualTank = (water) => [...tankSizes].reverse().find((size) => size <= Math.max(water, 200)) ?? 200

/** How many litres go into each tank. The last one can be less than full. */
export function fills(water, size) {
  const count = Math.ceil(water / size - 1e-9)
  return Array.from({ length: count }, (_, i) => Math.min(size, Math.round((water - i * size) * 100) / 100))
}

/** How much of a product belongs in `litres` of the spray's water */
export function share(product, spray, litres) {
  if (isStrength(product.unit)) return product.total
  const part = (product.total * litres) / spray.waterLitres
  const steps = product.unit === 'GRAM' || product.unit === 'ML' ? 10 : 1000
  return Math.round(part * steps) / steps
}
