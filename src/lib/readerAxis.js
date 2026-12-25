// readerAxis.js — what the reader's two timelines (the wide strip and the phone
// bar) both draw: the BC domain, the laned periods, and how far through the
// undated prologue a stop is.
import data from '../data/genesis-data.json'

export const DOMAIN = data.dateRange                 // [-2166, -1806]
export const PRIMEVAL = data.periods.find(p => !p.dateRange)

// Dated periods, each assigned the first lane it fits in without overlapping.
// Abraham (2166–1991) and Isaac & Jacob (2006–1899) overlap by fifteen years —
// Abraham dies when the twins are fifteen — so they cannot share a lane without
// one hiding the other.
export const PERIODS = (() => {
  const laneEnds = []
  return data.periods.filter(p => p.dateRange).map(p => {
    let lane = laneEnds.findIndex(end => end <= p.dateRange[0])
    if (lane < 0) { lane = laneEnds.length; laneEnds.push(p.dateRange[1]) }
    else laneEnds[lane] = p.dateRange[1]
    return { id: p.id, color: p.color, dr: p.dateRange, name: p.shortName, lane }
  })
})()

/** 0–1 through 1:1 → 11:26, by chapter with the verse as a fraction of one.
    Narrative position, never an invented year. */
export function prologueFraction(stop) {
  const [[c0], [c1]] = PRIMEVAL.span
  const t = ((stop.chapter - c0) + Math.min(stop.verse ?? 1, 30) / 31) / (c1 - c0 + 1)
  return Math.max(0, Math.min(1, t))
}
