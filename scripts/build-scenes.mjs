#!/usr/bin/env node
/**
 * Draws the reader's story scenes: one picture for a moment in Genesis, in the
 * landing page's world of ridges, small lit figures and open sky.
 *
 *   node scripts/build-scenes.mjs          → src/assets/scenes/<id>.webp
 *   node scripts/build-scenes.mjs ladder   only the ones named
 *
 * Images, not inline SVG like ContextArt, because these lean on blur (smoke,
 * rain, light) and a phone would pay for that on every frame of a scroll.
 *
 * A scene shows what its verses say and nothing they don't: no faces, no picture
 * of God, no wings on the angels, the birds of Genesis 15 left whole. It keeps
 * the hour the text gives it, so there is one version for both themes. Where each
 * scene stands in the reader, and its words, are in src/lib/scenes.js.
 */
import { mkdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import sharp from 'sharp'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src/assets/scenes')
mkdirSync(OUT, { recursive: true })
const W = 1000, H = 600, PX = 1400

const INK = '#1a0c0e', FIRE = '#e2894a', LIT = '#f7dba2', STAR = '#f6e7d2'
const n = v => +v.toFixed(1)
const lerp = (a, b, t) => a + (b - a) * t
const mix = (a, b, t) => '#' + [1, 3, 5].map(i =>
  Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')

// Seeded, so the same build draws the same sky
const prng = seed => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)

// ── Shared pieces ─────────────────────────────────────────────────────
const linear = (id, stops, dir = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
const radial = (id, stops) =>
  `<radialGradient id="${id}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`
const blur = (id, s) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`
const DEFS = [
  radial('glow', [[0, '#ffd99a', 0.75], [0.35, FIRE, 0.34], [1, FIRE, 0]]),
  radial('pale', [[0, '#fff3d6', 0.95], [0.3, '#f6bf78', 0.5], [1, '#d9743c', 0]]),
  radial('vig', [[0.6, '#000', 0], [1, '#05020a', 0.5]]).replace('id="vig"', 'id="vig" r="0.74"'),
  blur('b2', 2), blur('b5', 5), blur('b10', 10), blur('b22', 22),
].join('')
const glow = (x, y, rx, ry = rx, o = 1, id = 'glow') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})" opacity="${o}"/>`

function ridge(base, amp, freqs, phase, fill) {
  let d = `M0,${H}`
  for (let x = 0; x <= W; x += 8) {
    let y = base
    freqs.forEach(([f, a], i) => { y += Math.sin((x / W) * Math.PI * 2 * f + phase + i * 1.7) * amp * a })
    d += ` L${x},${n(y)}`
  }
  return `<path d="${d} L${W},${H} Z" fill="${fill}"/>`
}

function stars(seed, count, floor) {
  const r = prng(seed)
  let out = ''
  for (let i = 0; i < count; i++) {
    const x = r() * W, y = Math.pow(r(), 1.15) * floor, big = r() > 0.955
    const o = (0.3 + r() * 0.7) * (1 - 0.8 * y / floor), rad = big ? 1.3 + r() * 0.8 : 0.45 + r() * 0.6
    if (big) out += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(rad * 4)}" fill="${STAR}" opacity="${(o * 0.13).toFixed(2)}"/>`
    out += `<circle cx="${n(x)}" cy="${n(y)}" r="${rad.toFixed(2)}" fill="${STAR}" opacity="${o.toFixed(2)}"/>`
  }
  return out
}

// Small standing figures of light. `way` leans one up the stair or down it.
const ROBE = 'M-3,-61 C-9,-59 -10,-50 -9,-40 C-9,-26 -12,-12 -15,0 C-6,3 6,3 15,0 C12,-12 9,-26 9,-40 C10,-50 9,-59 3,-61 Z'
const angel = (x, y, s, way) => `<g transform="translate(${n(x)},${n(y)}) scale(${(s * way).toFixed(3)},${s.toFixed(3)}) skewX(${way > 0 ? -4 : 3})">
  <path d="M6,-53 C13,-49 16,-42 20,-38 L17,-34 C12,-37 8,-41 5,-43 Z" fill="#ffe9c0"/>
  <path d="${ROBE}" fill="url(#robe)"/><ellipse cx="0.5" cy="-67" rx="4.6" ry="5.8" fill="#fff3d8"/>
  <path d="M-2,-46 C-3,-30 -6,-14 -8,0 M3,-42 C3,-28 4,-14 6,1" fill="none" stroke="#c98650" stroke-opacity=".5" stroke-width="1.3"/></g>`

const flame = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">
  <path d="M0,2 C-15,0 -17,-15 -9,-25 C-6,-18 -4,-18 -4,-24 C-5,-36 2,-44 6,-56 C6,-39 17,-30 15,-14 C14,-3 8,2 0,2 Z" fill="${FIRE}"/>
  <path d="M1,1 C-8,0 -10,-10 -4,-17 C0,-23 2,-28 4,-36 C6,-24 11,-17 10,-8 C9,-1 5,1 1,1 Z" fill="#fbe3ae"/></g>`

// A sleeper on the ground, head to the left, edged with whatever light there is
const SLEEPER = 'M20,-26 C30,-42 52,-46 70,-40 C92,-34 108,-38 128,-34 C150,-30 160,-16 186,-13 C196,-14 204,-10 204,0 L14,0 C10,-10 14,-20 20,-26 Z'
const sleeper = (x, y, s, rim, o, fill = INK) => `<g transform="translate(${x},${y}) scale(${s})">
  <g fill="${rim}" opacity="${o}" transform="translate(1.2,-2.2)"><path d="${SLEEPER}"/><ellipse cx="8" cy="-25" rx="11" ry="9.5"/></g>
  <g fill="${fill}"><path d="${SLEEPER}"/><ellipse cx="8" cy="-24" rx="11" ry="9.5"/></g>
  <path d="M66,-38 C80,-22 84,-12 82,-1 M128,-33 C134,-20 132,-10 126,-1" fill="none" stroke="${rim}" stroke-opacity="${o * 0.3}" stroke-width="1.6"/></g>`

// ── Genesis 7:17–18 · the ship on the waters ──────────────────────────
function flood() {
  const r = prng(717)
  const lx = 640, ly = 322                    // where the light comes through
  let clouds = ''
  for (let i = 0; i < 46; i++) {
    const y = r() * 235, x = r() * 1100 - 50
    clouds += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(110 + r() * 150)}" ry="${n(18 + r() * 30)}" fill="${mix('#0b090d', '#4a3a3e', r() * (y / 235))}" opacity="${n(0.35 + r() * 0.4)}"/>`
  }
  // "The sky's windows opened": rain in long curtains, then single drops
  let curtains = '', drops = ''
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 118 + r() * 50, w = 40 + r() * 70
    curtains += `<path d="M${n(x)},110 L${n(x + w)},110 L${n(x + w - 74)},430 L${n(x - 92)},430 Z" fill="${i % 3 ? '#0c0a0e' : '#c9a58a'}" opacity="${i % 3 ? 0.34 : 0.16}"/>`
  }
  for (let i = 0; i < 520; i++) {
    const x = r() * 1120, y = r() * 600 - 30, near = r(), l = 12 + near * 34
    drops += `<path d="M${n(x)},${n(y)} l${n(-l * 0.27)},${n(l)}" stroke="#ead3c0" stroke-width="${(0.5 + near * 0.7).toFixed(2)}" stroke-opacity="${(0.07 + near * 0.2).toFixed(2)}"/>`
  }
  const wave = (base, amp, len, ph, top, bottom, o, k) => {
    // Trochoids: points swing round as well as up, which sharpens the crests
    const pts = []
    for (let u = -80; u <= W + 80; u += 4) {
      const swell = 0.62 + 0.38 * Math.sin(u / (len * 1.9) + ph * 2.3), a = u / len + ph
      pts.push([u - Math.sin(a) * len * 0.66 * swell - Math.sin(a * 2.7 + 1) * len * 0.1,
        base - Math.cos(a) * amp * swell - Math.cos(a * 2.7 + 1) * amp * 0.2])
    }
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)},${n(y)}`).join(' ')
    return linear(`wv${k}`, [[0, top], [0.5, bottom]]) +
      `<path d="${d} L${W + 90},${H + 40} L-90,${H + 40} Z" fill="url(#wv${k})"/>` +
      `<path d="${d}" fill="none" stroke="url(#crest)" stroke-width="${1 + k * 0.35}" stroke-opacity="${o}"/>`
  }
  // 300 cubits by 30: ten times as long as it is high, a door in its side, and
  // a roof "to a cubit upward". Genesis gives the size and no other shape.
  const L = 430, h = 43
  const ship = `<g transform="translate(${lx - 45},404) rotate(-3)">
    <path d="M${-L / 2 + 9},${-h - 5} L${L / 2 - 9},${-h - 5} L${L / 2 + 1},${-h + 3} L${-L / 2 - 1},${-h + 3} Z" fill="#2b1916"/>
    <path d="M${-L / 2},${-h + 3} L${L / 2},${-h + 3} L${L / 2 - 16},34 L${-L / 2 + 16},34 Z" fill="url(#hull)"/>
    ${[0.27, 0.52, 0.76].map(t => `<path d="M${-L / 2 + 2},${n(-h + h * t)} L${L / 2 - 2},${n(-h + h * t)}" stroke="#000" stroke-opacity=".34" stroke-width="1.1"/>`).join('')}
    <path d="M${-L / 2 + 9},${-h - 5} L${L / 2 - 9},${-h - 5}" stroke="#ecc39a" stroke-opacity=".75" stroke-width="1.5"/>
    <rect x="-14" y="${-h + 13}" width="28" height="26" fill="#0a0506"/><rect x="-14" y="${-h + 13}" width="28" height="26" fill="none" stroke="#7a4a36" stroke-opacity=".6"/>
    <rect x="84" y="${-h + 7}" width="11" height="8" fill="#ffd994"/>${glow(89, -h + 11, 30, 24, 0.85)}</g>`
  return {
    defs: linear('sky', [[0, '#0b0a0e'], [0.34, '#2a2226'], [0.6, '#8f6350'], [0.68, '#c98f66']]) +
      linear('hull', [[0, '#3a211b'], [1, '#140a0b']]) +
      linear('crest', [[0, '#8f6a5c', 0.25], [0.45, '#e8bd94', 0.8], [0.68, '#ffe3b8'], [1, '#a87a62', 0.35]], 'x1="0" y1="0" x2="1" y2="0"'),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>
      ${glow(lx, ly, 380, 130, 0.9, 'pale')}
      <g filter="url(#b22)">${clouds}</g>
      <g filter="url(#b22)">${curtains}</g>
      ${glow(lx, ly + 14, 230, 80, 0.55, 'pale')}
      ${wave(396, 5, 15, 0.5, '#8a6150', '#33211f', 0.5, 0)}
      ${wave(410, 9, 23, 2.1, '#64443b', '#1f1416', 0.5, 1)}
      ${ship}
      ${wave(438, 14, 32, 4.4, '#4d3330', '#1a1013', 0.7, 2)}
      ${wave(484, 22, 48, 1.2, '#352326', '#110a0d', 0.5, 3)}
      ${wave(552, 32, 74, 3.0, '#22171c', '#080507', 0.35, 4)}
      ${drops}`,
  }
}

// ── Genesis 15:17 · the furnace and the torch between the pieces ───────
function covenant() {
  const cx = 575
  // "Divided them in the middle, and laid each half opposite the other": the
  // forequarters on one side, the hindquarters across from them.
  const HORNS = {
    heifer: ['M-90,-29 C-99,-37 -99,-47 -91,-53 M-82,-33 C-86,-43 -82,-51 -74,-54', 3.6],
    goat: ['M-90,-30 C-92,-50 -76,-66 -54,-64 M-84,-33 C-82,-48 -70,-58 -52,-56', 4],
    ram: ['M-88,-31 C-90,-48 -66,-54 -62,-38 C-60,-26 -74,-22 -77,-31', 7],
  }
  const LEG = 'fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="6.5"'
  const front = kind => `<path d="M-2,3 C3,-10 2,-26 -5,-36 C-22,-44 -44,-46 -58,-41 C-70,-40 -80,-36 -90,-31 C-102,-25 -118,-13 -129,-5 C-133,0 -130,5 -123,5 C-111,5 -100,3 -92,-1 C-84,-1 -74,1 -66,3 Z"/>
    <path d="M-80,-31 C-72,-37 -64,-35 -60,-29 C-67,-25 -75,-26 -80,-31 Z" stroke-width="1"/>
    <path ${LEG} d="M-44,-2 L-66,9 L-92,12 M-28,-2 L-42,13 L-68,18"/>
    <path fill="none" stroke-linecap="round" stroke-width="${HORNS[kind][1]}" d="${HORNS[kind][0]}"/>`
  const back = kind => `<path d="M2,3 C-3,-10 -2,-26 5,-36 C24,-42 48,-52 68,-43 C84,-35 90,-14 82,3 Z"/>
    <path ${LEG} d="M66,-8 L86,7 L112,9 M46,-4 L64,13 L92,18"/>
    <path fill="none" stroke-linecap="round" stroke-width="${kind === 'heifer' ? 3 : 6}" d="${kind === 'heifer' ? 'M78,-36 C90,-28 92,-12 89,1' : 'M78,-34 L86,-27'}"/>`
  const rows = [['ram', 412, 96, 0.5], ['goat', 444, 138, 0.72], ['heifer', 500, 196, 1.2]]
  const pieces = rows.map(([kind, y, gap, s]) => [-1, 1].map(side => {
    const shape = side < 0 ? front(kind) : back(kind)
    const put = (dx, dy, col, o) => `<g transform="translate(${n(cx + side * gap + dx)},${y + dy}) scale(${s})" fill="${col}" stroke="${col}" stroke-width="0" opacity="${o}">${shape}</g>`
    return `<ellipse cx="${cx + side * (gap + 55 * s)}" cy="${y + 4 * s}" rx="${n(78 * s)}" ry="${n(9 * s)}" fill="#000" opacity=".45" filter="url(#b2)"/>` +
      put(-side * 1.6, -1.5, FIRE, 0.75) + put(0, 0, `url(#side${side < 0 ? 'L' : 'R'})`, 1)
  }).join('')).join('')
  const bird = (x, y, s, f = 1) => `<g transform="translate(${x},${y}) scale(${s * f},${s})"><path d="M-17,1 C-13,-7 -2,-10 7,-9 C9,-13 16,-13 17,-8 L21,-6 L16,-4 C12,1 2,3 -17,1 Z" fill="#4a231b"/><path d="M-6,-8.6 C-1,-10 4,-9.6 7,-9 C9,-13 16,-13 17,-8" fill="none" stroke="${FIRE}" stroke-width="1.2" stroke-opacity=".8"/></g>`

  const r = prng(1517)
  let smoke = ''
  for (let i = 0; i < 60; i++) {
    const t = i / 60, y = 352 - t * 330, x = cx - 26 + Math.sin(t * 7.5) * (8 + 34 * t) + (r() - 0.5) * 34 * t
    smoke += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(7 + t * 38 * (0.7 + r() * 0.6))}" fill="${mix('#f0b27c', '#8d7272', Math.min(1, t * 2.2))}" opacity="${n((0.36 - 0.3 * t) * 10) / 10}"/>`
  }
  let stones = ''
  for (let i = 0; i < 70; i++) {
    const y = 420 + Math.pow(r(), 1.2) * 170, x = r() * W, s = (y - 380) / 60
    stones += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(2 + r() * 3.4 * s)}" ry="${n(1 + r() * 1.3 * s)}" fill="${r() > 0.5 ? '#0c0506' : '#54291f'}" opacity=".5"/>`
  }
  const oven = `<g transform="translate(${cx - 26},410)">
    ${glow(0, -58, 46, 40, 1)}
    <path d="M-27,2 C-29,-20 -23,-44 -15,-56 L15,-56 C23,-44 29,-20 27,2 C14,7 -14,7 -27,2 Z" fill="url(#clay)"/>
    <ellipse cx="0" cy="-56" rx="15.5" ry="4.6" fill="#ffe2a6"/><ellipse cx="0" cy="-55" rx="11" ry="2.8" fill="${FIRE}"/>
    <path d="M-7,3.6 C-8,-8 -4,-13 0,-13 C4,-13 8,-8 7,3.6 Z" fill="#ffd187"/></g>`
  const torch = `<g>${glow(cx + 40, 352, 74, 82, 1)}<path d="M${cx + 38},414 L${cx + 36.5},372 L${cx + 43.5},372 L${cx + 42},414 Z" fill="#1a0b0b"/>${flame(cx + 40, 376, 1.12)}</g>`
  return {
    defs: linear('sky', [[0, '#07040a'], [0.4, '#1a0912'], [0.66, '#3d1719']]) +
      linear('clay', [[0, '#8a4a30'], [0.35, '#4a231b'], [1, '#1c0c0c']], 'x1="1" y1="0" x2="0" y2="0"') +
      `<linearGradient id="sideL" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-85" y2="0"><stop offset="0" stop-color="#8b4329"/><stop offset=".4" stop-color="#4a211a"/><stop offset="1" stop-color="#281213"/></linearGradient>` +
      `<linearGradient id="sideR" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="85" y2="0"><stop offset="0" stop-color="#8b4329"/><stop offset=".4" stop-color="#4a211a"/><stop offset="1" stop-color="#281213"/></linearGradient>` +
      linear('ground', [[0, '#2f1514'], [1, '#0f0607']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(155, 620, 400)}
      ${ridge(362, 17, [[1.2, 1], [3.3, 0.45], [7.7, 0.14]], 0.6, '#2b1217')}
      ${ridge(384, 11, [[0.8, 1], [2.6, 0.5]], 2.6, '#210e11')}
      <path d="M0,404 C260,392 700,394 ${W},406 L${W},${H} L0,${H} Z" fill="url(#ground)"/>
      ${stones}
      <g filter="url(#b10)"><path d="M${cx - 34},402 L${cx + 46},402 L${cx + 190},${H} L${cx - 180},${H} Z" fill="${FIRE}" opacity=".32"/></g>
      ${glow(cx + 4, 420, 330, 96, 0.8)}
      <g filter="url(#b10)">${smoke}</g>
      ${pieces}${bird(cx - 214, 566, 1.7)}${bird(cx + 214, 568, 1.6, -1)}
      ${oven}${torch}
      ${glow(190, 545, 210, 46, 0.4)}${sleeper(42, 546, 1.12, '#f09a5c', 0.8, '#3b1c19')}`,
  }
}

// ── Genesis 28:12 · the stairway at Bethel ────────────────────────────
function ladder() {
  const xb = 640, xt = 560, yb = 476, yv = -14, N = 56, Z = 15, half = 150
  const at = t => { const z = Math.pow(Z, t); return { y: yv + (yb - yv) / z, w: half / z, x: lerp(xt, xb, (1 / z - 1 / Z) / (1 - 1 / Z)), s: 1 / z } }
  let steps = ''
  for (let i = N - 1; i >= 0; i--) {
    const a = at(i / N), b = at((i + 1) / N), t = i / N
    const face = mix('#3b1c1b', '#e9b877', Math.pow(t, 0.8)), edge = mix('#a4603f', '#fff1cf', Math.pow(t, 0.55))
    const my = lerp(a.y, b.y, 0.62)
    steps += `<path d="M${n(a.x - a.w)},${n(a.y)} L${n(a.x + a.w)},${n(a.y)} L${n(a.x + a.w)},${n(my)} L${n(a.x - a.w)},${n(my)} Z" fill="${face}"/>` +
      `<path d="M${n(a.x - a.w)},${n(my)} L${n(a.x + a.w)},${n(my)} L${n(b.x + b.w)},${n(b.y)} L${n(b.x - b.w)},${n(b.y)} Z" fill="${edge}" opacity=".92"/>`
  }
  // Low walls either side, so it reads as built and stands on the earth
  const wall = side => {
    let up = '', down = ''
    for (let i = 0; i <= N; i++) { const p = at(i / N); up += `${i ? 'L' : 'M'}${n(p.x + side * p.w)},${n(p.y)} `; down = `L${n(p.x + side * p.w * 1.13)},${n(p.y - 13 * p.s)} ` + down }
    return `<path d="${up}${down}Z" fill="url(#wall)"/>`
  }
  const angels = [[0.05, -0.52], [0.13, 0.5], [0.235, -0.25], [0.33, 0.45], [0.42, -0.5], [0.5, 0.2], [0.58, -0.35], [0.66, 0.4], [0.74, -0.1]]
    
    .map(([t, off], i) => {
      const p = at(Math.round(t * N) / N), x = p.x + off * p.w, s = p.s * 1.28
      return `<ellipse cx="${n(x)}" cy="${n(p.y - 36 * s)}" rx="${n(44 * s)}" ry="${n(62 * s)}" fill="url(#pale)" opacity=".6"/>` +
        `<ellipse cx="${n(x)}" cy="${n(p.y)}" rx="${n(20 * s)}" ry="${n(3.4 * s)}" fill="#1b0a0a" opacity=".45"/>` +
        angel(x, p.y, s, i % 2 ? -1 : 1)
    }).join('')
  const r = prng(2812)
  let stones = ''
  for (let i = 0; i < 60; i++) {
    const y = 486 + Math.pow(r(), 1.1) * 105, x = r() * W, s = (y - 440) / 60, w = (4 + r() * 9) * s
    if (x < 440 && y > 505) continue             // keep the sleeper's ground clear
    stones += `<path d="M${n(x - w)},${n(y)} C${n(x - w)},${n(y - w * 0.8)} ${n(x + w * 0.7)},${n(y - w * 0.9)} ${n(x + w)},${n(y)} Z" fill="${mix('#0f0708', '#3a1c19', r())}"/>`
  }
  return {
    defs: linear('sky', [[0, '#3a1a1c'], [0.4, '#1d0b14'], [0.8, '#34151a']]) +
      linear('robe', [[0, '#fff6e0'], [0.6, '#ffe2ad'], [1, '#e9a765']]) +
      linear('wall', [[0, '#f6d9a0'], [0.35, '#a5643f'], [1, '#2a1212']]) +
      linear('ground', [[0, '#3a1b19'], [1, '#170a0b']]) +
      linear('beam', [[0, '#ffe7b6', 0.5], [1, FIRE, 0]]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(2810, 520, 430)}
      ${glow(xt, 10, 520, 300, 0.75, 'pale')}
      <g filter="url(#b22)"><path d="M${xt - 24},-10 L${xt + 24},-10 L${xb + 270},${yb + 10} L${xb - 270},${yb + 10} Z" fill="url(#beam)" opacity=".7"/></g>
      ${ridge(432, 20, [[1.1, 1], [2.9, 0.5], [6.8, 0.16]], 1.5, '#261014')}
      ${ridge(458, 12, [[0.7, 1], [2.2, 0.5]], 3.4, '#1d0c0f')}
      <path d="M0,482 C240,466 720,466 ${W},480 L${W},${H} L0,${H} Z" fill="url(#ground)"/>
      ${glow(xb, yb + 14, 330, 58, 0.62)}
      <ellipse cx="${xb}" cy="${yb + 4}" rx="196" ry="12" fill="#000" opacity=".5" filter="url(#b5)"/>
      ${wall(-1)}${wall(1)}${steps}
      ${glow(xt, 4, 300, 175, 1, 'pale')}
      ${angels}${stones}
      <path d="M100,556 C98,538 112,526 134,525 C158,524 170,536 171,556 Z" fill="#e0a56c" opacity=".55" transform="translate(1.4,-2)"/>
      <path d="M100,556 C98,538 112,526 134,525 C158,524 170,536 171,556 Z" fill="#4d2a22"/>
      ${sleeper(140, 557, 1.16, '#f0bd80', 0.7)}
      <path d="M176,578 L402,570" stroke="#e0a56c" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/><path d="M176,579.4 L402,571.4" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`,
  }
}

const SCENES = { flood, covenant, ladder }
const only = process.argv.slice(2)
for (const [id, draw] of Object.entries(SCENES)) {
  if (only.length && !only.includes(id)) continue
  const { defs, body } = draw()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX * H / W}" viewBox="0 0 ${W} ${H}"><defs>${DEFS}${defs}</defs>${body}<rect width="${W}" height="${H}" fill="url(#vig)"/></svg>`
  const file = join(OUT, `${id}.webp`)
  // A breath of grain: without it the dark skies break into flat patches
  const r = prng(id.length * 101), h = PX * H / W
  const grain = Buffer.from(Uint8Array.from({ length: PX * h }, () => 128 + (r() + r() + r() - 1.5) * 18))
  await sharp(await sharp(Buffer.from(svg)).removeAlpha().png().toBuffer())
    .composite([{ input: grain, raw: { width: PX, height: h, channels: 1 }, blend: 'soft-light' }])
    .webp({ quality: 86, smartSubsample: true }).toFile(file)
  console.log(`${id}.webp  ${Math.round(statSync(file).size / 1024)} kB`)
}
