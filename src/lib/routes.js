// What a route and a place look like at a given moment, shared by the main map and
// the Canaan inset so the two can never disagree. No drawing happens here.
import * as d3 from 'd3'
import data from '../data/genesis-data.json'

export const placeById = Object.fromEntries(data.places.map(p => [p.id, p]))

// The stops a route is drawn through: repeats of the place before are dropped, and
// so is anywhere without coordinates (Eden, Nod).
export const routeStops = period => period.waypoints
  .filter((wp, i) => i === 0 || wp.placeId !== period.waypoints[i - 1].placeId)
  .filter(wp => placeById[wp.placeId]?.coords)

// Arc length along the spine at each waypoint, in order.
//
// The spine is a Catmull-Rom through the waypoints, so it passes exactly through
// every one of them — but a route that revisits a city gives the distance-to-
// that-city function several minima, and the previous implementation ternary-
// searched the whole path for the single closest point. Every visit after the
// first therefore resolved to the first visit's arc length, the segment measured
// zero, and the `l1 - l0 < 0.5` guard dropped it. The map drew 26 of the 41
// segments the data implies: the Galilean ministry (Capernaum ×5) lost most of
// its shuttle legs, and every return crossing of the Sea of Galilee vanished.
//
// Walking a dense sample forward without backtracking is monotone by
// construction, which is the actual invariant — waypoint i cannot sit earlier
// along the spine than waypoint i-1.
export function waypointArcLengths(pathNode, pts, total) {
  if (total === 0) return pts.map(() => 0)
  // Sample count, not sample spacing: Passion Week's entire route spans about
  // six viewBox units, so a fixed 3-unit step put consecutive waypoints on the
  // same sample and dropped two of its six segments.
  const n = Math.max(200, Math.ceil(total / 3))
  const step = total / n
  const sx = new Float64Array(n + 1), sy = new Float64Array(n + 1)
  for (let i = 0; i <= n; i++) {
    const p = pathNode.getPointAtLength((i / n) * total)
    sx[i] = p.x; sy[i] = p.y
  }
  // Within ~1.5 samples of the waypoint counts as "the curve passes here".
  const TOL2 = (step * 1.5) ** 2
  const out = []
  let cursor = 0
  for (let k = 0; k < pts.length; k++) {
    const [tx, ty] = pts[k]
    let best = cursor, bestD = Infinity
    for (let i = cursor; i <= n; i++) {
      const d = (sx[i] - tx) ** 2 + (sy[i] - ty) ** 2
      if (d < bestD) { bestD = d; best = i }
      // Once we are within a sample step of the waypoint and moving away again,
      // this is the approach that belongs to it — later ones belong to later
      // waypoints.
      else if (bestD <= TOL2) break
    }
    out.push((best / n) * total)
    cursor = Math.min(best + 1, n)
  }
  out[0] = 0
  out[out.length - 1] = total
  return out
}

// Reveal state for a period's route at a year (null year = no scrub → full
// route). Returns { len, op }, or null when the route should keep its current
// state. An undated period (Genesis 1–11) has no route and never gets here.
// `at` is a hand-picked stop (one of a period's waypoints): its own period's
// route is drawn exactly that far, because the year cannot say — Shechem,
// Bethel and the Negev all fall in 2091 BC.
export function revealStateFor(period, jd, year, isActive, at = null) {
  if (year === null) return { len: jd.total, op: jd.baseOpacity }
  if (!isActive || !period.dateRange) return null
  const pick = at ? period.waypoints.indexOf(at) : -1
  if (pick >= 0) {
    // The drawn route skips a stop that repeats the place before it, so step
    // back to the nearest one it kept.
    for (let i = pick; i >= 0; i--) {
      const drawn = jd.wps.indexOf(period.waypoints[i])
      if (drawn >= 0) return { len: jd.wpLengths[drawn], op: jd.baseOpacity }
    }
  }
  if (year < period.dateRange[0]) return { len: 0, op: jd.baseOpacity }
  if (period.dateRange[1] <= year) return { len: jd.total, op: 0.18 }
  const wps = jd.wps
  const nextIdx = wps.findIndex(wp => wp.year > year)
  let len
  if (nextIdx === -1) len = jd.total
  else if (nextIdx === 0) len = 0
  else {
    const prevIdx = nextIdx - 1
    const denom   = wps[nextIdx].year - wps[prevIdx].year
    const t       = denom > 0 ? Math.max(0, Math.min(1, (year - wps[prevIdx].year) / denom)) : 1
    len = jd.wpLengths[prevIdx] + t * (jd.wpLengths[nextIdx] - jd.wpLengths[prevIdx])
  }
  return { len, op: jd.baseOpacity }
}

// Mix a route colour toward the map's ground (for casings) or its ink (for
// chevrons). Always this rather than d3's brighter()/darker(), which scale RGB
// channels and clip: brighter() turned the gold route's light-theme casing into
// a neon #ffff86 and its chevrons into #fffd73.
export const tint = (c, toward, t) => d3.interpolateRgb(c, toward)(t)

// The certainty wording that rides under (or beside) a place name.
export const CERTAINTY_SUB = {
  traditional: 'traditional site',
  contested: 'location contested',
  approximate: 'approximate',
}

// The one leg of the route a dated event falls on, bracketed by year with no
// padding (Jesus's World's old ±0.5-year pad selected most of a period). An event
// dated exactly at a stop shows the leg arriving there, or the leg leaving the
// period's first stop.
export function eventLeg(waypoints, year) {
  const last = waypoints.length - 1
  let startIdx = waypoints.reduce((acc, wp, i) => wp.year <= year ? i : acc, -1)
  let endIdx   = waypoints.findIndex(wp => wp.year >= year)
  if (startIdx < 0) startIdx = 0
  if (endIdx   < 0) endIdx   = last
  if (startIdx >= endIdx) {
    startIdx = Math.max(0, Math.min(startIdx, last) - 1)
    endIdx   = Math.min(last, startIdx + 1)
  }
  return waypoints.slice(startIdx, endIdx + 1)
}

// A place is "active" if any active period passes through it — on its itinerary,
// or as the setting of one of its events — or if it is the selected event's own.
export function activePlaces(activePeriods, selectedEvent) {
  const periodIds = new Set([
    ...activePeriods,
    ...(selectedEvent ? [selectedEvent.periodId] : []),
  ])
  return new Set([
    ...data.periods
      .filter(p => periodIds.has(p.id))
      .flatMap(p => p.waypoints.map(w => w.placeId)),
    ...data.events.filter(e => periodIds.has(e.periodId)).map(e => e.placeId),
    ...data.periodEvents.filter(e => periodIds.has(e.periodId)).map(e => e.placeId),
    selectedEvent?.placeId,
  ].filter(id => placeById[id]?.coords))
}

// The first year each place is reached by an active period's route. Places off
// every itinerary (event settings, like Sodom) are absent, and stay lit.
export function firstYears(activePeriods) {
  const first = {}
  data.periods.forEach(period => {
    if (!activePeriods.has(period.id) || !period.dateRange) return
    period.waypoints.forEach(wp => {
      if (!first[wp.placeId] || wp.year < first[wp.placeId]) first[wp.placeId] = wp.year
    })
  })
  return first
}
