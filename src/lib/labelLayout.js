// Where the main map's names go. Names hold their size on screen while the places
// spread apart under zoom, so no one arrangement serves every zoom: this is worked
// out again for each. It depends on the zoom alone, never on the pan, so a name
// does not shift while the map is dragged.
//
// All in label units: map units times k, in which a 13px name is 13 high.

let ctx
export function textWidth(text, font, track = 0) {
  ctx ??= document.createElement('canvas').getContext('2d')
  ctx.font = font
  return ctx.measureText(text).width + track * text.length
}

// Strict, so a perfectly level line (no height) still counts inside a box
export const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

// From a point to the nearest edge of a box
const gap = (q, x, y) => Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.y0 - y, 0, y - q.y1))

// Name style per tier; MapView sets the same numbers as attributes, over k
export const SITE_TYPE = {
  1: { size: 13, track: 0.9, kmin: 0,   opacity: 1 },
  2: { size: 11, track: 0.7, kmin: 2,   opacity: 0.95 },
  3: { size: 10, track: 0.5, kmin: 3.5, opacity: 0.95 },
}
export const SUB_TYPE    = { size: 9, track: 0.3, drop: 10 }
export const REGION_TYPE = { size: 13, track: 1.8 }
export const WATER_TYPE  = { size: 11.5, track: 0.8 }
const SERIF = '"Cormorant Garamond", serif'

// Widths, kept on the spec: once when it is made, again when the fonts arrive
export function measureLabels({ sites, regions, waters }) {
  sites.forEach(s => {
    const { size, track } = SITE_TYPE[s.tier]
    s.nameW = textWidth(s.name, `${size}px Cinzel, serif`, track)
    s.w = Math.max(s.nameW, s.sub ? textWidth(s.sub, `italic ${SUB_TYPE.size}px ${SERIF}`, SUB_TYPE.track) : 0)
  })
  regions.forEach(r => { r.w = textWidth(r.name, `italic 600 ${REGION_TYPE.size}px ${SERIF}`, REGION_TYPE.track) })
  waters.forEach(w => { w.w = textWidth(w.name, `italic 600 ${WATER_TYPE.size}px ${SERIF}`, WATER_TYPE.track) })
}

const BASE = 3.5        // from a dot's centre down to the baseline of a name beside it
const PAD = 1.5         // clear ground kept round every name
const COST = { overlap: 1000, crossing: 25, dot: 14, astray: 16, through: 7, order: 8, route: 2.5, routeMax: 7.5, water: 5, edge: 30 }

// The places a name may stand, best first: beside its dot, off a corner, over or
// under it, and then further out in rows, joined to the dot by a line. `reach` is
// how far the dot goes each way, with any dots that touch it: a name beside
// Machpelah has to clear Hebron's mark as well as its own.
function sitePlaces(s, X, Y, reach) {
  const { size } = SITE_TYPE[s.tier]
  const up = size * 0.8, down = size * 0.2 + (s.sub ? SUB_TYPE.drop - 1 : 0)
  const at = (side, dx, base, cost, far = false) => {
    const x = X + side * dx
    const x0 = side > 0 ? x : side < 0 ? x - s.w : x - s.w / 2
    return { side, x, base, cost, far, box: { x0: x0 - PAD, x1: x0 + s.w + PAD, y0: base - up - PAD, y1: base + down + PAD } }
  }
  const beside = side => (side > 0 ? reach.right : reach.left) + 3.5
  const over = Y - reach.up - 1.5 - down, under = Y + reach.down + 2 + up
  const out = [
    at(1, beside(1), Y + BASE, 0), at(-1, beside(-1), Y + BASE, 1),
    at(1, 5, over, 3), at(-1, 5, over, 3.5),
    at(1, 5, under, 4), at(-1, 5, under, 4.5),
    at(0, 0, over, 5), at(0, 0, under, 6),
  ]
  for (let row = 0; row <= 6; row++) for (const dy of row ? [-row, row] : [0]) for (const out2 of [11, 34]) for (const side of [1, -1])
    out.push(at(side, beside(side) + out2, Y + BASE + dy * 11, 9 + row * 2.5 + (side < 0 ? 0.5 : 0) + (out2 > 11 ? 4 : 0), true))
  return out.sort((a, b) => a.cost - b.cost)
}

// Does the segment a–b pass through a box? (Clip it against each pair of sides.)
function crosses([ax, ay], [bx, by], q) {
  let t0 = 0, t1 = 1
  for (const [p, d, lo, hi] of [[ax, bx - ax, q.x0, q.x1], [ay, by - ay, q.y0, q.y1]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue }
    const a = (lo - p) / d, b = (hi - p) / d
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b))
  }
  return t0 < t1
}

/**
 * sites:   { id, name, sub, tier, x, y, r, first, keepFrom } — `first` is placed before
 *          all others; from the zoom `keepFrom` it is never hidden
 * regions: { id, name, x, y, tier, kmin, keepFrom } · waters: { name, x, y, turn, kmin }
 * dots:    { id, x, y, r } — every mark a name should not print over
 * routes:  [[x, y], …] per leg of a route, as the line it is drawn with
 * told:    the id of the place the story is at, whose name is chosen first and always shows
 * mark:    how much larger than at k = 1 the marks are drawn
 * sides:   the west and east edges of the opening view, while the map is at it: a name
 *          should not run off the screen there. Null once the map has been moved in.
 * Returns, in the same order: sites { x, y, side, leader, hidden }, regions
 * { x, y, hidden }, waters { hidden }; coordinates back in map units.
 */
export function layoutLabels({ sites, regions, waters, dots, routes, told }, k, mark, sides = null) {
  if (told) {
    const always = s => s.id === told ? { ...s, first: true, kmin: 0, keepFrom: 0 } : s
    sites = sites.map(always)
    regions = regions.map(always)
  }
  const cut = box => sides && (box.x0 < sides[0] * k || box.x1 > sides[1] * k)
  const marks = dots.map(({ id, x, y, r }) => {
    const R = r * mark
    return { id, x: x * k, y: y * k, R, x0: x * k - R, x1: x * k + R, y0: y * k - R, y1: y * k + R }
  })
  // A turned name is a row of small boxes, not one box round the whole slant
  const streams = waters.map(w => {
    if (k < w.kmin) return []
    const a = w.turn * Math.PI / 180, h = WATER_TYPE.size * 0.45, n = Math.max(2, Math.ceil(w.w / (h * 2)))
    return Array.from({ length: n }, (_, i) => {
      const d = (i / (n - 1) - 0.5) * (w.w - h * 2), x = w.x * k + Math.cos(a) * d, y = w.y * k + Math.sin(a) * d
      return { x0: x - h, x1: x + h, y0: y - h, y1: y + h }
    })
  })
  const wet = streams.flat()
  // The stretches of route near a point, leg by leg, and what printing over them costs
  const legs = routes.map(line => line.slice(1).map(([x, y], i) => {
    const a = [line[i][0] * k, line[i][1] * k], b = [x * k, y * k]
    return { a, b, x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) }
  }))
  const legsNear = (X, Y, dx, dy) => {
    const area = { x0: X - dx, x1: X + dx, y0: Y - dy, y1: Y + dy }
    return legs.map(leg => leg.filter(q => overlaps(q, area))).filter(leg => leg.length)
  }
  const routeCost = (box, near) => {
    let cost = 0
    for (const leg of near) {
      if (leg.some(q => overlaps(q, box) && crosses(q.a, q.b, box)) && (cost += COST.route) >= COST.routeMax) break
    }
    return cost
  }

  const shown = sites.map((s, i) => ({ s, i, X: s.x * k, Y: s.y * k, r: s.r * mark }))
    .filter(({ s }) => k >= (s.kmin ?? SITE_TYPE[s.tier].kmin))
    .sort((a, b) => (b.s.first ? 1 : 0) - (a.s.first ? 1 : 0) || a.s.tier - b.s.tier)
  shown.forEach(it => {
    const { X, Y, r } = it
    const reach = { left: r, right: r, up: r, down: r }
    for (const m of marks) if (Math.hypot(m.x - X, m.y - Y) < m.R + r) {
      reach.left = Math.max(reach.left, X - m.x0); reach.right = Math.max(reach.right, m.x1 - X)
      reach.up = Math.max(reach.up, Y - m.y0); reach.down = Math.max(reach.down, m.y1 - Y)
    }
    // What a place costs whatever the other names do
    const near = legsNear(X, Y, it.s.w + 70, 110)
    it.places = sitePlaces(it.s, X, Y, reach).map(c => {
      let own = c.cost + routeCost(c.box, near)
      if (cut(c.box)) own += COST.edge
      const mine = gap(c.box, X, Y) - r
      let astray = false
      for (const m of marks) {
        if (m.id === it.s.id) continue
        if (overlaps(c.box, m)) own += COST.dot
        // Nearer some other mark than its own, a name would be read as that one's.
        // Marks that touch this one can't be told apart anyway.
        if (Math.hypot(m.x - X, m.y - Y) > (m.R + r) * 0.8 && gap(c.box, m.x, m.y) - m.R < Math.min(mine, 12)) astray = true
      }
      if (astray) own += c.far ? COST.astray / 2 : COST.astray
      if (wet.some(w => overlaps(c.box, w))) own += COST.water
      if (c.far) {
        const dx = c.x - X, dy = c.base - BASE - Y, len = Math.hypot(dx, dy)
        c.leader = [[X + dx / len * r, Y + dy / len * r], [c.x - c.side * 2, c.base - BASE]]
        for (const m of marks) {
          if (m.id !== it.s.id && Math.hypot(m.x - X, m.y - Y) > (m.R + r) * 0.8 && crosses(...c.leader, m)) own += COST.through
        }
      }
      return { ...c, own }
    }).sort((a, b) => a.own - b.own)
  })
  // The best place for one name among some others
  const choose = (it, others) => {
    let best = null
    for (const c of it.places) {
      if (best && best.total <= c.own) break          // nothing further on can do better
      let total = c.own
      for (const { at, Y } of others) {
        if (overlaps(c.box, at.box)) total += COST.overlap
        if (at.leader && crosses(...at.leader, c.box)) total += COST.crossing
        if (c.leader && crosses(...c.leader, at.box)) total += COST.crossing
        // Names down one side keep the order of their places, north to south
        if (c.side && c.side === at.side && Math.abs(c.x - at.x) < 80 && Math.abs(c.base - at.base) < 60 &&
          Math.abs(Y - it.Y) > 1 && (c.base - at.base) * (it.Y - Y) < 0) total += COST.order
      }
      if (!best || total < best.total) best = { ...c, total }
    }
    return best
  }
  // The larger places choose first; then each looks again now the rest are down.
  // A lesser name is never the reason a greater one moves: that would shift names
  // about as each tier comes in.
  for (const tier of [1, 2, 3]) {
    const group = shown.filter(({ s }) => (s.first ? 1 : s.tier) === tier)
    group.forEach(it => { it.at = choose(it, shown.filter(o => o.at)) })
    for (let pass = 0; pass < 3; pass++) {
      let moved = false
      group.forEach(it => {
        const next = choose(it, shown.filter(o => o.at && o !== it))
        if (next.x !== it.at.x || next.base !== it.at.base || next.side !== it.at.side) moved = true
        it.at = next
      })
      if (!moved) break
    }
    group.forEach(it => { if (it.at.total >= COST.overlap && k < it.s.keepFrom) it.at = null })
  }

  const down = shown.filter(it => it.at)
  const taken = down.map(it => it.at.box), leaders = down.map(it => it.at.leader).filter(Boolean)
  const siteOut = sites.map(() => ({ hidden: true }))
  down.forEach(({ i, at }) => {
    siteOut[i] = {
      x: at.x / k, y: at.base / k, side: at.side, hidden: false,
      leader: at.leader?.map(([x, y]) => [x / k, y / k]) ?? null,
    }
  })

  // A land's name may shift inside its own area. With no clear ground it waits.
  const regionOut = regions.map(() => ({ hidden: true }))
  regions.map((r, i) => [r, i]).filter(([r]) => k >= r.kmin).sort(([a], [b]) => a.tier - b.tier).forEach(([r, i]) => {
    const h = REGION_TYPE.size * 0.45 + 3
    const near = legsNear(r.x * k, r.y * k, r.w + 10, 60)
    let best = null
    for (const dy of [0, -9, 9, -18, 18, -27, 27, -36, 36]) for (const dx of [0, r.w * 0.25, -r.w * 0.25, r.w * 0.5, -r.w * 0.5]) {
      const x = r.x * k + dx, y = r.y * k + dy
      const box = { x0: x - r.w / 2 - PAD, x1: x + r.w / 2 + PAD, y0: y - h, y1: y + h }
      let total = Math.abs(dy) * 0.3 + Math.abs(dx) * 0.2 + routeCost(box, near)
      if (cut(box)) total += COST.edge
      for (const t of taken) if (overlaps(box, t)) total += COST.overlap
      for (const [a, b] of leaders) if (crosses(a, b, box)) total += COST.crossing
      for (const m of marks) if (overlaps(box, m)) total += COST.dot
      for (const w of wet) if (overlaps(box, w)) { total += COST.water; break }
      if (!best || total < best.total) best = { x, y, box, total }
    }
    if (best.total >= COST.overlap && k < r.keepFrom) return
    taken.push(best.box)
    regionOut[i] = { x: best.x / k, y: best.y / k, hidden: false }
  })

  const waterOut = streams.map(boxes => ({ hidden: !boxes.length || boxes.some(b => taken.some(t => overlaps(b, t))) }))
  return { sites: siteOut, regions: regionOut, waters: waterOut }
}
