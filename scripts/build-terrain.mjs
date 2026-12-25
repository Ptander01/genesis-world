#!/usr/bin/env node
/**
 * Builds the map's shaded relief: public/relief/*.webp and the small index that
 * places them, src/data/relief.json.
 *
 *   node scripts/build-terrain.mjs            (tiles cached in scripts/.terrain-cache/)
 *   node scripts/build-terrain.mjs --refetch
 *
 * Source: the public Terrarium elevation tiles on S3 (Mapzen / Tilezen Joerd, no
 * key): h = R*256 + G + B/256 - 32768 metres. Attribution is in the output.
 *
 * WHY SHEETS. The atlas runs from the whole Fertile Crescent to 24x over Canaan.
 * One image sharp enough for the second would be tens of thousands of pixels
 * wide for the first, so there are three, each finer and smaller than the last,
 * stacked in order. The two inner ones have feathered edges, so there is no seam.
 * MapView loads a sheet only when the zoom calls for it (`minK`).
 *
 * WHY OPAQUE, PER THEME. Each sheet is the finished ground: MAP_INK's land colour
 * already shaded. The usual grey hillshade needs mix-blend-mode over the land and
 * a clip to the coast, both of which are re-composited on every frame of a pan.
 * Drawn this way the sheets are plain images and MapView lays the sea over them,
 * so the coastline stays the basemap's own crisp vector.
 *
 * NO CONTOURS: the relief alone carries the shape of the country, and lines on top
 * of it would compete with the routes. This file's history has the marching
 * squares from Jesus's World if they are ever wanted.
 *
 * WHAT THE DEM IS NOT. It is a modern survey (mostly SRTM, flown in 2000), so the
 * reservoirs on the Euphrates and the Nile are in it as flat floors. They are not
 * drawn as water, and at this strength read as valley bottom. It also carries
 * bathymetry, which is why heights are clamped before the tint: otherwise coastal
 * land is tinted by the sea floor next to it.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import sharp from 'sharp'
import { MAP_INK } from '../src/lib/mapInk.js'

const ROOT  = join(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, 'scripts/.terrain-cache')
const OUTDIR = join(ROOT, 'public/relief')
const INDEX = join(ROOT, 'src/data/relief.json')
const REFETCH = process.argv.includes('--refetch')
mkdirSync(CACHE, { recursive: true })
mkdirSync(OUTDIR, { recursive: true })

// `z` is the tile zoom read, `step` how many of its pixels make one of ours,
// `exag` the vertical exaggeration. Slopes measured over longer distances are
// gentler, so the coarse sheets need more to look like the same country.
// `feather` is the soft edge, in output pixels.
const SHEETS = [
  { id: 'wide',     z: 7,  step: 2, exag: 9,   feather: 0,   minK: 0,   q: 90,
    box: { west: 18, east: 60, south: 16, north: 46 } },      // = the cropped basemap
  { id: 'crescent', z: 7,  step: 1, exag: 6,   feather: 90,  minK: 1.5, q: 90,
    box: { west: 28.5, east: 54, south: 27.5, north: 41 } },
  { id: 'canaan',   z: 10, step: 1, exag: 3.2, feather: 200, minK: 3,   q: 90,
    box: { west: 34, east: 36.6, south: 30.2, north: 33.8 } },
]

const S = 256
const lon2x = (lon, z) => (lon + 180) / 360 * 2 ** z
const lat2y = (lat, z) => {
  const r = lat * Math.PI / 180
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z
}
const x2lon = (x, z) => x / 2 ** z * 360 - 180
const y2lat = (y, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** z))) * 180 / Math.PI
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const smoothstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }

async function tile(z, tx, ty) {
  const f = join(CACHE, `${z}-${tx}-${ty}.png`)
  if (existsSync(f) && !REFETCH) return readFileSync(f)
  const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${tx}/${ty}.png`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} -> ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  writeFileSync(f, buf)
  return buf
}

const demCache = new Map()
/** Elevation grid for whole tiles covering `box` at zoom z. */
async function dem(z, box) {
  const x0 = Math.floor(lon2x(box.west, z)), x1 = Math.ceil(lon2x(box.east, z)) - 1
  const y0 = Math.floor(lat2y(box.north, z)), y1 = Math.ceil(lat2y(box.south, z)) - 1
  const W = (x1 - x0 + 1) * S, H = (y1 - y0 + 1) * S
  const elev = new Float32Array(W * H)
  const jobs = []
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) jobs.push([tx, ty])
  const total = jobs.length
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let j = jobs.pop(); j; j = jobs.pop()) {
      const [tx, ty] = j
      const key = `${z}-${tx}-${ty}`
      if (!demCache.has(key)) {
        const { data, info } = await sharp(await tile(z, tx, ty)).removeAlpha().raw().toBuffer({ resolveWithObject: true })
        const h = new Float32Array(S * S)
        for (let i = 0; i < S * S; i++) {
          const o = i * info.channels
          h[i] = data[o] * 256 + data[o + 1] + data[o + 2] / 256 - 32768
        }
        demCache.set(key, h)
      }
      const h = demCache.get(key)
      for (let py = 0; py < S; py++)
        elev.set(h.subarray(py * S, (py + 1) * S), ((ty - y0) * S + py) * W + (tx - x0) * S)
    }
  }))
  console.log(`  z${z}: ${total} tiles`)
  return { elev, W, H, x0, y0 }
}

/** Crop to the box and average step×step blocks. */
function resample({ elev, W, x0, y0 }, z, box, step) {
  const px0 = Math.round((lon2x(box.west, z) - x0) * S), px1 = Math.round((lon2x(box.east, z) - x0) * S)
  const py0 = Math.round((lat2y(box.north, z) - y0) * S), py1 = Math.round((lat2y(box.south, z) - y0) * S)
  const w = Math.floor((px1 - px0) / step), h = Math.floor((py1 - py0) / step)
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let sum = 0
    for (let j = 0; j < step; j++) for (let i = 0; i < step; i++)
      sum += elev[(py0 + y * step + j) * W + px0 + x * step + i]
    out[y * w + x] = sum / (step * step)
  }
  const bounds = {
    west: x2lon(x0 + px0 / S, z), east: x2lon(x0 + (px0 + w * step) / S, z),
    north: y2lat(y0 + py0 / S, z), south: y2lat(y0 + (py0 + h * step) / S, z),
  }
  return { grid: out, w, h, bounds }
}

/** Separable box blur, twice: takes survey speckle out of the plains. */
function blur(src, w, h, r) {
  if (!r) return src
  let a = src
  for (let pass = 0; pass < 2; pass++) for (const [n, m, sx, sy] of [[h, w, 1, w], [w, h, w, 1]]) {
    const b = new Float32Array(a.length)
    for (let l = 0; l < n; l++) {
      const base = l * sy
      let sum = 0
      for (let i = -r; i <= r; i++) sum += a[base + clamp(i, 0, m - 1) * sx]
      for (let i = 0; i < m; i++) {
        b[base + i * sx] = sum / (2 * r + 1)
        sum += a[base + clamp(i + r + 1, 0, m - 1) * sx] - a[base + clamp(i - r, 0, m - 1) * sx]
      }
    }
    a = b
  }
  return a
}

// Light from the north-west, the cartographic convention: lit from below, relief
// reads inside out. A little west and north light is mixed in so ridges running
// parallel to the main beam (the Rift's own walls run nearly north-south) do not
// vanish. Returns the departure from flat ground, about -1..1.
const LIGHTS = [[315, 0.6], [270, 0.25], [0, 0.15]].map(([az, k]) => [az * Math.PI / 180, k])
const ALT = 45 * Math.PI / 180
function shadeOf({ grid, w, h, bounds }, z, step, exag) {
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    const lat = bounds.north + (bounds.south - bounds.north) * (y / h)
    const mpp = 156543.03392 * Math.cos(lat * Math.PI / 180) / 2 ** z * step
    const ym = clamp(y, 1, h - 2)
    for (let x = 0; x < w; x++) {
      const xm = clamp(x, 1, w - 2)
      const g = (i, j) => grid[(ym + j) * w + xm + i]
      const dx = ((g(1, -1) + 2 * g(1, 0) + g(1, 1)) - (g(-1, -1) + 2 * g(-1, 0) + g(-1, 1))) / (8 * mpp) * exag
      const dy = ((g(-1, 1) + 2 * g(0, 1) + g(1, 1)) - (g(-1, -1) + 2 * g(0, -1) + g(1, -1))) / (8 * mpp) * exag
      const n = 1 / Math.hypot(dx, dy, 1)
      let v = 0
      // east = +x, south = +y; light vector points to the sun
      for (const [az, k] of LIGHTS)
        v += k * n * (Math.sin(ALT) + Math.cos(ALT) * (-dx * Math.sin(az) + dy * Math.cos(az)))
      out[y * w + x] = (v - Math.sin(ALT)) / Math.sin(ALT)
    }
  }
  return out
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const index = {
  _readme: 'Generated by scripts/build-terrain.mjs — do not hand-edit.',
  source: 'Elevation: Terrain Tiles on AWS (Mapzen / Tilezen Joerd), from SRTM, GMTED2010 and ETOPO1.',
  note: 'Modern elevations. Reservoirs filled before the survey are flat floors in it, and are not drawn as water.',
  sheets: [],
}

for (const s of SHEETS) {
  console.log(s.id)
  const r = resample(await dem(s.z, s.box), s.z, s.box, s.step)
  const { w, h } = r
  for (let i = 0; i < r.grid.length; i++) r.grid[i] = Math.max(r.grid[i], -440)
  r.grid = blur(r.grid, w, h, 1)
  const shade = shadeOf(r, s.z, s.step, s.exag)
  const files = {}
  for (const theme of ['dark', 'light']) {
    const ink = MAP_INK[theme]
    const [land, dark, lit, low, high] = [ink.land, ink.relief.shadow, ink.relief.light, ink.relief.low, ink.relief.high].map(rgb)
    const px = Buffer.alloc(w * h * 4)
    for (let i = 0; i < w * h; i++) {
      // Height tint: gently lighter to 2,600 m; darker below sea level, which on
      // land here means the Jordan Rift and nothing else in the story.
      const m = r.grid[i]
      const x = i % w, y = (i / w) | 0
      // Ordered dither. The deserts are nearly flat, a slope of two or three grey
      // levels across the frame, and plain rounding turns that into visible steps.
      const grain = (52.9829189 * ((0.06711056 * x + 0.00583715 * y) % 1)) % 1
      const up = smoothstep(m / 2600), down = smoothstep(-m / 420)
      const v = shade[i]
      const k = v < 0 ? Math.min(1, -v * ink.relief.shadowK) : Math.min(1, v * ink.relief.lightK)
      const to = v < 0 ? dark : lit
      for (let c = 0; c < 3; c++) {
        let g = land[c] + (high[c] - land[c]) * up
        g += (low[c] - g) * down
        px[i * 4 + c] = clamp(Math.floor(g + (to[c] - g) * k + grain), 0, 255)
      }
      const edge = Math.min(x, y, w - 1 - x, h - 1 - y)
      px[i * 4 + 3] = s.feather ? Math.round(255 * smoothstep(edge / s.feather)) : 255
    }
    const name = `${s.id}-${theme}.webp`
    const info = await sharp(px, { raw: { width: w, height: h, channels: 4 } })
      .webp({ quality: s.q, alphaQuality: 60, effort: 5, smartSubsample: true, smartDeblock: true }).toFile(join(OUTDIR, name))
    files[theme] = `/relief/${name}`
    console.log(`  ${name}  ${w}×${h}  ${(info.size / 1024).toFixed(0)} kB`)
  }
  // Printed to tune `exag`: sheets of very different strength show as a patch.
  let sd = 0, n = 0
  const [hx0, hx1] = [35, 35.4].map(l => Math.round((l - r.bounds.west) / (r.bounds.east - r.bounds.west) * w))
  const Y = l => Math.round((lat2y(l, 0) - lat2y(r.bounds.north, 0)) / (lat2y(r.bounds.south, 0) - lat2y(r.bounds.north, 0)) * h)
  for (let y = Y(32.4); y < Y(31.4); y++) for (let x = hx0; x < hx1; x++) { sd += shade[y * w + x] ** 2; n++ }
  console.log(`  shading strength over the hill country: ${Math.sqrt(sd / n).toFixed(3)}`)
  index.sheets.push({ id: s.id, minK: s.minK, width: w, height: h, bounds: r.bounds, src: files })
}
writeFileSync(INDEX, JSON.stringify(index, null, 1) + '\n')
