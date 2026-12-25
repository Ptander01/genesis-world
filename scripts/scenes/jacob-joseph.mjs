// Genesis 25–50: Jacob's Ladder and Peniel, then Joseph
import {
  W, H, INK, FIRE, LIT, STAR, n, lerp, mix, prng, linear, radial, blur, glow, ridge, stars, angel, flame, sleeper,
  fig, beast, glints, plume,
} from './kit.mjs'

// ── Genesis 28:12 · the stairway at Bethel ────────────────────────────
export function ladder() {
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


// ── Genesis 32:31 · sunrise at Peniel ─────────────────────────────────
export function peniel() {
  const r = prng(3231), sx = 610, sy = 372
  // The Jabbok, winding down out of the light
  const river = `M${sx - 16},404 C${sx + 60},420 ${sx + 130},430 ${sx + 60},446 C${sx - 50},466 ${sx - 260},468 ${sx - 250},498 C${sx - 240},530 ${sx + 10},530 ${sx + 40},${H} L${sx - 330},${H} C${sx - 330},566 ${sx - 420},536 ${sx - 400},494 C${sx - 380},456 ${sx - 120},450 ${sx - 30},438 C${sx + 30},430 ${sx - 10},416 ${sx - 34},404 Z`
  let mist = '', reeds = ''
  for (let i = 0; i < 20; i++) mist += `<ellipse cx="${n(r() * W)}" cy="${n(404 + r() * 46)}" rx="${n(60 + r() * 130)}" ry="${n(4 + r() * 9)}" fill="#ffd9a4" opacity="${n(0.1 + r() * 0.2)}"/>`
  for (let i = 0; i < 90; i++) { const x = r() < 0.5 ? r() * 170 : 700 + r() * 300, y = 590 + r() * 20, h = 26 + r() * 62; reeds += `<path d="M${n(x)},${n(y)} q${n((r() - 0.5) * 8)},${n(-h * 0.6)} ${n((r() - 0.3) * 24)},${n(-h)}" fill="none" stroke="#120708" stroke-width="${(1 + r() * 1.6).toFixed(1)}"/>` }
  return {
    defs: linear('sky', [[0, '#2a1826'], [0.35, '#7a3e3e'], [0.66, '#f2ab6c']]) + linear('water', [[0, '#ffe0a8'], [0.4, '#c97e50'], [1, '#4a2523']]) +
      linear('ground', [[0, '#5a2c23'], [1, '#160a0b']]) + linear('gorge', [[0, '#5d2f2a'], [1, '#220f11']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>
      ${glow(sx, sy, 640, 330, 1, 'pale')}<circle cx="${sx}" cy="${sy}" r="86" fill="#ffefc8"/>
      ${ridge(398, 12, [[1.4, 1], [3.6, 0.5]], 0.8, '#9a5844')}
      <path d="M0,300 C80,310 150,330 230,366 C300,396 380,404 460,410 L460,${H} L0,${H} Z" fill="url(#gorge)"/>
      <path d="M${W},276 C930,296 870,330 800,370 C750,398 700,404 640,410 L640,${H} L${W},${H} Z" fill="url(#gorge)"/>
      <path d="M0,414 C240,404 760,404 ${W},414 L${W},${H} L0,${H} Z" fill="url(#ground)"/>
      <path d="${river}" fill="url(#water)"/><g filter="url(#b5)"><path d="${river}" fill="none" stroke="#ffd59a" stroke-width="3" stroke-opacity=".5"/></g>
      <g filter="url(#b10)">${mist}</g>
      <path d="M${sx + 4},548 L${sx + 40},548 L${sx + 26},${H} L${sx - 40},${H} Z" fill="#120708" opacity=".5" filter="url(#b5)"/>
      <path d="M${sx - 210},556 C${sx - 80},540 ${sx + 160},538 ${W},548 L${W},${H} L${sx - 260},${H} Z" fill="#240f0f"/>
      ${fig(sx + 14, 551, 1.95, { pose: 'walk', f: -1, lean: 9, staff: true, rim: '#ffdf9f', ro: 1, lx: 0.9 })}
      ${reeds}`,
  }
}

// ── Genesis 37:28 · twenty pieces of silver ───────────────────────────
// Nine brothers: Reuben is away (37:29), and the chapter never mentions Benjamin.
export function sold() {
  const r = prng(3728), L = { rim: '#ffbf7d', lx: -1, ro: 0.9 }
  const px = 690, py = 548
  let stones = ''
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = px + Math.cos(a) * 86, y = py + Math.sin(a) * 20, w = 9 + r() * 5; stones += `<ellipse cx="${n(x)}" cy="${n(y - 3)}" rx="${n(w)}" ry="${n(w * 0.62)}" fill="${mix('#3a1b18', '#80452f', Math.max(0, -Math.cos(a)) * 0.8 + r() * 0.2)}" stroke="#140809" stroke-width="1"/>` }
  let brothers = ''
  for (const [x, y, s, f, pose] of [[598, 506, 1.04, -1], [646, 500, 1, 1], [694, 498, 1.04, -1], [732, 502, 0.98, -1], [770, 506, 1.05, -1], [812, 512, 1, -1], [860, 556, 1.12, -1, 'sit'], [904, 540, 1.08, -1], [940, 546, 1.12, -1]])
    brothers += fig(x, y, s, { ...L, f, pose: pose ?? 'stand', staff: x === 732 || x === 940,
      extra: x === 598 ? '<path d="M4,-46 L24,-38" fill="none" stroke-width="6" stroke-linecap="round"/>' : '' })
  // The coat they took from him, over the stones. The colours are the WEB's.
  const coat = `<g transform="translate(${px - 62},${py + 2})">${['#a8473a', '#d9a04e', '#5f7a6c', '#c97a4a', '#7c4a63', '#e0b873'].map((c, i) => `<path d="M${i * 11},-10 C${i * 11 + 4},2 ${i * 11 - 2},14 ${i * 11 + 2},25 L${i * 11 + 13},${24 + (i % 2) * 4} C${i * 11 + 9},13 ${i * 11 + 15},2 ${i * 11 + 11},-11 Z" fill="${c}"/>`).join('')}</g>`
  const C = { ...L, f: -1 }
  return {
    defs: linear('sky', [[0, '#341a26'], [0.4, '#8f4538'], [0.7, '#f0a261']]) + linear('ground', [[0, '#6e3827'], [0.4, '#34181a'], [1, '#100607']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>
      ${glow(150, 400, 560, 290, 1, 'pale')}<circle cx="138" cy="392" r="34" fill="#ffeabf"/>
      ${ridge(404, 16, [[1.2, 1], [2.8, 0.5], [6.3, 0.18]], 2.8, '#a05a42')}${ridge(438, 14, [[0.8, 1], [2.1, 0.5]], 0.9, '#6f3a30')}
      <path d="M0,472 C260,458 640,470 ${W},478 L${W},${H} L0,${H} Z" fill="url(#ground)"/>${glow(170, 480, 420, 40, 0.8)}
      ${beast('camel', 92, 488, 0.82, { ...C, load: '#6b3429' })}${beast('camel', 214, 492, 0.9, { ...C, load: '#8a4730' })}${beast('camel', 350, 496, 0.98, { ...C, load: '#6b3429' })}
      ${fig(152, 494, 0.84, { ...C, pose: 'walk' })}${fig(280, 498, 0.92, { ...C, pose: 'walk', staff: true })}
      ${fig(472, 506, 0.86, { ...L, f: 1, pose: 'walk', lean: -7, fill: '#7a4a35', rim: '#ffe2b0', extra: '' })}
      ${fig(540, 508, 1.04, { ...L, extra: '<path d="M4,-46 L26,-40" fill="none" stroke-width="6" stroke-linecap="round"/><path d="M20,-42 L33,-42 L35,-29 L19,-29 Z"/>' })}
      <ellipse cx="${px}" cy="${py}" rx="82" ry="17" fill="#050203"/>${stones}${coat}${brothers}`,
  }
}

// ── Genesis 41:49 · grain as the sand of the sea ──────────────────────
export function raised() {
  const r = prng(4149), L = { rim: '#ffd694', lx: 1, ro: 0.9 }
  const silo = (x, y, w, h, door = true) => `<path d="M${x - w},${y} C${x - w * 1.02},${y - h * 0.5} ${x - w * 0.72},${y - h * 0.93} ${x},${y - h} C${x + w * 0.72},${y - h * 0.93} ${x + w * 1.02},${y - h * 0.5} ${x + w},${y} Z" fill="url(#clay)"/>
    <path d="M${x - w * 0.02},${y - h} C${x + w * 0.7},${y - h * 0.93} ${x + w},${y - h * 0.5} ${x + w},${y}" fill="none" stroke="#ffd694" stroke-opacity=".8" stroke-width="2"/>
    ${door ? `<rect x="${x - 9}" y="${y - 30}" width="18" height="22" fill="#2a120f"/>` : ''}<ellipse cx="${x}" cy="${y - h + 2}" rx="11" ry="3.6" fill="#2a120f"/>`
  const heap = (x, y, w, h) => {
    let g = ''
    for (let i = 0; i < w * 3.2; i++) { const t = r(), px = x + (r() * 2 - 1) * w * (1 - t) * 0.96, py = y - t * h * 0.95; g += `<circle cx="${n(px)}" cy="${n(py + 1)}" r="${(0.7 + r() * 0.8).toFixed(1)}" fill="${r() > 0.5 ? '#ffe3a3' : '#a8642f'}" opacity="${n(0.4 + r() * 0.5)}"/>` }
    return `<path d="M${x - w},${y} C${x - w * 0.6},${y - h * 0.3} ${x - w * 0.24},${y - h * 0.98} ${x},${y - h} C${x + w * 0.24},${y - h * 0.98} ${x + w * 0.6},${y - h * 0.3} ${x + w},${y} Z" fill="url(#grain)"/>${g}`
  }
  const palm = (x, y, h) => {
    const cx = x + h * 0.08, cy = y - h
    return `<path d="M${x - 4},${y} C${x - 2},${y - h * 0.5} ${cx - 5},${y - h * 0.8} ${cx - 2},${cy} L${cx + 3},${cy} C${cx + 1},${y - h * 0.8} ${x + 5},${y - h * 0.5} ${x + 5},${y} Z" fill="#3a1b17"/>` +
      Array.from({ length: 11 }, (_, i) => { const a = -Math.PI * (0.02 + 0.96 * i / 10), q = h * 0.36, ex = cx + Math.cos(a) * q, ey = cy + Math.sin(a) * q * 0.6 + q * 0.32; return `<path d="M${n(cx)},${n(cy)} Q${n(cx + Math.cos(a) * q * 0.62)},${n(cy + Math.sin(a) * q * 0.85 - 3)} ${n(ex)},${n(ey)} Q${n(cx + Math.cos(a) * q * 0.5)},${n(cy + Math.sin(a) * q * 0.55)} ${n(cx)},${n(cy)} Z" fill="#33201a"/>` }).join('')
  }
  const jar = '<path d="M-12,-92 C-15,-84 -10,-76 0,-76 C10,-76 15,-84 12,-92 Z"/><path d="M9,-52 L13,-80" fill="none" stroke-width="5" stroke-linecap="round"/>'
  const rung = Array.from({ length: 9 }, (_, i) => `M${n(664 + i * 3.6)},${496 - i * 17} l15,3`).join(' ')
  return {
    defs: linear('sky', [[0, '#8a4a3c'], [0.4, '#dd955c'], [0.68, '#fbd796']]) + linear('ground', [[0, '#b26c42'], [0.4, '#6b3526'], [1, '#2a1212']]) +
      linear('clay', [[0, '#6b3627'], [0.55, '#a8623f'], [1, '#e0a267']], 'x1="0" y1="0" x2="1" y2="0"') + linear('grain', [[0, '#ffd98c'], [0.5, '#e2a14f'], [1, '#a05c2c']]) +
      linear('nile', [[0, '#ffe3aa'], [1, '#c98755']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>${glow(860, 250, 620, 330, 0.95, 'pale')}<circle cx="872" cy="226" r="30" fill="#fff6dc"/>
      ${ridge(396, 9, [[1.1, 1], [2.6, 0.5]], 1.9, '#c0774f')}
      <rect y="404" width="${W}" height="26" fill="url(#nile)"/>
      <path d="M176,416 C190,424 236,424 252,414 Z" fill="#3a1b17"/><path d="M212,416 L212,372 C236,384 238,402 234,412 Z" fill="#f7dfb0"/><path d="M212,418 L212,370" stroke="#3a1b17" stroke-width="2"/>
      <path d="M0,426 C300,420 700,420 ${W},428 L${W},${H} L0,${H} Z" fill="url(#ground)"/>
      ${palm(48, 470, 176)}${palm(110, 460, 138)}${palm(960, 462, 158)}
      ${silo(430, 478, 62, 132)}${silo(560, 486, 68, 146)}${silo(700, 494, 74, 158)}${silo(842, 502, 80, 168, false)}
      <path d="M660,500 L${660 + 34},346 M674,502 L${660 + 48},348 ${rung}" fill="none" stroke="#2a120f" stroke-width="3"/>
      ${fig(686, 420, 0.72, { ...L, pose: 'walk', extra: jar })}
      ${heap(250, 540, 150, 104)}${heap(430, 560, 118, 74)}${heap(96, 566, 110, 66)}
      ${fig(566, 560, 1.06, { ...L, pose: 'walk', f: 1, extra: jar })}${fig(642, 566, 1.08, { ...L, pose: 'walk', f: 1, extra: jar })}
      ${fig(352, 588, 1.2, { ...L, f: -1, pose: 'walk', extra: '<path d="M4,-44 L26,-26" fill="none" stroke-width="7" stroke-linecap="round"/><path d="M16,-28 L42,-28 L37,-14 L21,-14 Z"/>' })}
      ${fig(836, 580, 1.48, { ...L, f: -1, fill: '#f0dcb8', rim: '#fff6dc', ro: 1, extraLit: `<path d="${'M-6.5,-66 C-7,-75 7,-76 7,-66 C8,-61 10,-57 9,-51 L-9,-51 C-10,-57 -8,-61 -6.5,-66 Z'}" fill="#2a120f"/><path d="M-8,-50 C-4,-45 4,-45 8,-50" fill="none" stroke="#e0963c" stroke-width="3.6"/><path d="M-4,-40 C-6,-24 -7,-10 -8,0 M5,-38 C5,-24 6,-10 7,0" fill="none" stroke="#b98a5e" stroke-width="1.4"/><path d="M4,-44 L24,-38" stroke="#7a4a35" stroke-width="5" stroke-linecap="round"/>` })}
      ${fig(906, 584, 1.36, { ...L, f: -1, extra: '<path d="M4,-42 L20,-36" fill="none" stroke-width="6" stroke-linecap="round"/>', extraLit: '<path d="M14,-46 L30,-42 L27,-28 L11,-32 Z" fill="#f0dcb8"/>' })}`,
  }
}

// ── Genesis 45:14 · he fell on his brother's neck ─────────────────────
// Everyone else has been sent out (45:1), so: Joseph, Benjamin and ten brothers.
export function reunion() {
  const r = prng(4514), jx = 372, fy = 540
  const column = (x, w, top, o) => `<g opacity="${o}"><rect x="${x - w}" y="${top}" width="${w * 2}" height="${520 - top}" fill="url(#shaft)"/>
    <path d="M${x - w},${top + 4} C${x - w * 1.2},${top - 40} ${x - w * 1.9},${top - 60} ${x - w * 2},${top - 84} L${x + w * 2},${top - 84} C${x + w * 1.9},${top - 60} ${x + w * 1.2},${top - 40} ${x + w},${top + 4} Z" fill="url(#shaft)"/>
    ${[0, 1, 2].map(i => `<path d="M${x - w},${top + 8 + i * 7} h${w * 2}" stroke="#d98c52" stroke-opacity=".5" stroke-width="2.4"/>`).join('')}
    ${[-0.6, -0.2, 0.2, 0.6].map(k => `<path d="M${x + k * w},${top + 34} L${x + k * w},516" stroke="#0b0405" stroke-opacity=".35" stroke-width="2"/>`).join('')}
    <path d="M${x - w * 1.5},520 L${x + w * 1.5},520 L${x + w * 1.3},506 L${x - w * 1.3},506 Z" fill="#2a1312"/></g>`
  let motes = ''
  for (let i = 0; i < 70; i++) { const t = r(); motes += `<circle cx="${n(lerp(150, 380, t) + (r() - 0.5) * (70 + 170 * t))}" cy="${n(lerp(40, 500, t))}" r="${n(0.6 + r() * 1.3)}" fill="#ffe9bf" opacity="${n(0.2 + r() * 0.6)}"/>` }
  // Two people holding each other, heads on each other's necks
  const pair = (c, dx, dy, o) => `<g transform="translate(${jx + dx},${fy + dy}) scale(2.05)" fill="${c}" stroke="${c}" stroke-width="0" opacity="${o}">
    <path d="M-10,-55 C-20,-50 -23,-34 -22,-22 C-22,-12 -25,-4 -26,1 L-1,1 L1,-50 Z"/><path d="M9,-53 C19,-49 22,-34 21,-22 C21,-12 25,-4 26,1 L0,1 L-1,-49 Z"/>
    <path d="M-11,-55 C-13,-66 -4,-73 3,-67 C8,-62 7,-54 1,-50 Z"/></g>`
  let brothers = ''
  for (const [x, y, s, f, pose, lean] of [[642, 508, 1.26, -1], [690, 504, 1.22, -1], [736, 506, 1.26, 1], [784, 502, 1.22, -1], [838, 506, 1.28, -1], [890, 504, 1.22, 1], [668, 548, 1.4, -1, 'stand', 6], [746, 552, 1.42, -1, 'sit'], [838, 554, 1.42, -1], [916, 552, 1.4, -1, 'stand', 5]])
    brothers += fig(x, y, s, { f, pose: pose ?? 'stand', lean: lean ?? 0, lx: -1.1, rim: '#e8a263', ro: 0.75, fill: '#1c0d0e' })
  return {
    defs: linear('wall', [[0, '#1c0c10'], [0.8, '#43211d']]) + linear('shaft', [[0, '#8a4d33'], [0.45, '#4d2720'], [1, '#1c0c0e']], 'x1="0" y1="0" x2="1" y2="0"') +
      linear('floor', [[0, '#5a2d22'], [1, '#180a0b']]) + linear('beam', [[0, '#ffe9bf', 0.75], [1, '#f0a860', 0.1]]),
    body: `<rect width="${W}" height="${H}" fill="url(#wall)"/>
      <path d="M96,26 L196,26 L196,92 L96,92 Z" fill="#fff0cc"/>${[116, 136, 156, 176].map(x => `<path d="M${x},26 V92" stroke="#2a1312" stroke-width="5"/>`).join('')}${glow(146, 58, 170, 130, 1, 'pale')}
      ${column(520, 24, 150, 0.75)}${column(706, 24, 150, 0.7)}${column(886, 24, 150, 0.6)}
      <path d="M0,500 L${W},500 L${W},${H} L0,${H} Z" fill="url(#floor)"/>
      ${Array.from({ length: 12 }, (_, i) => `<path d="M${n(jx + (i - 4) * 74)},500 L${n(jx + (i - 4) * 150)},${H}" stroke="#0c0506" stroke-opacity=".35" stroke-width="1.6"/>`).join('')}<path d="M0,540 H${W}" stroke="#0c0506" stroke-opacity=".3" stroke-width="1.6"/>
      <g filter="url(#b10)"><path d="M96,30 L196,30 L560,560 L220,560 Z" fill="url(#beam)" opacity=".6"/></g>
      ${glow(jx, 544, 250, 44, 1, 'pale')}${motes}
      ${column(46, 38, 128, 1)}
      <ellipse cx="${jx + 12}" cy="${fy + 3}" rx="74" ry="9" fill="#0c0506" opacity=".6" filter="url(#b5)"/>
      ${pair('#fff0cc', -2.4, -2.2, 0.95)}${pair('#3a1b17', 0, 0, 1)}
      <g transform="translate(${jx},${fy}) scale(2.05)"><path d="M-10,-55 C-20,-50 -23,-34 -22,-22 C-22,-12 -25,-4 -26,1 L-1,1 L1,-50 Z" fill="#ecd3a8"/><path d="M-11,-55 C-13,-66 -4,-73 3,-67 C8,-62 7,-54 1,-50 Z" fill="#2a1211"/>
        <path d="M4,-55 C2,-66 12,-72 17,-64 C20,-57 15,-51 9,-50 Z" fill="#4a231c"/><path d="M-15,-46 C-4,-42 8,-42 17,-40 L16,-34 C6,-36 -6,-36 -17,-38 Z" fill="#dcbd8c"/><path d="M16,-48 C8,-52 -6,-52 -13,-47" fill="none" stroke="#5a2d22" stroke-width="5" stroke-linecap="round"/>
        <path d="M-13,-34 C-14,-20 -17,-8 -18,0 M-6,-34 C-6,-20 -8,-8 -8,0" fill="none" stroke="#a87c52" stroke-width="1.2"/></g>
      ${brothers}`,
  }
}

// ── Genesis 49:2 · hear, you sons of Jacob ────────────────────────────
export function blessing() {
  const bx = 430, by = 470
  const L = { fill: '#1c0d0e', rim: '#f0a860', ro: 0.8 }
  // Six behind the bed, three at each side; every lit edge turns to the lamp
  const lamp = [560, 330]
  let back = '', front = ''
  for (const [x, y, s] of [[232, 452, 1.5], [300, 444, 1.46], [512, 440, 1.46], [612, 442, 1.5], [676, 448, 1.46], [738, 456, 1.52]]) back += fig(x, y, s, { ...L, f: x < bx ? 1 : -1, lx: x < lamp[0] ? 1.2 : -1.2 })
  for (const [x, y, s] of [[70, 566, 1.95], [150, 540, 1.8], [812, 520, 1.7], [866, 552, 1.84], [930, 580, 2]]) front += fig(x, y, s, { ...L, f: x < bx ? 1 : -1, lx: x < lamp[0] ? 1.1 : -1.1 })
  front += fig(716, 566, 1.72, { ...L, f: -1, pose: 'sit', lx: -1.1 })
  const bed = `<path d="M${bx - 156},${by + 8} L${bx + 200},${by + 8} L${bx + 200},${by + 24} L${bx - 156},${by + 24} Z" fill="#5a2d20"/><path d="M${bx - 156},${by + 8} H${bx + 200}" stroke="#ffcf94" stroke-opacity=".7" stroke-width="2"/>
    ${[-146, 178].map(d => `<path d="M${bx + d},${by + 22} L${bx + d + 14},${by + 22} L${bx + d + 11},${by + 78} L${bx + d + 3},${by + 78} Z" fill="#3a1b16"/>`).join('')}
    <path d="M${bx - 156},${by + 10} L${bx - 156},${by - 66} C${bx - 156},${by - 78} ${bx - 142},${by - 78} ${bx - 141},${by - 66} L${bx - 141},${by + 10} Z" fill="#5a2d20"/>
    <path d="M${bx - 138},${by + 8} C${bx - 134},${by - 14} ${bx - 60},${by - 12} ${bx + 20},${by - 10} C${bx + 100},${by - 10} ${bx + 180},${by - 8} ${bx + 196},${by + 8} Z" fill="#8a5a42"/>`
  // Israel, sitting up on the bed with one hand raised
  const israel = `<g transform="translate(${bx - 84},${by - 4}) scale(1.75)">
    ${['#ffe6b8', '#c9a076'].map((c, i) => `<g transform="translate(${i ? 0 : 1.6},${i ? 0 : -1})" fill="${c}"><path d="M-12,-44 C-20,-38 -22,-16 -22,3 L72,4 C80,2 78,-10 66,-12 C46,-15 28,-14 18,-18 C15,-26 14,-34 12,-40 C10,-45 6,-47 2,-47 Z"/></g>`).join('')}
    <path d="M6,-40 C16,-42 24,-50 30,-60" fill="none" stroke="#c9a076" stroke-width="6.5" stroke-linecap="round"/><circle cx="31.5" cy="-63" r="3.6" fill="#a8704a"/>
    <path d="M-7,-55 C-8,-66 8,-67 8,-56 C9,-51 10,-48 9,-43 L-10,-43 C-11,-48 -8,-51 -7,-55 Z" fill="#7a4a35"/><path d="M1,-52 C8,-52 11,-46 9,-36 C6,-30 1,-34 0,-42 Z" fill="#efe0c8"/>
    <path d="M-10,-28 C-6,-14 6,-6 26,-4 M20,-16 C34,-10 50,-8 68,-6" fill="none" stroke="#8a6246" stroke-width="1.4"/></g>`
  return {
    defs: linear('wall', [[0, '#180a0d'], [1, '#4a231c']]) + linear('floor', [[0, '#43201a'], [1, '#120607']]),
    body: `<rect width="${W}" height="${H}" fill="url(#wall)"/>
      ${glow(lamp[0], lamp[1], 470, 330, 1)}
      ${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${i * 170 - 20},0 L${i * 170 + 6},0 L${i * 170 + 6},26 L${i * 170 - 20},26 Z" fill="#0c0506"/>`).join('')}<path d="M0,26 H${W} V38 H0 Z" fill="#12080a"/>
      <rect x="818" y="92" width="76" height="96" fill="#1a1024"/><g>${[[838, 116], [862, 108], [878, 138], [848, 160], [870, 172], [830, 146]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${STAR}"/>`).join('')}</g><rect x="818" y="92" width="76" height="96" fill="none" stroke="#0e0507" stroke-width="7"/>
      <path d="M0,446 L${W},446 L${W},${H} L0,${H} Z" fill="url(#floor)"/>${glow(bx + 90, 520, 420, 70, 0.8)}
      ${back}
      <path d="M${lamp[0] - 3},${by + 60} L${lamp[0] - 2},${lamp[1] + 14} L${lamp[0] + 2},${lamp[1] + 14} L${lamp[0] + 3},${by + 60} Z" fill="#2a1211"/><path d="M${lamp[0] - 17},${lamp[1] + 5} C${lamp[0] - 12},${lamp[1] + 18} ${lamp[0] + 12},${lamp[1] + 18} ${lamp[0] + 19},${lamp[1] + 3} Z" fill="#7a4029"/>
      ${bed}${israel}
      ${glow(...lamp, 130, 120, 1, 'pale')}${flame(lamp[0] + 6, lamp[1] + 5, 0.62)}
      ${front}`,
  }
}
