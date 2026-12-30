import { useRef, useEffect, useState, useCallback } from 'react'
import * as d3 from 'd3'
import data from '../data/genesis-data.json'
import TimelineDetail from './TimelineDetail'
import PeriodStats from './PeriodStats'
import TimelineDefs from './TimelineDefs'
import { mat, bevelRect } from '../utils/timelineMaterial'
import { formatYear, tickYear } from '../lib/years.js'
import { GAP, bcScale, yearTicks } from '../lib/bcAxis.js'
import { measureStretch, trackStretch } from '../utils/timelineStretch.js'

const M  = mat('pbw')    // main overview SVG
const MS = mat('tls')    // place story row

const TW = 1200
const TH = 290

// ── 4-state flag layout (see src/data/TIMELINE-EVENTS-4STATE-PROTOTYPE.md) ──
const PL = 80            // left edge of the year scale
const PR = 60            // right margin (TW − 1140)
const BY = 22            // period bar band top
const BH = 20            // period bar band height (two lanes)
const FAY = 8            // state-0/1 flag dot row (even books, above bars)
const FBY = 48           // state-0/1 flag dot row (odd books, below bars)
const AXIS_Y = 62
const SEP = 78           // timeline / books band separator
const ROUTE_Y = SEP + 4  // horizontal routing level for displaced chip poles
// Flag dot radius — larger touch targets on coarse pointers (phones/tablets)
const FDR = (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) ? 7 : 4
const CR0_S2 = 88,  CR1_S2 = 113, CH_S2 = 20   // state-2 compact chip rows
const CR0_S3 = 100, CR1_S3 = 152, CR2_S3 = 204, CR3_S3 = 256, CH_S3 = 30  // state-3 shelves
const S3_ROWS = 4
const S3_BOTTOM = CR3_S3 + CH_S3

const VIEWBOXES = [
  [0, 0, TW, 78],    // state 0 — period bars only
  [0, 0, TW, 78],    // state 1 — bars + event flags
  [0, 0, TW, 150],   // state 2 — both rows, compact chips (chips end ~y=133)
  [0, 75, TW, S3_BOTTOM - 75],  // state 3 — events only, four shelves
]
// Card height tracks the viewBox aspect (height = width × vbH/1200) so the
// overview scales uniformly — no funhouse stretch on the lone timeline.
// Clamps keep it usable at extreme window widths (mild stretch only there).
const H_MIN = [72, 72, 112, 188]
const H_MAX = [126, 126, 206, 306]
const STATE_LABELS  = ['Periods', 'Events Appear', 'Periods + Events', 'The Events']

// The BC axis, early chronology, padded a few years either side so the first
// and last flags (Abram's birth year, Joseph's death) don't sit on the frame.
// Negative years run left to right toward zero. The scale is linear but for the one
// marked break, Israel's silent years in Egypt (lib/bcAxis.js).
const DOMAIN = [data.dateRange[0] - 14, data.dateRange[1] + 12]
const xScale = bcScale(DOMAIN, [80, 1140])

// Minimum on-screen width for a capsule bar.
const MIN_BAR_W = 7

// Capsule bars for the dated periods, each in the first lane it fits without
// overlapping. Abraham (2166–1991) and Isaac & Jacob (2006–1899) overlap by
// fifteen years — Abraham dies when the twins are fifteen — so the band splits
// into two lanes rather than letting one period paint over the other. The
// undated primeval period has no bar on a BC axis.
const LANE_GAP = 2
const LANE_H = (BH - LANE_GAP) / 2
const CAPSULE_BARS = (() => {
  const laneEnds = []
  return data.periods.filter(p => p.dateRange).map(p => {
    let lane = laneEnds.findIndex(end => end <= p.dateRange[0])
    if (lane < 0) { lane = laneEnds.length; laneEnds.push(p.dateRange[1]) }
    else laneEnds[lane] = p.dateRange[1]
    return { id: p.id, color: p.color, name: p.shortName, dr: p.dateRange, lane, y: BY + lane * (LANE_H + LANE_GAP), h: LANE_H }
  })
})()
// How much larger than drawn a mark may grow when the pane is pulled taller, before
// it would run into its neighbours (`--room`, read by .tl-true in index.css).
const DOT_ROOM = 1.5
const TIP_ROOM = 1.4
const room = (sel, n, origin) => {
  sel.classed('tl-true', true).style('--room', n)
  return origin ? sel.style('transform-origin', origin) : sel
}

// Width of a bar's name, and of the "OPEN ›" at its far end that leads to its stops
const BAR_TYPE = 6.8
const nameWidth = name => name.length * BAR_TYPE * 0.86
const OPEN_W = 42, OPEN_W_SHORT = 14
const barX = bar => {
  const x1 = xScale(Math.max(DOMAIN[0], bar.dr[0])) + 1.5
  const x2 = Math.max(xScale(Math.min(DOMAIN[1], bar.dr[1])) - 1.5, x1 + MIN_BAR_W)
  return [x1, x2]
}

// The reveal clip for a bar's fill. It overhangs the bar so the active glow
// isn't sheared off: GLOW_PAD on every side, except the right edge while the
// reveal is still moving, where it must cut exactly at the front.
const GLOW_PAD = 6
const clipWidth = (fullW, shown) =>
  shown <= 0 ? 0 : shown >= fullW ? fullW + GLOW_PAD * 2 : shown + GLOW_PAD

// Every fifty years, labelled as bare numbers; the axis says "BC" once.
const YEAR_TICKS = yearTicks(-2150, 50)

const jColor = {}
data.periods.forEach(j => { jColor[j.id] = j.color })

// The flag roster is `data.events` — one definition, so the flags cannot drift
// from the list the panel and the reader use. Only dated events can sit on a BC
// axis; the four primeval flags (Creation, the Fall, the Flood, Babel) belong
// to the undated prologue band, which arrives with the January timeline work.
const EVENTS = data.events.filter(e => e.year != null).map((b, i) => ({
  ...b,
  row: i % 2,
  dt: b.year,
}))

// One-dimensional collision resolver — shared by the flag row, the state-2
// chips and the state-3 shelves, so "several events land on the same pixel" is
// solved once. `items` are {x: ideal centre, w} sorted by x, mutated in place.
// Push right to clear left neighbours, clamp to the right boundary, push back
// left, then clamp left and push right once more. The boundary clamps are
// interleaved with the passes deliberately: clamping only after both passes
// reintroduces overlap at the right edge.
function packRow(items, gap, lo, hi) {
  if (!items.length) return items
  const pushRight = () => {
    for (let k = 1; k < items.length; k++) {
      const min = items[k - 1].x + items[k - 1].w / 2 + gap + items[k].w / 2
      if (items[k].x < min) items[k].x = min
    }
  }
  pushRight()
  const last = items[items.length - 1]
  last.x = Math.min(last.x, hi - last.w / 2)
  for (let k = items.length - 2; k >= 0; k--) {
    const max = items[k + 1].x - items[k + 1].w / 2 - gap - items[k].w / 2
    if (items[k].x > max) items[k].x = max
  }
  items[0].x = Math.max(items[0].x, lo + items[0].w / 2)
  pushRight()
  return items
}

// ── State-0/1 flag placement ──────────────────────────────────────────
// Dots are placed by true date, but Passion Week is six days — about 4px on a
// 4.5-year axis — so Entry/Supper/Cross/Risen and their neighbours all land
// inside a single dot, and only the last one painted stays clickable. Resolve
// each row the way S3_CHIPS resolves its shelves: push right, clamp to the
// right margin, push back left. `data-stem` then routes from the displaced dot
// back to its true date, so the encoding stays honest. Genesis clusters too:
// Mamre and Sodom (18–19) are a day apart, Peniel and the meeting with Esau
// (32–33) weeks apart, on a 360-year axis.
const FLAG_GAP = 2 * 2.4 + 3             // clear the state-1 ring, plus a hair
const FLAG_X = (() => {
  const out = {}
  ;[0, 1].forEach(row => {
    packRow(
      EVENTS.filter(b => b.row === row)
        .map(b => ({ id: b.id, x: xScale(b.dt), w: 2 * FDR }))
        .sort((a, b) => a.x - b.x),
      FLAG_GAP, PL, TW - PR,
    ).forEach(c => { out[c.id] = c.x })
  })
  return out
})()
const flagX = b => FLAG_X[b.id]

// State-3 chip layout — collision-resolved per shelf
const S3_CHIPS = (() => {
  const CPX = 7.8, CPAD = 28, GAP = 6
  const chips = EVENTS.map(b => ({
    id: b.id,
    idealCx: xScale(b.dt),
    cx: xScale(b.dt),
    x: xScale(b.dt),
    w: b.name.length * CPX + CPAD,
    row: b.row,
  }))
  // Sixteen full-length event names outgrow two shelves (the Paul engine's 13
  // short book names fit; these don't), so state 3 packs onto FOUR. Three was
  // the old count and no longer works: the names total ~2900px against a
  // 1060px axis, so a three-way split leaves every shelf over 90% full and
  // forces a ~310px gap between a chip and the date it marks. Four shelves
  // land at ~70% full and halve that.
  //
  // Assignment balances by total WIDTH, not by count. The previous
  // running-edge greedy put the six longest names on one shelf, whose content
  // then needed 1181px of the 1060px axis and ran off the right edge — it
  // already did so with the previous roster (R=1159). Date order is preserved
  // within each shelf, so every shelf still reads left-to-right in time.
  // `srow` is state-3-only and leaves the other states' b.row parity untouched.
  const load = new Array(S3_ROWS).fill(0)
  chips.slice().sort((a, b) => a.idealCx - b.idealCx).forEach(c => {
    let best = 0
    for (let r = 1; r < S3_ROWS; r++) if (load[r] < load[best]) best = r
    c.srow = best
    load[best] += c.w + GAP
  })
  ;[...Array(S3_ROWS).keys()].forEach(row => {
    const rc = packRow(
      chips.filter(c => c.srow === row).sort((a, b) => a.idealCx - b.idealCx),
      GAP, PL, TW - PR,
    )
    rc.forEach(c => { c.cx = c.x })
  })
  return Object.fromEntries(chips.map(c => [c.id, c]))
})()

// State-2 chip layout. This used to stagger only chips that stacked *exactly*
// (same row, same rounded date) — fine when every event sat on a whole year,
// useless once they carry true dates: the Passion Week chips are then 3px apart
// with 34px bodies, near-total overlap that the exact-match test never sees.
const S2_CHIPS = (() => {
  const out = {}
  ;[0, 1].forEach(row => {
    packRow(
      EVENTS.filter(b => b.row === row)
        .map(b => ({
          id: b.id,
          x: xScale(b.dt),
          w: Math.max(b.abbrev.length * 7 + 12, 34),
        }))
        .sort((a, b) => a.x - b.x),
      6, PL, TW - PR,
    ).forEach(c => { out[c.id] = c })
  })
  return out
})()


// State-3 shelf y for a book (three rows, assigned in S3_CHIPS)
const S3_ROW_Y = [CR0_S3, CR1_S3, CR2_S3, CR3_S3]
const s3Y = (b) => S3_ROW_Y[S3_CHIPS[b.id].srow]

// Chip geometry per state — one rounded rect morphs dot → compact chip → full chip.
// fo = fill-opacity, so = stroke-opacity, sto = flag-stem opacity.
function getP(b, s) {
  if (s <= 1) {
    const dy = b.row === 0 ? FAY : FBY
    const fx = flagX(b)
    return { x: fx - FDR, y: dy - FDR, w: 2 * FDR, h: 2 * FDR, rx: FDR,
             fo: s ? 0.5 : 0, so: s ? 1 : 0, sto: s ? 0.7 : 0 }
  }
  if (s === 2) {
    const lay2 = S2_CHIPS[b.id]
    const cy = b.row === 0 ? CR0_S2 : CR1_S2
    return { x: lay2.x - lay2.w / 2, y: cy, w: lay2.w, h: CH_S2, rx: 4, fo: 0.2, so: 0.8, sto: 0 }
  }
  const lay = S3_CHIPS[b.id]
  const cy  = s3Y(b)
  return { x: lay.cx - lay.w / 2, y: cy, w: lay.w, h: CH_S3, rx: 6, fo: 0.2, so: 0.85, sto: 0 }
}

// L-shaped stem routing for states 0/1 — mirrors polePath, one band up. A dot
// nudged aside by the collision pass still points at the date it belongs to.
function stemPath(b, k = 1) {
  const ax = xScale(b.dt), fx = flagX(b)
  const r = FDR * Math.min(k, DOT_ROOM) / k   // the dot's height in the stretched drawing
  const [y0, y1] = b.row === 0 ? [FAY + r, BY] : [BY + BH, FBY - r]
  if (Math.abs(fx - ax) < 0.5) return `M ${ax} ${y0} V ${y1}`
  const ym = (y0 + y1) / 2
  return b.row === 0
    ? `M ${fx} ${y0} V ${ym} H ${ax} V ${y1}`
    : `M ${ax} ${y0} V ${ym} H ${fx} V ${y1}`
}

// L-shaped pole routing — no diagonals; displaced chips route via ROUTE_Y
function polePath(b) {
  const lay  = S3_CHIPS[b.id]
  const topY = s3Y(b)
  const ax   = xScale(b.dt), cx = lay.cx
  if (Math.abs(cx - ax) < 0.5) return `M ${cx} ${topY} V ${SEP}`
  return `M ${cx} ${topY} V ${ROUTE_Y} H ${ax} V ${SEP}`
}

function abbrevAttrs(b, s) {
  if (s === 2) {
    const cy = b.row === 0 ? CR0_S2 : CR1_S2
    return { x: S2_CHIPS[b.id].x, y: cy + CH_S2 / 2 + 3, o: 0.9 }
  }
  if (s === 3) {
    const lay = S3_CHIPS[b.id]
    return { x: lay.cx, y: s3Y(b) + CH_S3 / 2 + 3, o: 0 }
  }
  return { x: flagX(b), y: (b.row === 0 ? FAY : FBY) + 2.5, o: 0 }
}

function nameAttrs(b, s) {
  if (s === 3) {
    const lay = S3_CHIPS[b.id]
    return { x: lay.cx, y: s3Y(b) + 13, o: 0.95 }
  }
  if (s === 2) {
    const cy = b.row === 0 ? CR0_S2 : CR1_S2
    return { x: S2_CHIPS[b.id].x, y: cy + CH_S2 / 2 + 3.5, o: 0 }
  }
  return { x: flagX(b), y: (b.row === 0 ? FAY : FBY) + 3, o: 0 }
}

function dateAttrs(b, s) {
  const na = nameAttrs(b, s)
  if (s === 3) return { x: na.x, y: s3Y(b) + 25, o: 0.7 }
  return { ...na, o: 0 }
}

// `when` is the display form, and already says "c." for an estimate.
const dateLabel = b => b.when ?? formatYear(b.year, b.basis)

const placeById = Object.fromEntries(data.places.map(c => [c.id, c]))

function stopR(days) {
  if (!days || days < 7)  return 4
  if (days < 30)  return 5.5
  if (days < 90)  return 7
  if (days < 365) return 9
  return 11
}

// When a flag is selected, a thread for its place: every time any period's
// itinerary passes through it, and every dated period event set there. Bethel
// is the clearest case — Abram's altar (2091), his return (2088), Jacob's
// ladder (1930) and the return to Bethel (1902) on one line.
function PlaceStoryRow({ selectedEvent, onPeriodDrill }) {
  const [hovered, setHovered] = useState(null)
  const placeId = selectedEvent?.placeId
  const place = placeById[placeId]
  if (!place || selectedEvent.year == null) return null

  const visits = []
  data.periods.forEach(j => {
    j.waypoints.forEach(wp => {
      if (wp.placeId === placeId && wp.year != null) {
        visits.push({ key: `${j.id}-${wp.year}-${visits.length}`, periodId: j.id, year: wp.year, durationDays: wp.durationDays, color: j.color, shortName: j.shortName, note: wp.note })
      }
    })
  })
  const happenings = data.periodEvents.filter(e => e.placeId === placeId && e.year != null)

  const allYears = [...visits.map(v => v.year), ...happenings.map(e => e.year), selectedEvent.year]
  const threadX1 = xScale(Math.min(...allYears))
  const threadX2 = xScale(Math.max(...allYears))

  // Stops within a year of each other stand on one spot: print the year once, and
  // under the line where the selected event's name is above it.
  const besideSelected = v => Math.abs(xScale(v.year) - xScale(selectedEvent.year)) < 40
  const labelAbove = (v, i) => i % 2 === 0 && !besideSelected(v)
  const labelled = visits.map((v, i) => !visits.some((u, j) => j < i &&
    tickYear(u.year) === tickYear(v.year) && (labelAbove(u, j) === labelAbove(v, i))))

  const SVG_H  = 64
  const TRACK_Y = 34
  const ABOVE_Y = 18
  const BELOW_Y = 52

  return (
    <svg
      ref={trackStretch}
      className="tl-story-row"
      viewBox={`0 0 ${TW} ${SVG_H}`}
      preserveAspectRatio="none"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <TimelineDefs id="tls" />

      {/* Section label */}
      <text className="tl-true" x={40} y={TRACK_Y + 4} textAnchor="middle"
        fontFamily="Cinzel, serif" fontSize={9} letterSpacing={1.5} fill="var(--muted)"
      >{place.name.toUpperCase()}</text>

      {/* Thread line */}
      <line x1={threadX1} y1={TRACK_Y} x2={threadX2} y2={TRACK_Y}
        stroke="var(--accent)" strokeWidth={0.8} strokeOpacity={0.25} strokeDasharray="4 4"
        vectorEffect="non-scaling-stroke" />

      {/* Itinerary visits */}
      {visits.map((v, i) => {
        const x  = xScale(v.year)
        const r  = stopR(v.durationDays)
        const isH = hovered === v.key
        const above = labelAbove(v, i)
        return (
          <g key={v.key} style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHovered(v.key)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => onPeriodDrill(v.periodId)}
          >
            <circle className="tl-true" cx={x} cy={TRACK_Y} r={isH ? r + 2 : r}
              fill={v.color} fillOpacity={isH ? 0.55 : 0.3}
              stroke={v.color} strokeWidth={1.2} strokeOpacity={isH ? 1 : 0.7}
              vectorEffect="non-scaling-stroke"
              filter={MS.cast}
            />
            <circle className="tl-true" cx={x} cy={TRACK_Y} r={isH ? r + 2 : r}
              fill={MS.dome} pointerEvents="none" />
            <circle className="tl-true" cx={x} cy={TRACK_Y} r={(isH ? r + 2 : r) - 0.55}
              fill="none" stroke={MS.bevel} strokeWidth={1}
              vectorEffect="non-scaling-stroke" pointerEvents="none" />
            <text className="tl-true" x={x} y={above ? ABOVE_Y : BELOW_Y}
              textAnchor="middle" fontFamily="Cinzel, serif" fontSize={8.5} letterSpacing={0.5}
              fill={v.color} fillOpacity={isH ? 1 : 0.65}
              style={{ pointerEvents: 'none' }}
            >{isH ? v.shortName : labelled[i] ? tickYear(v.year) : ''}</text>
          </g>
        )
      })}

      {/* Period events set at this place */}
      {happenings.map((ev, i) => {
        const x    = xScale(ev.year)
        const col  = jColor[ev.periodId] ?? 'var(--cream-dim)'
        const isH  = hovered === ev.id
        const sz   = 6
        return (
          <g key={ev.id} style={{ cursor: 'default' }}
            onMouseEnter={() => setHovered(ev.id)}
            onMouseLeave={() => setHovered(null)}
          >
            <polygon className="tl-true"
              points={`${x},${TRACK_Y-sz} ${x+sz},${TRACK_Y} ${x},${TRACK_Y+sz} ${x-sz},${TRACK_Y}`}
              fill={col} fillOpacity={isH ? 0.5 : 0.25}
              stroke={col} strokeWidth={1} strokeOpacity={isH ? 1 : 0.7}
              vectorEffect="non-scaling-stroke"
              filter={MS.cast}
            />
            <polygon className="tl-true"
              points={`${x},${TRACK_Y-sz} ${x+sz},${TRACK_Y} ${x},${TRACK_Y+sz} ${x-sz},${TRACK_Y}`}
              fill={MS.sheen} pointerEvents="none"
            />
            {isH && (
              <text className="tl-true" x={x} y={i % 2 === 0 ? ABOVE_Y : BELOW_Y}
                textAnchor="middle" fontFamily="Cormorant Garamond, serif"
                fontStyle="italic" fontSize={10}
                fill={col} style={{ pointerEvents: 'none' }}
              >{ev.label}</text>
            )}
          </g>
        )
      })}

      {/* The selected event — accent diamond, always labelled */}
      {(() => {
        const x  = xScale(selectedEvent.year)
        const sz = 9
        return (
          <g>
            <polygon className="tl-true"
              points={`${x},${TRACK_Y-sz} ${x+sz},${TRACK_Y} ${x},${TRACK_Y+sz} ${x-sz},${TRACK_Y}`}
              fill="var(--accent)" fillOpacity={0.55}
              stroke="var(--accent)" strokeWidth={1.5} strokeOpacity={0.9}
              vectorEffect="non-scaling-stroke"
              filter={MS.cast}
            />
            <polygon className="tl-true"
              points={`${x},${TRACK_Y-sz} ${x+sz},${TRACK_Y} ${x},${TRACK_Y+sz} ${x-sz},${TRACK_Y}`}
              fill={MS.sheen} pointerEvents="none"
            />
            <text className="tl-true" x={x} y={ABOVE_Y - 2}
              textAnchor="middle" fontFamily="Cinzel, serif" fontSize={10} letterSpacing={0.5}
              fill="var(--accent-lt)" style={{ pointerEvents: 'none' }}
            >{selectedEvent.abbrev}</text>
          </g>
        )
      })()}
    </svg>
  )
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }

function getSvgYear(clientX, svgEl) {
  const r = svgEl.getBoundingClientRect()
  return clamp(xScale.invert(((clientX - r.left) / r.width) * TW), data.dateRange[0], data.dateRange[1])
}

/**
 * Positions the scrubber (line, tooltip pill, knob) for a year, or hides the
 * whole group when there isn't one. Shared by the position effect and the
 * mount effect — the latter rebuilds this DOM, and without re-placing it the
 * scrubber would sit blank at x=0 until the next year change.
 */
// `note` replaces the tag's own text when a stop was picked by hand: the year
// alone would name the last of the places that share it.
function placeScrubber(node, year, note) {
  if (!node) return
  const g = d3.select(node)
  if (year === null || year === undefined) {
    g.style('display', 'none')
    return
  }
  const x    = xScale(year)
  const half = 54 * TIP_ROOM + 4
  const tipX = clamp(x, half, TW - half)
  g.style('display', null)
  g.select('.s-line').attr('x1', x).attr('x2', x)
  g.select('.s-handle').attr('transform', `translate(${x},0)`)
  g.select('.s-tip').attr('transform', `translate(${tipX},0)`)
  g.select('.s-tip text').text(note ?? placeNote(year))
}

// The scrub pill: the year and where the story is. Periods overlap, so the
// latest-starting period containing the year speaks.
function placeNote(year) {
  for (const j of [...data.periods].reverse()) {
    if (!j.dateRange || year < j.dateRange[0] || year > j.dateRange[1]) continue
    const wp = [...j.waypoints].reverse().find(w => w.year <= year)
    if (wp) {
      const place = placeById[wp.placeId]
      return place ? `~${formatYear(year)} · ${place.name}` : `~${formatYear(year)}`
    }
  }
  return `~${formatYear(year)}`
}

export default function TimelineBar({
  activePeriods,
  selectedEventId,
  timelineYear,
  scrubNote = null,
  storyWaypoint = null,
  onYearChange,
  onEventClick,
  highlightRange,
  isPlaying,
  detailPeriodId,
  onDetailPeriodChange,
  onPeriodToggle,
  onPlaceZoom,
  placeEvents,
  activePlaceTracks,
  onPlaceTrackToggle,
  onPlaceHover,
  hoveredPlaceId,
}) {
  const svgRef          = useRef(null)
  const mainGRef        = useRef(null)
  const scrubGRef       = useRef(null)
  const defsRef         = useRef(null)
  const yearRef         = useRef(timelineYear)
  const scrubNoteRef    = useRef(scrubNote)
  const timelineYearRef = useRef(timelineYear)
  const revealedEvents   = useRef(new Set())

  // 4-state books disclosure — local to the timeline (0=bars, 1=flags, 2=chips,
  // 3=events only). Opens on 0, the bare period bars, so the timeline starts as
  // the simplest thing it can be and the event flags arrive as the first step
  // the reader takes rather than as the state they walk in on.
  const [flagState, setFlagState] = useState(0)
  const flagStateRef      = useRef(flagState)
  const flagStateInit     = useRef(false)
  const stretchRef        = useRef(1)
  const selectedEventIdRef = useRef(selectedEventId)

  // Card width drives per-state height (aspect-locked to the viewBox)
  const rootRef = useRef(null)
  const [tlWidth, setTlWidth] = useState(1200)
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      const w = entries[0]?.contentRect?.width
      if (w) setTlWidth(w) // React bails out when the width is unchanged
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    selectedEventIdRef.current = selectedEventId
  }, [selectedEventId])

  useEffect(() => {
    yearRef.current         = timelineYear
    timelineYearRef.current = timelineYear
    scrubNoteRef.current    = scrubNote
  }, [timelineYear, scrubNote])

  // Type and dots stand true however the pane is stretched; the stems follow the dots
  const applyStretch = useCallback(k => {
    stretchRef.current = k
    d3.select(mainGRef.current).selectAll('[data-stem]').attr('d', function () {
      return stemPath(EVENTS.find(b => b.id === this.getAttribute('data-stem')), k)
    })
  }, [])
  useEffect(() => trackStretch(svgRef.current, applyStretch), [applyStretch])

  // Reset revealed set when play stops so next play re-animates
  useEffect(() => {
    if (!isPlaying) revealedEvents.current.clear()
  }, [isPlaying])

  // ── Scrubber position — fast imperative update ─────────────────────────
  useEffect(() => {
    placeScrubber(scrubGRef.current, timelineYear, scrubNote)
  }, [timelineYear, scrubNote])

  // ── Capsule bar reveal — synchronized clipPath widths ─────────────────
  useEffect(() => {
    const defs = d3.select(defsRef.current)

    CAPSULE_BARS.forEach(bar => {
      const clipRect = defs.select(`[data-bar-clip="${bar.id}"]`)
      if (clipRect.empty()) return
      const [x1, x2] = barX(bar)
      const fullW = Math.max(0, x2 - x1)

      if (timelineYear === null) {
        clipRect.attr('width', clipWidth(fullW, fullW))
        return
      }
      if (timelineYear <= bar.dr[0]) { clipRect.attr('width', 0); return }
      if (timelineYear >= bar.dr[1]) { clipRect.attr('width', clipWidth(fullW, fullW)); return }

      const progress = (timelineYear - bar.dr[0]) / (bar.dr[1] - bar.dr[0])
      clipRect.attr('width', clipWidth(fullW, fullW * progress))
    })
  }, [timelineYear])

  // ── Event flag reveal ────────────────────────────────────────────────
  useEffect(() => {
    const g = d3.select(mainGRef.current)

    EVENTS.forEach(ev => {
      const eventG = g.select(`[data-event-group="${ev.id}"]`)
      if (eventG.empty()) return

      if (timelineYear === null) {
        eventG.interrupt('reveal').attr('opacity', 1).attr('transform', null)
        return
      }

      const revealed    = ev.year <= timelineYear
      const wasRevealed = revealedEvents.current.has(ev.id)

      if (revealed && !wasRevealed) {
        revealedEvents.current.add(ev.id)
        eventG
          .attr('opacity', 0)
          .attr('transform', 'translate(0,-10)')
        eventG.transition('reveal')
          .duration(420)
          .ease(d3.easeCubicOut)
          .attr('opacity', 1)
          .attr('transform', 'translate(0,0)')
      } else if (!revealed) {
        eventG.interrupt('reveal').attr('opacity', 0).attr('transform', 'translate(0,-10)')
      }
    })
  }, [timelineYear, isPlaying])

  // ── Drag — once on mount ───────────────────────────────────────────────
  useEffect(() => {
    const svg    = d3.select(svgRef.current)
    const scrubG = d3.select(scrubGRef.current)

    // This effect re-runs whenever `onYearChange`'s identity changes, so clear
    // first — otherwise each run stacks another line/tip/knob on the last, and
    // the semi-transparent gold knob compounds toward opaque.
    scrubG.selectAll('*').remove()
    scrubG.style('display', 'none')

    scrubG.append('line').attr('class', 's-line')
      .attr('y1', 0).attr('y2', TH)
      .attr('stroke', 'var(--accent)').attr('stroke-width', 1)
      .attr('stroke-dasharray', '4 3').attr('stroke-opacity', 0.7)
      .attr('vector-effect', 'non-scaling-stroke')
      .attr('shape-rendering', 'crispEdges')
      .attr('pointer-events', 'none')

    const tip = room(scrubG.append('g').attr('class', 's-tip').attr('pointer-events', 'none').append('g'), TIP_ROOM)
    tip.append('rect')
      .attr('x', -54).attr('y', AXIS_Y + 2).attr('width', 108).attr('height', 14).attr('rx', 3)
      .attr('fill', 'var(--tip-bg)').attr('stroke', 'var(--accent)')
      .attr('stroke-width', 0.5).attr('stroke-opacity', 0.55)
      .attr('filter', M.cast)
    tip.append('rect')
      .attr('x', -53.4).attr('y', AXIS_Y + 2.6).attr('width', 106.8).attr('height', 12.8).attr('rx', 2.4)
      .attr('fill', M.sheen)
      .attr('stroke', M.bevel).attr('stroke-width', 1)
      .attr('vector-effect', 'non-scaling-stroke')
    tip.append('text')
      .attr('y', AXIS_Y + 12).attr('text-anchor', 'middle')
      .attr('font-family', 'Cinzel, serif').attr('font-size', 10.5)
      .attr('fill', 'var(--accent)').attr('fill-opacity', 0.95)

    // Scrub knob — gold core under a domed highlight and a bevelled rim, so the
    // one thing you actually grab reads as a physical control
    const knob = room(scrubG.append('g').attr('class', 's-handle').append('g'), DOT_ROOM)
    knob.append('circle')
      .attr('cy', AXIS_Y).attr('r', 5.5)
      .attr('fill', 'var(--accent)').attr('fill-opacity', 0.9)
      .attr('stroke', 'var(--bg)').attr('stroke-width', 1.5)
      .attr('filter', M.cast)
      .attr('pointer-events', 'all').style('cursor', 'ew-resize')
    knob.append('circle')
      .attr('cy', AXIS_Y).attr('r', 5.5)
      .attr('fill', M.dome).attr('pointer-events', 'none')
    knob.append('circle')
      .attr('cy', AXIS_Y).attr('r', 4.9)
      .attr('fill', 'none')
      .attr('stroke', M.bevel).attr('stroke-width', 1)
      .attr('vector-effect', 'non-scaling-stroke')
      .attr('pointer-events', 'none')

    // Re-place immediately: a rebuild mid-session would otherwise leave a live
    // scrubber blank until the next year change.
    placeScrubber(scrubGRef.current, yearRef.current, scrubNoteRef.current)

    let startClientX = 0

    svg.call(
      d3.drag()
        .filter(ev => !ev.target.closest('[data-event], [data-bar-hit], [data-bar-open]'))
        .on('start', ev => { startClientX = ev.sourceEvent.clientX })
        .on('drag',  ev => {
          onYearChange(getSvgYear(ev.sourceEvent.clientX, svgRef.current))
        })
        .on('end', ev => {
          const dx = Math.abs(ev.sourceEvent.clientX - startClientX)
          if (dx < 4) {
            yearRef.current !== null
              ? onYearChange(null)
              : onYearChange(getSvgYear(ev.sourceEvent.clientX, svgRef.current))
          }
        })
    )

    return () => svg.on('.drag', null)
  }, [onYearChange])

  // ── Main render — capsule bars, axis, diamonds ─────────────────────────
  useEffect(() => {
    const g    = d3.select(mainGRef.current)
    const defs = d3.select(defsRef.current)
    g.selectAll('*').remove()
    defs.selectAll('*').remove()

    const currentYear = timelineYearRef.current
    const bs = flagStateRef.current

    // ── ClipPaths for progressive bar reveal ────────────────────────────
    CAPSULE_BARS.forEach(bar => {
      const [x1, x2] = barX(bar)
      const fullW = Math.max(0, x2 - x1)
      let initialW = fullW
      if (currentYear !== null) {
        if (currentYear <= bar.dr[0]) initialW = 0
        else if (currentYear < bar.dr[1]) {
          const p = (currentYear - bar.dr[0]) / (bar.dr[1] - bar.dr[0])
          initialW = fullW * p
        }
      }
      defs.append('clipPath')
        .attr('id', `pbw-bar-clip-${bar.id}`)
        .append('rect')
        .attr('x', x1 - GLOW_PAD).attr('y', bar.y - GLOW_PAD)
        .attr('width', clipWidth(fullW, initialW))
        .attr('height', bar.h + GLOW_PAD * 2)
        .attr('data-bar-clip', bar.id)
    })

    // ── Period bars (grouped so state 3 can ghost them) ─────────────────
    // Each bar is a hairline track the full length of the period, and a lit
    // fill that reveals along it with the scrubber: a vertical gradient in the
    // period's own hue (a lighter top falling to the true colour), a one-pixel
    // catch-light along the top, and, when the period is on, a soft glow in its
    // own colour. The name rides inside the bar twice — in the period colour on
    // the track, and in dark ink clipped to the fill — so the label changes
    // colour as the reveal passes it rather than vanishing.
    const barsG = g.append('g')
      .attr('class', 'tl-bars')
      .attr('opacity', bs === 3 ? 0.07 : 1)

    CAPSULE_BARS.forEach(bar => {
      const [x1, x2] = barX(bar)
      if (x2 <= x1) return
      const active = activePeriods.has(bar.id)
      const { y, h } = bar
      const w = x2 - x1
      const rx = h / 2
      const clip = `url(#pbw-bar-clip-${bar.id})`

      const grad = defs.append('linearGradient')
        .attr('id', `pbw-bar-fill-${bar.id}`).attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1)
      grad.append('stop').attr('offset', '0%').attr('stop-color', d3.interpolateRgb(bar.color, '#fff')(0.28))
      grad.append('stop').attr('offset', '55%').attr('stop-color', bar.color)
      grad.append('stop').attr('offset', '100%').attr('stop-color', d3.interpolateRgb(bar.color, '#000')(0.18))
      const glow = defs.append('filter')
        .attr('id', `pbw-bar-glow-${bar.id}`)
        .attr('x', '-10%').attr('y', '-120%').attr('width', '120%').attr('height', '340%')
      glow.append('feDropShadow').attr('dx', 0).attr('dy', 0).attr('stdDeviation', 2.4)
        .attr('flood-color', bar.color).attr('flood-opacity', 0.5)

      // Track
      barsG.append('rect')
        .attr('class', 'tl-cap')
        .attr('x', x1).attr('y', y).attr('width', w).attr('height', h).attr('rx', rx)
        .attr('fill', bar.color).attr('fill-opacity', active ? 0.07 : 0.035)
        .attr('stroke', bar.color).attr('stroke-opacity', active ? 0.42 : 0.22)
        .attr('stroke-width', 1).attr('vector-effect', 'non-scaling-stroke')
      // What is written on it: the name, and at the far end the way in to its stops
      const openW = w > nameWidth(bar.name) + OPEN_W + 24 ? OPEN_W : w > 40 ? OPEN_W_SHORT : 0
      const nameRoom = (w - openW - 16) / nameWidth(bar.name)
      const write = (into, fill, opacity) => {
        const words = (x, text) => into.append('text')
          .attr('x', x).attr('y', y + h / 2 + 2.4)
          .attr('font-family', 'Cinzel, serif').attr('font-weight', 600)
          .attr('font-size', BAR_TYPE).attr('letter-spacing', 1.2)
          .style('fill', fill).attr('fill-opacity', opacity)
          .attr('pointer-events', 'none')
          .text(text)
        if (nameRoom >= 1) words(x1 + rx + 3, bar.name.toUpperCase()).call(room, Math.min(nameRoom, 2), '0% 50%')
        if (openW) {
          words(x2 - rx - 1, openW === OPEN_W ? 'OPEN ›' : '›').attr('text-anchor', 'end')
            .call(room, 1.25, '100% 50%')
        }
      }
      // On the track, in the period's colour, mixed toward the theme's ink so it holds
      // contrast on both grounds (pastel on parchment all but vanished otherwise)
      write(barsG, `color-mix(in srgb, ${bar.color} 62%, var(--cream))`, active ? 0.9 : 0.6)
      // Fill, clipped to the reveal
      const fillG = barsG.append('g').attr('clip-path', clip).attr('pointer-events', 'none')
      fillG.append('rect')
        .attr('class', 'tl-cap')
        .attr('x', x1).attr('y', y).attr('width', w).attr('height', h).attr('rx', rx)
        .attr('fill', `url(#pbw-bar-fill-${bar.id})`)
        .attr('fill-opacity', active ? 0.95 : 0.22)
        .attr('filter', active ? `url(#pbw-bar-glow-${bar.id})` : null)
      // Catch-light along the top edge
      fillG.append('line')
        .attr('x1', x1 + rx * 0.8).attr('x2', x2 - rx * 0.8)
        .attr('y1', y + 0.9).attr('y2', y + 0.9)
        .attr('stroke', 'var(--bevel-hi)').attr('stroke-width', 1)
        .attr('stroke-opacity', active ? 0.55 : 0.2)
        .attr('vector-effect', 'non-scaling-stroke')
      if (active) write(fillG, '#1a0a0d', 0.82)

      // Transparent hit areas, the bar and then its "open" end — clicks handled by
      // React delegation on the wrapper div
      const hit = (x, width, attr) => barsG.append('rect')
        .attr('x', x).attr('y', y - 1).attr('width', width).attr('height', h + 2)
        .attr('fill', 'transparent')
        .style('cursor', 'pointer')
        .attr(attr, bar.id)
      hit(x1 - 1, w + 2, 'data-bar-hit')
      if (openW) hit(x2 - openW, openW + 1, 'data-bar-open')
    })

    // ── Axis line + ticks + year labels ───────────────────────────────
    g.append('line')
      .attr('x1', 74).attr('x2', TW - 48).attr('y1', AXIS_Y).attr('y2', AXIS_Y)
      .attr('stroke', 'var(--border)').attr('stroke-width', 1)
      .attr('vector-effect', 'non-scaling-stroke')
      .attr('shape-rendering', 'crispEdges')

    YEAR_TICKS.forEach(yr => {
      const x = xScale(yr)
      g.append('line')
        .attr('x1', x).attr('x2', x).attr('y1', AXIS_Y - 3).attr('y2', AXIS_Y + 3)
        .attr('stroke', 'var(--border-lt)').attr('stroke-width', 1)
        .attr('vector-effect', 'non-scaling-stroke')
        .attr('shape-rendering', 'crispEdges')
      // Below the axis, not above it: the state-0/1 lower flag-dot row sits at
      // y=44–52, which swallowed the year labels entirely at the old y=54.
      g.append('text')
        .attr('x', x).attr('y', AXIS_Y + 12)
        .attr('text-anchor', 'middle')
        .attr('font-family', 'Cinzel, serif').attr('font-size', 12)
        .attr('fill', 'var(--muted)')
        .text(tickYear(yr))
        .call(room, 1.6)
    })
    if (GAP) {
      const gapX = xScale((GAP[0] + GAP[1]) / 2)
      g.append('rect')
        .attr('x', gapX - 11).attr('y', AXIS_Y - 4).attr('width', 22).attr('height', 8)
        .attr('fill', 'var(--bg)')
      g.append('text')
        .attr('class', 'tl-gap')
        .attr('x', gapX).attr('y', AXIS_Y + 4)
        .attr('text-anchor', 'middle').attr('font-size', 14)
        .attr('fill', 'var(--muted)')
        .text('⋯')
        .call(room, 1.3, `${gapX}px ${AXIS_Y}px`)
        .style('transform-box', 'view-box')   // so the dots stay on the axis line
    }
    // The axis says what its years are, and which chronology it counts by.
    g.append('text')
      .attr('x', TW - 48).attr('y', AXIS_Y - 5)
      .attr('text-anchor', 'end')
      .attr('font-family', 'Cinzel, serif').attr('font-size', 9).attr('letter-spacing', 1)
      .attr('fill', 'var(--muted)').attr('fill-opacity', 0.85)
      .text(`BC · ${data.chronology.label.toUpperCase()}`)
      .call(room, 1.4, '100% 50%')

    // ── Highlight range ────────────────────────────────────────────────
    if (highlightRange) {
      const x1 = xScale(highlightRange[0])
      const x2 = xScale(highlightRange[1])
      g.append('rect')
        .attr('x', x1 - 2).attr('y', 3).attr('width', Math.max(6, x2 - x1 + 4)).attr('height', TH - 6)
        .attr('fill', 'var(--accent)').attr('fill-opacity', 0.06)
        .attr('stroke', 'var(--accent)').attr('stroke-width', 0.5).attr('stroke-opacity', 0.2)
        .attr('pointer-events', 'none').attr('rx', 2)
    }

    // ── Left-side section labels ───────────────────────────────────────
    g.append('line')
      .attr('x1', 4).attr('x2', 76).attr('y1', SEP).attr('y2', SEP)
      .attr('stroke', 'var(--border)').attr('stroke-width', 1)
      .attr('vector-effect', 'non-scaling-stroke')
      .attr('shape-rendering', 'crispEdges')
    ;[
      { label: 'TIMELINE', cy: (BY + AXIS_Y) / 2,   cls: 'tl-lbl-timeline' },
      { label: 'EVENTS',   cy: bs === 3 ? 180 : 110, cls: 'tl-lbl-events' },
    ].forEach(({ label, cy, cls }) =>
      g.append('text')
        .attr('class', cls)
        .attr('x', 40).attr('y', cy + 3)
        .attr('text-anchor', 'middle')
        .attr('font-family', 'Cinzel, serif').attr('font-size', 9.5)
        .attr('letter-spacing', 1).attr('fill', 'var(--muted)')
        .attr('pointer-events', 'none')
        .text(label)
        .call(room, 1.1)
    )

    // ── State-3 pole mask — poles pass behind chip bodies ──────────────
    const poleMask = defs.append('mask')
      .attr('id', 'pbw-pole-mask')
      .attr('maskUnits', 'userSpaceOnUse')
    poleMask.append('rect')
      .attr('x', 0).attr('y', 0).attr('width', TW).attr('height', S3_BOTTOM + 40)
      .attr('fill', 'white')
    EVENTS.forEach(b => {
      const lay = S3_CHIPS[b.id]
      const cy  = s3Y(b)
      poleMask.append('rect')
        .attr('x', lay.cx - lay.w / 2 + 1).attr('y', cy + 1)
        .attr('width', lay.w - 2).attr('height', CH_S3 - 2)
        .attr('rx', 5).attr('fill', 'black')
    })

    // Date anchor line for the books band (visible in state 3 only)
    g.append('line')
      .attr('class', 'tl-anchor-line')
      .attr('x1', 74).attr('x2', TW - 48).attr('y1', SEP).attr('y2', SEP)
      .attr('stroke', 'var(--border)').attr('stroke-width', 1)
      .attr('vector-effect', 'non-scaling-stroke')
      .attr('shape-rendering', 'crispEdges')
      .attr('opacity', bs === 3 ? 1 : 0)
      .attr('pointer-events', 'none')

    // ── Shared hover tooltip ───────────────────────────────────────────
    const tipG = room(g.append('g').attr('pointer-events', 'none').style('display', 'none'), TIP_ROOM)
    const tipRect = tipG.append('rect').attr('rx', 3)
      .attr('fill', 'var(--tip-bg)').attr('stroke', 'var(--accent)')
      .attr('stroke-width', 0.5).attr('stroke-opacity', 0.75)
      .attr('filter', M.cast)
    const tipText = tipG.append('text')
      .attr('text-anchor', 'middle')
      .attr('font-family', 'Cinzel, serif').attr('font-size', 11)
      .attr('fill', 'var(--accent)').attr('fill-opacity', 0.95)
    // `q` is the box the tip stands over, or under where there is no room above
    const showTip = (text, q, { color = 'var(--accent)', italic = false } = {}) => {
      tipText.attr('font-style', italic ? 'italic' : 'normal').attr('fill', color).text(text)
      const rw = tipText.node().getComputedTextLength() + 16, rh = 14
      const half = rw / 2 * Math.min(Math.max(stretchRef.current, 1), TIP_ROOM) + 4
      const tcx = clamp(q.x + q.w / 2, half, TW - half)
      let ry = q.y - rh - 6
      if (ry < VIEWBOXES[flagStateRef.current][1] + 2) ry = q.y + q.h + 6
      tipRect.attr('x', tcx - rw / 2).attr('y', ry).attr('width', rw).attr('height', rh)
      tipText.attr('x', tcx).attr('y', ry + rh - 3)
      tipG.style('display', null)
    }
    const hideTip = () => tipG.style('display', 'none')

    CAPSULE_BARS.forEach(bar => {
      const [x1, x2] = barX(bar)
      const box = { x: x1, y: bar.y, w: x2 - x1, h: bar.h }
      const say = active => active ? `${bar.name} · click to hide the route` : `${bar.name} · click to show the route`
      barsG.select(`[data-bar-hit="${bar.id}"]`)
        .on('mouseenter', () => showTip(say(activePeriods.has(bar.id)), box))
        .on('mouseleave', hideTip)
      barsG.select(`[data-bar-open="${bar.id}"]`)
        .on('mouseenter', () => showTip(`Open ${bar.name}: its stops and events`, box))
        .on('mouseleave', hideTip)
    })

    // ── Event flags (4-state system) ────────────────────────────────────
    EVENTS.forEach(b => {
      const col     = jColor[b.periodId] ?? 'var(--cream-dim)'
      const sel     = selectedEventId === b.id
      // An estimated date is set in italic — the same convention the Events
      // panel uses — so the flag says how firm its position is.
      const debated = b.basis === 'estimate'
      const cx      = xScale(b.dt)
      const p       = getP(b, bs)

      // Determine initial visibility for play mode
      const alreadyRevealed  = currentYear !== null && b.year <= currentYear
      const initialOpacity   = (currentYear !== null && !alreadyRevealed) ? 0 : 1
      const initialTransform = (currentYear !== null && !alreadyRevealed) ? 'translate(0,-10)' : null

      const eventG = g.append('g')
        .attr('data-event-group', b.id)
        .attr('opacity', initialOpacity)

      if (initialTransform) eventG.attr('transform', initialTransform)
      if (alreadyRevealed && currentYear !== null) revealedEvents.current.add(b.id)

      // Inner wrapper: the play-mode reveal owns `opacity` and `transform` on
      // the outer group, so anything else that fades a flag goes here.
      const innerG = eventG.append('g')
        .attr('data-event-inner', b.id)

      // State-3 flag pole + date anchor dot — non-scaling strokes stay crisp
      // under the stretched viewBox; poles are pure V/H so crispEdges is safe
      innerG.append('path')
        .attr('data-pole', b.id)
        .attr('d', polePath(b))
        .attr('fill', 'none')
        .attr('stroke', col).attr('stroke-width', 1.2)
        .attr('stroke-opacity', bs === 3 ? 0.75 : 0)
        .attr('vector-effect', 'non-scaling-stroke')
        .attr('shape-rendering', 'crispEdges')
        .attr('mask', 'url(#pbw-pole-mask)')
        .attr('pointer-events', 'none')
      innerG.append('circle')
        .attr('data-adot', b.id)
        .attr('cx', cx).attr('cy', SEP).attr('r', 2.4)
        .attr('fill', col)
        .attr('fill-opacity', bs === 3 ? 0.95 : 0)
        .attr('pointer-events', 'none')
        .call(room, DOT_ROOM)

      // Flag stem — connects the state-0/1 dot to the period bar band, routed
      // back to the true date when the collision pass has nudged the dot aside
      innerG.append('path')
        .attr('data-stem', b.id)
        .attr('d', stemPath(b, stretchRef.current))
        .attr('fill', 'none')
        .attr('stroke', col).attr('stroke-width', 1)
        .attr('stroke-opacity', p.sto)
        .attr('vector-effect', 'non-scaling-stroke')
        .attr('shape-rendering', 'crispEdges')
        .attr('pointer-events', 'none')

      // Flag ring — echoes the state-nav sequencer dots (visible in state 1)
      innerG.append('circle')
        .attr('data-ring', b.id)
        .attr('cx', flagX(b)).attr('cy', b.row === 0 ? FAY : FBY)
        .attr('r', FDR + 2.4)
        .attr('fill', 'none')
        .attr('stroke', col)
        .attr('stroke-width', 1)
        .attr('stroke-opacity', bs === 1 ? 0.45 : 0)
        .attr('vector-effect', 'non-scaling-stroke')
        .attr('pointer-events', 'none')
        .call(room, DOT_ROOM)

      // Chip body — one rounded rect morphs dot → compact chip → full chip
      innerG.append('rect')
        .attr('data-chip', b.id)
        .attr('data-event', b.id)
        .attr('x', p.x).attr('y', p.y)
        .attr('width', p.w).attr('height', p.h).attr('rx', p.rx)
        .attr('fill', col)
        .attr('fill-opacity', sel ? Math.min(p.fo + 0.2, 1) : p.fo)
        .attr('stroke', sel ? 'var(--accent-lt)' : col)
        .attr('stroke-width', sel ? 1.8 : 1.25)
        .attr('stroke-opacity', sel ? Math.min(p.so + 0.3, 1) : p.so)
        .attr('vector-effect', 'non-scaling-stroke')
        .attr('filter', sel ? 'url(#pbw-chip-glow)' : M.cast)
        .style('cursor', 'pointer')
        .style('pointer-events', bs === 0 ? 'none' : 'all')
        .on('click', ev => { ev.stopPropagation(); onEventClick(b.id) })
        .on('mouseenter', () => {
          const q = getP(b, flagStateRef.current)
          showTip(`${b.name} · ${dateLabel(b)}`, q, { italic: debated, color: sel ? 'var(--accent-lt)' : col })
        })
        .on('mouseleave', hideTip)

      // Glass face + bevelled edge — one rect carries both so the dock and state
      // transitions only have to morph a single extra element. Luminance-only, so
      // the journey hue underneath stays true.
      const bp = bevelRect(p)
      innerG.append('rect')
        .attr('data-sheen', b.id)
        .attr('x', bp.x).attr('y', bp.y)
        .attr('width', bp.w).attr('height', bp.h).attr('rx', bp.rx)
        .attr('fill', M.sheen)
        .attr('stroke', M.bevel).attr('stroke-width', 1)
        .attr('vector-effect', 'non-scaling-stroke')
        .attr('opacity', p.so)
        .attr('pointer-events', 'none')

      // Abbreviation — visible in state 2
      const aa = abbrevAttrs(b, bs)
      innerG.append('text')
        .attr('data-abbrev', b.id)
        .attr('x', aa.x).attr('y', aa.y)
        .attr('text-anchor', 'middle')
        .attr('font-family', 'Cinzel, serif').attr('font-size', 10.5)
        .attr('font-style', debated ? 'italic' : 'normal')
        .attr('fill', sel ? 'var(--accent-lt)' : col)
        .attr('fill-opacity', aa.o)
        .attr('pointer-events', 'none')
        .text(b.abbrev)
        .call(room, 1.1)

      // Full name + date — visible in state 3
      const na = nameAttrs(b, bs)
      innerG.append('text')
        .attr('data-name', b.id)
        .attr('x', na.x).attr('y', na.y)
        .attr('text-anchor', 'middle')
        .attr('font-family', 'Cinzel, serif').attr('font-size', 12.5)
        .attr('letter-spacing', 0.5)
        .attr('font-style', debated ? 'italic' : 'normal')
        .attr('fill', sel ? 'var(--accent-lt)' : col)
        .attr('fill-opacity', na.o)
        .attr('pointer-events', 'none')
        .text(b.name)
        .call(room, 1)   // the names already fill their chips

      const da = dateAttrs(b, bs)
      innerG.append('text')
        .attr('data-date', b.id)
        .attr('x', da.x).attr('y', da.y)
        .attr('text-anchor', 'middle')
        .attr('font-family', 'Cormorant Garamond, serif')
        .attr('font-style', 'italic').attr('font-size', 10.5)
        .attr('fill', col)
        .attr('fill-opacity', da.o)
        .attr('pointer-events', 'none')
        .text(dateLabel(b))
        .call(room, 1.15)
    })

    tipG.raise()

    // ── Dock magnification for state-1 flag dots ───────────────────────
    const svgSel = d3.select(svgRef.current)
    svgSel.on('mousemove.dock', ev => {
      if (flagStateRef.current !== 1) return
      const [mx] = d3.pointer(ev, svgRef.current)
      EVENTS.forEach(b => {
        const cx = flagX(b)
        const r  = FDR * (1 + 1.5 * Math.exp(-(((cx - mx) / 45) ** 2)))
        const dy = b.row === 0 ? FAY : FBY
        const x = cx - r, y = dy - r, wh = 2 * r
        const bp = bevelRect({ x, y, w: wh, h: wh, rx: r })
        g.select(`[data-chip="${b.id}"]`).attr('x', x).attr('y', y).attr('width', wh).attr('height', wh).attr('rx', r)
        g.select(`[data-sheen="${b.id}"]`).attr('x', bp.x).attr('y', bp.y).attr('width', bp.w).attr('height', bp.h).attr('rx', bp.rx)
        g.select(`[data-ring="${b.id}"]`).attr('r', r + 2.4)
      })
    })
    svgSel.on('mouseleave.dock', () => {
      if (flagStateRef.current !== 1) return
      EVENTS.forEach(b => {
        const q  = getP(b, 1)
        const bp = bevelRect(q)
        g.select(`[data-chip="${b.id}"]`).attr('x', q.x).attr('y', q.y).attr('width', q.w).attr('height', q.h).attr('rx', q.rx)
        g.select(`[data-sheen="${b.id}"]`).attr('x', bp.x).attr('y', bp.y).attr('width', bp.w).attr('height', bp.h).attr('rx', bp.rx)
        g.select(`[data-ring="${b.id}"]`).attr('r', FDR + 2.4)
      })
    })

  }, [activePeriods, selectedEventId, highlightRange, onEventClick, isPlaying, detailPeriodId])

  // ── 4-state transition — morph chips, poles, bars, and viewBox ────────
  useEffect(() => {
    flagStateRef.current = flagState
    const svg = d3.select(svgRef.current)
    const g   = d3.select(mainGRef.current)

    if (!flagStateInit.current) {
      flagStateInit.current = true
      svg.attr('viewBox', VIEWBOXES[flagState].join(' '))
      applyStretch(measureStretch(svgRef.current) ?? 1)
      return
    }

    const dur = 650, ease = d3.easeCubicInOut

    svg.transition('flagState').duration(dur).ease(ease)
      .attr('viewBox', VIEWBOXES[flagState].join(' '))
      // The frame changes shape on the way, so the stretch does too
      .tween('stretch', () => () => {
        const k = measureStretch(svgRef.current)
        if (k) applyStretch(k)
      })
      .on('end', () => applyStretch(measureStretch(svgRef.current) ?? stretchRef.current))

    g.select('.tl-bars').transition('flagState').duration(dur).ease(ease)
      .attr('opacity', flagState === 3 ? 0.07 : 1)
    g.select('.tl-anchor-line').transition('flagState').duration(dur).ease(ease)
      .attr('opacity', flagState === 3 ? 1 : 0)
    g.select('.tl-lbl-events').transition('flagState').duration(dur).ease(ease)
      .attr('y', (flagState === 3 ? 180 : 110) + 3)

    EVENTS.forEach(b => {
      const eventG = g.select(`[data-event-group="${b.id}"]`)
      if (eventG.empty()) return
      const sel = selectedEventIdRef.current === b.id
      const p   = getP(b, flagState)

      eventG.select('[data-chip]')
        .style('pointer-events', flagState === 0 ? 'none' : 'all')
        .transition('flagState').duration(dur).ease(ease)
        .attr('x', p.x).attr('y', p.y)
        .attr('width', p.w).attr('height', p.h).attr('rx', p.rx)
        .attr('fill-opacity', sel ? Math.min(p.fo + 0.2, 1) : p.fo)
        .attr('stroke-opacity', sel ? Math.min(p.so + 0.3, 1) : p.so)

      const bp = bevelRect(p)
      eventG.select('[data-sheen]').transition('flagState').duration(dur).ease(ease)
        .attr('x', bp.x).attr('y', bp.y)
        .attr('width', bp.w).attr('height', bp.h).attr('rx', bp.rx)
        .attr('opacity', p.so)

      eventG.select('[data-stem]').transition('flagState').duration(dur).ease(ease)
        .attr('stroke-opacity', p.sto)
      eventG.select('[data-ring]').transition('flagState').duration(dur).ease(ease)
        .attr('stroke-opacity', flagState === 1 ? 0.45 : 0)
      eventG.select('[data-pole]').transition('flagState').duration(dur).ease(ease)
        .attr('stroke-opacity', flagState === 3 ? 0.75 : 0)
      eventG.select('[data-adot]').transition('flagState').duration(dur).ease(ease)
        .attr('fill-opacity', flagState === 3 ? 0.95 : 0)

      const aa = abbrevAttrs(b, flagState)
      eventG.select('[data-abbrev]').transition('flagState').duration(dur).ease(ease)
        .attr('x', aa.x).attr('y', aa.y).attr('fill-opacity', aa.o)
      const na = nameAttrs(b, flagState)
      eventG.select('[data-name]').transition('flagState').duration(dur).ease(ease)
        .attr('x', na.x).attr('y', na.y).attr('fill-opacity', na.o)
      const da = dateAttrs(b, flagState)
      eventG.select('[data-date]').transition('flagState').duration(dur).ease(ease)
        .attr('x', da.x).attr('y', da.y).attr('fill-opacity', da.o)
    })
  }, [flagState, applyStretch])

  const detailPeriod   = detailPeriodId ? data.periods.find(j => j.id === detailPeriodId) : null
  const selectedEvent  = selectedEventId  ? data.events.find(b => b.id === selectedEventId)    : null
  const showStoryRow   = !!selectedEvent?.placeId && selectedEvent.year != null && !detailPeriodId

  const lastBarClick = useRef({ id: null, at: 0 })
  function handleBarClick(ev) {
    const bar = ev.target.closest('[data-bar-hit], [data-bar-open]')
    if (!bar) return
    const id = bar.getAttribute('data-bar-open')
    if (id) { onDetailPeriodChange(id); return }
    // A click is the route's switch, as in the Periods list; a double click goes in.
    // Its first half has already switched the route, and opening switches it on. The
    // switch redraws the bar, so a browser may not count the pair: hence the clock too.
    const period = bar.getAttribute('data-bar-hit')
    const last = lastBarClick.current
    const twice = last.id === period && (ev.detail > 1 || ev.timeStamp - last.at < 350)
    lastBarClick.current = twice ? { id: null, at: 0 } : { id: period, at: ev.timeStamp }
    if (twice) onDetailPeriodChange(period)
    else onPeriodToggle(period)
  }

  const [tlHeight, setTlHeight] = useState(null)
  const dragRef = useRef(null)

  const handleResizeStart = useCallback((e) => {
    e.preventDefault()
    const startY = e.clientY
    const startH = e.currentTarget.closest('.timeline-bar').getBoundingClientRect().height
    dragRef.current = { startY, startH }

    function onMove(ev) {
      if (!dragRef.current) return
      const delta = dragRef.current.startY - ev.clientY
      setTlHeight(Math.max(120, Math.min(600, dragRef.current.startH + delta)))
    }
    function onUp() {
      dragRef.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [])

  // Aspect-locked height: uniform x/y scale for the overview SVG, clamped
  const autoHeight = Math.round(Math.max(
    H_MIN[flagState],
    Math.min(H_MAX[flagState], tlWidth * VIEWBOXES[flagState][3] / TW)
  ))

  const barStyle = tlHeight
    ? { height: tlHeight }
    : detailPeriodId
      ? undefined
      : {
          height: autoHeight + (showStoryRow ? 68 : 0),
          transition: 'height 0.65s cubic-bezier(0.65, 0, 0.35, 1)',
        }

  return (
    <>
      {!detailPeriodId && (
        <div className="tl-state-nav">
          <span className="tl-state-nav__label">{STATE_LABELS[flagState]}</span>
          <div className="tl-state-nav__dots">
            {[0, 1, 2, 3].map(s => (
              <button
                key={s}
                className={`tl-state-dot${s === flagState ? ' tl-state-dot--active' : ''}`}
                onClick={() => setFlagState(s)}
                aria-label={STATE_LABELS[s]}
                title={STATE_LABELS[s]}
              />
            ))}
          </div>
          <button
            className="tl-state-next"
            onClick={() => setFlagState((flagState + 1) % 4)}
          >
            {flagState < 3 ? 'Next ›' : '‹ Periods'}
          </button>
        </div>
      )}
    <div
      ref={rootRef}
      className={`timeline-bar${detailPeriodId ? ' timeline-bar--detail' : ''}${showStoryRow ? ' timeline-bar--story' : ''}`}
      style={barStyle}
      onClick={handleBarClick}
    >
      <div className="tl-resize-handle" onMouseDown={handleResizeStart} />

      {/* Overview area — flex column so story row shares vertical space */}
      <div className="tl-overview-area" style={{ display: detailPeriodId ? 'none' : 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Main overview SVG — viewBox is set imperatively (animated per flag state) */}
        <svg
          ref={svgRef}
          className={`tl-overview${flagState < 2 ? ' tl-overview--dots' : ''}`}
          preserveAspectRatio="none"
          style={{ width: '100%', flex: 1, cursor: 'crosshair', minHeight: 0 }}
        >
          <TimelineDefs id="pbw" />
          <defs>
            {/* Soft gold glow for the selected book chip */}
            <filter id="pbw-chip-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feDropShadow dx="0" dy="1.5" stdDeviation="2"
                style={{ floodColor: 'var(--cast-shadow)' }} />
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <defs ref={defsRef} />
          <g ref={mainGRef} />
          <g ref={scrubGRef} />
        </svg>

        {/* Place story row — shown when a dated event is selected */}
        {showStoryRow && (
          <div className="tl-story-wrap">
            <PlaceStoryRow
              selectedEvent={selectedEvent}
              onPeriodDrill={onDetailPeriodChange}
            />
          </div>
        )}
      </div>

      {/* Detail view */}
      {detailPeriodId && (
        <div className="tl-detail">
          <div className="tl-mini-header">
            <button
              className="tl-breadcrumb"
              onClick={() => onDetailPeriodChange(null)}
            >
              ← Overview
            </button>
            {detailPeriod && <PeriodStats period={detailPeriod} />}
            <nav className="tl-period-nav" aria-label="Periods">
              {CAPSULE_BARS.map(bar => (
                <button
                  key={bar.id}
                  type="button"
                  className="tl-period-tab"
                  aria-current={bar.id === detailPeriodId ? 'true' : undefined}
                  onClick={() => onDetailPeriodChange(bar.id)}
                >
                  {bar.name}
                </button>
              ))}
            </nav>
          </div>
          <TimelineDetail
            key={detailPeriodId}
            period={detailPeriod}
            bars={CAPSULE_BARS}
            placeEvents={placeEvents ?? []}
            activePlaceTracks={activePlaceTracks ?? new Set()}
            onPlaceTrackToggle={onPlaceTrackToggle ?? (() => {})}
            timelineYear={timelineYear}
            storyWaypoint={storyWaypoint}
            onPlaceHover={onPlaceHover}
            onPlaceZoom={onPlaceZoom}
            hoveredPlaceId={hoveredPlaceId}
          />
        </div>
      )}
    </div>
    </>
  )
}
