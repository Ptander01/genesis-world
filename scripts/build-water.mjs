#!/usr/bin/env node
/**
 * Builds src/data/water-crescent.json — the rivers and lakes of the Genesis map.
 *
 *   node scripts/build-water.mjs            (downloads cached in scripts/.water-cache/)
 *   node scripts/build-water.mjs --refetch
 *
 * THREE SOURCES, each for what it is good at:
 *  - Natural Earth 10m (public domain) for the long rivers and the highland
 *    lakes. Its lines run on through the modern reservoirs as centrelines, which
 *    is what lets the reservoirs be left out without breaking the rivers.
 *  - OpenStreetMap (ODbL, so the app must credit it) for the Jordan and the Sea
 *    of Galilee: the atlas zooms to 24x over Canaan, where Natural Earth's
 *    28-point Galilee is plainly a polygon.
 *  - The elevation tiles build-terrain.mjs uses, for the Dead Sea (below).
 *
 * WHAT IS DRAWN IS AN ALLOW-LIST. Nothing gets in by being in a dataset, so no
 * modern reservoir can: Atatürk, Keban, Karakaya, al-Assad, Tharthar, Habbaniyah,
 * Nasser and Mingachevir are all in Natural Earth and all twentieth-century.
 * MODERN names them so a slip in the list below fails the build. Lake Razazah
 * (Milh) and the Bitter Lakes are left out for the same reason, and Lake Hammar
 * because the southern marshes have no shoreline anyone could draw for 2000 BC.
 *
 * THE LINES ARE MODERN. The Euphrates and Tigris have changed course across
 * their plain many times, and the head of the Gulf stood further inland; the
 * published positions are suggestions. So the map draws today's rivers and
 * today's coast and `note` says so, rather than drawing a guess.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import sharp from 'sharp'

const ROOT  = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT   = join(ROOT, 'src/data/water-crescent.json')
const CACHE = join(ROOT, 'scripts/.water-cache')
const TILES = join(ROOT, 'scripts/.terrain-cache')
const REFETCH = process.argv.includes('--refetch')
mkdirSync(CACHE, { recursive: true })
mkdirSync(TILES, { recursive: true })

async function cached(file, get) {
  if (existsSync(file) && !REFETCH) return readFileSync(file)
  const res = await get()
  if (!res.ok) throw new Error(`${res.url} -> ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  writeFileSync(file, buf)
  return buf
}

const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson'
const ne = async name => JSON.parse(await cached(join(CACHE, `${name}.geojson`), () => fetch(`${NE}/${name}.geojson`)))

const QUERY = `[out:json][timeout:180];
(
  relation["natural"="water"]["name:en"~"Sea of Galilee|Kinneret",i](32.6,35.4,33.0,35.8);
  relation["waterway"="river"]["name:en"~"Jordan",i](31.0,35.2,33.4,35.8);
);
out geom;`
const osm = async () => JSON.parse(await cached(join(CACHE, 'osm-levant.json'), () =>
  fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    // Overpass answers 406 to a request with no User-Agent.
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'atlas-build-script/1.0', Accept: 'application/json' },
    body: new URLSearchParams({ data: QUERY }).toString(),
  })))

// Douglas–Peucker, in degrees. 0.0004° is about half a pixel at the zoom ceiling
// for the Levant; the long rivers are generalised already and barely change.
function simplify(pts, tol) {
  if (pts.length < 3) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [lo, hi] = stack.pop()
    const [ax, ay] = pts[lo], dx = pts[hi][0] - ax, dy = pts[hi][1] - ay
    const len = Math.hypot(dx, dy)
    let far = -1, max = tol
    for (let i = lo + 1; i < hi; i++) {
      const px = pts[i][0] - ax, py = pts[i][1] - ay
      // A closed ring starts and ends on one point, so there is no chord to
      // measure from; use the distance to that point instead.
      const d = len ? Math.abs(px * dy - py * dx) / len : Math.hypot(px, py)
      if (d > max) { max = d; far = i }
    }
    if (far > 0) { keep[far] = 1; stack.push([lo, far], [far, hi]) }
  }
  return pts.filter((_, i) => keep[i])
}
const round = l => l.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4])
// Digitising crumbs: loops and stubs too small to draw.
const big = l => l.length > 1 && Math.hypot(...[0, 1].map(i => Math.max(...l.map(p => p[i])) - Math.min(...l.map(p => p[i])))) > 0.05
const near = (a, b, tol) => Math.abs(a[0] - b[0]) < tol && Math.abs(a[1] - b[1]) < tol

/** Join pieces end to end, either way round, into as few lines as possible. */
function stitch(pieces, tol) {
  const pool = pieces.map(p => p.slice())
  const out = []
  while (pool.length) {
    let line = pool.shift()
    for (let moved = true; moved;) {
      moved = false
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i], a = line[0], z = line.at(-1)
        if (near(z, p[0], tol)) line = line.concat(p.slice(1))
        else if (near(z, p.at(-1), tol)) line = line.concat(p.slice(0, -1).reverse())
        else if (near(a, p.at(-1), tol)) line = p.concat(line.slice(1))
        else if (near(a, p[0], tol)) line = p.slice().reverse().concat(line.slice(1))
        else continue
        pool.splice(i, 1); moved = true; break
      }
    }
    out.push(line)
  }
  return out
}

/** d3-geo fills the smaller side of a ring only if it winds clockwise in the plane.
 *  Fixed here, once: rings are never rewound at runtime. */
function clockwise(ring) {
  let area = 0
  for (let i = 0; i < ring.length - 1; i++) area += (ring[i + 1][0] - ring[i][0]) * (ring[i + 1][1] + ring[i][1])
  return area > 0 ? ring : ring.slice().reverse()
}

// ── Rivers ────────────────────────────────────────────────────────────
const NE_SRC = 'Natural Earth 10m'
const OSM_SRC = 'OpenStreetMap contributors (ODbL)'
const PLAIN = 'Modern course. The rivers of the southern plain have shifted many times and the head of the Gulf stood further inland; reconstructions differ, so none is drawn.'
const RIVERS = [
  { id: 'euphrates', name: 'Euphrates', nums: [65, 69, 62], note: PLAIN },
  { id: 'tigris',    name: 'Tigris',    nums: [120, 135],   note: PLAIN },
  // The two rivers' joint outlet: a young channel through land the Gulf once covered.
  { id: 'shatt-al-arab', name: null,    nums: [94],         note: PLAIN },
  { id: 'nile',      name: 'Nile',      nums: [4, 19, 20],  note: 'Modern course, with the two surviving branches of the delta. In antiquity there were more; the eastern ones, nearest Goshen, have silted up.' },
]
const riverData = await ne('ne_10m_rivers_lake_centerlines')
const linesOf = g => g.type === 'LineString' ? [g.coordinates] : g.coordinates
const rivers = RIVERS.map(({ nums, ...r }) => {
  const pieces = riverData.features.filter(f => nums.includes(f.properties.rivernum)).flatMap(f => linesOf(f.geometry))
  if (!pieces.length) throw new Error(`${r.id}: nothing in Natural Earth for ${nums}`)
  return { ...r, source: NE_SRC, lines: stitch(pieces, 0.012).map(l => round(simplify(l, 0.002))).filter(big) }
})
const j = await osm()
const named = e => (e.tags?.['name:en'] || '').toLowerCase()
{
  const rel = j.elements.find(e => e.tags?.waterway === 'river' && named(e).includes('jordan'))
  if (!rel) throw new Error('Jordan not returned by Overpass')
  const pieces = rel.members.filter(m => m.geometry && m.type === 'way').map(m => m.geometry.map(p => [p.lon, p.lat]))
  rivers.push({ id: 'jordan', name: 'Jordan', source: OSM_SRC, note: 'Modern course.',
    lines: stitch(pieces, 1e-6).map(l => round(simplify(l, 0.0004))).filter(big) })
}

// ── Lakes ─────────────────────────────────────────────────────────────
const MODERN = /tharthar|habbaniyah|nasser|assad|keban|karakaya|saksak|atat[uü]rk|ming/i
const LAKES = [
  { id: 'lake-van',   ne: 'Lake Van' },
  { id: 'lake-urmia', ne: 'Lake Urmia', note: 'Outline from before its recent shrinking.' },
  { id: 'lake-sevan', ne: 'Lake Sevan' },
  { id: 'lake-tuz',   ne: 'Lake Tuz' },
]
const lakeData = await ne('ne_10m_lakes')
const lakes = LAKES.map(({ ne: name, ...l }) => {
  const f = lakeData.features.find(x => x.properties.name === name)
  if (!f) throw new Error(`${name} not in Natural Earth`)
  if (MODERN.test(name) || f.properties.featurecla === 'Reservoir') throw new Error(`${name} is a modern reservoir`)
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  return { ...l, name, period: 'modern', source: NE_SRC, rings: polys.map(p => clockwise(round(simplify(p[0], 0.002)))) }
})
{
  const rel = j.elements.find(e => /galilee|kinneret/.test(named(e)))
  if (!rel) throw new Error('Sea of Galilee not returned by Overpass')
  const pieces = rel.members.filter(m => m.role !== 'inner' && m.geometry).map(m => m.geometry.map(p => [p.lon, p.lat]))
  lakes.push({ id: 'sea-of-galilee', name: 'Sea of Galilee', period: 'modern', source: OSM_SRC,
    rings: stitch(pieces, 1e-7).filter(r => r.length > 50).map(r => clockwise(round(simplify(r, 0.0004)))) })
}

// ── The Dead Sea ──────────────────────────────────────────────────────
// Today it is a shrunken north basin and, to the south, a field of evaporation
// ponds behind straight dikes. Neither belongs on this map. The shape here is
// everything below LEVEL connected to the lake, in the elevation data: one body
// of water, north and south. Flooding outward from the middle, rather than
// stitching a contour, is what makes it one clean ring (Jesus's World tried the
// contour, and got scraps along the cliffs).
//
// It is a reconstruction and says so. Kagan et al. 2015 (Radiocarbon 57(2),
// 237-252; the abstract is what was read) put the lake near -370 m in the Middle
// Bronze Age and below -414 m in the Late Bronze, so no single outline is "the"
// patriarchal shore. -390 m sits inside that range and joins the two basins.
const LEVEL = -390
async function deadSea() {
  const Z = 11, S = 256, n = 2 ** Z
  const X = lon => (lon + 180) / 360 * n
  const Y = lat => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n }
  const x0 = Math.floor(X(35.3)), x1 = Math.floor(X(35.65)), y0 = Math.floor(Y(31.9)), y1 = Math.floor(Y(30.9))
  const W = (x1 - x0 + 1) * S, H = (y1 - y0 + 1) * S
  let below = new Uint8Array(W * H)
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const png = await cached(join(TILES, `${Z}-${tx}-${ty}.png`), () =>
      fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`))
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    for (let i = 0; i < S * S; i++) {
      const o = i * info.channels
      const h = data[o] * 256 + data[o + 1] + data[o + 2] / 256 - 32768
      below[((ty - y0) * S + (i >> 8)) * W + (tx - x0) * S + (i & 255)] = h <= LEVEL ? 1 : 0
    }
  }
  // Close (grow, then shrink) to erase the dikes, which are a few pixels wide;
  // then open (shrink, then grow) to drop the canals and the river mouth.
  const morph = (src, r, grow) => {
    let a = src
    for (const [step, lim] of [[1, W], [W, H]]) {
      const b = new Uint8Array(a.length)
      for (let i = 0; i < a.length; i++) {
        const at = step === 1 ? i % W : (i / W) | 0
        let hit = grow ? 0 : 1
        for (let d = -r; d <= r; d++) {
          if (at + d < 0 || at + d >= lim) continue
          const v = a[i + d * step]
          if (grow ? v : !v) { hit = grow ? 1 : 0; break }
        }
        b[i] = hit
      }
      a = b
    }
    return a
  }
  below = morph(morph(below, 5, true), 5, false)
  below = morph(morph(below, 14, false), 14, true)
  const sea = new Uint8Array(W * H)
  const stack = [Math.floor((Y(31.5) - y0) * S) * W + Math.floor((X(35.48) - x0) * S)]
  let area = 0
  while (stack.length) {
    const i = stack.pop()
    if (sea[i] || !below[i]) continue
    sea[i] = 1; area++
    const x = i % W, y = (i / W) | 0
    if (x) stack.push(i - 1); if (x < W - 1) stack.push(i + 1)
    if (y) stack.push(i - W); if (y < H - 1) stack.push(i + W)
  }
  // Walk the outline along pixel edges, water on the right, then smooth the steps.
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && sea[y * W + x]
  let sy = 0, sx = 0
  outer: for (sy = 0; sy < H; sy++) for (sx = 0; sx < W; sx++) if (on(sx, sy)) break outer
  const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]]
  const RIGHT = [[0, 0], [-1, 0], [-1, -1], [0, -1]], LEFT = [[0, -1], [0, 0], [-1, 0], [-1, -1]]
  const pts = []
  let x = sx, y = sy, d = 0
  do {
    pts.push([x, y])
    x += DIR[d][0]; y += DIR[d][1]
    if (on(x + LEFT[d][0], y + LEFT[d][1])) d = (d + 3) % 4
    else if (!on(x + RIGHT[d][0], y + RIGHT[d][1])) d = (d + 1) % 4
  } while (x !== sx || y !== sy)
  const N = pts.length, R = 14
  const smooth = pts.map((_, i) => {
    let a = 0, b = 0
    for (let k = -R; k <= R; k++) { const p = pts[(i + k + N) % N]; a += p[0]; b += p[1] }
    return [a / (2 * R + 1), b / (2 * R + 1)]
  })
  const ring = smooth.map(([px, py]) => [
    (x0 + px / S) / n * 360 - 180,
    Math.atan(Math.sinh(Math.PI * (1 - 2 * (y0 + py / S) / n))) * 180 / Math.PI])
  ring.push(ring[0])
  const mpp = 156543.03392 * Math.cos(31.4 * Math.PI / 180) / n
  const km2 = area * mpp * mpp / 1e6
  const lats = ring.map(p => p[1])
  const kmLong = (Math.max(...lats) - Math.min(...lats)) * 111
  // One body reaching into both basins, or nothing: a wrong shape must not ship.
  if (km2 < 800 || km2 > 1200 || kmLong < 70 || kmLong > 95)
    throw new Error(`Dead Sea reconstruction is ${km2.toFixed(0)} km², ${kmLong.toFixed(0)} km long`)
  console.log(`Dead Sea at ${LEVEL} m: ${km2.toFixed(0)} km², ${kmLong.toFixed(0)} km long`)
  return clockwise(round(simplify(ring, 0.0004)))
}
lakes.push({ id: 'dead-sea', name: 'Dead Sea', period: 'provisional-reconstruction', level: LEVEL,
  source: 'Terrain Tiles elevation data; level history after Kagan et al. 2015, Radiocarbon 57(2)',
  note: 'One body of water, as before the modern drawdown, traced at 390 m below sea level. The level has swung by tens of metres: about 370 m below in the Middle Bronze Age, under 414 m below in the Late Bronze. The south shore is approximate; evaporation ponds cover it now.',
  rings: [await deadSea()] })

const out = {
  _readme: 'Generated by scripts/build-water.mjs — do not hand-edit. Modern lines unless `period` says otherwise; no modern reservoirs.',
  rivers, lakes,
}
writeFileSync(OUT, JSON.stringify(out))
for (const r of rivers) console.log(`  ${r.id.padEnd(16)} ${r.lines.length} line(s), ${r.lines.flat().length} points`)
for (const l of lakes)  console.log(`  ${l.id.padEnd(16)} ${l.rings.length} ring(s), ${l.rings.flat().length} points  [${l.period}]`)
console.log(`wrote ${OUT}  ${(JSON.stringify(out).length / 1024).toFixed(0)} kB`)
