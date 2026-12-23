import { useRef, useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import * as topojson from 'topojson-client'
import countries50m from 'world-atlas/countries-50m.json'
import data from '../data/genesis-data.json'

const W = 1200
const H = 680

// Zoom limits. The opening frame (k=1) holds the whole Fertile Crescent — Ur,
// the Nile delta and Ararat all in view. The floor sits just below that so the
// frame can breathe without running off the cropped basemap (lon 18–60). The
// ceiling has to separate Canaan's pairs: Bethel and Ai are ~2 km apart, Mamre
// and Hebron ~3.5 km — at scale 2700 that wants k in the twenties.
const K_MIN = 0.85
const K_MAX = 24
// Above this, point marks stop growing. Lines keep thickening with zoom (that is
// what makes room for their casing and highlight), but a place dot that kept
// growing as k^0.4 would reach a 16px radius at the ceiling.
// The drill-down gets a lower ceiling than the user does, so a period with a
// small extent stays in context. Manual zoom can still go to K_MAX.
const K_AUTO_MAX = 8
const K_MARK_CAP = 8
const MARK_CAP_S = Math.pow(K_MARK_CAP, 0.4)

function haversineKm([lon1, lat1], [lon2, lat2]) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2
  return Math.round(R * 2 * Math.asin(Math.sqrt(a)))
}

const PERIOD_COLORS = Object.fromEntries(data.periods.map(p => [p.id, {
  primary: p.color, dim: p.colorDim, light: p.colorLight,
}]))

// The map's own palette. Hardcoded here rather than in tokens.css because d3
// writes these as attributes, per theme. The ground is deliberately desaturated —
// umber on dark, parchment on light — so the period routes and the place marks
// carry the colour; the crimson belongs to the chrome, not the land.
const MAP_INK = {
  dark: {
    sea: '#0c0b0d', land: '#2b241c', coast: '#5c4c3a', halo: '#110d0b',
    border: '#3b3127', graticule: '#1b1613',
    highland: '#e6cfa0', rift: '#050304',
    // Place marks: gold for "on", as the chrome is; a desaturated stone for the
    // rest. `dotRim` is the ground colour, so a dot reads as cut out of it.
    mark: '#d4a85a', markDim: '#a89a88', dotRim: '#120d0b', label: '#d4a85a', labelDim: '#b6a690',
    region: '#c7aaa3', glow: '#f0c878', caseToward: '#0f0b09', inkToward: '#f4ebe4',
    scale: '#94706a', castFlood: '#000',
  },
  light: {
    sea: '#c6cccb', land: '#dccfb3', coast: '#9b8c74', halo: '#ece3d0',
    border: '#b6a78e', graticule: '#a9a698',
    highland: '#fff7e4', rift: '#5d5a58',
    // Gold reads olive on parchment, so the light theme's "on" is the crimson
    // accent — the same switch tokens.css makes for the chrome.
    mark: '#8e1f2b', markDim: '#7d6f62', dotRim: '#f3ecdf', label: '#7a1a25', labelDim: '#6a5d50',
    region: '#5e4440', glow: '#b3313f', caseToward: '#f6efe9', inkToward: '#2b1a1a',
    scale: '#8c726b', castFlood: '#6b5a3a',
  },
}


// ── Route segment helpers (sea/land split rendering + progressive reveal) ──

// Sample a sub-range of a path into a polyline that matches the curve shape
function samplePath(node, l0, l1, step = 6) {
  const pts = []
  const n = Math.max(2, Math.ceil((l1 - l0) / step))
  for (let i = 0; i <= n; i++) {
    const p = node.getPointAtLength(l0 + ((l1 - l0) * i) / n)
    pts.push(`${p.x.toFixed(2)},${p.y.toFixed(2)}`)
  }
  return 'M' + pts.join('L')
}

// Progressive reveal for a dashed segment: emit the dash pattern up to
// `visible`, then extend/append a gap large enough to swallow the rest.
// (stroke-dashoffset only shifts a pattern — it can't truncate one.)
function dashedRevealArray(visible, segLen, dash, gap) {
  if (visible <= 0.1) return `0 ${Math.ceil(segLen) + 12}`
  if (visible >= segLen - 0.5) return `${dash} ${gap}`
  const parts = []
  let acc = 0
  while (acc < visible) {
    const d = Math.min(dash, visible - acc)
    parts.push(d.toFixed(1))
    acc += d
    if (acc >= visible) break
    const g = Math.min(gap, visible - acc)
    parts.push(g.toFixed(1))
    acc += g
  }
  const rest = Math.ceil(segLen - acc) + 12
  if (parts.length % 2 === 1) parts.push(rest)
  else parts[parts.length - 1] = (parseFloat(parts[parts.length - 1]) + rest).toFixed(1)
  return parts.join(' ')
}

// Reveal state for a period's route at a year (null year = no scrub → full
// route). Returns { len, op }, or null when the route should keep its current
// state. An undated period (Genesis 1–11) has no route and never gets here.
// `at` is a hand-picked stop (one of a period's waypoints): its own period's
// route is drawn exactly that far, because the year cannot say — Shechem,
// Bethel and the Negev all fall in 2091 BC.
function revealStateFor(period, jd, year, isActive, at = null) {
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
const tint = (c, toward, t) => d3.interpolateRgb(c, toward)(t)

// Route glow strength, as a fraction of the route's own opacity.
const GLOW_OP = 0.16
// Direction arrows: a notched dart, tip at the origin's +x, so a rotate() to the
// path's tangent points it along the route. Filled rather than stroked — a
// stroked chevron at this size read as a stray tick mark.
const ARROW_D = 'M 5.6 0 L -3.6 -4.4 L -1.5 0 L -3.6 4.4 Z'
// One arrow per leg, at its middle; long legs get one per ARROW_EVERY units.
// Legs shorter than ARROW_MIN_LEG (Canaan's shuttles) get none — there the
// order of the stops says it, and arrows would only crowd the dots.
const ARROW_EVERY = 150
const ARROW_MIN_LEG = 28

// Apply a reveal state to every segment, casing, and chevron of a route
function applyRevealState(jd, revealLen, opacity) {
  // Opacity rides the two groups rather than the individual paths. A route is
  // drawn one path per waypoint pair, so at any opacity below 1 the round caps
  // where consecutive segments meet composite twice and print a brighter pip at
  // every stop — the whole route beaded. Fading the group composites the
  // segments against each other first, then fades the result once.
  d3.select(jd.segG).attr('opacity', opacity)
  if (jd.caseG) d3.select(jd.caseG).attr('opacity', opacity)
  // The glow is a haze, not a line: a wide stroke in the route's own hue at a
  // small fraction of its opacity, faded as a group for the same reason.
  if (jd.glowG) d3.select(jd.glowG).attr('opacity', opacity * GLOW_OP)
  // The lit edge is a highlight, not a line — it carries less than the body so a
  // route never reads as two strokes.
  if (jd.hiG) d3.select(jd.hiG).attr('opacity', opacity * 0.75)
  jd.segs.forEach(seg => {
    const segLen = seg.l1 - seg.l0
    const vis = Math.max(0, Math.min(segLen, revealLen - seg.l0))
    const el = d3.select(seg.el)
    if (seg.dash) el.attr('stroke-dasharray', dashedRevealArray(vis, segLen, seg.dash[0], seg.dash[1]))
    else el.attr('stroke-dashoffset', segLen - vis)
    if (seg.caseEl) d3.select(seg.caseEl).attr('stroke-dashoffset', segLen - vis)
    if (seg.hiEl) d3.select(seg.hiEl).attr('stroke-dashoffset', segLen - vis)
    if (seg.glowEl) d3.select(seg.glowEl).attr('stroke-dashoffset', segLen - vis)
  })
  jd.chevrons.forEach(c => {
    d3.select(c.el).attr('opacity',
      opacity > 0.1 && c.len <= revealLen ? Math.min(0.95, opacity * 1.1) : 0)
  })
}

function applyZoomStyling(mapGEl, k) {
  const g = d3.select(mapGEl)
  // Labels hold constant screen size (1/k); halo width tracks the font
  // Regions (Egypt, Shinar, the Negev…) are area labels: letterspaced italic,
  // never a dot, so they never claim a point the text does not give.
  g.selectAll('.region-label').attr('font-size', 13 / k).attr('stroke-width', 3 / k)
    .attr('letter-spacing', 1.8 / k)
    .attr('opacity', function () { return k >= +(this.dataset.kmin ?? 0) ? 0.9 : 0 })
  // Certainty sublabels ("traditional", "contested") ride under their place name.
  g.selectAll('.label-sub').attr('font-size', 8.5 / k).attr('stroke-width', 2 / k)
    .attr('dy', 10 / k)
  // Halos are kept narrow and partly transparent: a fat opaque halo turns
  // Cinzel's thin serifs into a blob. A little tracking opens the caps up.
  g.selectAll('.label-t1').attr('font-size', 13 / k).attr('stroke-width', 2.4 / k).attr('letter-spacing', 0.9 / k)
  g.selectAll('.label-t2').attr('font-size', 11 / k).attr('stroke-width', 2.2 / k).attr('letter-spacing', 0.7 / k).attr('opacity', k >= 2   ? 0.85 : 0)
  g.selectAll('.label-t3').attr('font-size',  9 / k).attr('stroke-width', 1.9 / k).attr('letter-spacing', 0.5 / k).attr('opacity', k >= 3.5 ? 0.75 : 0)

  // Strokes and dots thin gently under zoom: rendered size grows as k^0.4
  // instead of k, so zoomed-in lines stay lines rather than ribbons.
  const s = Math.pow(k, 0.6)
  // Point marks follow that only to K_MARK_CAP, then hold the rendered size they
  // had there. Continuous at the cap, since K_MARK_CAP / MARK_CAP_S === k^0.6.
  const sp = k <= K_MARK_CAP ? s : k / MARK_CAP_S
  // The gap between a dot and its name grows as the dot does. Left in map units
  // it grew with the zoom, until a name sat nearer its neighbour's dot. The 3.5
  // that centres the text on the dot belongs to the font, so it goes as 1/k.
  g.selectAll('.place-label').each(function () {
    const d = this.dataset
    const x = +d.cx + d.dx / sp
    d3.select(this).attr('x', x).attr('y', +d.cy + (d.dy - 3.5) / sp + 3.5 / k)
      .select('.label-sub').attr('x', x)
  })
  g.selectAll('.route-line').attr('stroke-width', 1.9 / s)
  g.selectAll('.route-case').attr('stroke-width', 3.6 / s)
  // The glow is the body plus a fixed few screen pixels, so it stays a haze at
  // the zoom ceiling instead of widening into a ribbon with the line.
  g.selectAll('.route-glow').attr('stroke-width', 1.9 / s + 4.5 / k)
  // Both the highlight's width and its offset track the body, so the lit edge
  // stays a fixed fraction of the stroke at every zoom instead of sliding off it.
  g.selectAll('.route-hi')
    .attr('stroke-width', 0.85 / s)
    .attr('transform', `translate(0,${-0.45 / s})`)
  g.selectAll('.traveller-marker-halo').attr('r', 7 / sp)
  g.selectAll('.traveller-marker-core').attr('r', 2.8 / sp).attr('stroke-width', 0.9 / sp)
  g.selectAll('.route-chevron').each(function () {
    const d = this.dataset
    d3.select(this).attr('transform', `translate(${d.x},${d.y}) rotate(${d.a}) scale(${1 / sp})`)
  })
  // Natural-feature hierarchy, strongest to faintest: coastline, modern
  // country borders, graticule. Modern borders sit near the bottom: they are
  // anachronistic on a map of the patriarchs.
  // Contours fade in with zoom. At the opening view they would read as hatching
  // over the whole land mass; by k=3 there is room for them to be terrain.
  const contourOp = Math.max(0, Math.min(0.5, (k - 1.4) * 0.34))
  g.selectAll('.map-contour')
    .attr('stroke-opacity', contourOp)
    .attr('stroke-width', function () {
      return (this.dataset.level === '0' ? 0.5 : 0.35) / s
    })
  g.selectAll('.map-coast').attr('stroke-width', 1.1 / s)
  g.selectAll('.map-lake').attr('stroke-width', 1.1 / s)
  g.selectAll('.map-river').attr('stroke-width', 0.8 / s)
  g.selectAll('.alt-link').attr('stroke-width', 0.8 / s)
  g.selectAll('.map-borders').attr('stroke-width', 0.5 / s)
  g.selectAll('.map-graticule').attr('stroke-width', 0.4 / s)
  g.selectAll('.seg-hit').attr('stroke-width', 12 / k) // hit zone stays screen-constant

  g.selectAll('.place-dot, .place-alt').each(function () {
    const el  = d3.select(this)
    const r0  = parseFloat(this.dataset.r0 ?? this.getAttribute('r'))
    const sw0 = parseFloat(this.dataset.sw0 ?? this.getAttribute('stroke-width'))
    el.attr('r', r0 / sp).attr('stroke-width', sw0 / sp)
  })
}

function labelBox(lx, ly, text, fontSize, ta) {
  const w = text.length * fontSize * 0.68
  const h = fontSize
  let x1 = lx
  if (ta === 'end')    x1 = lx - w
  else if (ta === 'middle') x1 = lx - w / 2
  return { x1, y1: ly - h * 0.85, x2: x1 + w, y2: ly + h * 0.2 }
}

function boxesOverlap(a, b) {
  return a.x1 < b.x2 + 2 && a.x2 > b.x1 - 2 && a.y1 < b.y2 + 2 && a.y2 > b.y1 - 2
}

const LABEL_TRIES = [
  { dx:  6, dy:  3.5, ta: 'start'  },
  { dx: -6, dy:  3.5, ta: 'end'    },
  { dx:  5, dy: -7, ta: 'start'  },
  { dx: -5, dy: -7, ta: 'end'    },
  { dx:  5, dy: 13, ta: 'start'  },
  { dx: -5, dy: 13, ta: 'end'    },
  { dx:  0, dy: -9, ta: 'middle' },
  { dx:  0, dy: 14, ta: 'middle' },
]

function greedyLabelPos(cx, cy, text, fontSize, placed) {
  for (const { dx, dy, ta } of LABEL_TRIES) {
    const box = labelBox(cx + dx, cy + dy, text, fontSize, ta)
    if (!placed.some(b => boxesOverlap(box, b))) {
      placed.push(box)
      return { lx: cx + dx, ly: cy + dy, ta }
    }
  }
  return { lx: cx + LABEL_TRIES[0].dx, ly: cy + LABEL_TRIES[0].dy, ta: LABEL_TRIES[0].ta }
}

// ── Ternary search: arc length at closest point to (tx, ty) on pathNode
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
function waypointArcLengths(pathNode, pts, total) {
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

function getLocationAtYear(year, placeById) {
  // Periods overlap in time (Abraham dies when the twins are fifteen), so the
  // traveller follows the latest-starting period that contains the year.
  const candidates = data.periods.filter(p => p.dateRange).reverse()
  for (const period of candidates) {
    if (year < period.dateRange[0] || year > period.dateRange[1]) continue
    const wps = period.waypoints.filter(wp => placeById[wp.placeId]?.coords)
    if (!wps.length) continue
    const before = [...wps].reverse().find(wp => wp.year <= year)
    const after   = wps.find(wp => wp.year > year)
    if (!before && !after) continue
    if (!before) return placeById[after.placeId].coords
    if (!after)  return placeById[before.placeId].coords
    const t = (year - before.year) / (after.year - before.year)
    const [blon, blat] = placeById[before.placeId].coords
    const [alon, alat] = placeById[after.placeId].coords
    return [blon + (alon - blon) * t, blat + (alat - blat) * t]
  }
  return null
}

// Canaan, roughly Dan to Beersheba and the Jordan: the patriarchs' home ground,
// where stops sit a few kilometres apart and the camera has to come in close.
const inCanaan = ([lon, lat]) => lon >= 34.2 && lon <= 36.4 && lat >= 30.6 && lat <= 33.4

function getPlayZoom(location) {
  if (!location) return 1.2
  return inCanaan(location) ? 3.2 : 1.6
}

// How close to come in when the reader or search pans to a place. Regions are
// lands, not points, so they get a wider frame.
// Outside Canaan the places are far apart and the ground has little to show
// until the river and terrain layers land, so the frame stays wider there —
// enough to keep a coastline or a neighbouring place in view.
function panScaleFor(place) {
  if (place.kind === 'region') return 1.8
  return inCanaan(place.coords) ? 4.5 : 2.2
}

// Scale bar showing a fixed reference in the bottom-right corner
function ScaleBar({ projection, theme, fitMode }) {
  const barColor = MAP_INK[theme === 'light' ? 'light' : 'dark'].scale
  const TARGET_KM = 200
  const R = 6371
  // Pixel width for TARGET_KM at the map's centre latitude (~33°N)
  const centerLat = 33 * Math.PI / 180
  const dLon = (TARGET_KM / R) / Math.cos(centerLat) * (180 / Math.PI)
  const [x0] = projection([38, 33])
  const [x1] = projection([38 + dLon, 33])
  const barW = Math.round(x1 - x0)

  // Position in SVG units, bottom-right
  const bx = W - barW - 40
  const by = H - 28

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio={`xMidYMid ${fitMode}`}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      <line x1={bx} y1={by} x2={bx + barW} y2={by} stroke={barColor} strokeWidth={1.5} />
      <line x1={bx} y1={by - 5} x2={bx} y2={by + 5} stroke={barColor} strokeWidth={1.5} />
      <line x1={bx + barW} y1={by - 5} x2={bx + barW} y2={by + 5} stroke={barColor} strokeWidth={1.5} />
      <text x={bx + barW / 2} y={by - 8} textAnchor="middle"
        fontFamily="Cinzel, serif" fontSize={9} letterSpacing={2} fill={barColor}>
        {TARGET_KM} KM
      </text>
    </svg>
  )
}

const CERTAINTY_SUB = {
  traditional: 'traditional site',
  contested: 'location contested',
  approximate: 'approximate',
}

export default function MapView({
  activePeriods,
  selectedEventId,
  timelineYear,
  // The stop the atlas's previous / next buttons landed on (a waypoint), or null
  storyWaypoint = null,
  hoveredPlaceId,
  onPlaceHover,
  onPlaceClick,
  isPlaying,
  detailPeriodId,
  onMapReady,
  theme,
  initialFocus,
  // The reader's focus: when set, only these places are labelled (and at every
  // zoom), so a day in Canaan names its own handful of sites instead of all
  // forty. Dots still draw for everything. null = the atlas's tiered labels.
  labelPlaceIds = null,
  // How the 1200×680 viewBox fits its container. 'meet' letterboxes so the whole
  // frame shows — right for the Atlas, whose container is landscape. The reader
  // gives the map a tall half-width column, where 'meet' would letterbox a
  // landscape viewBox into a portrait box and leave a 237px dead band above and
  // below; 'slice' fills and crops instead.
  fitMode = 'meet',
}) {
  const isLight = theme === 'light'
  const ink = MAP_INK[isLight ? 'light' : 'dark']
  const svgRef      = useRef(null)
  const mapGRef     = useRef(null)
  const containerRef = useRef(null)
  const kRef        = useRef(1)
  const zoomRef     = useRef(null)
  const lineDataRef = useRef({})   // period.id → { node, total, wps, wpLengths }
  const lastPanRef  = useRef(0)

  const [tooltipPlace,   setTooltipPlace]   = useState(null)
  const [tooltipPos,    setTooltipPos]    = useState({ x: 0, y: 0 })
  const [segmentTip,    setSegmentTip]    = useState(null)  // { from, to, km, x, y }


  // 50m atlas ships in the bundle for first paint; a Fertile-Crescent-cropped
  // 10m basemap lazy-loads during idle and swaps in for crisper coastlines.
  //
  // The crop matters for more than filesize. The full 10m land set draws as a
  // path of millions of characters, almost all of it off-frame. Because
  // `land`/`borders` are in the render effect's deps and that effect opens with
  // selectAll('*').remove(), the swap tears down and rebuilds the entire map, and
  // rasterising the uncropped path made the rebuild visible for seconds. Cropped,
  // the swap is imperceptible. See scripts/crop-basemap.mjs.
  //
  // `water` and `terrain` are the slots for the Fertile Crescent rivers and
  // relief (January). Jesus's World's Levant-only layers were dropped rather than
  // shown patchily at this scale; until the new generators land both stay null
  // and the map draws without them.
  const [hiBasemap, setHiBasemap] = useState(null)
  const water = null
  const terrain = null
  useEffect(() => {
    let cancelled = false
    const load = () => {
      import('../data/basemap-crescent.json')
        .then(m => { if (!cancelled) setHiBasemap(m.default ?? m) })
        .catch(() => {}) // 50m stays if the fetch fails
    }
    const ric = window.requestIdleCallback
    const id = ric ? ric(load, { timeout: 8000 }) : setTimeout(load, 3000)
    return () => {
      cancelled = true
      ;(ric ? window.cancelIdleCallback : clearTimeout)(id)
    }
  }, [])

  // The cropped basemap ships as plain GeoJSON, already rewound at build time —
  // no topojson.feature/mesh and no runtime rewind on that path.
  const land = useMemo(
    () => hiBasemap?.land
      ?? topojson.feature(countries50m, countries50m.objects.land),
    [hiBasemap]
  )
  const borders = useMemo(
    () => hiBasemap?.borders
      ?? topojson.mesh(countries50m, countries50m.objects.countries, (a, b) => a !== b),
    [hiBasemap]
  )
  // Genesis's theatre is the Fertile Crescent: Ur (46.1E 31.0N) to the Nile
  // delta (31E), Haran (36.9N) and the mountains of Ararat (39.7N) at the top.
  // At k=1 this frames roughly lon 25.7–51.3, lat 27.8–39.8, so all four ends
  // of the story are on screen at once.
  const projection = useMemo(
    () => d3.geoMercator().center([38.5, 33.8]).scale(2700).translate([W / 2, H / 2]),
    []
  )
  const pathGen = useMemo(() => d3.geoPath(projection), [projection])

  const placeById = useMemo(() => {
    const map = {}
    data.places.forEach(c => { map[c.id] = c })
    return map
  }, [])


  // Mirror of timelineYear for the render effect (which must not re-run per frame)
  const timelineYearRef = useRef(timelineYear)
  const storyWaypointRef = useRef(storyWaypoint)
  useEffect(() => { timelineYearRef.current = timelineYear }, [timelineYear])
  useEffect(() => { storyWaypointRef.current = storyWaypoint }, [storyWaypoint])
  const markerRef = useRef(null)
  // Handlers ride refs: the reader passes inline no-ops, and putting them in the
  // render effect's deps would tear down and rebuild the whole map every render.
  const onPlaceClickRef = useRef(onPlaceClick)
  const onPlaceHoverRef = useRef(onPlaceHover)
  useEffect(() => {
    onPlaceClickRef.current = onPlaceClick
    onPlaceHoverRef.current = onPlaceHover
  })

  // Sea vs land per route segment — sampled with spherical point-in-polygon
  // against the 50m land (always bundled; independent of the lazy basemap swap),
  // so the classification never shifts when the crisper basemap arrives.
  // A leg is a sea crossing if it leaves the land mass *or* crosses inland
  // water. In Jesus's World the second half was missing until the water layer
  // existed, and 0 of 42 legs classified as sea. No Genesis itinerary crosses
  // open water, so every leg should come back 'land' — worth re-checking once
  // the Fertile Crescent water layer lands.
  const segModes = useMemo(() => {
    const landTest = topojson.feature(countries50m, countries50m.objects.land)
    const lakePolys = (water?.lakes ?? []).map(l => ({
      type: 'Feature', properties: {},
      geometry: { type: 'Polygon', coordinates: l.rings },
    }))
    const inLake = pt => lakePolys.some(f => d3.geoContains(f, pt))
    const onLand = pt => landTest.features.some(f => d3.geoContains(f, pt)) && !inLake(pt)
    const modes = {}
    data.periods.forEach(j => {
      const wps = j.waypoints
        .filter((wp, i) => i === 0 || wp.placeId !== j.waypoints[i - 1].placeId)
        .filter(wp => placeById[wp.placeId]?.coords) // Eden and Nod have none
      for (let i = 0; i < wps.length - 1; i++) {
        const a = placeById[wps[i].placeId].coords
        const b = placeById[wps[i + 1].placeId].coords
        let sea = 0
        ;[0.25, 0.5, 0.75].forEach(t => {
          if (!onLand([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) sea++
        })
        modes[`${j.id}:${i}`] = sea >= 2 ? 'sea' : 'land'
      }
    })
    return modes
  }, [placeById, water])

  const lineGen = useMemo(() =>
    d3.line()
      .x(d => projection(placeById[d.placeId].coords)[0])
      .y(d => projection(placeById[d.placeId].coords)[1])
      .curve(d3.curveCatmullRom.alpha(1)), // chordal — less overshoot at sharp turns than 0.5
  [projection, placeById])

  // ── Zoom — runs once on mount ──────────────────────────────────────────
  useEffect(() => {
    const svg  = d3.select(svgRef.current)
    const mapG = d3.select(mapGRef.current)

    const zoom = d3.zoom()
      .scaleExtent([K_MIN, K_MAX])
      .on('zoom', event => {
        const t = event.transform
        kRef.current = t.k
        mapG.attr('transform', t)
        applyZoomStyling(mapGRef.current, t.k)
      })

    zoomRef.current = zoom
    svg.call(zoom)
    svg.on('dblclick.zoom', null)

    // Curated first load: settle on the Galilee cluster instead of the full dark
    // strip with nothing lit. Applied synchronously (no transition) — the app is
    // mounted behind the hero from the very first paint (see Root.jsx), so by the
    // time a visitor actually sees the map it should already be sitting still here,
    // not mid-animation from an intro no one watched.
    if (initialFocus) {
      const [ix, iy] = projection([initialFocus.lon, initialFocus.lat])
      const ik = initialFocus.scale ?? 2
      // anchorX defaults right-of-center: FilterPanel overlays the left ~18% of the
      // map, so a true W/2 center reads as off-balance in the space actually visible.
      const ax = (initialFocus.anchorX ?? 0.58) * W
      const it = d3.zoomIdentity.translate(ax - ik * ix, H / 2 - ik * iy).scale(ik)
      homeTransformRef.current = it
      kRef.current = ik
      svg.call(zoom.transform, it)
    }

    // Expose panToPlace so App (search) and the Reader (scroll) can call it.
    // `coveredBelow` is how many screen pixels a card hides at the map's foot;
    // the place is centred in what is left.
    onMapReady?.((placeId, { coveredBelow = 0 } = {}) => {
      const place = placeById[placeId]
      if (!place?.coords || !zoomRef.current || !svgRef.current) return
      const [px, py] = projection(place.coords)
      const svgEl = svgRef.current
      // Centre in viewBox units, not screen pixels. The transform is applied to a
      // <g> inside the SVG, so it lives in the viewBox's coordinate space, while
      // getBoundingClientRect() reports CSS pixels — mixing them put the target
      // 80 units right of centre on a 1360px-wide atlas, and a quarter of the
      // frame off once the reader narrowed the map to half width. `initialFocus`
      // above already anchors against W, which is the correct space.
      const scale = panScaleFor(place)
      const lift = coveredBelow / 2 / (svgEl.getScreenCTM()?.d || 1)
      const t = d3.zoomIdentity.translate(W / 2 - scale * px, H / 2 - lift - scale * py).scale(scale)
      // A play-mode pan still in flight would fight this one for the frame
      d3.select(svgEl).interrupt('pan').transition('search-pan').duration(700).call(zoomRef.current.transform, t)
    })

    return () => svg.on('.zoom', null)
    // Mount-only by design: re-running would rebuild the zoom behaviour and
    // reset the user's pan. projection/placeById are memoised with no deps, and
    // initialFocus/onMapReady are read once, at mount, on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Map render — re-runs when data or props change ─────────────────────
  useEffect(() => {
    const mapG = d3.select(mapGRef.current)
    mapG.selectAll('*').remove()
    lineDataRef.current = {}

    // Halo behind labels — sits between the theme's land and sea tones
    const haloColor = ink.halo

    // ── Graticule
    mapG.append('path')
      .datum(d3.geoGraticule().step([5, 5])())
      .attr('d', pathGen)
      .attr('class', 'map-graticule')
      .attr('fill', 'none')
      .attr('stroke', ink.graticule)
      .attr('stroke-width', 0.5)
      .attr('opacity', 0.4)

    // ── Land
    const landPathD = pathGen(land)
    mapG.append('path')
      .attr('d', landPathD)
      .attr('fill', ink.land)
      .attr('stroke', 'none')

    // ── Terrain relief — impressionistic elevation shading, clipped to the land
    // silhouette, standing in until the Fertile Crescent hillshade is built. The
    // story's geography is a ring of highlands around a lowland arc: the Taurus
    // and the Armenian highlands to the north, the Zagros to the east, the
    // Lebanon and the Judean hills along the west, Sinai's granite to the south —
    // with the Tigris–Euphrates plain and the Jordan rift low between them. Soft
    // radial gradients only: this is a sketch of where the high ground is, not a
    // claim of surveyed contours.
    mapG.append('clipPath').attr('id', 'map-relief-clip')
      .append('path').attr('d', landPathD)
    const reliefG = mapG.append('g')
      .attr('clip-path', 'url(#map-relief-clip)')
      .style('pointer-events', 'none')

    // A near-black hollow reads as depth on the dark theme's already-dark land,
    // but the same treatment on parchment reads as a dirty stain — light mode gets
    // a lighter slate at a fraction of the weight.
    const RIFT_MULT = isLight ? 0.45 : 1
    const RELIEF_HIGHLANDS = [
      // [lon, lat, radiusPx at k=1, weight]
      // Kept faint: at the opening view these are a hint of high ground, and
      // any stronger they read as fog blotches rather than terrain.
      [37.6, 37.9, 120, 0.08],  // Taurus
      [43.2, 39.0, 140, 0.09],  // Armenian highlands (Urartu)
      [46.8, 34.6, 150, 0.08],  // Zagros
      [35.9, 34.0, 45, 0.08],   // Lebanon and Anti-Lebanon
      [35.15, 31.7, 26, 0.08],  // Judean and Samarian hills
      [35.85, 31.0, 40, 0.07],  // Transjordan plateau (Moab, Edom)
      [33.9, 28.7, 60, 0.08],   // Sinai massif
    ]
    const RELIEF_RIFT = [
      [35.48, 31.5, 14, 0.30 * RIFT_MULT],  // Dead Sea — the lowest land on earth
      [35.56, 32.2, 10, 0.16 * RIFT_MULT],  // Jordan valley
    ]
    const relief = (list, color, prefix) => list.forEach(([lon, lat, r, op], i) => {
      const [x, y] = projection([lon, lat])
      const gid = `${prefix}-${i}`
      const grad = reliefG.append('radialGradient').attr('id', gid)
      grad.append('stop').attr('offset', '0%').attr('stop-color', color).attr('stop-opacity', op)
      grad.append('stop').attr('offset', '100%').attr('stop-color', color).attr('stop-opacity', 0)
      reliefG.append('circle').attr('cx', x).attr('cy', y).attr('r', r).attr('fill', `url(#${gid})`)
    })
    relief(RELIEF_HIGHLANDS, ink.highland, 'relief-hi')
    relief(RELIEF_RIFT, ink.rift, 'relief-rift')

    // ── Coastline stroke — sharpens the sea/land edge
    mapG.append('path')
      .attr('d', landPathD)
      .attr('class', 'map-coast')
      .attr('fill', 'none')
      .attr('stroke', ink.coast)
      .attr('stroke-width', 1.1)
      .attr('stroke-opacity', 0.9)

    // Route cast shadow. This is the timeline's `cast` doing the same job here.
    // The sheen and bevel do NOT transfer: those light a *shape*, and SVG cannot
    // run a gradient across a stroke's thickness — a gradient on a stroke maps to
    // the path's bounding box, along its length rather than across it. Depth on a
    // line has to come from stacked strokes and a shadow instead.
    const defsSel = mapG.append('defs')
    defsSel.append('filter')
      .attr('id', 'route-cast')
      .attr('x', '-40%').attr('y', '-40%').attr('width', '180%').attr('height', '180%')
      .append('feDropShadow')
      .attr('dx', 0).attr('dy', 0.55).attr('stdDeviation', 0.7)
      .attr('flood-color', ink.castFlood)
      .attr('flood-opacity', isLight ? 0.3 : 0.55)

    // ── Hillshade + contours + inland water: slots for the January generators
    // (Fertile Crescent terrain at z7–8; the Euphrates, Tigris, Nile, Jordan and
    // Dead Sea, with modern reservoirs excluded). Both are null until then.
    if (terrain?.hillshade) {
      const hs = terrain.hillshade
      const [hx0, hy0] = projection([hs.bounds.west, hs.bounds.north])
      const [hx1, hy1] = projection([hs.bounds.east, hs.bounds.south])
      mapG.append('image')
        .attr('class', 'map-hillshade')
        .attr('href', hs.src)
        .attr('x', hx0).attr('y', hy0)
        .attr('width', hx1 - hx0).attr('height', hy1 - hy0)
        .attr('preserveAspectRatio', 'none')
        .attr('opacity', isLight ? 0.3 : 0.42)
        .style('mix-blend-mode', isLight ? 'multiply' : 'soft-light')
        .attr('pointer-events', 'none')
    }
    if (terrain?.levels) {
      const contourG = mapG.append('g').attr('class', 'map-contours')
      terrain.levels.forEach(({ level, lines }) => {
        if (!lines?.length) return
        contourG.append('path')
          .attr('class', 'map-contour')
          .attr('data-level', level)
          .attr('d', pathGen({ type: 'MultiLineString', coordinates: lines }))
          .attr('fill', 'none')
          .attr('stroke', ink.coast)
          .attr('stroke-width', level === 0 ? 0.5 : 0.35)
          .attr('stroke-linejoin', 'round')
          .attr('stroke-opacity', 0)   // zoom decides; see applyZoomStyling
      })
    }
    if (water) {
      const waterG = mapG.append('g').attr('class', 'map-water')
      water.lakes?.forEach(lake => {
        waterG.append('path')
          .attr('class', 'map-lake')
          .attr('data-lake', lake.id)
          .attr('d', pathGen({ type: 'Polygon', coordinates: lake.rings }))
          .attr('fill', ink.sea)
          .attr('fill-opacity', 0.95)
          .attr('stroke', ink.coast)
          .attr('stroke-width', 1.1)
          .attr('stroke-opacity', 0.9)
      })
      water.rivers?.forEach(river => {
        waterG.append('path')
          .attr('class', 'map-river')
          .attr('data-river', river.id)
          .attr('d', pathGen({ type: 'MultiLineString', coordinates: river.lines }))
          .attr('fill', 'none')
          .attr('stroke', ink.coast)
          .attr('stroke-width', 0.8)
          .attr('stroke-opacity', 0.85)
          .attr('stroke-linecap', 'round')
          .attr('stroke-linejoin', 'round')
      })
    }

    // ── Country borders — modern, so anachronistic here: kept faint and low.
    mapG.append('path')
      .datum(borders)
      .attr('d', pathGen)
      .attr('class', 'map-borders')
      .attr('fill', 'none')
      .attr('stroke', ink.border)
      .attr('stroke-width', 0.5)
      .attr('stroke-opacity', 0.6)

    // ── Period routes
    const linesG = mapG.append('g')

    const selectedEvent = selectedEventId
      ? data.events.find(b => b.id === selectedEventId)
      : null

    data.periods.forEach(period => {
      const colors = PERIOD_COLORS[period.id]
      if (!colors) return

      const isActive      = activePeriods.has(period.id)
      const isEventPeriod = selectedEvent && period.id === selectedEvent.periodId

      let baseOpacity
      if (selectedEvent) {
        baseOpacity = isEventPeriod ? 0.3 : 0
      } else {
        baseOpacity = isActive ? 0.85 : 0
      }

      // Casing in a darker cast of the route's own hue, never black: a black rim
      // reads as a sticker laid on the map, and where two routes cross one rim
      // slices through the other's colour. Toward the ground in both themes.
      const caseColor = tint(colors.primary, ink.caseToward, 0.55)

      const waypoints = period.waypoints
        .filter((wp, i) => i === 0 || wp.placeId !== period.waypoints[i - 1].placeId)
        .filter(wp => placeById[wp.placeId]?.coords)

      // The undated primeval period has no itinerary and so no route.
      if (waypoints.length < 2) return

      // Spine — invisible geometry carrier for arc lengths, sampling, and the
      // traveller marker
      const spine = linesG.append('path')
        .attr('class', 'route-spine')
        .datum(waypoints)
        .attr('d', lineGen)
        .attr('fill', 'none')
        .attr('stroke', 'none')

      const node  = spine.node()
      const total = node.getTotalLength()
      const wpLengths = waypointArcLengths(
        node,
        waypoints.map(wp => projection(placeById[wp.placeId].coords)),
        total,
      )

      // Visible route: one sampled sub-path per waypoint pair — sea legs dashed,
      // land legs solid over a casing.
      const glowG = linesG.append('g').attr('pointer-events', 'none')
      const caseG = linesG.append('g').attr('filter', 'url(#route-cast)')
      const segG  = linesG.append('g')
      const hiG   = linesG.append('g')
      const segs = []
      const dStrings = []
      for (let i = 0; i < waypoints.length - 1; i++) {
        const l0 = wpLengths[i], l1 = wpLengths[i + 1]
        if (l1 - l0 < 0.5) { dStrings.push(null); continue }
        const d = samplePath(node, l0, l1)
        dStrings.push(d)
        const segLen = l1 - l0
        const dash = segModes[`${period.id}:${i}`] === 'sea' ? [4, 3.2] : null
        let caseEl = null
        let glowEl = null
        if (!dash) {
          glowEl = glowG.append('path')
            .attr('class', 'route-glow')
            .attr('d', d)
            .attr('fill', 'none')
            .attr('stroke', colors.primary)
            .attr('stroke-width', 6.4)
            .attr('stroke-linecap', 'round')
            .attr('stroke-linejoin', 'round')
            .attr('stroke-dasharray', `${segLen} ${segLen}`)
            .node()
          caseEl = caseG.append('path')
            .attr('class', 'route-case')
            .attr('d', d)
            .attr('fill', 'none')
            .attr('stroke', caseColor)
            .attr('stroke-width', 3.6)
            .attr('stroke-opacity', 0.95)
            .attr('stroke-linecap', 'round')
            .attr('stroke-linejoin', 'round')
            .attr('stroke-dasharray', `${segLen} ${segLen}`)
            .node()
        }
        // Lit top edge — the same path redrawn thinner, lighter, and nudged up
        // half a unit. With the casing below and the body between, the three
        // strokes read as a rounded section rather than a flat ribbon.
        let hiEl = null
        if (!dash) {
          hiEl = hiG.append('path')
            .attr('class', 'route-hi')
            .attr('d', d)
            .attr('fill', 'none')
            .attr('stroke', tint(colors.primary, ink.inkToward, 0.5))
            .attr('stroke-width', 0.85)
            .attr('stroke-linecap', 'round')
            .attr('stroke-linejoin', 'round')
            .attr('stroke-dasharray', `${segLen} ${segLen}`)
            .attr('transform', 'translate(0,-0.45)')
            .node()
        }

        const el = segG.append('path')
          .attr('class', 'route-line')
          .attr('data-period', period.id)
          .attr('data-mode', dash ? 'sea' : 'land')
          .attr('data-leg', `${waypoints[i].placeId}->${waypoints[i + 1].placeId}`)
          .attr('d', d)
          .attr('fill', 'none')
          .attr('stroke', colors.primary)
          .attr('stroke-width', 2)
          .attr('stroke-linecap', dash ? 'butt' : 'round')
          .attr('stroke-linejoin', 'round')
        if (!dash) el.attr('stroke-dasharray', `${segLen} ${segLen}`)
        segs.push({ el: el.node(), caseEl, hiEl, glowEl, l0, l1, dash })
      }

      // Direction-of-travel arrows: at the middle of each leg (a few on the
      // long ones), never on a stop.
      const chevG = linesG.append('g').attr('pointer-events', 'none')
      const chevrons = []
      const arrowFill = tint(colors.primary, ink.inkToward, 0.5)
      // A there-and-back pair of legs (to Egypt and home again) runs over the
      // same ground, and two opposed arrows at the same middle print as a star.
      // Such an arrow slides along its leg to a third or two-thirds instead.
      const placed = []
      segs.forEach(seg => {
        const legLen = seg.l1 - seg.l0
        if (legLen < ARROW_MIN_LEG) return
        const n = Math.max(1, Math.round(legLen / ARROW_EVERY))
        for (let a = 0; a < n; a++) {
          let l = null, p = null
          for (const f of [0.5, 0.3, 0.7]) {
            const cand = seg.l0 + legLen * (a + f) / n
            if (wpLengths.some(wl => Math.abs(wl - cand) < 12)) continue
            const pt = node.getPointAtLength(cand)
            if (placed.some(q => (q.x - pt.x) ** 2 + (q.y - pt.y) ** 2 < 14 * 14)) continue
            l = cand; p = pt; break
          }
          if (l === null) continue
          placed.push(p)
          const p2 = node.getPointAtLength(Math.min(total, l + 1.5))
          const angle = Math.atan2(p2.y - p.y, p2.x - p.x) * 180 / Math.PI
          const chev = chevG.append('path')
            .attr('class', 'route-chevron')
            .attr('d', ARROW_D)
            .attr('fill', arrowFill)
            .attr('stroke', caseColor)
            .attr('stroke-width', 0.9)
            .attr('stroke-linejoin', 'round')
            .attr('paint-order', 'stroke')
            .attr('opacity', 0)
          chev.node().dataset.x = p.x.toFixed(2)
          chev.node().dataset.y = p.y.toFixed(2)
          chev.node().dataset.a = angle.toFixed(1)
          chevrons.push({ el: chev.node(), len: l })
        }
      })

      const jd = { node, total, wps: waypoints, wpLengths, colors, baseOpacity, segs, chevrons,
                   segG: segG.node(), caseG: caseG.node(), hiG: hiG.node(), glowG: glowG.node() }
      lineDataRef.current[period.id] = jd

      // Initial reveal for the current scrub year (or full route when idle)
      const st = revealStateFor(period, jd, timelineYearRef.current, isActive, storyWaypointRef.current)
        ?? { len: total, op: baseOpacity }
      applyRevealState(jd, st.len, st.op)

      // Invisible per-segment hit targets for distance hover
      if (isActive && baseOpacity > 0) {
        for (let i = 0; i < waypoints.length - 1; i++) {
          const placeA = placeById[waypoints[i].placeId]
          const placeB = placeById[waypoints[i + 1].placeId]
          if (!placeA || !placeB) continue
          const segWps = [waypoints[i], waypoints[i + 1]]
          linesG.append('path')
            .attr('class', 'seg-hit')
            .attr('d', dStrings[i] ?? lineGen(segWps))
            .attr('fill', 'none')
            .attr('stroke', 'transparent')
            .attr('stroke-width', 12)
            .attr('cursor', 'crosshair')
            .on('mouseover', function(event) {
              const rect = containerRef.current?.getBoundingClientRect()
              if (!rect) return
              const km = haversineKm(placeA.coords, placeB.coords)
              setSegmentTip({
                from: placeA.name,
                to:   placeB.name,
                km,
                x: event.clientX - rect.left,
                y: event.clientY - rect.top,
              })
            })
            .on('mousemove', function(event) {
              const rect = containerRef.current?.getBoundingClientRect()
              if (!rect) return
              setSegmentTip(t => t ? { ...t, x: event.clientX - rect.left, y: event.clientY - rect.top } : t)
            })
            .on('mouseout', function() {
              setSegmentTip(null)
            })
        }
      }

      if (isEventPeriod && selectedEvent && selectedEvent.year != null) {
        // The one leg of the route the event falls on, bracketed by year with no
        // padding (Jesus's World's old ±0.5-year pad selected most of a period).
        // An event dated exactly at a stop shows the leg arriving there, or the
        // leg leaving the period's first stop.
        const y = selectedEvent.year
        const last = waypoints.length - 1
        let startIdx = waypoints.reduce((acc, wp, i) => wp.year <= y ? i : acc, -1)
        let endIdx   = waypoints.findIndex(wp => wp.year >= y)
        if (startIdx < 0) startIdx = 0
        if (endIdx   < 0) endIdx   = last
        if (startIdx >= endIdx) {
          startIdx = Math.max(0, Math.min(startIdx, last) - 1)
          endIdx   = Math.min(last, startIdx + 1)
        }
        const segWps = waypoints.slice(startIdx, endIdx + 1)

        if (segWps.length >= 2) {
          linesG.append('path')
            .datum(segWps)
            .attr('d', lineGen)
            .attr('fill', 'none')
            .attr('stroke', colors.primary)
            .attr('stroke-width', 3.5)
            .attr('stroke-opacity', isActive ? 0.9 : 0.5)
            .attr('stroke-linecap', 'round')
            .attr('stroke-linejoin', 'round')
        }
      }
    })

    // ── The selected event's place, ringed. Undated events and events at an
    // unlocatable place (the Fall, in Eden) have nothing to ring.
    const glowG = mapG.append('g').attr('pointer-events', 'none')
    const eventPlace = selectedEvent?.placeId ? placeById[selectedEvent.placeId] : null
    if (eventPlace?.coords) {
      const [wx, wy] = projection(eventPlace.coords)
      glowG.append('circle')
        .attr('cx', wx).attr('cy', wy).attr('r', 18)
        .attr('fill', 'none')
        .attr('stroke', ink.glow).attr('stroke-width', 1)
        .attr('class', 'event-glow-outer')
      glowG.append('circle')
        .attr('cx', wx).attr('cy', wy).attr('r', 12)
        .attr('fill', 'none')
        .attr('stroke', ink.glow).attr('stroke-width', 2)
        .attr('class', 'event-glow')
    }

    // ── Places: dots, regions, labels
    const regionG = mapG.append('g').attr('pointer-events', 'none')
    const altG    = mapG.append('g').attr('pointer-events', 'none')
    const dotsG   = mapG.append('g')
    const labsG   = mapG.append('g').attr('pointer-events', 'none')

    // A place is "active" if any active period passes through it — on its
    // itinerary, or as the setting of one of its events — or if it is the
    // selected event's own place.
    const relevantPeriodIds = new Set([
      ...activePeriods,
      ...(selectedEvent ? [selectedEvent.periodId] : []),
    ])
    const activePlaceIds = new Set([
      ...data.periods
        .filter(p => relevantPeriodIds.has(p.id))
        .flatMap(p => p.waypoints.map(w => w.placeId)),
      ...data.events.filter(e => relevantPeriodIds.has(e.periodId)).map(e => e.placeId),
      ...data.periodEvents.filter(e => relevantPeriodIds.has(e.periodId)).map(e => e.placeId),
      ...(eventPlace ? [eventPlace.id] : []),
    ].filter(Boolean))

    // Every place the story touches is drawn (a ghost ring when its period is
    // off), except those with no coordinates — Eden and Nod get no pin at all.
    const places = data.places
      .filter(p => p.coords)
      .sort((a, b) => a.tier - b.tier)

    const placedBoxes = []

    // Regions first: an area label under everything, never a dot.
    places.filter(p => p.kind === 'region').forEach(place => {
      if (labelPlaceIds && !labelPlaceIds.has(place.id)) return
      const [x, y] = projection(place.coords)
      const isActive = activePlaceIds.has(place.id)
      regionG.append('text')
        .attr('class', 'region-label')
        .attr('data-place', place.id)
        // Tier decides how far in a region name waits before showing, like the
        // point labels: the big lands at the opening view, the small districts
        // once there is room for them.
        .attr('data-kmin', labelPlaceIds || place.tier === 1 ? 0 : place.tier === 2 ? 1.8 : 3.2)
        .attr('x', x).attr('y', y)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-family', 'Cormorant Garamond, serif')
        .attr('font-style', 'italic')
        .attr('font-weight', 600)
        .attr('font-size', 13)
        .attr('letter-spacing', 1.8)
        .attr('fill', ink.region)
        .attr('fill-opacity', isActive ? 0.85 : 0.4)
        .attr('paint-order', 'stroke')
        .attr('stroke', haloColor)
        .attr('stroke-opacity', 0.7)
        .attr('stroke-linejoin', 'round')
        .text(place.name.toUpperCase())
    })

    places.filter(p => p.kind !== 'region').forEach(place => {
      const pt = projection(place.coords)
      if (!pt) return
      const [x, y] = pt

      const isActive = activePlaceIds.has(place.id)
      const cert = place.certainty
      // Certainty drives the mark. Secure and probable sites are solid; an
      // approximate one is an open dashed ring (the area is known, the spot is
      // not); a contested one is an open ring with its alternative drawn too.
      const open = cert === 'approximate' || cert === 'contested'

      const r    = place.tier === 1 ? 4.6 : place.tier === 2 ? 3.4 : 2.4
      const fill = !isActive || open ? 'none' : (place.tier === 1 ? ink.mark : ink.markDim)
      const fo   = isActive ? (place.tier === 1 ? 1 : place.tier === 2 ? 0.8 : 0.6) : 0
      const sw   = open ? 1.1 : (isActive ? (place.tier === 1 ? 1 : 0.5) : 0.5)
      const stroke = open && isActive ? ink.mark : (isActive ? ink.dotRim : ink.markDim)

      dotsG.append('circle')
        .attr('class', 'place-dot')
        .attr('data-place', place.id)
        .attr('data-certainty', cert)
        .attr('data-r0', r)
        .attr('data-sw0', sw)
        .attr('cx', x).attr('cy', y).attr('r', r)
        .attr('fill', fill).attr('fill-opacity', fo)
        .attr('stroke', stroke)
        .attr('stroke-width', sw)
        .attr('stroke-opacity', isActive ? 1 : 0.15)
        .attr('stroke-dasharray', cert === 'approximate' ? '1.6 1.2' : null)
        .attr('cursor', isActive ? 'pointer' : 'default')
        .on('click', function (event) {
          event.stopPropagation()
          if (isActive) onPlaceClickRef.current?.(place.id)
        })
        .on('mouseover', function(event) {
          if (!isActive) return
          const rect = containerRef.current?.getBoundingClientRect()
          if (!rect) return
          setTooltipPlace(place)
          setTooltipPos({ x: event.clientX - rect.left, y: event.clientY - rect.top })
          onPlaceHoverRef.current?.(place.id)
        })
        .on('mousemove', function(event) {
          if (!isActive) return
          const rect = containerRef.current?.getBoundingClientRect()
          if (!rect) return
          setTooltipPos({ x: event.clientX - rect.left, y: event.clientY - rect.top })
        })
        .on('mouseout', function() {
          setTooltipPlace(null)
          onPlaceHoverRef.current?.(null)
        })

      if (!isActive) return

      // A contested place shows its rival identification as a second open ring,
      // joined by a dotted line, so the map does not quietly pick a side.
      if (cert === 'contested' && place.alt?.coords) {
        const [ax, ay] = projection(place.alt.coords)
        altG.append('line')
          .attr('class', 'alt-link')
          .attr('x1', x).attr('y1', y).attr('x2', ax).attr('y2', ay)
          .attr('stroke', ink.mark).attr('stroke-opacity', 0.55)
          .attr('stroke-width', 0.8).attr('stroke-dasharray', '1 2')
        altG.append('circle')
          .attr('class', 'place-alt')
          .attr('data-place', place.id)
          .attr('data-r0', r * 0.8).attr('data-sw0', 1)
          .attr('cx', ax).attr('cy', ay).attr('r', r * 0.8)
          .attr('fill', 'none').attr('stroke', ink.mark)
          .attr('stroke-width', 1).attr('stroke-opacity', 0.7)
          .attr('stroke-dasharray', '1.4 1.2')
      }

      // Labels: greedy placement for every tier, highest tier first, so the
      // Canaan cluster (Shechem, Bethel, Moriah, Hebron within ~100 km) never
      // stacks names on top of each other. In the reader, only the day's places.
      if (labelPlaceIds && !labelPlaceIds.has(place.id)) return
      const tier = labelPlaceIds ? 1 : place.tier
      const size = tier === 1 ? 13 : tier === 2 ? 11 : 9
      const { lx, ly, ta } = greedyLabelPos(x, y, place.name, size, placedBoxes)
      const label = labsG.append('text')
        .attr('class', `place-label label-t${tier}`)
        .attr('data-place', place.id)
        .attr('data-cx', x).attr('data-cy', y).attr('data-dx', lx - x).attr('data-dy', ly - y)
        .attr('x', lx).attr('y', ly)
        .attr('text-anchor', ta)
        .attr('font-family', 'Cinzel, serif')
        .attr('font-size', size)
        .attr('fill', tier === 3 ? ink.labelDim : ink.label)
        .attr('fill-opacity', tier === 1 ? 0.9 : tier === 2 ? 0.8 : 0.75)
        .attr('paint-order', 'stroke')
        .attr('stroke', haloColor)
        .attr('stroke-opacity', 0.75)
        .attr('stroke-linejoin', 'round')
        .attr('opacity', tier === 1 ? null : 0)
      label.append('tspan').text(place.name)
      // Honesty in the label itself: a traditional site says so, and a
      // contested one says it is contested. These sit on a second line.
      const sub = CERTAINTY_SUB[cert]
      if (sub && cert !== 'approximate') {
        label.append('tspan')
          .attr('class', 'label-sub')
          .attr('x', lx)
          .attr('dy', 10)
          .attr('font-family', 'Cormorant Garamond, serif')
          .attr('font-style', 'italic')
          .attr('font-size', 8.5)
          .attr('letter-spacing', 0.4)
          .text(sub)
      }
      placedBoxes.push(labelBox(lx, ly, place.name, size, ta))
    })

    // ── Traveller marker — comet head at the reveal front (positioned by the
    // progressive effect; initial position replayed here for re-renders mid-scrub)
    const markerG = mapG.append('g')
      .attr('class', 'traveller-marker')
      .attr('display', 'none')
      .attr('pointer-events', 'none')
    markerG.append('circle')
      .attr('class', 'traveller-marker-halo')
      .attr('r', 7).attr('fill', ink.glow).attr('fill-opacity', 0.22)
    markerG.append('circle')
      .attr('class', 'traveller-marker-core')
      .attr('r', 2.8).attr('fill', ink.glow)
      .attr('stroke', ink.dotRim).attr('stroke-width', 0.9)
    markerRef.current = markerG.node()

    const yearNow = timelineYearRef.current
    if (yearNow !== null) {
      for (const period of [...data.periods].reverse()) {
        const jd2 = lineDataRef.current[period.id]
        if (!jd2 || !activePeriods.has(period.id) || !period.dateRange) continue
        if (yearNow >= period.dateRange[0] && yearNow < period.dateRange[1]) {
          const stM = revealStateFor(period, jd2, yearNow, true, storyWaypointRef.current)
          if (stM) {
            const p = jd2.node.getPointAtLength(stM.len)
            markerG.attr('display', null).attr('transform', `translate(${p.x},${p.y})`)
          }
          break
        }
      }
    }

    applyZoomStyling(mapGRef.current, kRef.current)

  }, [projection, pathGen, land, borders, water, terrain, activePeriods, selectedEventId, placeById, lineGen, theme, isLight, ink, segModes, labelPlaceIds])

  // ── Progressive reveal — synchronized to timelineYear ─────────────────
  useEffect(() => {
    const mapG = d3.select(mapGRef.current)

    // ── Place dot visibility
    const placeFirstYear = {}
    if (timelineYear !== null) {
      data.periods.forEach(period => {
        if (!activePeriods.has(period.id) || !period.dateRange) return
        period.waypoints.forEach(wp => {
          if (!placeFirstYear[wp.placeId] || wp.year < placeFirstYear[wp.placeId])
            placeFirstYear[wp.placeId] = wp.year
        })
      })
    }

    mapG.selectAll('.place-dot').each(function() {
      const placeId = d3.select(this).attr('data-place')
      const place   = placeById[placeId]
      if (!place) return
      const full = place.tier === 1 ? 1 : place.tier === 2 ? 0.8 : 0.6
      if (timelineYear === null) {
        d3.select(this).attr('fill-opacity', full)
        return
      }
      const fy      = placeFirstYear[placeId]
      // Places off every itinerary (event settings, like Sodom) stay lit: the
      // reveal only knows about the routes.
      const reached = fy === undefined || fy <= timelineYear
      d3.select(this).attr('fill-opacity', reached ? full : full * 0.2)
    })

    // ── Route reveal (per-segment: solid legs via dashoffset, dashed sea legs
    // via a constructed dasharray)
    let markerPos = null
    data.periods.forEach(period => {
      const jd = lineDataRef.current[period.id]
      if (!jd) return
      const isActive = activePeriods.has(period.id)
      const st = revealStateFor(period, jd, timelineYear, isActive, storyWaypoint)
      if (st) applyRevealState(jd, st.len, st.op)

      // The traveller rides the reveal front of the period containing the
      // current year. Periods overlap, so the later-starting one wins (the
      // forEach runs in order and overwrites).
      if (st && isActive && timelineYear !== null && period.dateRange &&
          timelineYear >= period.dateRange[0] && timelineYear < period.dateRange[1]) {
        const p = jd.node.getPointAtLength(st.len)
        markerPos = [p.x, p.y]
      }
    })

    if (markerRef.current) {
      const m = d3.select(markerRef.current)
      if (markerPos) m.attr('display', null).attr('transform', `translate(${markerPos[0]},${markerPos[1]})`)
      else m.attr('display', 'none')
    }

    // ── Map pan to follow the traveller during play (throttled)
    if (isPlaying && timelineYear !== null) {
      const now = performance.now()
      if (now - lastPanRef.current > 250 && zoomRef.current && svgRef.current) {
        lastPanRef.current = now
        const loc = getLocationAtYear(timelineYear, placeById)
        if (loc) {
          const [px, py] = projection(loc)
          const targetK  = getPlayZoom(loc)
          const tx = W / 2 - px * targetK
          const ty = H * 0.38 - py * targetK
          d3.select(svgRef.current)
            .interrupt('search-pan')
            .transition('pan').duration(600).ease(d3.easeQuadOut)
            .call(zoomRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(targetK))
        }
      }
    }

  }, [timelineYear, storyWaypoint, activePeriods, isPlaying, placeById, projection])

  // ── Period bounds zoom — fires when detailPeriodId changes ──────────
  const homeTransformRef = useRef(null)
  const prevDetailRef = useRef(detailPeriodId)
  useEffect(() => {
    const prevDetail = prevDetailRef.current
    prevDetailRef.current = detailPeriodId
    if (!zoomRef.current || !svgRef.current) return

    if (detailPeriodId === null) {
      // Only undo an actual drill-down. This branch also ran on mount, where it
      // transitioned the map straight back to identity and wiped the curated
      // `initialFocus` the mount effect had applied a few lines earlier — so the
      // atlas opened on the full dark strip at k=1, the exact thing initialFocus
      // exists to avoid, rather than framed on the opening period at k=2.
      // Guarding on "first run" is not enough: StrictMode double-invokes the
      // effect and refs survive between the two, so the second pass reset it
      // anyway. Comparing against the previous value is what actually holds.
      if (prevDetail === null) return
      // Back to the opening frame, not to identity — "Overview" should return
      // you where the atlas started, and identity is a view it never shows.
      d3.select(svgRef.current)
        .transition('zoom-to-period').duration(800).ease(d3.easeCubicInOut)
        .call(zoomRef.current.transform, homeTransformRef.current ?? d3.zoomIdentity)
      return
    }

    const period = data.periods.find(p => p.id === detailPeriodId)
    if (!period) return

    // A period's frame is its itinerary plus the settings of its events — the
    // primeval period has no itinerary at all, only Ararat and Babel.
    const coords = [
      ...period.waypoints.map(wp => wp.placeId),
      ...data.events.filter(e => e.periodId === period.id).map(e => e.placeId),
    ].map(id => placeById[id]?.coords).filter(Boolean)
    if (coords.length === 0) return

    const lons = coords.map(c => c[0])
    const lats = coords.map(c => c[1])
    // Margin is a share of the period's own extent (a flat margin either swamps
    // a small period or vanishes on a large one). The floor keeps a period
    // confined to Canaan from zooming in past any context.
    const padLon = Math.max((Math.max(...lons) - Math.min(...lons)) * 0.12, 0.4)
    const padLat = Math.max((Math.max(...lats) - Math.min(...lats)) * 0.12, 0.4)

    const [x0, y0] = projection([Math.min(...lons) - padLon, Math.max(...lats) + padLat])
    const [x1, y1] = projection([Math.max(...lons) + padLon, Math.min(...lats) - padLat])
    const raw = 0.9 / Math.max((x1 - x0) / W, (y1 - y0) / H)
    const scale = Math.max(K_MIN, Math.min(K_AUTO_MAX, raw))
    const tx = W / 2 - scale * (x0 + x1) / 2
    const ty = H / 2 - scale * (y0 + y1) / 2

    d3.select(svgRef.current)
      .transition('zoom-to-period').duration(800).ease(d3.easeCubicInOut)
      .call(zoomRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(scale))

  }, [detailPeriodId, projection, placeById])

  // ── Hover from elsewhere (a timeline stop, the reader's current place) →
  // glow the place on the map. Set as attributes with no transition: the
  // Claude browser pane runs with document.hidden, where d3 transitions may
  // never finish, and the reader drives this on every scroll stop anyway.
  // Regions carry no dot, so their label brightens instead.
  useEffect(() => {
    if (!mapGRef.current) return
    const g = d3.select(mapGRef.current)
    const k = kRef.current
    const sp = k <= K_MARK_CAP ? Math.pow(k, 0.6) : k / MARK_CAP_S

    g.selectAll('.place-dot').each(function() {
      const el = d3.select(this)
      const on = el.attr('data-place') === hoveredPlaceId
      if (on) {
        el.raise()
          .attr('data-hot', '1')
          .attr('filter', 'url(#place-glow)')
          .attr('stroke', ink.glow)
          .attr('stroke-width', 2 / sp)
          .attr('stroke-opacity', 1)
      } else if (this.dataset.hot) {
        delete this.dataset.hot
        el.attr('filter', null)
          .attr('stroke', this.dataset.certainty === 'approximate' || this.dataset.certainty === 'contested' ? ink.mark : ink.dotRim)
          .attr('stroke-width', +this.dataset.sw0 / sp)
      }
    })
    g.selectAll('.region-label').each(function() {
      d3.select(this).attr('fill', this.dataset.place === hoveredPlaceId ? ink.glow : ink.region)
    })
  }, [hoveredPlaceId, ink, theme, activePeriods, selectedEventId])

  return (
    <div ref={containerRef} className="map-svg-wrapper" style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio={`xMidYMid ${fitMode}`}
        style={{ width: '100%', height: '100%' }}
      >
        <defs>
          {/* Room for the whole blur: a tighter region cut the glow off square */}
          <filter id="place-glow" x="-250%" y="-250%" width="600%" height="600%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width={W} height={H} fill={ink.sea} />
        <g ref={mapGRef} />
      </svg>

      {/* Scale bar — fixed 200 km reference, bottom-right */}
      <ScaleBar projection={projection} theme={theme} fitMode={fitMode} />

      {segmentTip && !tooltipPlace && (
        <div className="place-tooltip" style={{
          position: 'absolute',
          left: segmentTip.x + 16,
          top:  segmentTip.y - 12,
          pointerEvents: 'none',
        }}>
          <div className="place-tooltip__name" style={{ fontSize: 11 }}>
            {segmentTip.from} → {segmentTip.to}
          </div>
          <div className="place-tooltip__desc" style={{ fontSize: 13, marginBottom: 0 }}>
            ~{segmentTip.km.toLocaleString()} km
          </div>
        </div>
      )}

      {tooltipPlace && (
        <div className="place-tooltip" style={{
          position: 'absolute',
          left: tooltipPos.x + 16,
          top:  tooltipPos.y - 12,
          pointerEvents: 'none',
        }}>
          <div className="place-tooltip__name">{tooltipPlace.name}</div>
          {tooltipPlace.modernName && (
            <div className="place-tooltip__modern">{tooltipPlace.modernName}</div>
          )}
          <div className={`place-tooltip__cert place-tooltip__cert--${tooltipPlace.certainty}`}>
            {data.certaintyKey[tooltipPlace.certainty] ?? tooltipPlace.certainty}
          </div>
          <div className="place-tooltip__desc">{tooltipPlace.identification}</div>
          {tooltipPlace.ref && (
            <div className="place-tooltip__ref">{tooltipPlace.ref}</div>
          )}
        </div>
      )}
    </div>
  )
}
