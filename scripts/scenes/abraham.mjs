// Genesis 12–25: the Call, the Covenant, Sodom, the Binding of Isaac
import {
  W, H, INK, FIRE, LIT, STAR, n, lerp, mix, prng, linear, radial, blur, glow, ridge, stars, angel, flame, sleeper,
  fig, beast, glints, plume,
} from './kit.mjs'

// ── Genesis 15:17 · the furnace and the torch between the pieces ───────
export function covenant() {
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


// ── Genesis 12:5 · leaving Haran ──────────────────────────────────────
export function call() {
  const r = prng(1205)
  const L = { f: -1, lx: 1, rim: '#ffcf8e', ro: 0.95 }   // walking away from the sunrise
  const dust = Array.from({ length: 30 }, () => `<ellipse cx="${n(330 + r() * 560)}" cy="${n(516 + r() * 22)}" rx="${n(30 + r() * 60)}" ry="${n(5 + r() * 10)}" fill="#f0b67c" opacity="${n(0.1 + r() * 0.2)}"/>`).join('')
  let town = ''
  for (let i = 0; i < 26; i++) { const x = 770 + r() * 190, w = 14 + r() * 24, h = 10 + r() * 22; town += `<rect x="${n(x)}" y="${n(402 - h)}" width="${n(w)}" height="${n(h + 6)}" fill="${mix('#6a3830', '#53292a', r())}"/>` }
  let flock = ''
  for (const [x, y, s] of [[704, 522, 0.8], [742, 530, 0.86], [676, 534, 0.84], [780, 522, 0.8], [716, 542, 0.92], [812, 534, 0.86], [762, 546, 0.92]]) flock += beast('sheep', x, y, s, { ...L, fill: '#3a1c1a' })
  let scrub = ''
  for (let i = 0; i < 40; i++) { const x = r() * W, y = 552 + r() * 46; for (let k = 0; k < 6; k++) scrub += `<path d="M${n(x)},${n(y)} l${n((k - 2.5) * 4)},${n(-6 - r() * 10)}" stroke="#12080a" stroke-width="1.4"/>` }
  return {
    defs: linear('sky', [[0, '#2b1622'], [0.38, '#7d3f39'], [0.68, '#f0b073']]) + linear('ground', [[0, '#5b2f25'], [1, '#170a0b']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>
      <g opacity=".55">${stars(1206, 90, 190)}</g>
      ${glow(860, 396, 560, 270, 1, 'pale')}<circle cx="846" cy="392" r="27" fill="#fff0cb"/>
      ${ridge(392, 20, [[1.1, 1], [2.7, 0.5], [6.1, 0.16]], 1.1, '#9c5a48')}${town}
      ${ridge(430, 18, [[0.8, 1], [2.3, 0.5]], 3.6, '#6d3a32')}${ridge(470, 12, [[0.7, 1], [1.9, 0.4]], 0.7, '#4b2622')}
      <path d="M0,508 C300,494 700,498 ${W},506 L${W},${H} L0,${H} Z" fill="url(#ground)"/>
      ${glow(850, 514, 420, 40, 0.7)}
      ${flock}
      ${beast('donkey', 566, 528, 1.02, { ...L, load: '#7a3f2c' })}${beast('donkey', 474, 526, 0.98, { ...L, load: '#5f2f28' })}
      ${fig(622, 530, 0.96, { ...L, pose: 'walk', extra: '<ellipse cx="-3" cy="-84" rx="13" ry="9"/>' })}
      ${fig(516, 532, 0.98, { ...L, pose: 'walk' })}${fig(860, 536, 1, { ...L, pose: 'walk', staff: true })}
      ${fig(404, 530, 0.98, { ...L, pose: 'walk', staff: true })}
      ${fig(330, 534, 1.02, { ...L, pose: 'walk' })}${fig(278, 534, 1.16, { ...L, pose: 'walk', staff: true })}
      <g filter="url(#b10)">${dust}</g>${scrub}`,
  }
}

// ── Genesis 19:28 · the smoke of the land ─────────────────────────────
export function sodom() {
  const r = prng(1928)
  const smoke = [[640, 408, 430, 90, 60, 0.42], [700, 412, 460, 110, 90, 0.4], [770, 410, 420, 80, 110, 0.36], [585, 412, 360, 60, 50, 0.3]]
    .map(([x, y, rise, sway, drift, op]) => plume(r, x, y, rise, { w0: 14, w1: 92, sway, drift, count: 70, from: '#c8693a', to: '#1d1013', op })).join('')
  let embers = ''
  for (let i = 0; i < 90; i++) embers += `<circle cx="${n(520 + r() * 330)}" cy="${n(414 - Math.pow(r(), 2) * 190)}" r="${n(0.6 + r() * 1.6)}" fill="#ffb469" opacity="${n(0.3 + r() * 0.6)}"/>`
  let fires = ''
  for (let i = 0; i < 24; i++) fires += `<ellipse cx="${n(540 + r() * 290)}" cy="${n(412 + r() * 12)}" rx="${n(6 + r() * 22)}" ry="${n(1.5 + r() * 3)}" fill="${r() > 0.5 ? '#ffc27a' : '#e2703a'}"/>`
  return {
    defs: linear('sky', [[0, '#2a1a22'], [0.4, '#81504a'], [0.68, '#e3a878']]) + linear('plain', [[0, '#6b3a30'], [1, '#2a1415']]) + linear('ledge', [[0, '#2a1413'], [1, '#0a0405']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/>
      ${glow(330, 392, 420, 200, 0.75, 'pale')}
      ${ridge(386, 18, [[1.2, 1], [2.9, 0.5], [6.4, 0.18]], 2.2, '#8a5648')}
      <rect y="402" width="${W}" height="200" fill="url(#plain)"/>
      ${glow(690, 414, 330, 90, 1)}
      <g filter="url(#b22)">${smoke}</g><g filter="url(#b10)" opacity=".5">${smoke}</g>
      <g filter="url(#b2)">${fires}</g>${embers}${glow(690, 414, 230, 40, 0.8, 'pale')}
      ${ridge(470, 16, [[0.9, 1], [2.4, 0.5], [5.2, 0.2]], 4.4, '#3a1c1b')}
      <path d="M0,452 C70,440 150,448 236,452 C300,456 330,478 392,498 C470,522 560,530 700,560 C800,580 900,588 ${W},592 L${W},${H} L0,${H} Z" fill="url(#ledge)"/>
      <path d="M0,452 C70,440 150,448 236,452 C300,456 330,478 392,498 C470,522 560,530 700,560" fill="none" stroke="#e59a62" stroke-opacity=".55" stroke-width="1.8"/>
      ${fig(214, 455, 1.7, { staff: true, rim: '#f3a566', ro: 0.95, lx: 1.1 })}`,
  }
}

// ── Genesis 22:8 · so they both went together ─────────────────────────
export function binding() {
  const r = prng(2208)
  const at = x => 512 - Math.pow(x / W, 1.5) * 220          // the slope they climb
  let slope = `M0,${H} L0,512 `
  for (let x = 0; x <= W; x += 10) slope += `L${x},${n(at(x) + Math.sin(x / 47) * 3 + Math.sin(x / 19) * 1.4)} `
  let rocks = '', brush = ''
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = at(x) + 14 + Math.pow(r(), 0.8) * (H - at(x)), w = 5 + r() * 16
    rocks += `<path d="M${n(x - w)},${n(y)} C${n(x - w)},${n(y - w * 0.8)} ${n(x + w * 0.6)},${n(y - w)} ${n(x + w)},${n(y)} Z" fill="${mix('#150909', '#43211c', r())}"/>`
  }
  const thicket = (x, s) => { for (let k = 0; k < 26; k++) brush += `<path d="M${x},${n(at(x) + 3)} q${n((r() - 0.5) * 30 * s)},${n(-20 * s)} ${n((r() - 0.5) * 78 * s)},${n(-(14 + r() * 44) * s)}" fill="none" stroke="#160a0b" stroke-width="${(1 + r() * 1.5).toFixed(1)}"/>` }
  thicket(884, 1); thicket(842, 0.6)
  const wood = '<g transform="translate(-11,7) rotate(-24 -12 -50)"><path d="M-40,-58 L14,-58 M-42,-53 L16,-52 M-38,-47 L12,-47 M-41,-63 L10,-63" fill="none" stroke-width="5" stroke-linecap="round"/></g>'
  const ax = 520, ix = 604, L = { rim: '#ffcf94', lx: 1, ro: 0.85 }
  return {
    defs: linear('sky', [[0, '#1b1220'], [0.4, '#5b343c'], [0.72, '#d9966a']]) + linear('ground', [[0, '#4a241e'], [0.5, '#1f0e0f'], [1, '#0c0506']]),
    body: `<rect width="${W}" height="${H}" fill="url(#sky)"/><g opacity=".5">${stars(2209, 130, 230)}</g>
      ${glow(800, 330, 520, 250, 0.95, 'pale')}
      ${ridge(404, 24, [[1.2, 1], [2.8, 0.5], [6.6, 0.16]], 0.9, '#7c4a42')}${ridge(446, 18, [[0.9, 1], [2.5, 0.5]], 3.0, '#552e2b')}
      ${beast('donkey', 104, 508, 0.5, { rim: '#f0b67c' })}${fig(150, 508, 0.5, { rim: '#f0b67c' })}${fig(172, 508, 0.48, { rim: '#f0b67c', f: -1 })}
      <path d="${slope} L${W},${H} Z" fill="url(#ground)"/><path d="${slope.slice(slope.indexOf('L', 8))}" transform="translate(0,-1)" fill="none" stroke="#f0b67c" stroke-opacity=".5" stroke-width="1.6"/>
      ${brush}${rocks}
      ${glow(ax + 36, at(ax) - 46, 76, 70, 0.95)}
      ${fig(ix, at(ix) + 3, 1.12, { ...L, pose: 'walk', lean: 6, extra: wood })}
      ${fig(ax, at(ax) + 3, 1.36, { ...L, pose: 'walk', lean: 3, extra: '<path d="M4,-46 L23,-35" fill="none" stroke-width="6" stroke-linecap="round"/><path d="M17,-34 L33,-34 L30,-23 L20,-23 Z"/>' })}
      ${flame(ax + 35, at(ax) - 42, 0.42)}`,
  }
}
