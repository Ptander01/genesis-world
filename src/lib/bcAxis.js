// bcAxis.js — the BC axis every timeline shares, with its one break.
//
// Between Joseph's death (1806) and Moses (c. 1530) the text passes over some 280
// years in a sentence (Exodus 1:6-7). Drawn to scale they would squeeze both
// stories to make room for nothing, so that stretch takes a fixed width and is
// marked as a break. The years on either side keep one scale.
import * as d3 from 'd3'
import data from '../data/genesis-data.json'

export const DOMAIN = data.dateRange

// The longest stretch no dated period covers; [from, to], or null
export const GAP = (() => {
  const spans = data.periods.filter(p => p.dateRange).map(p => p.dateRange).sort((a, b) => a[0] - b[0])
  let end = spans[0][1], gap = null
  for (const [from, to] of spans) {
    if (from - end > 100 && (!gap || from - end > gap[1] - gap[0])) gap = [end, from]
    end = Math.max(end, to)
  }
  return gap
})()

const GAP_WIDTH = 34   // how wide the break is drawn, in years of the axis

export const inGap = year => Boolean(GAP) && year > GAP[0] && year < GAP[1]

/** A year's place along the axis, in years, with the break closed up. */
export function axisYears(year) {
  if (!GAP || year <= GAP[0]) return year
  if (year >= GAP[1]) return year - (GAP[1] - GAP[0]) + GAP_WIDTH
  return GAP[0] + (year - GAP[0]) / (GAP[1] - GAP[0]) * GAP_WIDTH
}

/** A d3 scale over the axis: linear, but for the break. Inverts like any other. */
export function bcScale([lo, hi], [r0, r1]) {
  const stops = GAP ? [lo, ...GAP, hi] : [lo, hi]
  const at = d3.scaleLinear().domain([axisYears(lo), axisYears(hi)]).range([r0, r1])
  return d3.scaleLinear().domain(stops).range(stops.map(y => at(axisYears(y))))
}

/** Round years to label, none of them in the break. */
export const yearTicks = (from, step) => d3.range(from, DOMAIN[1], step).filter(y => !inGap(y))
