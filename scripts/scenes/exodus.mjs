// Exodus: the Bush, the Passover, the Sea, the Ten Words, the Calf, the Tabernacle
import {
  W, H, INK, FIRE, n, lerp, mix, prng, linear, glow, ridge, stars, flame, fig, beast, plume,
} from './kit.mjs'

const poly = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)},${n(y)}`).join(' ')
const limb = (d, w = 6) => `<path d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

/** One tongue of fire from (x, y) to its tip, `w` wide at the root and bent by `k`. */
const lick = (x, y, tx, ty, w, k, fill) => {
  const at = (t, o) => `${n(lerp(x, tx, t) + o)},${n(lerp(y, ty, t))}`
  return `<path d="M${at(0, 0)} C${at(0.02, -w * 1.1)} ${at(0.34, -w - k)} ${at(0.6, k * 0.7 - w * 0.2)} C${at(0.78, k)} ${at(0.9, k * 0.5)} ${at(1, 0)} C${at(0.84, k + w * 0.5)} ${at(0.62, k + w * 0.9)} ${at(0.42, w - k * 0.3)} C${at(0.22, w * 1.2 - k * 0.4)} ${at(0.02, w * 1.1)} ${at(0, 0)} Z" fill="${fill}"/>`
}

// ── Exodus 3:6 · Moses hid his face ───────────────────────────────────
// "The bush burned with fire, and the bush was not consumed": the leaves stay green.
export function bush() {
  const r = prng(306), bx = 648, by = 502
  let wood = '', leaves = ''
  const grow = (x, y, a, len, w, depth) => {
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len
    wood += `<path d="M${n(x)},${n(y)} Q${n((x + ex) / 2 + (r() - 0.5) * len * 0.35)},${n((y + ey) / 2 + (r() - 0.5) * len * 0.2)} ${n(ex)},${n(ey)}" stroke-width="${n(w)}"/>`
    if (depth < 3) for (let i = 0; i < 4; i++) {
      const t = 0.25 + r() * 0.85, px = lerp(x, ex, t) + (r() - 0.5) * 20, py = lerp(y, ey, t) + (r() - 0.5) * 18
      leaves += `<ellipse cx="${n(px)}" cy="${n(py)}" rx="${n(4 + r() * 3)}" ry="${n(1.9 + r())}" transform="rotate(${n(r() * 180)} ${n(px)} ${n(py)})" fill="${mix('#3f5a2c', '#b9c46a', r())}"/>`
    }
    if (depth) for (const k of [-1, 1, ...(r() > 0.55 ? [0.1] : [])]) { const b = a + k * (0.28 + r() * 0.3); grow(ex, ey, lerp(b, -1.57, 0.2), len * (0.72 + r() * 0.16), w * 0.64, depth - 1) }
  }
  for (const a of [-2.5, -2.1, -1.72, -1.36, -1.0, -0.62]) grow(bx + (a + 1.57) * 12, by, a, 52 + r() * 12, 7, 4)
  // The fire comes "out of the middle of" it: every tongue is rooted at the stem
  let back = '', heart = '', among = ''
  for (let i = 0; i < 21; i++) {
    const t = ((i * 8) % 21) / 20 * 2 - 1, tall = (1 - Math.pow(Math.abs(t), 1.6)) * 190 + r() * 60, k = (r() - 0.5) * 34
    back += lick(bx + t * 46, by - 16 - Math.abs(t) * 12, bx + t * 158 + k * 0.4, by - 118 - tall, 24 + r() * 14, k, i % 3 ? '#e58a45' : '#d9713a')
    if (i % 2) heart += lick(bx + t * 34, by - 22, bx + t * 108, by - 70 - tall * 0.66, 12 + r() * 8, k * 0.6, i % 4 === 1 ? '#fbdc9c' : '#f6b565')
  }
  for (let i = 0; i < 16; i++) { const t = r() * 2 - 1, x = bx + t * 120, y = by - 60 - (1 - t * t) * r() * 90; among += lick(x, y, x + t * 14, y - 40 - r() * 46, 5 + r() * 4, (r() - 0.5) * 14, '#ffcf82') }
  let sparks = '', stones = ''
  for (let i = 0; i < 46; i++) { const t = r(); sparks += `<circle cx="${n(bx + (r() - 0.5) * (200 - 90 * t))}" cy="${n(by - 210 - t * 200)}" r="${n(0.7 + r() * 1.3)}" fill="#ffd592" opacity="${n(0.8 - 0.6 * t)}"/>` }
  for (let i = 0; i < 64; i++) { const y = 516 + Math.pow(r(), 1.2) * 80, x = r() * W, w = (3 + r() * 9) * (y - 440) / 90; stones += `<path d="M${n(x - w)},${n(y)} C${n(x - w)},${n(y - w * 0.8)} ${n(x + w * 0.7)},${n(y - w * 0.9)} ${n(x + w)},${n(y)} Z" fill="${mix('#150909', '#4a251d', r())}"/>` }
  const L = { lx: 1, rim: '#ffc27a', ro: 0.95 }
  const sandal = (x, y, a) => `<g transform="translate(${x},${y}) rotate(${a})"><ellipse cx="-2" cy="4" rx="19" ry="4" fill="#120708" opacity=".7"/><path d="M-16,0 C-16,-6 -6,-4 0,-5 C8,-7 17,-6 17,0 C17,6 8,5 0,3.6 C-6,3 -16,6 -16,0 Z" fill="#b8743f" stroke="#ffd592" stroke-width="1"/><path d="M-10,-4 Q-6,-14 0,2 M4,-5 Q10,-13 11,4" fill="none" stroke="#2a1210" stroke-width="2.4"/></g>`
  let flock = ''
  for (const [x, y, s, f] of [[62, 494, 0.9, 1], [124, 486, 0.84, 1], [186, 498, 0.94, -1], [96, 518, 1.06, 1], [244, 490, 0.88, 1], [30, 524, 1.08, 1], [170, 528, 1.12, 1]]) flock += beast('sheep', x, y, s * 1.1, { ...L, f, fill: '#38201d', ro: 0.75 })
  return {
    defs: linear('sky', [[0, '#120a17'], [0.45, '#33161f'], [0.8, '#6d3630']]) + linear('mount', [[0, '#40212a'], [1, '#20100f']]) + linear('ground', [[0, '#4d261d'], [1, '#110708']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(307, 420, 330)}
      ${ridge(436, 16, [[1.2, 1], [3.1, 0.5], [7.1, 0.16]], 2.2, '#4a2427')}
      <path d="M300,480 L372,420 L402,404 L452,330 L486,306 L520,246 L552,222 L590,150 L616,128 L640,140 L668,122 L700,160 L738,214 L770,232 L812,300 L858,336 L902,404 L960,440 L1010,480 Z" fill="url(#mount)"/>
      <path d="M616,128 L604,196 L560,270 L548,340 M668,122 L690,220 L742,300 L760,400 M520,246 L500,330 L448,410 M812,300 L820,380" fill="none" stroke="#12080b" stroke-opacity=".5" stroke-width="3"/>
      ${ridge(474, 9, [[0.8, 1], [2.4, 0.5]], 0.4, '#2c1413')}
      <path d="M0,492 C260,478 720,480 ${W},490 L${W},${H} L0,${H} Z" fill="url(#ground)"/>
      ${glow(bx, by - 90, 420, 330, 1)}${glow(bx, by + 8, 470, 62, 1)}${stones}
      ${flock}
      <g filter="url(#b10)" opacity=".85">${back}</g><g opacity=".9">${back}</g><g opacity=".92">${heart}</g>${glow(bx, by - 96, 150, 140, 0.75, 'pale')}
      <g fill="none" stroke="#2b1210" stroke-linecap="round">${wood}</g>${leaves}<g filter="url(#b2)" opacity=".85">${among}</g>${sparks}
      <path d="M314,566 L452,554" stroke="#e0a56c" stroke-width="5" stroke-linecap="round"/><path d="M314,567.6 L452,555.6" stroke="#2a1210" stroke-width="4.4" stroke-linecap="round"/>
      ${sandal(478, 532, -10)}${sandal(500, 543, 8)}
      <ellipse cx="350" cy="541" rx="66" ry="7" fill="#000" opacity=".45" filter="url(#b5)"/>
      ${fig(372, 540, 2.2, { ...L, lean: -5, extra: limb('M2,-49 L17,-52 L9,-66', 6.4) + limb('M-4,-48 L13,-46 L12,-60', 5.6) })}`,
  }
}

// ── Exodus 12:28 · blood on the lintel and the two doorposts ───────────
// The month began at the new moon, so on its fourteenth evening the moon is full.
export function passover() {
  const r = prng(1228), RED = '#a3201f'
  const strokes = (x, y, w, h, k) => {     // brushed on with hyssop, so it is not neat
    let s = ''
    const dab = (x0, y0, x1, y1, m) => { for (let i = 0; i < m; i++) { const j = () => (r() - 0.5) * 9 * k; s += `<path d="M${n(x0 + j())},${n(y0 + j())} L${n(x1 + j())},${n(y1 + j())}" stroke="${mix(RED, '#6d0f14', r())}" stroke-width="${n((2 + r() * 4) * k)}" stroke-linecap="round" opacity=".9"/>` } }
    dab(x - w * 0.78, y - h - 9 * k, x + w * 0.78, y - h - 9 * k, 9)
    for (const side of [-1, 1]) dab(x + side * (w + 8 * k), y - h * 0.92, x + side * (w + 8 * k), y - h * 0.42, 7)
    for (let i = 0; i < 6; i++) { const px = x + (r() < 0.5 ? -1 : 1) * (w + 8 * k) + (r() - 0.5) * 8 * k, py = y - h * 0.45; s += `<path d="M${n(px)},${n(py)} v${n((8 + r() * 26) * k)}" stroke="${RED}" stroke-width="${n(1.5 * k)}" stroke-linecap="round"/>` }
    return s
  }
  // A flat-roofed brick house: its doorway open and lit, its frame of timber
  const house = (x0, x1, top, y, door, dw, dh, k) => {
    let bricks = ''
    for (let i = 0; i < (x1 - x0) * (y - top) / 1500; i++) { const bx = lerp(x0 + 10, x1 - 30, r()), by = lerp(top + 14, y - 10, r()); bricks += `<path d="M${n(bx)},${n(by)} h${n(18 * k)} v${n(7 * k)}" fill="none" stroke="#1a0c10" stroke-opacity=".4" stroke-width="1.1"/>` }
    const t = 16 * k
    return `<path d="M${x0},${y} L${x0 + 6 * k},${top} L${x1 - 6 * k},${top} L${x1},${y} Z" fill="url(#brick)"/>${bricks}
      <path d="M${x0 + 2 * k},${top + 9 * k} L${x0 + 2 * k},${top - 5 * k} H${x1 - 2 * k} V${top + 9 * k} Z" fill="#5b3338"/><path d="M${x0 + 2 * k},${top - 5 * k} H${x1 - 2 * k}" stroke="#d9c3c0" stroke-opacity=".6" stroke-width="${n(1.8 * k)}"/>
      <rect x="${door - dw - t}" y="${y - dh - t}" width="${2 * dw + 2 * t}" height="${dh + t}" fill="#7a4a35"/><rect x="${door - dw}" y="${y - dh}" width="${2 * dw}" height="${dh}" fill="url(#hearth)"/>
      <path d="M${door - dw - t},${y - dh} H${door - dw} M${door + dw},${y - dh} H${door + dw + t}" stroke="#2a1312" stroke-width="${n(1.6 * k)}"/>${strokes(door, y, dw, dh, k)}`
  }
  const G = { rim: '#ffc27a', ro: 0.95 }
  const hyssop = [-3, -2, -1, 0, 1, 2, 3].map(k => {       // thin twigs, small paired leaves, wet at the tips
    const l = 31 - Math.abs(k) * 2.6, at = t => [20 + k * 2.9 * t * t, -78 - l * t]
    return `<path d="M20,-78 Q${n(20 + k * 0.3)},${n(-78 - l * 0.5)} ${at(1).map(n).join(',')}" fill="none" stroke="#39431f" stroke-width=".9"/>` +
      [0.4, 0.55, 0.7, 0.85, 1].map(t => { const [x, y] = at(t), c = t === 1 ? '#a3201f' : k % 2 ? '#a9b56a' : '#6f7d42'; return [-1, 1].map(q => `<ellipse cx="${n(x + q * 1.1)}" cy="${n(y)}" rx="1.3" ry=".62" transform="rotate(${q * -38} ${n(x + q * 1.1)} ${n(y)})" fill="${c}"/>`).join('') }).join('')
  }).join('')
  const bowl = '<path d="M13,-42 L35,-42 C34,-33 29,-30 24,-30 C19,-30 14,-33 13,-42 Z"/>'
  const spill = (x, y, w, h, o) => `<path d="M${x - w},${y} L${x + w},${y} L${x + w * 2.1},${y + h} L${x - w * 2.1},${y + h} Z" fill="#ffb568" opacity="${o}" filter="url(#b10)"/>`
  const dx = 612, fy = 524
  return {
    defs: linear('sky', [[0, '#17101f'], [0.5, '#4b2a3a'], [0.85, '#a8645a']]) + linear('brick', [[0, '#53303a'], [1, '#2a1418']]) +
      linear('hearth', [[0, '#f0a358'], [0.6, '#ffd592'], [1, '#e2894a']]) + linear('ground', [[0, '#4a2826'], [1, '#12080a']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(1229, 260, 300)}
      ${glow(178, 176, 230, 210, 0.75, 'pale')}<circle cx="178" cy="176" r="38" fill="#fff3da"/><g fill="#dcbf9c" opacity=".55" filter="url(#b2)"><path d="M150,166 C158,148 182,146 190,158 C196,170 182,172 176,180 C170,192 156,192 151,182 Z"/><ellipse cx="196" cy="190" rx="7" ry="5"/></g>
      ${ridge(424, 7, [[1.1, 1], [2.9, 0.5]], 1.2, '#5b3038')}
      <path d="M0,452 C300,444 700,446 ${W},450 L${W},${H} L0,${H} Z" fill="url(#ground)"/>
      ${house(16, 118, 394, 456, 70, 9, 34, 0.4)}${house(136, 262, 380, 464, 204, 12, 44, 0.52)}${house(282, 436, 350, 478, 366, 17, 62, 0.7)}
      ${spill(70, 456, 10, 12, 0.5)}${spill(204, 464, 13, 18, 0.5)}${spill(366, 478, 18, 28, 0.5)}
      ${fig(331, 482, 0.88, { ...G, lx: 1, extra: limb('M4,-48 L18,-66 L20,-82', 5) })}${fig(180, 467, 0.6, { ...G, lx: 1, extra: limb('M4,-48 L18,-66 L20,-80', 5) })}
      ${house(462, 1016, 226, fy, dx, 52, 194, 1.25)}
      <rect x="820" y="318" width="60" height="42" fill="#f0a358"/><path d="M840,318 v42 M860,318 v42 M820,318 h60 v42 h-60 Z" fill="none" stroke="#2a1312" stroke-width="5"/>
      ${glow(dx, fy - 90, 170, 160, 0.5)}${spill(dx, fy, 50, 76, 0.62)}
      ${fig(590, fy - 10, 1.36, { fill: '#7a3b26', ro: 0 })}${fig(632, fy - 8, 0.9, { fill: '#6b3121', ro: 0, f: -1 })}
      <ellipse cx="500" cy="${fy + 32}" rx="54" ry="6" fill="#000" opacity=".4" filter="url(#b5)"/>
      ${fig(508, fy + 32, 2.02, { ...G, lx: 1, extra: limb('M4,-49 L16,-62 L20,-79', 5.6), extraLit: hyssop + '<path d="M17,-82 L23.4,-81" stroke="#ffc27a" stroke-width="1.6"/>' })}
      ${fig(716, fy + 36, 1.36, { ...G, f: -1, lx: -1.2, extra: limb('M4,-48 L20,-40', 6) + bowl, extraLit: `<ellipse cx="24" cy="-42" rx="10.5" ry="2.6" fill="${RED}"/>` })}
      ${fig(792, fy + 32, 1.9, { ...G, f: -1, lx: -1.1, extra: '<path d="M4,-50 C18,-50 20,-36 8,-32 Z"/>' })}`,
  }
}

// ── Exodus 14:22 · the waters were a wall to them ─────────────────────
// The pillar has moved behind them (14:19), so it is the light they walk by.
export function sea() {
  const r = prng(1422), vx = 724, vy = 262
  const wall = (pts, id) => `<path d="${poly(pts)} Z" fill="url(#${id})"/>`
  const left = [[694, 300], [694, 158], [-80, -250], [-80, 568]], right = [[762, 300], [762, 158], [1080, -170], [1080, 520]]
  // Everything on a wall lies on a line to the vanishing point; t is how near it is
  const at = (side, t, h) => { const [b, a, c, d] = side < 0 ? left : right, q = t * t; return [lerp(b[0], d[0], q), lerp(lerp(b[1], d[1], q), lerp(a[1], c[1], q), h)] }
  let water = '', foam = ''
  for (const side of [-1, 1]) {
    for (let i = 0; i < 120; i++) {                       // currents, running along the wall
      const h = r() * 0.98, t0 = r() * 0.95, t1 = Math.min(1, t0 + 0.05 + r() * 0.2), wob = (r() - 0.5) * 0.03
      const [x0, y0] = at(side, t0, h), [x1, y1] = at(side, (t0 + t1) / 2, h + wob), [x2, y2] = at(side, t1, h)
      water += `<path d="M${n(x0)},${n(y0)} Q${n(x1)},${n(y1)} ${n(x2)},${n(y2)}" fill="none" stroke="${r() > 0.4 ? '#f3c793' : '#0a1015'}" stroke-opacity="${((1 - t0) * 0.42 + 0.06).toFixed(2)}" stroke-width="${n(0.6 + t1 * 3)}" stroke-linecap="round"/>`
    }
    for (let i = 0; i < 520; i++) {                       // the crest, blown back by the wind
      const t = Math.pow(r(), 0.7), [x, y] = at(side, t, 1), k = 0.2 + t * 1.5
      foam += `<circle cx="${n(x + (r() - 0.5) * 20 * k)}" cy="${n(y + (r() - 0.6) * 20 * k)}" r="${n((1 + r() * r() * 8) * k)}" fill="${mix('#fbe0b8', '#8f9a9a', t)}" opacity="${n(0.2 + r() * 0.4)}"/>`
    }
    for (let i = 0; i < 90; i++) {                        // and spray along the foot
      const t = r(), [x, y] = at(side, t, 0), k = 0.2 + t * 1.3
      foam += `<circle cx="${n(x + (r() - 0.5) * 12 * k)}" cy="${n(y - r() * 7 * k)}" r="${n((1 + r() * 4) * k)}" fill="#e8c8a0" opacity="${n(0.12 + r() * 0.22)}"/>`
    }
  }
  let ripples = ''
  for (let i = 0; i < 90; i++) { const y = 306 + Math.pow(r(), 1.5) * 290, k = (y - vy) / 320, x = vx + (r() - 0.62) * 1500 * k, w = (14 + r() * 60) * k; ripples += `<path d="M${n(x - w)},${n(y)} q${n(w)},${n(-5 * k)} ${n(2 * w)},0" fill="none" stroke="${r() > 0.5 ? '#0d0708' : '#b9764a'}" stroke-opacity=".34" stroke-width="${n(0.6 + 2 * k)}"/>` }
  // People, flocks and what they carry, from the far end to the near. Lit from behind.
  const size = y => (y - vy) / 150, G = { rim: '#ffd9a0', ro: 0.95, lx: 0.9, f: -1 }
  const bundle = '<path d="M-16,-60 C-22,-74 -6,-82 4,-76 C10,-70 4,-58 -4,-56 Z"/>'
  const crowd = []
  for (let i = 0; i < 74; i++) {
    const y = 304 + Math.pow(i / 74, 1.5) * 112, k = (y - vy) / 320, x = vx - 6 + (r() - 0.66) * 640 * k
    crowd.push([y, r() < 0.12 ? beast('donkey', x, y, size(y), { ...G, load: '#4a2620' }) : fig(x, y, size(y) * (r() < 0.2 ? 0.62 : 0.95 + r() * 0.1), { ...G, pose: 'walk', staff: r() < 0.16, extra: r() < 0.3 ? bundle : '' })])
  }
  const put = (x, y, o = {}, k = 1) => crowd.push([y, `<ellipse cx="${x - 26 * size(y)}" cy="${y + 5 * size(y)}" rx="${n(36 * size(y))}" ry="${n(4 * size(y))}" fill="#000" opacity=".4" filter="url(#b2)"/>` + fig(x, y, size(y) * k, { ...G, pose: 'walk', ...o })])
  const herd = (kind, x, y, o = {}) => crowd.push([y, beast(kind, x, y, size(y) * (kind === 'sheep' ? 1.05 : 1), { ...G, ...o })])
  put(608, 432, { extra: bundle }); put(566, 440); put(540, 444, {}, 0.6); put(690, 446, { staff: true }); put(646, 452, { extra: bundle }); put(748, 440); put(790, 452, { extra: bundle })
  herd('donkey', 908, 474, { load: '#5a2d24' }); put(778, 484, { staff: true })
  for (const [x, y] of [[600, 520], [642, 530], [566, 534], [684, 522], [616, 546], [664, 552]]) herd('sheep', x, y, { fill: '#38201d' })
  put(742, 548, { staff: true })
  put(112, 566, { extra: bundle }); put(180, 574, { staff: true }); put(60, 578, {}, 0.62)
  // Joseph's coffin, on poles between four bearers (13:19)
  const cy = 520, cs = size(cy), cx = 398
  const bearer = (x, y) => fig(x, y, cs, { ...G, pose: 'walk', extra: limb('M4,-48 L12,-58', 5) })
  crowd.push([cy, `<ellipse cx="${cx - 20}" cy="${cy + 12}" rx="150" ry="9" fill="#000" opacity=".42" filter="url(#b5)"/>${bearer(cx - 84, cy - 8)}${bearer(cx + 104, cy - 8)}
    <g transform="translate(${cx},${cy - 62 * cs})"><path d="M-128,-1 H150" stroke="#2a1210" stroke-width="6"/><path d="M-72,-3 L-68,-40 C-50,-52 -34,-50 -20,-42 L88,-36 L92,-3 Z" fill="#ffd9a0"/><path d="M-73,-2 L-69,-38 C-50,-50 -34,-48 -20,-40 L87,-34 L91,-2 Z" fill="#6b3524"/>
    ${[-8, 22, 52].map(x => `<path d="M${x},-39 L${x + 2},-3" stroke="#d99a55" stroke-width="4.5"/>`).join('')}<path d="M-70,-20 H90" stroke="#3a1a15" stroke-width="2"/><path d="M-128,5 H150" stroke="#4a231b" stroke-width="6" stroke-linecap="round"/></g>${bearer(cx - 104, cy + 6)}${bearer(cx + 124, cy + 6)}`])
  crowd.sort((a, b) => a[0] - b[0])
  let fire = ''
  for (let i = 0; i < 70; i++) { const t = i / 70, y = 300 - t * 330; fire += `<circle cx="${n(728 + Math.sin(t * 9) * 8 + (r() - 0.5) * 24)}" cy="${n(y)}" r="${n(20 + 24 * t * r() + t * 16)}" fill="${mix('#ffe9b8', '#7a4a44', Math.min(1, t * 1.25))}" opacity="${n(0.75 - 0.35 * t)}"/>` }
  let wind = ''
  for (let i = 0; i < 26; i++) { const x = r() * 760 + 120, y = r() * 130; wind += `<path d="M${n(x)},${n(y)} q-60,${n(6 + r() * 10)} ${n(-120 - r() * 90)},${n(2 + r() * 8)}" fill="none" stroke="#e8c8a0" stroke-opacity="${(0.05 + r() * 0.12).toFixed(2)}" stroke-width="${n(0.8 + r() * 1.8)}"/>` }
  return {
    defs: linear('sky', [[0, '#0b0810'], [0.6, '#2a1620']]) +
      linear('wl', [[0, '#e3a56c'], [0.1, '#8a6a58'], [0.32, '#33454c'], [1, '#0f191f']], 'x1="0.9" y1="0.6" x2="0" y2="0.5"') +
      linear('wr', [[0, '#e3a56c'], [0.14, '#8a6a58'], [0.45, '#33454c'], [1, '#0f191f']], 'x1="0" y1="0.6" x2="1" y2="0.5"') +
      linear('bed', [[0, '#e6a466'], [0.25, '#8a5036'], [1, '#26110f']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(1423, 200, 220)}${wind}
      ${glow(728, 200, 300, 330, 1)}<g filter="url(#b10)">${fire}</g>${glow(728, 262, 80, 130, 1, 'pale')}
      <path d="M694,298 L762,298 L1080,518 L1080,640 L-80,640 L-80,566 Z" fill="url(#bed)"/>${ripples}
      ${wall(left, 'wl')}${wall(right, 'wr')}${water}<g filter="url(#b2)">${foam}</g>
      ${glow(728, 306, 260, 60, 1, 'pale')}
      ${crowd.map(c => c[1]).join('')}`,
  }
}

// ── Exodus 20:21 · the thick darkness where God was ───────────────────
export function commandments() {
  const r = prng(2021), px = 560, py = 150
  const slope = [[70, 500], [150, 452], [196, 440], [262, 372], [308, 356], [352, 296], [404, 262], [436, 208], [486, 176], [520, 138], [560, 122], [604, 134], [640, 168], [690, 190], [728, 246], [790, 286], [826, 340], [884, 372], [930, 432], [1010, 478]]
  // Its faces, each side of the ridges that run down from the summit
  const FACES = [[[560, 122], [520, 138], [486, 176], [470, 262], [430, 330], [402, 500], [520, 500], [536, 380], [514, 300], [548, 216]], [[436, 208], [404, 262], [352, 296], [336, 372], [280, 430], [250, 500], [352, 500], [376, 400], [412, 330]], [[262, 372], [196, 440], [150, 452], [90, 500], [196, 500], [232, 446]],
    [[640, 168], [604, 134], [590, 220], [626, 300], [612, 392], [650, 500], [752, 500], [712, 402], [690, 318], [664, 250]], [[728, 246], [690, 190], [722, 316], [766, 400], [792, 500], [884, 500], [830, 404], [776, 340]], [[884, 372], [826, 340], [872, 430], [900, 500], [968, 500], [918, 434]]]
  const crags = FACES.map((f, i) => `<path d="${poly(f)} Z" fill="url(#face)" opacity="${i < 3 ? 0.62 : 0.4}"/>`).join('')
  // "Its smoke ascended like the smoke of a furnace" (19:18): lit below, black above
  const puffs = []
  for (let i = 0; i < 380; i++) {
    const t = r(), y = lerp(148, -40, t), x = px + (r() + r() - 1) * (120 + 620 * Math.pow(t, 0.9)), q = 1 - Math.min(1, Math.abs(x - px) / 300)
    puffs.push([y, `<circle cx="${n(x)}" cy="${n(y)}" r="${n(14 + r() * 20 + t * 44)}" fill="${mix('#0a060a', '#b5532a', Math.max(0, q * (1 - t * 1.9)) * (0.2 + r() * 0.8) + 0.07 * r())}" opacity="${n(0.55 + r() * 0.4)}"/>`])
  }
  const cloud = puffs.sort((a, b) => a[0] - b[0]).map(q => q[1]).join('')
  // Smoke off the shoulders too, since "all of Mount Sinai smoked", and the dark
  // that Moses walks into
  let drift = '', dark = ''
  for (const [x, y, d] of [[300, 366, -70], [372, 300, -50], [446, 214, -40], [700, 206, 50], [772, 282, 60], [838, 356, 80]]) drift += plume(r, x, y + 12, 250, { w0: 12, w1: 70, sway: 24, drift: d, count: 44, from: '#7a3d2a', to: '#0f090d', op: 0.5 })
  for (let i = 0; i < 46; i++) dark += `<ellipse cx="${n(px + (r() + r() - 1) * 210)}" cy="${n(196 + r() * 92)}" rx="${n(26 + r() * 52)}" ry="${n(11 + r() * 17)}" fill="${mix('#070408', '#2a1214', r())}" opacity="${n(0.35 + r() * 0.4)}"/>`
  // Fire along the top, following the line of the summit
  const top = x => { const i = slope.findIndex(q => q[0] > x), [a, b] = [slope[i - 1], slope[i]]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])) }
  let blaze = '', core = ''
  for (let i = 0; i < 46; i++) {
    const x = 440 + r() * 262, t = 1 - Math.abs(x - 570) / 160, h = (18 + t * 84) * (0.35 + r() * r() * 0.9), k = (r() - 0.5) * 26
    blaze += lick(x, top(x) + 9, x + k, top(x) - h, 9 + t * 12, k, i % 3 ? '#e58a45' : '#d9713a')
    if (r() > 0.55) core += lick(x, top(x) + 9, x + k * 0.6, top(x) - h * 0.5, 5 + t * 9, k * 0.5, '#f8c987')
  }
  const bolt = (x, y, x1, y1, w, seed) => {
    const q = prng(seed), pts = [[x, y]]
    for (let i = 1; i < 11; i++) pts.push([lerp(x, x1, i / 11) + (q() - 0.5) * 34, lerp(y, y1, i / 11) + (q() - 0.5) * 9])
    pts.push([x1, y1])
    const [bx, by] = pts[5], fork = [[bx, by], [bx + (x1 > x ? 24 : -26), by + 26], [bx + (x1 > x ? 30 : -34), by + 52], [bx + (x1 > x ? 52 : -58), by + 78]]
    const one = (c, k, o, f = '') => `<g fill="none" stroke="${c}" stroke-opacity="${o}" stroke-linejoin="bevel" ${f}><path d="${poly(pts)}" stroke-width="${k * w}"/><path d="${poly(fork)}" stroke-width="${k * w * 0.55}"/></g>`
    return one('#ffd9a8', 5, 0.55, 'filter="url(#b5)"') + one('#fff6e2', 1, 1)
  }
  // The bounds round the mountain (19:12), as a line of heaped stones
  let bounds = ''
  for (let x = -6; x < W + 20; x += 13) { const y = 503 + Math.sin(x / 150) * 4 + (r() - 0.5) * 3, w = 8 + r() * 5; bounds += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w)}" ry="${n(w * 0.6)}" fill="${mix('#5a2d22', '#b0693f', r())}" stroke="#1c0c0c" stroke-width="1"/>` }
  const people = [], L = { rim: '#f09a5c', ro: 0.85, fill: '#170b0d' }
  for (let i = 0; i < 66; i++) {
    const row = i % 3, y = 572 + row * 22 + (r() - 0.5) * 9, x = (Math.floor(i / 3) + r() * 0.7 + row * 0.3) * 47 - 12
    if (Math.abs(x - 492) < 52 - row * 8) continue        // the way Moses went, left open
    const child = r() < 0.17
    people.push([y, fig(x, y, (0.84 + row * 0.19) * (child ? 0.62 : 0.95 + r() * 0.1), { ...L, f: x < px ? 1 : -1, lx: x < px ? 0.8 : -0.8, lean: r() < 0.4 ? -5 : 0, extra: r() < 0.22 ? limb('M2,-48 L15,-54 L8,-66', 5.6) : '' })])
  }
  people.sort((a, b) => a[0] - b[0])
  return {
    defs: linear('face', [[0, '#1c0c0d'], [0.5, '#150a0b'], [1, '#0f0708', 0.4]]) + linear('sky', [[0, '#1a1016'], [0.5, '#5c332f'], [0.84, '#c98660']]) + linear('path', [[0, '#e08a4c', 0], [0.4, '#c4744a', 0.6], [1, '#a85f3c', 0.55]]) + linear('mount', [[0, '#a04c2c'], [0.35, '#3b1b18'], [1, '#1a0c0d']]) + linear('ground', [[0, '#4a2620'], [1, '#100607']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>
      ${ridge(452, 14, [[1.3, 1], [3.1, 0.5], [6.7, 0.18]], 2.0, '#6d3c33')}
      <path d="${poly(slope)} L1010,540 L70,540 Z" fill="url(#mount)"/>${crags}
      ${glow(px, py + 20, 440, 230, 1)}<g filter="url(#b10)">${cloud}</g>
      <g filter="url(#b10)">${blaze}</g><g filter="url(#b2)" opacity=".9">${blaze}${core}</g>${glow(px, py - 24, 260, 110, 0.8)}<g filter="url(#b10)">${drift}${dark}</g>
      <g filter="url(#b10)" opacity=".8">${puffs.filter((q, i) => q[0] < 96 && i % 3 === 0).map(q => q[1]).join('')}</g>
      ${bolt(300, 66, 214, 398, 2.4, 77)}${bolt(812, 60, 884, 362, 2.6, 41)}
      <path d="M0,496 C260,484 720,486 ${W},494 L${W},${H} L0,${H} Z" fill="url(#ground)"/>
      <path d="M488,500 C476,470 560,452 540,420 C524,392 570,372 562,340 L570,340 C584,376 548,394 562,420 C584,458 508,470 526,500 Z" fill="url(#path)"/>
      ${bounds}${glow(px, 506, 430, 34, 0.5)}
      ${glow(549, 400, 60, 62, 0.75)}${fig(549, 434, 0.92, { pose: 'walk', staff: true, rim: '#ffd9a0', ro: 1, lx: 0.9, ly: -1.3 })}
      ${people.map(p => p[1]).join('')}`,
  }
}

// ── Exodus 32:19 · he saw the calf and the dancing ────────────────────
export function calf() {
  const r = prng(3219), gx = 690, gy = 372
  const tent = (x, y, s, c) => `<g transform="translate(${n(x)},${n(y)}) scale(${n(s * 10) / 10})"><path d="M-46,0 L-34,-22 C-20,-30 -10,-34 0,-36 C10,-34 22,-30 34,-22 L46,0 Z" fill="${c}"/><path d="M-34,-22 C-20,-30 -10,-34 0,-36 C10,-34 22,-30 34,-22" fill="none" stroke="#f0a860" stroke-opacity=".55" stroke-width="1.5"/><path d="M-7,0 L0,-24 L8,0 Z" fill="#0f0607"/></g>`
  let tents = ''
  for (let i = 0; i < 30; i++) { const y = 350 + Math.pow(i / 30, 1.4) * 54, x = 300 + ((i * 197) % 740); if (Math.abs(x - gx) > 110 || y < 362) tents += tent(x, y, 0.45 + (y - 350) / 80, mix('#2a1415', '#4a2620', r())) }
  // Earrings make a small calf: it stands up on a block to be seen
  const CALF = `<path d="M-24,-41 C-14,-45 2,-41 13,-44 C18,-52 24,-58 31,-59 L39,-57 C42,-52 48,-47 49,-42 C47,-38 41,-38 36,-41 C32,-36 28,-29 21,-25 C10,-22 -8,-24 -18,-25 C-26,-27 -29,-37 -24,-41 Z"/><path d="M-22,-32 L-25,-18 L-21,-1 M-14,-27 L-14,-16 L-11,-1 M13,-27 L13,-14 L15,-1 M20,-28 L23,-15 L24,-1" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M29,-58 C27,-62 28,-66 31,-68 M36,-58 C37,-63 40,-65 43,-65" fill="none" stroke-width="2.6" stroke-linecap="round"/><path d="M29,-55 L20,-58" fill="none" stroke-width="4" stroke-linecap="round"/><path d="M-25,-39 C-33,-34 -32,-22 -31,-15" fill="none" stroke-width="2.4" stroke-linecap="round"/>`
  const gold = `<g transform="translate(${gx - 6},${gy - 50}) scale(1.05)"><g fill="#fff0c0" stroke="#fff0c0" stroke-width="0" transform="translate(.8,-1.8)">${CALF}</g><g fill="#e3a03c" stroke="#e3a03c" stroke-width="0">${CALF}</g><path d="M-19,-26 C-6,-23 10,-23 22,-27 C28,-32 32,-37 35,-41" fill="none" stroke="#8a4f1c" stroke-width="2" stroke-opacity=".7"/><circle cx="39" cy="-49" r="1.4" fill="#5a2d12"/></g>`
  const up = [limb('M-4,-50 L-18,-62 L-20,-80', 5) + limb('M4,-50 L17,-62 L22,-79', 5), limb('M4,-50 L20,-56 L30,-70', 5) + limb('M-4,-50 L-20,-46 L-30,-54', 5), limb('M4,-50 L22,-54', 5) + limb('M-4,-50 L-22,-54', 5)]
  // The ring of dancers, the far side behind the calf and the near side before it
  const ring = []
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * 6.283 + 0.14, x = gx + 24 + Math.cos(a) * 226, y = gy + 32 + Math.sin(a) * 46
    ring.push([y, fig(x, y, 0.82 + (y - gy) / 210, { pose: 'walk', f: Math.sin(a) > 0 ? 1 : -1, lx: x < gx ? 1 : -1, ly: Math.sin(a) > 0 ? -1.2 : -0.6, rim: '#ffc77f', ro: 0.95, lean: (r() - 0.5) * 18, fill: Math.sin(a) > 0 ? INK : '#5a2c20', extra: up[i % 3] })])
  }
  ring.sort((a, b) => a[0] - b[0])
  const far = ring.filter(p => p[0] < gy + 32).map(p => p[1]).join(''), near = ring.filter(p => p[0] >= gy + 32).map(p => p[1]).join('')
  // Two tablets, written on both sides (32:15), in pieces on the rock
  const shard = (x, y, a, pts, s = 1) => {
    const rows = [-16, -10, -4, 2, 8, 14].map(k => `<path d="M-30,${k} H30" stroke="#5c4238" stroke-width="1.7" stroke-dasharray="4 2 7 2.4 3 3"/>`).join(''), id = `s${Math.round(x)}${Math.round(y)}`
    return `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="${poly(pts)} Z" fill="#120708" transform="translate(-2,4)"/><clipPath id="${id}"><path d="${poly(pts)} Z"/></clipPath><path d="${poly(pts)} Z" fill="#c9b09a"/><g clip-path="url(#${id})">${rows}</g><path d="${poly(pts)} Z" fill="none" stroke="#ffe2b4" stroke-opacity=".8" stroke-width="1.3"/></g>`
  }
  const pieces = shard(386, 556, -16, [[-24, -20], [8, -20], [2, -6], [12, 2], [-4, 20], [-24, 20]], 1.15) + shard(436, 566, 24, [[-16, -20], [18, -20], [18, 14], [2, 8], [-8, -4]], 1.15) +
    shard(480, 548, -38, [[-20, -14], [16, -20], [20, 2], [4, 14], [-10, 6]], 1.1) + shard(424, 528, 52, [[-14, -16], [12, -12], [14, 8], [-4, 16], [-8, 2]], 0.95) + shard(516, 576, 12, [[-12, -10], [10, -8], [8, 8], [-8, 10]], 0.9) + shard(348, 580, 30, [[-10, -8], [10, -10], [6, 8]], 0.9)
  let chips = ''
  for (let i = 0; i < 34; i++) chips += `<circle cx="${n(430 + (r() - 0.5) * 230)}" cy="${n(566 + (r() - 0.6) * 56)}" r="${n(0.9 + r() * 2.4)}" fill="#c9b09a" opacity="${n(0.4 + r() * 0.5)}"/>`
  return {
    defs: linear('sky', [[0, '#1a1020'], [0.42, '#54283a'], [0.72, '#c4694a']]) + linear('plain', [[0, '#5a2d24'], [1, '#1f0d0e']]) + linear('ledge', [[0, '#5a2c24'], [0.6, '#2c1414'], [1, '#0a0405']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/><g opacity=".7">${stars(3220, 200, 220)}</g>
      ${ridge(312, 24, [[1.3, 1], [3.2, 0.5], [7, 0.16]], 4.0, '#6a3436')}${ridge(340, 12, [[0.9, 1], [2.6, 0.5]], 1.2, '#4c2527')}
      <path d="M0,350 H${W} V${H} H0 Z" fill="url(#plain)"/>${tents}
      ${glow(gx, gy + 10, 400, 190, 1)}${glow(gx, gy + 40, 330, 60, 0.9)}
      ${far}
      <path d="M${gx - 40},${gy + 14} L${gx - 36},${gy - 48} L${gx + 42},${gy - 48} L${gx + 46},${gy + 14} Z" fill="#6b3a2a"/><path d="M${gx - 36},${gy - 48} H${gx + 42}" stroke="#ffd592" stroke-width="2"/>
      ${glow(gx, gy - 78, 110, 86, 0.9, 'pale')}${gold}
      <g filter="url(#b10)">${plume(r, gx + 108, gy + 6, 300, { w0: 9, w1: 44, sway: 26, drift: 70, count: 50, op: 0.34 })}</g>
      <path d="M${gx + 76},${gy + 34} L${gx + 78},${gy + 6} L${gx + 138},${gy + 6} L${gx + 140},${gy + 34} Z" fill="#4a261e"/>${[0, 1].map(k => `<path d="M${gx + 77},${gy + 15 + k * 9} H${gx + 139}" stroke="#1c0c0c" stroke-width="1.6"/>`).join('')}${glow(gx + 108, gy - 6, 70, 54, 0.9)}${flame(gx + 98, gy + 7, 0.62)}${flame(gx + 116, gy + 8, 0.78)}
      ${near}
      <path d="M0,452 C60,446 150,468 236,486 C300,498 330,520 420,530 C500,538 560,556 640,574 L740,${H} L0,${H} Z" fill="url(#ledge)"/>
      <path d="M0,452 C60,446 150,468 236,486 C300,498 330,520 420,530 C500,538 560,556 640,574" fill="none" stroke="#f0a860" stroke-opacity=".6" stroke-width="1.8"/>
      ${chips}${pieces}
      ${fig(112, 500, 1.72, { rim: '#f3a566', ro: 0.9 })}
      ${fig(264, 536, 2.35, { rim: '#ffbf7d', ro: 1, lean: 7, extra: limb('M4,-48 L19,-37 L30,-23', 6) + limb('M2,-50 L21,-45 L37,-35', 5.6) })}`,
  }
}

// ── Exodus 40:38 · fire in the cloud by night ─────────────────────────
// The court and the tent are laid out in cubits, by chapters 26 and 27, and seen
// from the east, where the gate was. x runs south to north, z from the gate westward.
export function tabernacle() {
  const r = prng(4038), F = 1800, D = 150, EYE = 33, HZ = 122, CAM = -20
  const p = (x, y, z) => [404 + F * (x - CAM) / (z + D), HZ + F * (EYE - y) / (z + D)]
  const u = z => F / (z + D)                     // one cubit there, in drawing units
  const face = (pts, fill, extra = '') => `<path d="${poly(pts.map(q => p(...q)))} Z" fill="${fill}" ${extra}/>`
  const line = (a, b, c, w, o = 1) => `<path d="${poly([p(...a), p(...b)])}" stroke="${c}" stroke-width="${n(w)}" stroke-opacity="${o}" stroke-linecap="round" fill="none"/>`
  // Linen, hung from pillar to pillar: 100 cubits by 50, and 5 high
  const run = (a, b, bays, cloth) => {
    let s = ''
    const q = i => [lerp(a[0], b[0], i / bays), lerp(a[1], b[1], i / bays)]
    for (let i = 0; i < bays; i++) {
      const [x0, z0] = q(i), [x1, z1] = q(i + 1)
      s += face([[x0, 0.2, z0], [x0, 5, z0], [(x0 + x1) / 2, 4.75, (z0 + z1) / 2], [x1, 5, z1], [x1, 0.2, z1]], typeof cloth === 'function' ? cloth(i) : cloth)
      for (const t of [0.3, 0.62]) s += line([lerp(x0, x1, t), 0.3, lerp(z0, z1, t)], [lerp(x0, x1, t), 4.7, lerp(z0, z1, t)], '#6b4a3c', 0.05 * u(z0), 0.4)
    }
    for (let i = 0; i <= bays; i++) { const [x, z] = q(i); s += line([x, 0, z], [x, 5.2, z], '#8a5a34', 0.22 * u(z)) + line([x, 5.1, z], [x, 5.35, z], '#f3e6d2', 0.34 * u(z)) }
    return s
  }
  const BANDS = ['#38507e', '#6b3a6c', '#a5322f', '#d9c3a4']
  const screen = (x0, x1, z, h, k) => {          // blue, purple, scarlet and linen
    let s = ''
    for (let i = 0; i < k; i++) s += face([[lerp(x0, x1, i / k), 0.2, z], [lerp(x0, x1, i / k), h, z], [lerp(x0, x1, (i + 1) / k), h, z], [lerp(x0, x1, (i + 1) / k), 0.2, z]], BANDS[i % 4])
    return s
  }
  // The tent: 30 cubits long, 10 wide, 10 high, its coverings hanging down the sides
  const z0 = 60, z1 = 90, tw = 5.3
  let folds = ''
  for (let i = 1; i < 12; i++) { const z = lerp(z0, z1, i / 12); folds += line([-tw, 10, z], [-tw - 0.7, 0.8, z], '#1a0c0d', 0.12 * u(z), 0.55) + line([-tw, 10.15, z], [tw, 10.15, z], '#1a0c0d', 0.09 * u(z), 0.35) }
  const tent = face([[-tw, 10.1, z0], [tw, 10.1, z0], [tw, 10.1, z1], [-tw, 10.1, z1]], '#8c5140') + face([[-tw, 10.1, z0], [-tw, 10.1, z1], [-tw - 0.8, 0.8, z1], [-tw - 0.8, 0.8, z0]], '#5a2d27') + folds +
    face([[-tw, 0, z0], [-tw, 10.1, z0], [tw, 10.1, z0], [tw, 0, z0]], '#ffdf9f') + `<g opacity=".78">${screen(-4.7, 4.7, z0 - 0.1, 9.3, 12)}</g>` +
    [-4.7, -2.35, 0, 2.35, 4.7].map(x => line([x, 0, z0 - 0.3], [x, 9.6, z0 - 0.3], '#f0bd5e', 0.42 * u(z0))).join('') + line([-tw, 10, z0], [tw, 10, z0], '#ffe6b0', 0.4 * u(z0))
  const [ax, ay] = p(0, 0, 20), k = u(20)
  const altar = `<path d="${poly([p(-2.5, 0, 18), p(-2.5, 3, 18), p(2.5, 3, 18), p(2.5, 0, 18)])} Z" fill="#8a5130"/><path d="${poly([p(-2.5, 3, 18), p(-2.5, 3, 23), p(2.5, 3, 23), p(2.5, 3, 18)])} Z" fill="#ffc27a"/>${[-2.4, 2.4].map(x => line([x, 3, 18], [x, 3.8, 18], '#d99a55', 0.5 * k)).join('')}${line([-2.5, 1.5, 18], [2.5, 1.5, 18], '#3a1b14', 0.16 * k)}${glow(n(ax), n(ay - 3.6 * k), 62, 52, 0.95)}${flame(n(ax - 9), n(ay - 2.9 * k), 0.44)}${flame(n(ax + 8), n(ay - 2.9 * k), 0.52)}`
  const [lx, ly] = p(5.2, 0, 43), basin = `<path d="M${n(lx - 4)},${n(ly)} h8 l-2,-7 h-4 Z" fill="#8a5130"/><path d="M${n(lx - 10)},${n(ly - 13)} h20 c-1,6 -5,8 -10,8 c-5,0 -9,-2 -10,-8 Z" fill="#b8743f"/><ellipse cx="${n(lx)}" cy="${n(ly - 13)}" rx="10" ry="2.4" fill="#ffe2ad"/>`
  // The camp, all round, kept clear of the court
  const camp = []
  for (let i = 0; i < 420; i++) {
    const z = -14 + Math.pow(r(), 0.8) * 330, half = 520 * (z + D) / F, x = CAM + (r() * 2 - 1) * half
    if (Math.abs(x) < 36 && z < 118) continue
    if (camp.some(c => Math.abs(c[1] - x) < 8 && Math.abs(c[0] - z) < 7)) continue
    camp.push([z, x])
  }
  const tents = camp.sort((a, b) => b[0] - a[0]).map(([z, x]) => {
    const [sx, sy] = p(x, 0, z), s = u(z) * 0.082, c = mix('#5a3029', '#2a1516', Math.min(1, Math.hypot(x, z - 70) / 190))
    const lit = r() < 0.3
    return `<g transform="translate(${n(sx)},${n(sy)}) scale(${s.toFixed(3)})"><path d="M-46,0 L-34,-22 C-20,-30 -10,-34 0,-36 C10,-34 22,-30 34,-22 L46,0 Z" fill="${c}"/><path d="${x < 0 ? 'M0,-36 C10,-34 22,-30 34,-22 L46,0' : 'M0,-36 C-10,-34 -20,-30 -34,-22 L-46,0'}" fill="none" stroke="#f0a860" stroke-opacity=".6" stroke-width="2.4"/><path d="M-7,0 L0,-24 L8,0 Z" fill="${lit ? '#ffc27a' : '#0f0607'}"/></g>`
  }).join('')
  // The cloud over the tent, with fire in it
  const [tx, ty] = p(0, 10, 75)
  let cloud = '', fire = ''
  for (let i = 0; i < 340; i++) {
    const t = Math.pow(r(), 0.85), w = 52 + 62 * Math.sin(Math.min(1, t * 1.25) * 2.6)
    cloud += `<circle cx="${n(tx + (r() + r() - 1) * w * 1.25)}" cy="${n(ty + 8 - t * 330)}" r="${n(12 + r() * 26)}" fill="${mix('#f6c98c', '#56363c', Math.min(1, t * 0.9 + r() * 0.35))}" opacity="${n(0.2 + r() * 0.3)}"/>`
  }
  for (let i = 0; i < 60; i++) { const t = r(); fire += `<ellipse cx="${n(tx + (r() + r() - 1) * (46 + 26 * t))}" cy="${n(ty - 4 - t * 250)}" rx="${n(9 + r() * 18)}" ry="${n(16 + r() * 30)}" fill="${r() > 0.5 ? '#ffe3a6' : '#ef8f45'}" opacity="${n((0.7 - 0.5 * t) * (0.5 + r() * 0.5))}"/>` }
  const men = [[90, 590], [136, 596], [176, 588, 0.6], [250, 594], [286, 598], [372, 592], [408, 598, 0.62], [440, 594], [566, 596], [602, 592, 0.6], [640, 598], [716, 592], [752, 598], [800, 590, 0.62], [838, 596], [908, 594], [944, 598]]
    .map(([x, y, s = 1]) => fig(x, y, 0.84 * s, { rim: '#ffc98a', ro: 0.9, f: x < 500 ? 1 : -1, lx: x < 500 ? 0.8 : -0.8, extra: r() < 0.24 ? limb('M4,-49 L17,-60 L22,-72', 5) : '' })).join('')
  const [mx, my] = p(-3.6, 0, 50)
  return {
    defs: linear('sky', [[0, '#0d0911'], [1, '#3a1b22']]) + linear('ground', [[0, '#331819'], [0.5, '#4a261e'], [1, '#160a0b']]) + linear('linenN', [[0, '#e9d3b2'], [1, '#a07a60']]) + linear('linenS', [[0, '#c9a988'], [1, '#6f4c40']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars(4039, 560, 250)}
      <path d="M-10,260 L60,206 L104,214 L170,150 L214,166 L262,128 L306,172 L366,190 L430,232 L500,214 L566,236 L640,190 L700,198 L764,140 L806,158 L846,132 L900,186 L948,192 L1010,232 V300 H-10 Z" fill="#241117"/>
      ${ridge(252, 9, [[1.1, 1], [3.3, 0.5]], 0.8, '#2c1418')}
      <path d="M0,250 H${W} V${H} H0 Z" fill="url(#ground)"/>
      ${glow(n(tx), n(ty), 520, 300, 1)}${tents}
      ${face([[-25, 0, 0], [-25, 0, 100], [25, 0, 100], [25, 0, 0]], '#8a4f38')}${glow(n(tx), n(p(0, 0, 60)[1] + 14), 250, 60, 1, 'pale')}
      ${run([-25, 100], [25, 100], 10, 'url(#linenS)')}${run([-25, 100], [-25, 0], 20, 'url(#linenN)')}${run([25, 100], [25, 0], 20, 'url(#linenN)')}
      <g filter="url(#b10)">${cloud}</g><g filter="url(#b5)">${fire}</g>${glow(n(tx), n(ty - 60), 130, 190, 0.8, 'pale')}
      ${tent}<g filter="url(#b10)" opacity=".75"><ellipse cx="${n(tx)}" cy="${n(ty + 2)}" rx="86" ry="16" fill="#f3c48e"/><ellipse cx="${n(tx - 46)}" cy="${n(ty + 22)}" rx="30" ry="14" fill="#c98f6c"/><ellipse cx="${n(tx + 52)}" cy="${n(ty + 18)}" rx="30" ry="14" fill="#c98f6c"/></g>
      ${basin}${fig(mx, my, 0.5, { rim: '#ffe9bf', ro: 1, lx: 0.8, ly: -1.4 })}${altar}
      ${run([-25, 0], [-10, 0], 3, 'url(#linenS)')}${run([10, 0], [25, 0], 3, 'url(#linenS)')}${screen(-10, 10, 0, 5, 24)}${[-10, -5, 0, 5, 10].map(x => line([x, 0, 0], [x, 5.2, 0], '#c98f4a', 0.26 * u(0)) + line([x, 5.1, 0], [x, 5.4, 0], '#f3e6d2', 0.38 * u(0))).join('')}
      ${men}`,
  }
}
