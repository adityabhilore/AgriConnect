/** Numbers for a farmer's plots: 1, 2, 3 for each crop, around the numbers that were typed. */
export function plotNumbers(plots) {
  const key = (plot, number) => `${plot.cropId} ${number}`
  const used = plots.filter((p) => p.plotNumber).map((p) => key(p, Number(p.plotNumber)))
  return plots.map((plot) => {
    if (plot.plotNumber) return Number(plot.plotNumber)
    let number = 1
    while (used.includes(key(plot, number))) number++
    used.push(key(plot, number))
    return number
  })
}
