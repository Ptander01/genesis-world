// The Canaan inset's ground plan: what area it covers, where the card may stand,
// and where its labels go. Dots always sit on their real coordinates; only names
// are moved, and a moved name carries a leader line back to its dot.
import * as d3 from 'd3'
import { CERTAINTY_SUB, placeById } from './routes.js'

export const INSET_W = 256
export const INSET_H = 352
const MARGIN = 14

// Dan to Beersheba and Zoar, the coast to the hills of Gilead. The west edge is out
// at sea on purpose: that is where the hill-country names have room to stand.
const WEST = 34, EAST = 36.15, NORTH = 33.42

export const insetProjection = (() => {
  const p = d3.geoMercator().scale(INSET_W / ((EAST - WEST) * Math.PI / 180)).translate([0, 0])
  const [x, y] = p([WEST, NORTH])
  return p.translate([-x, -y]).clipExtent([[-2, -2], [INSET_W + 2, INSET_H + 2]])
})()

// [[west, south], [east, north]] — also the outline drawn on the main map
export const CANAAN_FRAME = [
  [WEST, insetProjection.invert([0, INSET_H])[1]],
  [EAST, NORTH],
]

// ── Where the card stands. 'right' and 'left' are the card, in the top corner or
// beside the filter panel when the event panel has the corner; 'chip' is a small
// button, for a pane too small to give the card room without covering something;
// 'none' is for the few seconds when even that would land on the story card.
const PANEL_W = 320 + MARGIN * 2      // .bdp and its margins
const FILTER_EDGE = 262               // .fp's right edge and a gap
const CAPTION_HALF = 220 + 8          // half of .story-caption and a gap
const ENTRY_H = 64                    // .story-entry and its margin
const CHIP_W = 104
const CAPTION_TALL = 400              // .story-caption at its tallest, scripture closed

export function insetSlot(w, h, { eventOpen, storyOpen }) {
  const phone = w <= 768
  const chipLeft = w - CHIP_W - (eventOpen && !phone ? PANEL_W : MARGIN)
  const underCaption = storyOpen && chipLeft < w / 2 + CAPTION_HALF && h < CAPTION_TALL + 50
  const underSheet = phone && eventOpen && h < 260       // there .bdp rises from below
  const small = underCaption || underSheet ? 'none' : 'chip'
  if (phone) return small
  const s = Math.min(w / 1200, h / 680)              // MapView's viewBox, fitted
  const bottom = MARGIN + INSET_H + 6
  if (!eventOpen) {
    const scaleBarTop = h / 2 + (340 - 48) * s
    const clearOfCaption = !storyOpen || w / 2 + CAPTION_HALF <= w - MARGIN - INSET_W
    return bottom <= scaleBarTop && clearOfCaption ? 'right' : small
  }
  // Canaan itself stands about 458 units in at the opening view; don't cover it
  const canaanLeft = w / 2 + (458 - 600) * s
  const right = FILTER_EDGE + INSET_W
  const clear = !storyOpen && bottom + ENTRY_H <= h && right <= w - PANEL_W && right <= canaanLeft + 12
  return clear ? 'left' : small
}

// ── Labels. Each place has a side and a stack; a stack is spread vertically until
// its names clear each other. `x` pins a column (the ridge from Bethel to Hebron,
// where dots are 1–20 px apart); without it a name stands beside its own dot. `dy`
// asks for a row above or below, where a name too wide for the east edge can slide
// back over its dot. Listed north to south, which also settles ties.
const RIDGE_W = 108, RIDGE_E = 154, HEBRON_W = 116, GILEAD_E = 210
const LABEL_PLAN = {
  dan:            { stack: 'valley', side: 1 },
  dothan:         { stack: 'west',   side: -1 },
  shechem:        { stack: 'west',   side: -1 },
  mahanaim:       { stack: 'valley', side: 1, x: GILEAD_E, dy: -12.5 },
  penuel:         { stack: 'valley', side: 1, x: GILEAD_E },
  succoth:        { stack: 'valley', side: 1, x: GILEAD_E, dy: 12.5 },
  bethel:         { stack: 'west',   side: -1, x: RIDGE_W },
  ai:             { stack: 'ridge',  side: 1, x: RIDGE_E },
  'abel-mizraim': { stack: 'valley', side: 1, dy: -11 },
  salem:          { stack: 'west',   side: -1, x: RIDGE_W },
  moriah:         { stack: 'ridge',  side: 1, x: RIDGE_E },
  ephrath:        { stack: 'ridge',  side: 1, x: RIDGE_E },
  'migdal-eder':  { stack: 'ridge',  side: 1, x: RIDGE_E },
  adullam:        { stack: 'west',   side: -1 },
  mamre:          { stack: 'ridge',  side: 1, x: RIDGE_E },
  hebron:         { stack: 'west',   side: -1, x: HEBRON_W },
  machpelah:      { stack: 'west',   side: -1, x: HEBRON_W },
  gerar:          { stack: 'west',   side: -1 },
  sodom:          { stack: 'valley', side: 1 },
  beersheba:      { stack: 'west',   side: -1 },
  zoar:           { stack: 'valley', side: 1 },
}
export const NAME_SIZE = { 1: 11, 2: 10, 3: 9.5 }
export const NAME_TRACK = 0.4
export const SUB_SIZE = 9.5
export const REGION_SIZE = 10.5
export const REGION_TRACK = 1.2
export const ROW = 12.5
const DOT_GAP = 8
const EDGE = 5

let ctx
function textWidth(text, font, track = 0) {
  ctx ??= document.createElement('canvas').getContext('2d')
  ctx.font = font
  return ctx.measureText(text).width + track * text.length
}

// Move a stack's rows as little as possible until none overlap: rows that collide
// merge into one block, centred on what its members wanted.
function spread(items) {
  const blocks = []
  items.forEach(it => {
    blocks.push({ items: [it], h: it.h, mid: it.want })
    while (blocks.length > 1) {
      const b = blocks.at(-1), a = blocks.at(-2)
      if (a.mid + a.h / 2 <= b.mid - b.h / 2) break
      const all = [...a.items, ...b.items], h = a.h + b.h
      let y = 0, sum = 0
      all.forEach(i => { sum += i.want - (y + i.h / 2); y += i.h })
      blocks.splice(-2, 2, { items: all, h, mid: sum / all.length + h / 2 })
    }
  })
  blocks.forEach(b => {
    let y = Math.min(INSET_H - EDGE - b.h, b.mid - b.h / 2)
    b.items.forEach(i => { i.y = y + i.h / 2; y += i.h })
  })
}

const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

// A long land's name takes two lines, split at the space nearest its middle
function twoLines(name) {
  if (name.length <= 11) return [name]
  const cuts = [...name.matchAll(/ /g)].map(m => m.index)
  if (!cuts.length) return [name]
  const at = cuts.reduce((a, b) => Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a)
  return [name.slice(0, at), name.slice(at + 1)]
}

// ids: the active places. Returns the site labels and the lands' names.
export function layoutLabels(ids) {
  const stacks = {}
  const labels = Object.keys(LABEL_PLAN).filter(id => ids.has(id)).map(id => {
    const place = placeById[id]
    const { stack, side, x: column, dy = 0 } = LABEL_PLAN[id]
    const [cx, cy] = insetProjection(place.coords)
    const name = place.name.replace(/ \(.*\)$/, '')      // the alternative name stays on the main map
    let x = column ?? cx + side * DOT_GAP
    const sub = place.certainty === 'traditional' || place.certainty === 'contested'
      ? CERTAINTY_SUB[place.certainty].replace(/ site$|^location /, '') : null
    const nameW = textWidth(name, `${NAME_SIZE[place.tier]}px Cinzel`, NAME_TRACK)
    const subW = sub ? textWidth(sub, `italic ${SUB_SIZE}px "Cormorant Garamond"`) : 0
    const room = side > 0 ? INSET_W - EDGE - x : x - EDGE
    const below = !!sub && nameW + 4 + subW > room       // no room on the same line
    const w = sub && !below ? nameW + 4 + subW : Math.max(nameW, subW)
    if (side > 0) x = Math.min(x, INSET_W - EDGE - w)
    const label = { id, name, tier: place.tier, side, cx, cy, x, w, sub, below, want: cy + dy, h: below ? ROW * 1.8 : ROW }
    ;(stacks[stack] ??= []).push(label)
    return label
  })
  Object.values(stacks).forEach(s => spread(s.sort((a, b) => a.want - b.want)))
  labels.forEach(l => {
    l.nameY = l.below ? l.y - ROW * 0.4 : l.y
    l.box = { x0: l.side > 0 ? l.x : l.x - l.w, x1: l.side > 0 ? l.x + l.w : l.x, y0: l.y - l.h / 2, y1: l.y + l.h / 2 }
    // The leader runs to the near end of the name, or straight to it when the name
    // stands over its dot
    const over = l.cx > l.box.x0 && l.cx < l.box.x1
    const end = over ? [l.cx, l.cy > l.y ? l.box.y1 - 1.5 : l.box.y0 + 1.5] : [l.x - l.side * 2, l.nameY]
    l.leader = over || Math.hypot(l.x - l.cx, l.nameY - l.cy) > DOT_GAP + 1.5 ? end : null
  })

  // The lands last: an area label may shift a little inside its own area, and one
  // with no clear ground is left to the main map rather than printed over a name.
  const taken = [
    { x0: 0, y0: 0, x1: 118, y1: 62 },                    // the title and scale bar
    ...labels.map(l => l.box),
    ...labels.map(l => ({ x0: l.cx - 4, x1: l.cx + 4, y0: l.cy - 4, y1: l.cy + 4 })),
  ]
  const lands = []
  ;[...ids].map(id => placeById[id]).filter(p => p.kind === 'region').sort((a, b) => a.tier - b.tier).forEach(place => {
    const [cx, cy] = insetProjection(place.coords)
    if (cx < 0 || cx > INSET_W || cy < 0 || cy > INSET_H) return
    const lines = twoLines(place.name.toUpperCase())
    const w = Math.max(...lines.map(t => textWidth(t, `italic 600 ${REGION_SIZE}px "Cormorant Garamond"`, REGION_TRACK)))
    const h = lines.length * 11
    const x = Math.min(INSET_W - EDGE - w / 2, Math.max(EDGE + w / 2, cx))
    for (const dy of [0, -8, 8, -16, 16, -24, 24]) {
      const y = cy + dy
      const box = { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 }
      if (box.y0 < EDGE || box.y1 > INSET_H - EDGE || taken.some(t => overlaps(t, box))) continue
      taken.push(box)
      lands.push({ id: place.id, lines, x, y, box })
      return
    }
  })
  return { labels, lands }
}
