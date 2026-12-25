// What the story scenes are drawn with: colours, light, sky, people and animals.
// Every scene is a 1000 x 600 canvas. See ../build-scenes.mjs.

export const W = 1000, H = 600

export const INK = '#1a0c0e', FIRE = '#e2894a', LIT = '#f7dba2', STAR = '#f6e7d2'
export const n = v => +v.toFixed(1)
export const lerp = (a, b, t) => a + (b - a) * t
export const mix = (a, b, t) => '#' + [1, 3, 5].map(i =>
  Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('')

// Seeded, so the same build draws the same sky
export const prng = seed => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)

// ── Shared pieces ─────────────────────────────────────────────────────
export const linear = (id, stops, dir = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`
export const radial = (id, stops) =>
  `<radialGradient id="${id}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`
export const blur = (id, s) => `<filter id="${id}" color-interpolation-filters="sRGB" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`
export const DEFS = [
  radial('glow', [[0, '#ffd99a', 0.75], [0.35, FIRE, 0.34], [1, FIRE, 0]]),
  radial('pale', [[0, '#fff3d6', 0.95], [0.3, '#f6bf78', 0.5], [1, '#d9743c', 0]]),
  radial('vig', [[0.6, '#000', 0], [1, '#05020a', 0.5]]).replace('id="vig"', 'id="vig" r="0.74"'),
  blur('b2', 2), blur('b5', 5), blur('b10', 10), blur('b22', 22),
].join('')
export const glow = (x, y, rx, ry = rx, o = 1, id = 'glow') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})" opacity="${o}"/>`

export function ridge(base, amp, freqs, phase, fill) {
  let d = `M0,${H}`
  for (let x = 0; x <= W; x += 8) {
    let y = base
    freqs.forEach(([f, a], i) => { y += Math.sin((x / W) * Math.PI * 2 * f + phase + i * 1.7) * amp * a })
    d += ` L${x},${n(y)}`
  }
  return `<path d="${d} L${W},${H} Z" fill="${fill}"/>`
}

export function stars(seed, count, floor) {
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
export const ROBE = 'M-3,-61 C-9,-59 -10,-50 -9,-40 C-9,-26 -12,-12 -15,0 C-6,3 6,3 15,0 C12,-12 9,-26 9,-40 C10,-50 9,-59 3,-61 Z'
export const angel = (x, y, s, way) => `<g transform="translate(${n(x)},${n(y)}) scale(${(s * way).toFixed(3)},${s.toFixed(3)}) skewX(${way > 0 ? -4 : 3})">
  <path d="M6,-53 C13,-49 16,-42 20,-38 L17,-34 C12,-37 8,-41 5,-43 Z" fill="#ffe9c0"/>
  <path d="${ROBE}" fill="url(#robe)"/><ellipse cx="0.5" cy="-67" rx="4.6" ry="5.8" fill="#fff3d8"/>
  <path d="M-2,-46 C-3,-30 -6,-14 -8,0 M3,-42 C3,-28 4,-14 6,1" fill="none" stroke="#c98650" stroke-opacity=".5" stroke-width="1.3"/></g>`

export const flame = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">
  <path d="M0,2 C-15,0 -17,-15 -9,-25 C-6,-18 -4,-18 -4,-24 C-5,-36 2,-44 6,-56 C6,-39 17,-30 15,-14 C14,-3 8,2 0,2 Z" fill="${FIRE}"/>
  <path d="M1,1 C-8,0 -10,-10 -4,-17 C0,-23 2,-28 4,-36 C6,-24 11,-17 10,-8 C9,-1 5,1 1,1 Z" fill="#fbe3ae"/></g>`

// A sleeper on the ground, head to the left, edged with whatever light there is
export const SLEEPER = 'M20,-26 C30,-42 52,-46 70,-40 C92,-34 108,-38 128,-34 C150,-30 160,-16 186,-13 C196,-14 204,-10 204,0 L14,0 C10,-10 14,-20 20,-26 Z'
export const sleeper = (x, y, s, rim, o, fill = INK) => `<g transform="translate(${x},${y}) scale(${s})">
  <g fill="${rim}" opacity="${o}" transform="translate(1.2,-2.2)"><path d="${SLEEPER}"/><ellipse cx="8" cy="-25" rx="11" ry="9.5"/></g>
  <g fill="${fill}"><path d="${SLEEPER}"/><ellipse cx="8" cy="-24" rx="11" ry="9.5"/></g>
  <path d="M66,-38 C80,-22 84,-12 82,-1 M128,-33 C134,-20 132,-10 126,-1" fill="none" stroke="${rim}" stroke-opacity="${o * 0.3}" stroke-width="1.6"/></g>`


// ── People and animals, as silhouettes with a rim of light ────────────
// Each faces right; `f: -1` turns it. (lx, ly) is where the light comes from:
// the lit edge is the same shape, shifted that way, showing from behind.
const HEAD = 'M-6.5,-66 C-7,-75 7,-76 7,-66 C8,-61 10,-57 9,-51 L-9,-51 C-10,-57 -8,-61 -6.5,-66 Z'
const POSES = {
  stand: 'M-6,-56 C-12,-53 -13,-44 -12,-32 C-12,-18 -14,-7 -14,1 L14,1 C14,-7 12,-18 12,-32 C13,-44 12,-53 6,-56 Z',
  walk: 'M-6,-56 C-12,-53 -13,-44 -12,-32 C-13,-18 -17,-7 -21,-1 L-12,2 C-8,-4 -5,-9 -1,-12 C3,-8 7,-3 9,2 L20,1 C14,-9 12,-20 11,-32 C13,-44 11,-53 6,-56 Z',
  sit: 'M-10,-44 C-17,-40 -20,-20 -20,1 L34,1 C36,-6 32,-14 22,-17 C16,-20 14,-26 12,-33 C11,-40 8,-43 4,-44 Z',
}
export function fig(x, y, s, o = {}) {
  const { pose = 'stand', f = 1, fill = INK, rim = FIRE, ro = 0.7, lx = 1, ly = -1, lean = 0, staff = false, extra = '', extraLit = '' } = o
  const head = pose === 'sit' ? 'translate(-3,13)' : pose === 'walk' ? 'translate(2,0.5)' : ''
  const shape = `<path d="${POSES[pose]}"/><path d="${HEAD}" transform="${head}"/>${extra}`
  const stick = staff ? '<path d="M6,-46 L20,-38" fill="none" stroke-width="5" stroke-linecap="round"/><path d="M20,-66 L23,2" fill="none" stroke-width="2.6" stroke-linecap="round"/>' : ''
  const body = (c, dx, dy, op) => `<g transform="translate(${dx},${dy})" fill="${c}" stroke="${c}" stroke-width="0" opacity="${op}">${shape}${stick}</g>`
  return `<g transform="translate(${n(x)},${n(y)}) scale(${(s * f).toFixed(3)},${s.toFixed(3)}) rotate(${lean})">
    ${body(rim, 1.5 * lx * f, 1.3 * ly, ro)}${body(fill, 0, 0, 1)}${extraLit}</g>`
}

const legs = (xs, top, w) => xs.map(([x, k]) => `<path d="M${x},${top} L${x + k},${top / 2} L${x - k * 0.4},0" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
const BEASTS = {
  camel: `<path d="M-42,-50 C-36,-62 -22,-62 -14,-74 C-8,-85 4,-85 10,-73 C16,-63 26,-59 33,-57 C41,-57 45,-68 47,-82 C48,-92 54,-99 62,-99 C70,-99 78,-95 84,-91 C86,-87 81,-84 74,-85 C67,-85 62,-84 60,-78 C58,-62 54,-47 42,-41 C38,-37 32,-35 24,-34 L-32,-34 C-41,-36 -45,-43 -42,-50 Z"/>${legs([[-35, 3], [-26, -3], [24, 2], [32, -3]], -40, 5.5)}<path d="M-42,-50 C-49,-44 -49,-34 -47,-28" fill="none" stroke-width="2.6"/>`,
  donkey: `<path d="M-32,-39 C-20,-46 10,-44 21,-42 C29,-46 35,-55 40,-61 L36,-77 L44,-68 L49,-79 L51,-64 C57,-58 64,-50 67,-45 C66,-40 59,-41 52,-46 C46,-41 40,-31 30,-27 L-26,-25 C-35,-27 -36,-35 -32,-39 Z"/>${legs([[-28, 2], [-20, -2], [20, 1.5], [27, -2]], -30, 4.6)}<path d="M-33,-38 C-39,-32 -39,-22 -37,-17" fill="none" stroke-width="2.2"/>`,
  sheep: `<path d="M-20,-14 C-25,-24 -14,-32 -6,-30 C0,-34 12,-33 16,-27 C20,-32 29,-31 31,-24 C31,-19 25,-17 21,-18 C20,-11 12,-9 4,-10 L-12,-9 C-17,-9 -19,-11 -20,-14 Z"/>${legs([[-13, 0], [-8, 0], [9, 0], [13, 0]], -12, 2.6)}`,
}
export function beast(kind, x, y, s, o = {}) {
  const { f = 1, fill = INK, rim = FIRE, ro = 0.6, lx = 1, ly = -1, load = null } = o
  const pack = load ? { camel: 'M-26,-66 C-30,-48 -24,-36 -8,-36 C6,-36 12,-48 8,-68 Z', donkey: 'M-20,-50 C-26,-40 -22,-26 -8,-25 C8,-25 14,-38 10,-50 C2,-57 -12,-57 -20,-50 Z' }[kind] : null
  const g = (c, dx, dy, op) => `<g transform="translate(${dx},${dy})" fill="${c}" stroke="${c}" stroke-width="0" opacity="${op}">${BEASTS[kind]}</g>`
  return `<g transform="translate(${n(x)},${n(y)}) scale(${(s * f).toFixed(3)},${s.toFixed(3)})">${g(rim, 1.5 * lx * f, 1.3 * ly, ro)}${g(fill, 0, 0, 1)}${pack ? `<path d="${pack}" fill="${load}" stroke="${rim}" stroke-opacity="${ro * 0.6}" stroke-width="1.3"/>` : ''}</g>`
}

/** Glints on water: short level strokes, brighter and denser near `x`. */
export function glints(r, x, spread, y0, y1, count, col) {
  let out = ''
  for (let i = 0; i < count; i++) {
    const t = Math.pow(r(), 1.3), y = lerp(y0, y1, t), g = (r() + r() + r()) / 1.5 - 1
    const px = x + g * spread * (0.35 + t), w = (6 + r() * 34) * (0.35 + t)
    out += `<path d="M${n(px - w)},${n(y)} L${n(px + w)},${n(y)}" stroke="${col}" stroke-width="${(0.7 + t * 1.8).toFixed(2)}" stroke-linecap="round" stroke-opacity="${((1 - Math.abs(g)) * (0.25 + r() * 0.5)).toFixed(2)}"/>`
  }
  return out
}

/** Smoke that starts at (x, y) and drifts up; returned unblurred. */
export function plume(r, x, y, rise, o = {}) {
  const { w0 = 7, w1 = 40, drift = 0, sway = 30, count = 60, from = '#f0b27c', to = '#8d7272', op = 0.32 } = o
  let out = ''
  for (let i = 0; i < count; i++) {
    const t = i / count
    out += `<circle cx="${n(x + drift * t + Math.sin(t * 7 + x) * sway * t + (r() - 0.5) * w1 * 0.8 * t)}" cy="${n(y - rise * t)}" r="${n(lerp(w0, w1, t) * (0.7 + r() * 0.6))}" fill="${mix(from, to, Math.min(1, t * 2.2))}" opacity="${(op * (1 - 0.8 * t)).toFixed(2)}"/>`
  }
  return out
}
