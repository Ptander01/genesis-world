import data from '../data/genesis-data.json'
import { refStart } from '../lib/storyBeats.js'

// Shared layout for the drill-down's rows (StopTrack, EventTrack, PlaceTrack),
// so a stop and the events that happened there line up in one scroll.
//
// Position is time first, legibility second. Every stop gets a fixed minimum
// slot plus a share of the leftover width for the length of the stay, and
// events that would land on each other are pushed along, widening their stop.
// The row scrolls sideways when that comes to more than the screen.

export const STOP_MARGIN_X = 88    // half a label, so the end ones aren't cut off
export const STOP_LABEL_W  = 122   // names wrap inside this
export const EVENT_LABEL_W = 154

// Labels alternate above and below the line, so neighbours need half a label
// between them and every second one a whole label.
const GAP        = 12
const STOP_SLOT  = (STOP_LABEL_W + GAP) / 2
const EVENT_STEP = (EVENT_LABEL_W + GAP) / 2
const MIN_STAY_W = 420             // shared out by length of stay, at least
const CHROME_W   = 64              // the fixed label column

/**
 * The period's flag events and its period events, merged into one dated row.
 * An event is a flag iff it is in data.events — one definition, no `type` field
 * to drift. Undated events (Genesis 1–11) have no x on this track.
 */
function datedEvents(period) {
  return [
    ...data.events.filter(e => e.periodId === period.id).map(e => ({ id: e.id, year: e.year, label: e.name, sublabel: e.when, ref: e.ref, placeId: e.placeId, type: 'major' })),
    ...data.periodEvents.filter(e => e.periodId === period.id).map(e => ({ ...e, type: 'minor' })),
  ].filter(e => e.year != null)
}

const stayYears = wp => (wp.durationDays || 1) / 365

// Which stop an event belongs to: one covering its year at its own place if
// there is one (Rachel's well is Haran, not Bethel, though both are 1930 BC),
// else the first covering its year, else the last one begun by then.
function stopIndexFor(ev, wps) {
  const covers = (wp, slack) => ev.year >= wp.year - slack && ev.year <= wp.year + stayYears(wp) + slack
  // The nearest of them: two stays at Sinai are less than half a year apart
  const off = wp => Math.max(0, wp.year - ev.year, ev.year - wp.year - stayYears(wp))
  let own = -1
  wps.forEach((wp, i) => {
    if (wp.placeId === ev.placeId && covers(wp, 0.5) && (own < 0 || off(wp) < off(wps[own]))) own = i
  })
  if (own >= 0) return own
  const any = wps.findIndex(wp => covers(wp, 0))
  if (any >= 0) return any
  return Math.max(0, wps.findLastIndex(wp => wp.year <= ev.year))
}

export function buildStopLayout(period) {
  if (!period) return { stops: [], events: [], totalWidth: 400, xFromYear: () => STOP_MARGIN_X }

  const wps = period.waypoints
  const totalDays = wps.reduce((s, w) => s + (w.durationDays || 1), 0)
  const screenW = typeof window !== 'undefined' ? window.innerWidth - CHROME_W : 1100
  const stayW = Math.max(MIN_STAY_W, screenW - 2 * STOP_MARGIN_X - wps.length * STOP_SLOT)

  const queue = datedEvents(period)
    .map(ev => {
      const stop = stopIndexFor(ev, wps)
      const t = Math.min(1, Math.max(0, (ev.year - wps[stop].year) / stayYears(wps[stop])))
      return { ...ev, stop, t }
    })
    // Same year: the order the text tells them in
    .sort((a, b) => a.stop - b.stop || a.year - b.year || refStart(a.ref) - refStart(b.ref))

  const events = []
  let x = STOP_MARGIN_X
  const stops = wps.map((wp, i) => {
    let w = STOP_SLOT + (wp.durationDays || 1) / totalDays * stayW
    for (const ev of queue.filter(e => e.stop === i)) {
      const prev = events.at(-1)
      const ex = Math.max(x + ev.t * w, prev ? prev.x + EVENT_STEP : -Infinity)
      events.push({ ...ev, x: ex })
      w = Math.max(w, ex - x)
    }
    const stop = { wp, x, w }
    x += w
    return stop
  })
  const totalWidth = Math.max(x, events.at(-1)?.x ?? 0) + STOP_MARGIN_X

  function xFromYear(year) {
    for (let i = 0; i < stops.length; i++) {
      const { wp, x: sx, w } = stops[i]
      if (year < wp.year) return sx
      if (year <= wp.year + stayYears(wp)) return sx + (year - wp.year) / stayYears(wp) * w
    }
    const last = stops.at(-1)
    return last ? last.x + last.w : STOP_MARGIN_X
  }

  return { stops, events, totalWidth, xFromYear }
}
