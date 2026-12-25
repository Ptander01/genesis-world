// Genesis 1–11: Creation, the Fall, the Flood, Babel
import {
  W, H, INK, FIRE, LIT, STAR, n, lerp, mix, prng, linear, radial, blur, glow, ridge, stars, angel, flame, sleeper,
  fig, beast, glints, plume,
} from './kit.mjs'

// ── Genesis 7:17–18 · the ship on the waters ──────────────────────────
export function flood() {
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


// ── Genesis 1:3 · light over the deep ─────────────────────────────────
// No sun and no stars: they come on the fourth day.
export function creation() {
  const r = prng(103), lx = 560, hz = 352
  let mist = '', rays = ''
  for (let i = 0; i < 26; i++) mist += `<ellipse cx="${n(r() * 1500 - 250)}" cy="${n(hz - 8 - r() * 90)}" rx="${n(90 + r() * 190)}" ry="${n(7 + r() * 20)}" fill="${r() > 0.45 ? '#f6c98c' : '#1a0a12'}" opacity="${n(0.1 + r() * 0.2)}"/>`
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI * (0.06 + 0.88 * (i + r() * 0.7) / 15), w = 0.012 + r() * 0.035, R = 760
    rays += `<path d="M${lx},${hz} L${n(lx + Math.cos(a - w) * R)},${n(hz + Math.sin(a - w) * R)} L${n(lx + Math.cos(a + w) * R)},${n(hz + Math.sin(a + w) * R)} Z" fill="url(#ray)" opacity="${n(0.3 + r() * 0.5)}"/>`
  }
  let swell = ''
  for (let k = 0; k < 12; k++) {
    const t = k / 11, y = hz + 8 + t * t * 235, len = 26 + t * 120
    let d = ''
    for (let x = -10; x <= W + 10; x += 8) d += `${d ? 'L' : 'M'}${x},${n(y + Math.sin(x / len + k * 2.1) * (1.5 + t * 9) + Math.sin(x / (len * 0.37) + k) * (0.5 + t * 2.4))} `
    swell += `<path d="${d}" fill="none" stroke="url(#sheen)" stroke-width="${(0.8 + t * 1.8).toFixed(1)}" stroke-opacity="${(0.6 - t * 0.35).toFixed(2)}"/>`
  }
  return {
    defs: linear('sky', [[0, '#030205'], [0.38, '#12070f'], [0.585, '#4a2222']]) +
      linear('deep', [[0, '#5a3029'], [0.16, '#241015'], [1, '#040205']]) +
      `<radialGradient id="ray" gradientUnits="userSpaceOnUse" cx="${lx}" cy="${hz}" r="640"><stop offset="0" stop-color="#ffe9bf" stop-opacity=".5"/><stop offset=".5" stop-color="#e9a564" stop-opacity=".14"/><stop offset="1" stop-color="#e2894a" stop-opacity="0"/></radialGradient>` +
      `<radialGradient id="sheen" gradientUnits="userSpaceOnUse" cx="${lx}" cy="${hz + 60}" r="520"><stop offset="0" stop-color="#ffe9c4"/><stop offset=".45" stop-color="#cf8a5c" stop-opacity=".6"/><stop offset="1" stop-color="#6d3a34" stop-opacity=".12"/></radialGradient>`,
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>
      ${glow(lx, hz, 760, 270, 0.9, 'pale')}
      <g filter="url(#b10)">${rays}</g><g filter="url(#b22)">${mist}</g>
      <rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#deep)"/>
      ${glow(lx, hz + 14, 460, 74, 0.85)}
      ${swell}${glints(r, lx, 420, hz + 5, 590, 260, '#ffe6ba')}
      <g filter="url(#b5)"><ellipse cx="${lx}" cy="${hz}" rx="520" ry="5" fill="#ffeecb"/></g>
      <g filter="url(#b22)"><ellipse cx="${lx}" cy="${hz - 12}" rx="330" ry="26" fill="#fff0cf" opacity=".85"/></g>`,
  }
}

// ── Genesis 3:24 · east of the garden ─────────────────────────────────
export function fall() {
  const r = prng(324)
  const tree = (x, base, h, w, dark, edge) => {
    let leaves = '', lit = ''
    for (let i = 0; i < 34; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()), px = x + Math.cos(a) * d * w, py = base - h * 0.68 + Math.sin(a) * d * h * 0.33, q = w * (0.2 + r() * 0.17)
      leaves += `<ellipse cx="${n(px)}" cy="${n(py)}" rx="${n(q)}" ry="${n(q * 0.78)}"/>`
      lit += `<ellipse cx="${n(px + 1.8)}" cy="${n(py - 1.2)}" rx="${n(q)}" ry="${n(q * 0.78)}"/>`
    }
    return `<g fill="${edge}">${lit}</g><g fill="${dark}">${leaves}<path d="M${n(x - w * 0.09)},${base} C${n(x - w * 0.03)},${n(base - h * 0.3)} ${n(x - w * 0.08)},${n(base - h * 0.45)} ${n(x - w * 0.2)},${n(base - h * 0.6)} L${n(x + w * 0.2)},${n(base - h * 0.62)} C${n(x + w * 0.06)},${n(base - h * 0.42)} ${n(x + w * 0.05)},${n(base - h * 0.25)} ${n(x + w * 0.12)},${base} Z"/></g>`
  }
  let far = '', near = ''
  for (const [x, h, w] of [[30, 190, 70], [118, 230, 78], [205, 205, 66], [292, 232, 74], [372, 190, 58]]) far += tree(x, 446, h, w, '#3b2a1b', '#c78a4a')
  for (const [x, h, w] of [[-6, 330, 104], [120, 262, 82], [248, 300, 92], [352, 236, 66]]) near += tree(x, 478, h, w, '#170f0d', '#6b4527')
  // The sword "which turned every way": one blade, and the arcs of its turning
  const sx = 492, sy = 356
  const blade = '<path d="M0,-84 C16,-58 7,-44 14,-22 C19,-4 8,20 10,44 L-10,44 C-6,20 -19,2 -12,-20 C-6,-40 -15,-58 0,-84 Z"/>'
  const arcs = Array.from({ length: 34 }, (_, i) => `<g transform="translate(${sx},${sy + 40}) rotate(${n(14 - i * 3.4)}) translate(0,-40)" fill="${mix('#ffcf8a', '#d9602f', i / 34)}" opacity="${(0.2 * Math.pow(1 - i / 34, 1.3)).toFixed(3)}">${blade}</g>`).join('')
  const sword = `<g transform="translate(${sx},${sy + 40}) rotate(14) translate(0,-40)"><g fill="${FIRE}">${blade}</g>
    <path d="M0,-70 L5.5,-46 L5,42 L-5,42 L-5.5,-46 Z" fill="#fff1cd"/><path d="M-19,42 L19,42 L19,48 L-19,48 Z M-3.5,48 L3.5,48 L3.5,70 L-3.5,70 Z" fill="#f3bd77"/></g>`
  const shadow = (x, y, w) => `<path d="M${x - 10},${y} L${x + 12},${y} L${x + w},${y + 26} L${x + w - 52},${y + 30} Z" fill="#080304" opacity=".55" filter="url(#b2)"/>`
  let brush = ''
  for (let i = 0; i < 60; i++) { const x = r() * 452 - 20; brush += `<ellipse cx="${n(x)}" cy="${n(480 - r() * 12)}" rx="${n(12 + r() * 24)}" ry="${n(8 + r() * 15)}" fill="#130c0b"/>` }
  let thorns = ''
  for (let i = 0; i < 34; i++) {
    const x = 560 + r() * 440, y = 486 + Math.pow(r(), 0.9) * 110, s = (y - 430) / 80
    for (let k = 0; k < 5; k++) thorns += `<path d="M${n(x)},${n(y)} q${n((r() - 0.5) * 10 * s)},${n(-8 * s)} ${n((k - 2) * 6 * s)},${n(-(9 + r() * 12) * s)}" fill="none" stroke="#0d0506" stroke-width="${(1.1 * s).toFixed(1)}"/>`
  }
  return {
    defs: linear('sky', [[0, '#120911'], [0.45, '#331a20'], [0.74, '#7c4634']]) + linear('ground', [[0, '#4a261d'], [0.4, '#2a1412'], [1, '#0d0506']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>
      ${ridge(424, 16, [[1.4, 1], [3.2, 0.5]], 0.2, '#3a1d1f')}
      ${glow(170, 330, 400, 270, 1, 'pale')}${far}
      <path d="M0,446 C300,434 640,440 ${W},432 L${W},${H} L0,${H} Z" fill="url(#ground)"/>
      ${glow(210, 452, 330, 40, 0.9)}${near}${brush}
      <g filter="url(#b10)"><path d="M${sx - 26},436 L${sx + 26},436 L${sx + 420},${H} L${sx + 40},${H} Z" fill="${FIRE}" opacity=".28"/></g>
      ${glow(sx, sy, 210, 190, 0.95)}${glow(sx, 446, 190, 34, 0.9)}
      <g filter="url(#b10)">${arcs}</g><g filter="url(#b5)">${arcs}</g>${sword}
      ${shadow(716, 516, 150)}${shadow(772, 522, 150)}
      ${fig(716, 516, 1.16, { pose: 'walk', lx: -1.2, lean: 7, rim: '#f0a35e', ro: 0.9 })}
      ${fig(772, 522, 1.25, { pose: 'walk', lx: -1.2, lean: 9, rim: '#f0a35e', ro: 0.9 })}
      <path d="M724,466 C738,476 752,476 766,468" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
      ${thorns}`,
  }
}

// ── Genesis 11:4 · the city and the tower ─────────────────────────────
export function babel() {
  const r = prng(1104), cx = 560, base = 470
  const tiers = [[250, 82], [196, 70], [148, 60], [106, 50]]
  let tower = '', y = base, people = '', bricks = ''
  tiers.forEach(([w, h], i) => {
    const top = y - h, tw = w - 14
    tower += `<path d="M${cx - w},${y} L${cx + w},${y} L${cx + tw},${top} L${cx - tw},${top} Z" fill="url(#mud)"/>`
    for (let k = 0; k * 24 < w * 2 - 20; k++) {          // buttresses, as mud-brick walls have
      const x = cx - w + 14 + k * 24
      tower += `<path d="M${x},${y} L${x + 9},${y} L${n(lerp(cx, x + 9, tw / w))},${top + 3} L${n(lerp(cx, x, tw / w))},${top + 3} Z" fill="#1c0b0a" opacity=".32"/>`
    }
    tower += `<path d="M${cx - tw},${top} L${cx + tw},${top}" stroke="#f0b679" stroke-width="2.2" stroke-opacity="${0.9 - i * 0.1}"/>`
    y = top
  })
  // The tier being laid: courses that stop short
  const top = y
  ;[[0, 78, 62], [1, 66, 40], [2, 40, 14], [3, 12, 4]].forEach(([k, l, rr]) => {
    for (let x = -l; x < rr; x += 13) bricks += `<rect x="${n(cx + x + (k % 2) * 5)}" y="${top - 9 * (k + 1)}" width="12" height="8" fill="${mix('#6a3524', '#a75c3a', r())}"/>`
  })
  let scaffold = ''
  for (const x of [34, 58, 82]) scaffold += `M${cx + x},${top} L${cx + x},${top - 66} `
  scaffold += `M${cx + 26},${top - 26} L${cx + 92},${top - 26} M${cx + 26},${top - 50} L${cx + 92},${top - 50} M${cx + 34},${top} L${cx + 58},${top - 26} M${cx + 58},${top - 26} L${cx + 82},${top - 50}`
  const ramp = `<path d="M${cx - 30},${base + 6} L${cx + 30},${base + 6} L${cx + 13},${top} L${cx - 13},${top} Z" fill="#9b5436"/>` +
    Array.from({ length: 40 }, (_, i) => { const t = i / 40, yy = lerp(base + 6, top, t), w = lerp(30, 13, t); return `<path d="M${n(cx - w)},${n(yy)} L${n(cx + w)},${n(yy)}" stroke="#2a110d" stroke-width="1.5" stroke-opacity=".6"/>` }).join('')
  for (const [t, off] of [[0.06, -10], [0.2, 9], [0.36, -7], [0.54, 6], [0.72, -4]]) people += fig(cx + off, lerp(base + 6, top, t), lerp(0.42, 0.24, t), { ro: 0.9, extra: '<rect x="-13" y="-88" width="26" height="12"/>' })
  for (const [x, yy, f] of [[cx - 52, top - 18, 1], [cx - 20, top - 36, -1], [cx + 70, top - 50, -1], [cx + 46, top - 26, 1]]) people += fig(x, yy, 0.27, { f, ro: 0.9 })
  let houses = ''
  for (let i = 0; i < 46; i++) {
    const x = r() * W, d = r(), yy = 458 + d * 26, w = 20 + r() * 34 + d * 12, h = 12 + r() * 20 + d * 8
    if (Math.abs(x + w / 2 - cx) < 262) continue
    houses += `<g><rect x="${n(x)}" y="${n(yy - h)}" width="${n(w)}" height="${n(h)}" fill="${mix('#44211b', '#2a1312', d)}"/><path d="M${n(x)},${n(yy - h)} h${n(w)}" stroke="#d58f5b" stroke-opacity=".7" stroke-width="1.4"/><rect x="${n(x + w * 0.4)}" y="${n(yy - h * 0.55)}" width="4" height="${n(h * 0.55)}" fill="${r() > 0.7 ? '#f2b26a' : '#120706'}"/></g>`
  }
  const kiln = (x, yy, s) => `<g filter="url(#b5)">${plume(r, x, yy - 34 * s, 250, { w0: 5, w1: 34, drift: 90, sway: 16, count: 46, op: 0.26, to: '#5c3f3f' })}</g>${glow(x, yy - 8, 60 * s, 34 * s, 1)}<path d="M${x - 34 * s},${yy} C${x - 32 * s},${yy - 40 * s} ${x + 32 * s},${yy - 40 * s} ${x + 34 * s},${yy} Z" fill="#1d0c0b" stroke="#c9743f" stroke-opacity=".6"/><path d="M${x - 10 * s},${yy} C${x - 9 * s},${yy - 17 * s} ${x + 9 * s},${yy - 17 * s} ${x + 10 * s},${yy} Z" fill="#ffd187"/>`
  let stack = ''
  for (let c = 0; c < 6; c++) for (let k = 0; k < 9 - c; k++) stack += `<rect x="${796 + c * 9 + k * 18}" y="${552 - c * 10}" width="17" height="9" fill="${mix('#4a221a', '#92502f', r())}"/>`
  return {
    defs: linear('sky', [[0, '#1c0e16'], [0.4, '#5a2c2a'], [0.78, '#d98d57']]) + linear('mud', [[0, '#c27a4c'], [0.42, '#8a4a31'], [1, '#3d1c17']], 'x1="0" y1="0" x2="1" y2="0"') +
      linear('ground', [[0, '#4d271c'], [1, '#130808']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>${glow(120, 430, 520, 300, 0.95, 'pale')}
      <path d="M0,452 L${W},448 L${W},${H} L0,${H} Z" fill="url(#ground)"/>${houses}
      <ellipse cx="${cx + 60}" cy="${base + 6}" rx="300" ry="12" fill="#0c0405" opacity=".5" filter="url(#b5)"/>
      ${tower}${ramp}${bricks}<path d="${scaffold}" fill="none" stroke="#1d0c0b" stroke-width="2"/>${people}
      ${kiln(196, 548, 1.15)}${stack}
      ${fig(262, 560, 0.98, { f: -1, lx: -1, extra: '<path d="M4,-44 L30,-34" fill="none" stroke-width="6" stroke-linecap="round"/><rect x="24" y="-44" width="20" height="10"/>' })}
      ${fig(712, 562, 0.98, { pose: 'walk', f: -1, lx: -1, extra: '<rect x="-17" y="-90" width="34" height="14"/><path d="M-9,-52 L-14,-78 M9,-52 L14,-78" fill="none" stroke-width="5"/>' })}
      ${fig(770, 556, 0.95, { f: 1, lx: -1, extra: '<path d="M4,-46 L28,-30" fill="none" stroke-width="6" stroke-linecap="round"/>' })}`,
  }
}
