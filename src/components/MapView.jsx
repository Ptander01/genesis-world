import { useRef, useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import * as topojson from 'topojson-client'
import countries50m from 'world-atlas/countries-50m.json'
import data from '../data/genesis-data.json'
import relief from '../data/relief.json'
import { MAP_INK } from '../lib/mapInk'
import {
  REGION_TYPE, SITE_TYPE, SUB_TYPE, WATER_TYPE, layoutLabels, measureLabels,
} from '../lib/labelLayout.js'
import {
  CERTAINTY_SUB, activePlaces, eventLeg, firstYears, placeById, revealStateFor, rivalsOf,
  routeStops, tint, waypointArcLengths,
} from '../lib/routes'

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

// ── Route segment helpers (sea/land split rendering + progressive reveal) ──

// Sample a sub-range of a path into a polyline that matches the curve shape
function samplePath(node, l0, l1, step = 6) {
  const pts = []
  // At least a dozen points: a leg in the delta is a few units long and seen close up
  const n = Math.max(12, Math.ceil((l1 - l0) / step))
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

// The main places' names always show from here in. Further out, which only a phone
// gets, Canaan is too small to hold them all.
const KEEP_FROM = 0.85

// How far point marks shrink in map units as the map zooms in
const markShrink = k => k <= K_MARK_CAP ? Math.pow(k, 0.6) : k / MARK_CAP_S

// `k` here is the zoom over the pane's upscale: what the size of a mark answers to
function applyZoomStyling(mapGEl, k) {
  const g = d3.select(mapGEl)
  // Names hold constant screen size (1/k), tracking and halo included; where each
  // one stands, and whether it shows, is placeLabels' business.
  // Regions (Egypt, Shinar, the Negev…) are area labels: letterspaced italic,
  // never a dot, so they never claim a point the text does not give.
  // Halos are kept narrow and partly transparent: a fat opaque halo turns
  // Cinzel's thin serifs into a blob. A little tracking opens the caps up.
  const type = (sel, { size, track }, halo) => g.selectAll(sel)
    .attr('font-size', size / k).attr('letter-spacing', track / k).attr('stroke-width', halo / k)
  type('.region-label', REGION_TYPE, 3)
  type('.water-label', WATER_TYPE, 2)
  type('.label-t1', SITE_TYPE[1], 2.4)
  type('.label-t2', SITE_TYPE[2], 2.2)
  type('.label-t3', SITE_TYPE[3], 1.9)
  type('.label-sub', SUB_TYPE, 2).attr('dy', SUB_TYPE.drop / k)
  g.selectAll('.label-leader').attr('stroke-width', 0.9 / k)

  // Strokes and dots thin gently under zoom: rendered size grows as k^0.4
  // instead of k, so zoomed-in lines stay lines rather than ribbons.
  const s = Math.pow(k, 0.6)
  // Point marks follow that only to K_MARK_CAP, then hold the rendered size they
  // had there. Continuous at the cap, since K_MARK_CAP / MARK_CAP_S === k^0.6.
  const sp = markShrink(k)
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
  g.selectAll('.map-coast').attr('stroke-width', 1.1 / s)
  g.selectAll('.map-lake').attr('stroke-width', 0.7 / s)
  g.selectAll('.map-river').attr('stroke-width', 1.1 / s)
  g.selectAll('.alt-link').attr('stroke-width', 0.8 / s)
  g.selectAll('.map-borders').attr('stroke-width', 0.5 / s)
  g.selectAll('.map-graticule').attr('stroke-width', 0.4 / s)
  g.selectAll('.place-hit').attr('r', 13 / k)
  g.selectAll('.seg-hit').attr('stroke-width', 12 / k) // hit zone stays screen-constant

  g.selectAll('.place-dot, .place-alt').each(function () {
    const el  = d3.select(this)
    const r0  = parseFloat(this.dataset.r0 ?? this.getAttribute('r'))
    const sw0 = parseFloat(this.dataset.sw0 ?? this.getAttribute('stroke-width'))
    el.attr('r', r0 / sp).attr('stroke-width', sw0 / sp)
  })
}

// Stand every name where this zoom has room for it. Only the zoom matters, so a
// pan or a scroll of the reader at one zoom writes nothing.
function placeLabels(specs, k, sides) {
  if (!specs || specs.placedAt === k) return
  specs.placedAt = k
  const at = layoutLabels(specs, k, k / markShrink(k), sides)
  specs.sites.forEach(({ el, line, tier }, i) => {
    const { x, y, side, leader, hidden } = at.sites[i]
    el.setAttribute('opacity', hidden ? 0 : SITE_TYPE[tier].opacity)
    line.setAttribute('opacity', leader ? 1 : 0)
    if (hidden) return
    el.setAttribute('x', x)
    el.setAttribute('y', y)
    el.setAttribute('text-anchor', side > 0 ? 'start' : side < 0 ? 'end' : 'middle')
    el.querySelector('.label-sub')?.setAttribute('x', x)
    if (leader) [['x1', 'y1'], ['x2', 'y2']].forEach(([ax, ay], j) => {
      line.setAttribute(ax, leader[j][0])
      line.setAttribute(ay, leader[j][1])
    })
  })
  specs.regions.forEach(({ el }, i) => {
    const { x, y, hidden } = at.regions[i]
    el.setAttribute('opacity', hidden ? 0 : 0.9)
    if (hidden) return
    el.setAttribute('x', x)
    el.setAttribute('y', y)
  })
  specs.waters.forEach(({ el }, i) => el.setAttribute('opacity', at.waters[i].hidden ? 0 : 0.9))
}

function getLocationAtYear(year) {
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
// The delta's stops, from Rameses to the sea, are nearly as close together as Canaan's.
// Elsewhere the places are far apart, so the frame stays wider there —
// enough to keep a coastline or a neighbouring place in view.
const inDelta = ([lon, lat]) => lon >= 31.6 && lon <= 32.6 && lat >= 30 && lat <= 31

function panScaleFor(place) {
  if (place.kind === 'region') return 1.8
  if (inDelta(place.coords)) return 4
  return inCanaan(place.coords) ? 4.5 : 2.2
}

const CLOSE_UP = 1.5

// The scale bar, bottom-right. It holds the longest round distance that fits
// SCALE_MAX units, at the latitude in the middle of the frame (Mercator stretches
// with latitude, by about 15% between the delta and Ararat). The zoom handler calls
// drawScaleBar on every frame, so it writes attributes and React renders only the
// empty shapes.
const SCALE_MAX = 130
const SCALE_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500]

// How much of the map is on screen, in viewBox units ('meet' letterboxes, and the
// map draws on into the bands), and how many of those units one CSS pixel is.
function seenSize(svgEl, fitMode = 'meet') {
  const { clientWidth: cw, clientHeight: ch } = svgEl.parentElement
  const fit = fitMode === 'slice' ? Math.max : Math.min
  const perPx = 1 / (fit(cw / W, ch / H) || 1)
  return { w: cw * perPx, h: ch * perPx, perPx }
}

// Type and marks are drawn for a pane where a viewBox unit is about a pixel. On a
// phone it is a third of one, so everything is drawn that much larger to come out
// the same size on the glass. Every size below is set for k over this.
const UPSCALE_MAX = 3
const upscaleFor = perPx => Math.min(UPSCALE_MAX, Math.max(1, 0.9 * perPx))

// The part of the pane no card covers: its size and its centre, in viewBox units.
// `covers` are the elements that may lie over the map (the story card, a phone's
// event sheet). Offsets, not client rects: a sheet still sliding in counts where it
// will land.
function clearPane(svgEl, fitMode, covers = []) {
  const { w, h, perPx } = seenSize(svgEl, fitMode)
  const { clientWidth: cw, clientHeight: ch } = svgEl.parentElement
  let below = 0, right = 0
  for (const { current: el } of covers) {
    if (!el?.offsetHeight) continue
    // Beside the map (a phone on its side) or along its foot
    if (el.offsetHeight > ch * 0.8 && el.offsetWidth < cw * 0.6) right = Math.max(right, el.offsetWidth)
    else below = Math.max(below, ch - el.offsetTop)
  }
  return {
    w: w - right * perPx, h: h - below * perPx,
    x: W / 2 - right * perPx / 2, y: H / 2 - below * perPx / 2,
  }
}

// The zooms below are chosen for a pane 680 units high. One with more clear room
// than that both ways, which is a phone's, comes in until it shows the same ground.
const closer = clear => Math.max(1, Math.min(clear.w, clear.h) / H)

function drawScaleBar(el, projection, t, up = 1, seenH = H) {
  if (!el) return
  const [, lat] = projection.invert(t.invert([W / 2, H / 2]))
  const unitsPerKm = t.k * projection.scale() / 6371 / Math.cos(lat * Math.PI / 180)
  const km = SCALE_STEPS.findLast(n => n * unitsPerKm <= SCALE_MAX * up) ?? SCALE_STEPS[0]
  // On a phone the bands above and below the viewBox are map too, so the bar goes to
  // the pane's own foot, over the story buttons
  const x1 = W - 40, x0 = x1 - km * unitsPerKm
  const y = up > 1.6 ? H / 2 + seenH / 2 - 78 * up : H - 28
  const g = d3.select(el)
  g.select('path').attr('stroke-width', 1.5 * up)
    .attr('d', `M${x0},${y - 5 * up}V${y + 5 * up}M${x0},${y}H${x1}M${x1},${y - 5 * up}V${y + 5 * up}`)
  g.select('text').attr('font-size', 9 * up).attr('letter-spacing', 2 * up)
    .attr('x', (x0 + x1) / 2).attr('y', y - 8 * up).text(`${km} KM`)
}

function ScaleBar({ ref, theme, fitMode }) {
  const barColor = MAP_INK[theme === 'light' ? 'light' : 'dark'].scale
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio={`xMidYMid ${fitMode}`}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      <g ref={ref} className="map-scale">
        <path fill="none" stroke={barColor} />
        <text textAnchor="middle" fontFamily="Cinzel, serif" fill={barColor} />
      </g>
    </svg>
  )
}

// ── The framed area (the Canaan inset's) on this map
const FRAME_MIN_K = 3.4

function frameBox([[west, south], [east, north]], projection) {
  const [x, y] = projection([west, north])
  const [x1, y1] = projection([east, south])
  return { x, y, w: x1 - x, h: y1 - y }
}

// Close in on the frame: it stands at least half as tall as the pane, and most of
// it (or, further in, most of the pane) is what is on screen. The bar is lower on
// the way out, so a map resting at the edge does not flicker between the two.
function isNear(frame, projection, t, svgEl, was) {
  const box = frameBox(frame, projection)
  const seen = seenSize(svgEl)
  const w = box.w * t.k, h = box.h * t.k
  if (h < seen.h * (was ? 0.42 : 0.5)) return false
  const x = t.applyX(box.x) - (W - seen.w) / 2, y = t.applyY(box.y) - (H - seen.h) / 2
  const ow = Math.min(x + w, seen.w) - Math.max(x, 0)
  const oh = Math.min(y + h, seen.h) - Math.max(y, 0)
  return ow > 0 && oh > 0 && ow * oh > Math.min(w * h, seen.w * seen.h) * (was ? 0.4 : 0.5)
}

// Where the water names sit, at what slant, and how far in before they show.
const WATER_LABELS = [
  { text: 'Euphrates',      at: [40.25, 34.55], turn: 40,  kmin: 0 },
  { text: 'Tigris',         at: [43.75, 35.35], turn: 62,  kmin: 0 },
  { text: 'Nile',           at: [31.2, 28.7],   turn: 62,  kmin: 0 },
  { text: 'Jordan',         at: [35.60, 32.45], turn: 90,  kmin: 4 },
  { text: 'Sea of Galilee', at: [35.66, 32.80], turn: 0,   kmin: 5 },
  { text: 'Dead Sea',       at: [35.51, 31.66], turn: 100, kmin: 6 },
]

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
  // The area the atlas's Canaan inset covers, [[west, south], [east, north]], and a
  // callback told when the map comes in close enough on it to do without the inset
  // (and when it leaves again). The outline shows until then. null in the reader.
  frame = null,
  onFrameNear,
  // The place the story or the open event is at: its name shows at any zoom
  toldPlaceId = null,
  // Refs to whatever may lie over the map, so a place is centred in what is left
  covers,
}) {
  const isLight = theme === 'light'
  const ink = MAP_INK[isLight ? 'light' : 'dark']
  const svgRef      = useRef(null)
  const mapGRef     = useRef(null)
  const groundRef   = useRef(null)
  const containerRef = useRef(null)
  const scaleRef    = useRef(null)
  const frameRef    = useRef(null)
  const frameNearRef = useRef(false)
  const kRef        = useRef(1)
  const upRef       = useRef(1)      // upscaleFor the pane, kept by the resize observer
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
  // The rivers and lakes come in the same swap, so there is one rebuild, not two.
  const [hiBasemap, setHiBasemap] = useState(null)
  const [water, setWater] = useState(null)
  // The deepest zoom reached, as the `minK` of the finest relief sheet it calls
  // for; -1 until the page is idle. It only rises, so a sheet once fetched stays.
  const [reliefK, setReliefK] = useState(-1)
  const reliefReadyRef = useRef(false)
  const wantRelief = k => {
    if (!reliefReadyRef.current) return
    const need = Math.max(...relief.sheets.map(s => s.minK).filter(m => m <= Math.max(k, 0)))
    setReliefK(prev => Math.max(prev, need))
  }
  useEffect(() => {
    let cancelled = false
    const load = () => {
      reliefReadyRef.current = true
      wantRelief(kRef.current)
      Promise.all([
        import('../data/basemap-crescent.json').catch(() => null), // 50m stays if the fetch fails
        import('../data/water-crescent.json').catch(() => null),
      ]).then(([base, wet]) => {
        if (cancelled) return
        if (base) setHiBasemap(base.default ?? base)
        if (wet) setWater(wet.default ?? wet)
      })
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

  // Mirror of timelineYear for the render effect (which must not re-run per frame)
  const timelineYearRef = useRef(timelineYear)
  const storyWaypointRef = useRef(storyWaypoint)
  useEffect(() => { timelineYearRef.current = timelineYear }, [timelineYear])
  useEffect(() => { storyWaypointRef.current = storyWaypoint }, [storyWaypoint])
  const coversRef = useRef(covers)
  useEffect(() => { coversRef.current = covers }, [covers])
  const markerRef = useRef(null)
  const toldRef = useRef(null)
  useEffect(() => { toldRef.current = toldPlaceId }, [toldPlaceId])
  const sidesRef = useRef(null)    // layoutLabels' `sides`
  const labelsRef = useRef(null)   // what placeLabels needs of every name and mark

  // Names are placed by their measured widths, and the fonts may come after them
  useEffect(() => {
    let gone = false
    Promise.all(['13px Cinzel', 'italic 13px "Cormorant Garamond"', 'italic 600 13px "Cormorant Garamond"']
      .map(f => document.fonts.load(f))).then(() => {
      const labels = labelsRef.current
      if (gone || !labels) return
      measureLabels(labels)
      labels.placedAt = null
      placeLabels(labels, kRef.current / upRef.current, sidesRef.current)
    }).catch(() => {})
    return () => { gone = true }
  }, [])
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
  // water. It samples the straight line between two stops, so a road that follows
  // a bay can look like a crossing: a waypoint's `by` overrides it (Dothan to Egypt
  // cuts the corner of the Mediterranean, but Joseph went with a camel caravan,
  // 37:25-28). With that, every leg is 'land', Moses's roads round the gulfs included.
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
      const wps = routeStops(j)
      for (let i = 0; i < wps.length - 1; i++) {
        const a = placeById[wps[i].placeId].coords
        const b = placeById[wps[i + 1].placeId].coords
        let sea = 0
        ;[0.25, 0.5, 0.75].forEach(t => {
          if (!onLand([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) sea++
        })
        modes[`${j.id}:${i}`] = wps[i + 1].by ?? (sea >= 2 ? 'sea' : 'land')
      }
    })
    return modes
  }, [water])

  const lineGen = useMemo(() =>
    d3.line()
      .x(d => projection(placeById[d.placeId].coords)[0])
      .y(d => projection(placeById[d.placeId].coords)[1])
      .curve(d3.curveCatmullRom.alpha(1)), // chordal — less overshoot at sharp turns than 0.5
  [projection])

  // ── Zoom — runs once on mount ──────────────────────────────────────────
  useEffect(() => {
    const svg  = d3.select(svgRef.current)
    const mapG = d3.select(mapGRef.current)

    const zoom = d3.zoom()
      .scaleExtent([K_MIN, K_MAX])
      .on('zoom', event => {
        const t = event.transform
        // Before anything is written, so the size read costs no extra layout
        if (frame) {
          const near = isNear(frame, projection, t, svgRef.current, frameNearRef.current)
          if (near !== frameNearRef.current) {
            frameNearRef.current = near
            onFrameNear?.(near)
          }
        }
        kRef.current = t.k
        mapG.attr('transform', t)
        d3.select(groundRef.current).attr('transform', t)
        d3.select(frameRef.current).attr('transform', t)
        dress(t)
        wantRelief(t.k)
      })

    // Everything whose size answers to the zoom and the pane
    function dress(t) {
      const k = t.k / upRef.current, seen = seenSize(svgRef.current, fitMode)
      const home = homeTransformRef.current
      sidesRef.current = home && t.k <= home.k * 1.05
        ? [-1, 1].map(s => home.invertX(W / 2 + s * seen.w / 2)) : null
      drawScaleBar(scaleRef.current, projection, t, upRef.current, seen.h)
      applyZoomStyling(mapGRef.current, k)
      placeLabels(labelsRef.current, k, sidesRef.current)
    }
    const measure = () => {
      if (!containerRef.current?.clientWidth || !containerRef.current.clientHeight) return
      upRef.current = upscaleFor(seenSize(svgRef.current, fitMode).perPx)
      zoom.scaleExtent([K_MIN, K_MAX * upRef.current])
      dress(d3.zoomTransform(svgRef.current))
    }
    const ro = new ResizeObserver(measure)

    zoomRef.current = zoom
    svg.call(zoom)
    svg.on('dblclick.zoom', null)
    measure()
    ro.observe(containerRef.current)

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

    const panTo = t => {
      // A play-mode pan still in flight would fight this one for the frame
      d3.select(svgRef.current).interrupt('pan').interrupt('zoom-to-period').transition('search-pan').duration(700).call(zoomRef.current.transform, t)
    }
    // What App (search, the story) and the Reader (scroll) move the map with. All in
    // viewBox units, not screen pixels: the transform is applied to a <g> inside the
    // SVG, and mixing the two put the target 80 units off on a wide atlas.
    // `close` is for a place picked to be looked at: nearer than a pan comes, and not
    // backing away from a map that is nearer already (a land has to be seen whole).
    onMapReady?.((placeId, { close = false } = {}) => {
      const place = placeById[placeId]
      if (!place?.coords || !zoomRef.current || !svgRef.current) return
      const [px, py] = projection(place.coords)
      const clear = clearPane(svgRef.current, fitMode, coversRef.current)
      let scale = panScaleFor(place) * closer(clear)
      if (close) {
        const now = d3.zoomTransform(svgRef.current).k
        scale = Math.max(scale * CLOSE_UP, place.kind === 'region' ? Math.min(now, scale * 2.5) : now)
      }
      panTo(d3.zoomIdentity.translate(clear.x - scale * px, clear.y - scale * py).scale(scale))
    }, () => {
      // The second function brings the map in on `frame`
      if (!svgRef.current || !zoomRef.current) return
      const { x, y, w, h } = frameBox(frame, projection)
      const clear = clearPane(svgRef.current, fitMode, coversRef.current)
      const scale = Math.min(K_MAX, Math.max(FRAME_MIN_K, 0.88 * Math.min(clear.w / w, clear.h / h)))
      panTo(d3.zoomIdentity.translate(clear.x - scale * (x + w / 2), clear.y - scale * (y + h / 2)).scale(scale))
    }, () => {
      // The third puts it back where it opened
      if (svgRef.current && zoomRef.current) panTo(homeTransformRef.current ?? d3.zoomIdentity)
    })

    return () => {
      // A pan still in flight would go on zooming a map that is no longer there
      for (const name of ['pan', 'search-pan', 'zoom-to-period']) svg.interrupt(name)
      svg.on('.zoom', null)
      ro.disconnect()
    }
    // Mount-only by design: re-running would rebuild the zoom behaviour and
    // reset the user's pan. projection is memoised with no deps, and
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

    // ── Sea. The land itself is the ground group underneath (flat colour, then the
    // relief images), which outlives this rebuild; here the sea is painted over it
    // as one big rectangle with the land cut out. That way the relief needs neither
    // a clip path nor a blend mode, and the coast stays a crisp vector.
    const landPathD = pathGen(land)
    mapG.append('path')
      .attr('class', 'map-sea')
      .attr('d', `M-9000,-9000H9000V9000H-9000Z${landPathD}`)
      .attr('fill-rule', 'evenodd')
      .attr('fill', ink.sea)
      .attr('stroke', 'none')

    // ── Graticule
    mapG.append('path')
      .datum(d3.geoGraticule().step([5, 5])())
      .attr('d', pathGen)
      .attr('class', 'map-graticule')
      .attr('fill', 'none')
      .attr('stroke', ink.graticule)
      .attr('stroke-width', 0.5)
      .attr('opacity', 0.4)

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

    // ── Country borders — modern, so anachronistic here: kept faint and low, and
    // under the water, or one runs down the middle of the Dead Sea.
    mapG.append('path')
      .datum(borders)
      .attr('d', pathGen)
      .attr('class', 'map-borders')
      .attr('fill', 'none')
      .attr('stroke', ink.border)
      .attr('stroke-width', 0.5)
      .attr('stroke-opacity', 0.6)

    // ── Rivers and lakes. Rivers first, so a lake covers the line that enters it.
    if (water) {
      const waterG = mapG.append('g').attr('class', 'map-water').attr('pointer-events', 'none')
      water.rivers.forEach(river => {
        waterG.append('path')
          .attr('class', 'map-river')
          .attr('data-river', river.id)
          .attr('d', pathGen({ type: 'MultiLineString', coordinates: river.lines }))
          .attr('fill', 'none')
          .attr('stroke', ink.river)
          .attr('stroke-opacity', 0.75)
          .attr('stroke-linecap', 'round')
          .attr('stroke-linejoin', 'round')
      })
      water.lakes.forEach(lake => {
        waterG.append('path')
          .attr('class', 'map-lake')
          .attr('data-lake', lake.id)
          .attr('d', pathGen({ type: 'MultiPolygon', coordinates: lake.rings.map(r => [r]) }))
          .attr('fill', ink.sea)
          .attr('stroke', ink.river)
          .attr('stroke-opacity', 0.6)
      })
    }

    // ── Period routes
    const linesG = mapG.append('g')

    const routeLegs = []     // every drawn leg, for the names to keep clear of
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

      const waypoints = routeStops(period)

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
        routeLegs.push(d.slice(1).split('L').map(p => p.split(',').map(Number)))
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
        const segWps = eventLeg(waypoints, selectedEvent.year)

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
    const leadG   = mapG.append('g').attr('pointer-events', 'none')
    const hitsG   = mapG.append('g')     // finger room round each dot, under them all
    const dotsG   = mapG.append('g')
    const labsG   = mapG.append('g').attr('pointer-events', 'none')

    const activePlaceIds = activePlaces(activePeriods, selectedEvent)

    // Every place the story touches is drawn (a ghost ring when its period is
    // off), except those with no coordinates — Eden and Nod get no pin at all.
    const places = data.places
      .filter(p => p.coords)
      .sort((a, b) => a.tier - b.tier)

    const labels = { sites: [], regions: [], waters: [], dots: [], routes: routeLegs }

    // Water names: small italics in the river's own colour, under every other
    // label. WATER_LABELS picks open stretches, clear of the places.
    if (water) WATER_LABELS.forEach(({ text, at, turn, kmin }) => {
      const [x, y] = projection(at)
      const el = regionG.append('text')
        .attr('class', 'water-label')
        .attr('transform', `translate(${x},${y}) rotate(${turn})`)
        .attr('text-anchor', 'middle')
        .attr('font-family', 'Cormorant Garamond, serif')
        .attr('font-style', 'italic')
        .attr('font-weight', 600)
        .attr('fill', ink.riverLabel)
        .attr('paint-order', 'stroke')
        .attr('stroke', haloColor)
        .attr('stroke-opacity', 0.55)
        .attr('stroke-linejoin', 'round')
        .text(text)
        .node()
      labels.waters.push({ el, name: text, x, y, turn, kmin })
    })

    // Regions first: an area label under everything, never a dot.
    // A phone's names are larger against the same ground, so a land's name comes in as
    // far out as it does on a desk: at the zoom a story stop there is told at
    const wide = upRef.current > 1.6 ? 1.6 : 1
    places.filter(p => p.kind === 'region').forEach(place => {
      if (labelPlaceIds && !labelPlaceIds.has(place.id)) return
      const [x, y] = projection(place.coords)
      const isActive = activePlaceIds.has(place.id)
      const el = regionG.append('text')
        .attr('class', 'region-label')
        .attr('data-place', place.id)
        .attr('x', x).attr('y', y)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-family', 'Cormorant Garamond, serif')
        .attr('font-style', 'italic')
        .attr('font-weight', 600)
        .attr('fill', ink.region)
        .attr('fill-opacity', isActive ? 0.85 : 0.4)
        .attr('paint-order', 'stroke')
        .attr('stroke', haloColor)
        .attr('stroke-opacity', 0.7)
        .attr('stroke-linejoin', 'round')
        .text(place.name.toUpperCase())
        .node()
      labels.regions.push({
        el, id: place.id, name: place.name.toUpperCase(), x, y, tier: place.tier,
        // Tier decides how far in a region name waits before showing, like the
        // point labels: the big lands at the opening view, the small districts
        // once there is room for them.
        kmin: labelPlaceIds || place.tier === 1 ? 0 : (place.tier === 2 ? 1.8 : 3.2) / wide,
        keepFrom: labelPlaceIds ? 0 : place.tier === 1 ? KEEP_FROM : Infinity,
      })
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

      const interactive = mark => mark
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
        .call(interactive)
      if (isActive) hitsG.append('circle')
        .attr('class', 'place-hit')
        .attr('cx', x).attr('cy', y)
        .attr('fill', 'transparent')
        .attr('cursor', 'pointer')
        .call(interactive)

      if (!isActive) return
      labels.dots.push({ id: place.id, x, y, r })

      // A contested place shows its rival identifications as further open rings,
      // joined by dotted lines, so the map does not quietly pick a side.
      // The reader draws them only on the days that read about the place.
      if (!labelPlaceIds || labelPlaceIds.has(place.id)) rivalsOf(place).forEach((rival, i) => {
        const [ax, ay] = projection(rival.coords)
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
        labels.dots.push({ id: `${place.id}-alt${i}`, x: ax, y: ay, r: r * 0.8 })
      })

      // The name. In the reader, only the day's places, all of them in full.
      if (labelPlaceIds && !labelPlaceIds.has(place.id)) return
      const tier = labelPlaceIds ? 1 : place.tier
      const label = labsG.append('text')
        .attr('class', `place-label label-t${tier}`)
        .attr('data-place', place.id)
        .attr('font-family', 'Cinzel, serif')
        .attr('fill', tier === 3 ? ink.labelDim : ink.label)
        .attr('fill-opacity', tier === 1 ? 0.9 : tier === 2 ? 0.8 : 0.75)
        .attr('paint-order', 'stroke')
        .attr('stroke', haloColor)
        .attr('stroke-opacity', 0.75)
        .attr('stroke-linejoin', 'round')
      label.append('tspan').text(place.name)
      // Honesty in the label itself: a traditional site says so, and a
      // contested one says it is contested. These sit on a second line.
      const sub = CERTAINTY_SUB[cert]
      const second = sub && cert !== 'approximate' ? sub : null
      if (second) {
        label.append('tspan')
          .attr('class', 'label-sub')
          .attr('font-family', 'Cormorant Garamond, serif')
          .attr('font-style', 'italic')
          .text(second)
      }
      const line = leadG.append('line')
        .attr('class', 'label-leader')
        .attr('data-place', place.id)
        .attr('stroke', ink.labelDim)
      labels.sites.push({
        el: label.node(), line: line.node(), id: place.id, name: place.name, sub: second, tier, x, y, r,
        first: place.id === selectedEvent?.placeId, 
        keepFrom: labelPlaceIds || place.id === selectedEvent?.placeId ? 0 : tier === 1 ? KEEP_FROM : Infinity,
      })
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

    const kNow = kRef.current / upRef.current
    applyZoomStyling(mapGRef.current, kNow)
    measureLabels(labels)
    labelsRef.current = labels
    labels.told = toldRef.current
    placeLabels(labels, kNow, sidesRef.current)

  }, [projection, pathGen, land, borders, water, activePeriods, selectedEventId, lineGen, theme, isLight, ink, segModes, labelPlaceIds])

  // The story has moved to another place, so the names are placed again round its own
  useEffect(() => {
    const labels = labelsRef.current
    if (!labels || labels.told === toldPlaceId) return
    labels.told = toldPlaceId
    labels.placedAt = null
    placeLabels(labels, kRef.current / upRef.current, sidesRef.current)
  }, [toldPlaceId])

  // ── Progressive reveal — synchronized to timelineYear ─────────────────
  useEffect(() => {
    const mapG = d3.select(mapGRef.current)

    // ── Place dot visibility
    const placeFirstYear = timelineYear === null ? {} : firstYears(activePeriods)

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
        const loc = getLocationAtYear(timelineYear)
        if (loc) {
          const [px, py] = projection(loc)
          const clear = clearPane(svgRef.current, fitMode, coversRef.current)
          const near = closer(clear)
          const targetK = getPlayZoom(loc) * near
          // A wide pane has room to hold still above the card as it grows and shrinks
          const roomy = near === 1 && clear.x === W / 2
          const tx = (roomy ? W / 2 : clear.x) - px * targetK
          const ty = (roomy ? H * 0.38 : clear.y) - py * targetK
          d3.select(svgRef.current)
            .interrupt('search-pan').interrupt('zoom-to-period')
            .transition('pan').duration(600).ease(d3.easeQuadOut)
            .call(zoomRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(targetK))
        }
      }
    }

  }, [timelineYear, storyWaypoint, activePeriods, isPlaying, projection, fitMode])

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
    const { h: seenH } = seenSize(svgRef.current, fitMode)
    const raw = 0.9 / Math.max((x1 - x0) / W, (y1 - y0) / seenH)
    const scale = Math.max(K_MIN, Math.min(K_AUTO_MAX, raw))
    const tx = W / 2 - scale * (x0 + x1) / 2
    const ty = H / 2 - scale * (y0 + y1) / 2

    d3.select(svgRef.current)
      .transition('zoom-to-period').duration(800).ease(d3.easeCubicInOut)
      .call(zoomRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(scale))

  }, [detailPeriodId, projection, fitMode])

  // ── Hover from elsewhere (a timeline stop, the reader's current place) →
  // glow the place on the map. Set as attributes with no transition: the
  // Claude browser pane runs with document.hidden, where d3 transitions may
  // never finish, and the reader drives this on every scroll stop anyway.
  // Regions carry no dot, so their label brightens instead.
  useEffect(() => {
    if (!mapGRef.current) return
    const g = d3.select(mapGRef.current)
    const sp = markShrink(kRef.current / upRef.current)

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
    <div ref={containerRef} className="map-svg-wrapper" onClick={() => setTooltipPlace(null)} style={{ position: 'relative', width: '100%', height: '100%' }}>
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
        {/* The ground: land colour, then the shaded relief. Kept out of the d3
            group because that one is emptied and rebuilt whenever a filter or the
            day changes, and a rebuilt <image> blinks. */}
        <g ref={groundRef} pointerEvents="none">
          <rect x={-9000} y={-9000} width={18000} height={18000} fill={ink.land} />
          {relief.sheets.filter(s => s.minK <= reliefK).map(s => {
            const [x0, y0] = projection([s.bounds.west, s.bounds.north])
            const [x1, y1] = projection([s.bounds.east, s.bounds.south])
            const src = s.src[isLight ? 'light' : 'dark']
            return (
              <image key={src} className="map-relief" data-sheet={s.id} href={src}
                x={x0} y={y0} width={x1 - x0} height={y1 - y0} preserveAspectRatio="none"
                onLoad={e => { e.currentTarget.style.opacity = 1 }} />
            )
          })}
        </g>
        <g ref={mapGRef} />
        {frame && (() => {
          const { x, y, w, h } = frameBox(frame, projection)
          return (
            <g ref={frameRef} pointerEvents="none">
              <rect className="map-frame" x={x} y={y} width={w} height={h} rx={0.8}
                fill="none" stroke={ink.mark} vectorEffect="non-scaling-stroke" />
            </g>
          )
        })()}
      </svg>

      <ScaleBar ref={scaleRef} theme={theme} fitMode={fitMode} />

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
