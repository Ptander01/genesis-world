import { scaleLinear } from 'd3'
import data from '../data/genesis-data.json'
import { GAP } from './bcAxis.js'

/**
 * The story, stop by stop: every itinerary stop of the dated periods, with the
 * dated flag events set among them. Play mode narrates this list and the
 * previous / next buttons walk it, so both always agree on what comes next.
 *
 * Order is the itinerary's, not a sort by verse: Genesis 37 names Shechem
 * (37:12) before the valley of Hebron Joseph is sent from (37:14). A year is
 * not enough either — four stops share 2091 BC.
 */
const placeById = Object.fromEntries(data.places.map(p => [p.id, p]))

// "Gen 18:16-19:29" → 18016, for placing an event among same-year stops
export const refStart = ref => {
  const m = /(\d+):(\d+)/.exec(ref ?? '')
  return m ? +m[1] * 1000 + +m[2] : 0
}

export const BEATS = data.periods.filter(p => p.dateRange).flatMap(period => {
  const beats = period.waypoints
    .filter(wp => wp.year != null)
    .map(wp => ({ year: wp.year, basis: wp.basis, placeId: wp.placeId, note: wp.note, ref: wp.ref, waypoint: wp, event: null }))

  for (const ev of data.events.filter(e => e.periodId === period.id && e.year != null)) {
    // An event at a stop already on the itinerary (Jacob's Ladder at Bethel) is
    // that stop, named; anything else (Sodom) is a stop of its own.
    const same = beats.find(b => b.year === ev.year && b.placeId === ev.placeId)
    if (same) { same.event = ev; continue }
    const at = beats.findIndex(b => b.year > ev.year || (b.year === ev.year && refStart(b.ref) > refStart(ev.ref)))
    const i = at < 0 ? beats.length : at
    beats.splice(i, 0, {
      year: ev.year, basis: ev.basis, placeId: ev.placeId, note: ev.theme, ref: ev.ref, event: ev,
      // Where the traveller stands on the route while this is told
      waypoint: beats[i - 1]?.waypoint ?? null,
    })
  }
  return beats.map(b => ({
    ...b,
    periodId: period.id,
    periodName: period.shortName,
    color: period.color,
    placeName: placeById[b.placeId]?.name ?? null,
  }))
})

/** The beat being told at a year: the last one begun by then. -1 before any. */
export function beatIndexAt(year) {
  if (year === null) return -1
  let cur = -1
  BEATS.forEach((b, i) => { if (b.year <= year) cur = i })
  return cur
}

/** First and last beat a walk may reach: the drilled-in period's, or all. */
export function beatBounds(periodId) {
  const first = BEATS.findIndex(b => b.periodId === periodId)
  return first < 0 ? [0, BEATS.length - 1] : [first, BEATS.findLastIndex(b => b.periodId === periodId)]
}

// Playback's clock. Half a second a year is slow enough to read the captions and
// fast enough that four centuries feel like a story. Two stretches need their own
// pace: the silent years before Moses pass at once, and stops less than a year
// apart (Exodus from the plagues to Sinai) each get time to be read.
const SECONDS_PER_YEAR = 0.5
const GAP_SECONDS = 1.5
const STOP_SECONDS = 4

const CLOCK = (() => {
  const years = [...new Set([...data.dateRange, ...(GAP ?? []), ...BEATS.map(b => b.year)])].sort((a, b) => a - b)
  let t = 0
  const at = years.map((y, i) => {
    if (i === 0) return 0
    const span = y - years[i - 1]
    return t += years[i - 1] === GAP?.[0] ? GAP_SECONDS : span < 1 ? STOP_SECONDS : span * SECONDS_PER_YEAR
  })
  return scaleLinear().domain(at).range(years).clamp(true)
})()

/** The year playback reaches `seconds` after leaving `from`. */
export const playYear = (from, seconds) => CLOCK(CLOCK.invert(from) + seconds)
