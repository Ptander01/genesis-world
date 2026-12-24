// ContextArt: the landscape that opens each Context study, in the landing
// page's world (a Negev night, ridges, lit tents). Drawn here rather than kept
// as image files so one drawing serves two crops and both themes: every colour
// is an --art-* property set in context.css, and light turns night into dawn.
//
// Everything sits on one 1600 x 900 canvas with the ground near y 660 and the
// subject around x 1130. The wide crop starts left of the canvas (LEFT), which
// pushes the subject right, clear of the title.

import { useId } from 'react'

const W = 1600, H = 900, GROUND = 668, LEFT = -160
const CROPS = { band: `${LEFT} 250 ${W} 500`, plate: '790 272 680 510' }

// Seeded, so a sky is the same sky on every visit
function prng(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
}
const n1 = v => v.toFixed(1)

const STARS = (() => {
  const rand = prng(2091)
  return Array.from({ length: 330 }, () => {
    const y = 60 + Math.pow(rand(), 1.25) * 520
    return { x: n1(LEFT + rand() * (W - LEFT)), y: n1(y), r: n1(rand() < 0.93 ? 0.7 + rand() : 1.9 + rand()), o: ((0.3 + rand() * 0.7) * (1 - y / 680)).toFixed(2) }
  })
})()

function ridge(base, amp, freqs, phase) {
  const pts = []
  for (let x = LEFT; x <= W; x += 16) {
    let y = base
    freqs.forEach(([f, a], i) => { y += Math.sin((x / W) * Math.PI * 2 * f + phase + i * 1.7) * amp * a })
    pts.push(`${x},${n1(y)}`)
  }
  return `M${LEFT},${H} L${pts.join(' L')} L${W},${H} Z`
}
const FAR  = ridge(566, 24, [[1.3, 1], [3.1, 0.5], [7, 0.18]], 0.4)
const MID  = ridge(612, 24, [[0.9, 1], [2.3, 0.5], [5.5, 0.2]], 2.1)
const NEAR = ridge(GROUND + 6, 8, [[0.6, 1], [1.7, 0.4]], 4.2)

/** A branching tree. `line` is one unbroken way from the root to a tip. */
function growTree(seed, x, y, len, width, depth) {
  const rand = prng(seed)
  const limbs = [], leaves = [], line = [[x, y]]
  const grow = (x0, y0, a, l, w, d, main) => {
    const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l
    const bend = (rand() - 0.5) * l * 0.28
    const cx = (x0 + x1) / 2 - Math.sin(a) * bend, cy = (y0 + y1) / 2 + Math.cos(a) * bend
    limbs.push({ d: `M${n1(x0)},${n1(y0)} Q${n1(cx)},${n1(cy)} ${n1(x1)},${n1(y1)}`, w: n1(w) })
    if (main) line.push([cx, cy, x1, y1])
    if (d <= 2) for (let i = 0; i < 3; i++) leaves.push({ x: n1(x1 + (rand() - 0.5) * 34), y: n1(y1 + (rand() - 0.5) * 24), r: n1(5 + rand() * 9) })
    if (d === 0) return
    const kids = d > 3 ? 3 : 2
    const angles = Array.from({ length: kids }, (_, i) =>
      a + (i - (kids - 1) / 2) * (kids === 3 ? 0.62 : 0.74) + (rand() - 0.5) * 0.26 + Math.cos(a) * 0.1)
    // The line keeps to whichever limb climbs most steeply
    const lead = angles.indexOf(angles.reduce((p, q) => (Math.sin(q) < Math.sin(p) ? q : p)))
    for (let i = 0; i < kids; i++) {
      grow(x1, y1, angles[i], l * (0.7 + rand() * 0.14), w * 0.62, d - 1, main && i === lead)
    }
  }
  grow(x, y, -Math.PI / 2 + 0.05, len, width, depth, true)
  return { limbs, leaves, line: `M${line[0].map(n1)}` + line.slice(1).map(p => ` Q${p.map(n1).join(' ')}`).join('') }
}
const FAMILY_TREE = growTree(77, 1130, GROUND + 8, 92, 21, 6)
const OAK = growTree(415, 1330, GROUND + 8, 62, 15, 5)

function Tree({ tree, lit = false }) {
  return (
    <g>
      <g stroke="var(--art-ink)" fill="none" strokeLinecap="round">
        {tree.limbs.map((l, i) => <path key={i} d={l.d} strokeWidth={l.w} />)}
      </g>
      <g fill="var(--art-ink)" fillOpacity="0.62">
        {tree.leaves.map((l, i) => <ellipse key={i} cx={l.x} cy={l.y} rx={l.r} ry={l.r * 0.62} />)}
      </g>
      {lit && (
        <>
          <path d={tree.line} fill="none" stroke="var(--art-fire)" strokeOpacity="0.28" strokeWidth="9" strokeLinecap="round" />
          <path d={tree.line} fill="none" stroke="var(--art-lit)" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </g>
  )
}

function Tent({ x, y = GROUND + 6, s = 1, lit = true }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-78,2 C-52,-14 -28,-40 -14,-62 C-6,-60 6,-60 14,-66 C30,-42 54,-14 80,2 Z" fill="var(--art-ink)" />
      <path d="M-14,-62 L-17,-72 M14,-66 L17,-76" stroke="var(--art-ink)" strokeWidth="2.4" strokeLinecap="round" />
      {lit && <path d="M-15,2 C-10,-14 -4,-32 1,-44 C6,-30 12,-14 19,2 Z" fill="var(--art-fire)" fillOpacity="0.85" />}
    </g>
  )
}

function Figure({ x, y = GROUND + 6, s = 1, staff = 0, lean = 0 }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(${lean})`} fill="var(--art-ink)">
      <path d="M-13,1 C-13,-22 -11,-42 -7,-52 C-9,-60 -6,-70 0,-70 C6,-70 9,-60 7,-52 C11,-42 13,-22 13,1 Z" />
      {staff !== 0 && <path d={`M${staff * 9},-38 L${staff * 19},-34 M${staff * 18},-62 L${staff * 20},1`} stroke="var(--art-ink)" strokeWidth="2.4" strokeLinecap="round" />}
    </g>
  )
}

const Seated = ({ x, y = GROUND + 8, s = 1, flip = 1 }) => (
  <path transform={`translate(${x},${y}) scale(${s * flip},${s})`} fill="var(--art-ink)"
    d="M-24,1 C-25,-18 -17,-35 -8,-41 C-11,-50 -6,-59 2,-59 C10,-59 13,-50 9,-42 C17,-34 20,-24 23,-17 C32,-15 36,-6 36,1 Z" />
)

const Flame = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M0,2 C-15,0 -17,-15 -9,-25 C-6,-18 -4,-18 -4,-24 C-5,-36 2,-44 6,-52 C6,-39 17,-30 15,-14 C14,-3 8,2 0,2 Z" fill="var(--art-fire)" />
    <path d="M1,1 C-7,0 -8,-9 -3,-15 C0,-20 2,-23 3,-28 C5,-20 10,-15 9,-7 C8,-1 5,1 1,1 Z" fill="var(--art-lit)" />
  </g>
)

const Birds = ({ at }) => (
  <g stroke="var(--art-ink)" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {at.map(([x, y, s], i) => <path key={i} transform={`translate(${x},${y}) scale(${s})`} d="M-14,-5 C-9,-9 -4,-7 0,0 C4,-7 9,-9 14,-5" />)}
  </g>
)

/** The road east: bends that narrow as they climb to the sun. */
const ROAD = 'M900,900 C1010,820 1290,800 1210,742 C1150,704 1010,712 1050,680 C1080,658 1168,662 1146,640 C1136,630 1122,628 1131,618 L1137,618 C1134,628 1162,630 1170,642 C1186,664 1112,664 1092,684 C1076,704 1240,700 1310,744 C1410,808 1180,836 1130,900 Z'

const WAVES = [0, 1, 2, 3, 4].map(k => {
  const y = GROUND - 26 + k * 30, len = 74 + k * 22, h = 6 + k * 2.4
  let d = `M${LEFT - len + k * 31},${y}`
  for (let x = LEFT - len + k * 31; x < W + len; x += len) d += ` q${len / 4},${-h} ${len / 2},0 t${len / 2},0`
  return { d, y }
})

const PIECES = [[0, 1], [1, 0.76], [2, 0.57], [3, 0.42]]

const SCENES = {
  // The atlas's own title page: a camp under the stars
  index: () => (
    <>
      <Ground />
      <Glow x={1110} y={650} r={200} />
      <Tent x={1100} s={1.05} /><Tent x={1278} s={0.8} /><Tent x={1396} s={0.56} />
      <Figure x={990} s={0.7} staff={-1} />
      <Near />
    </>
  ),
  // Ten headings, many branches, one line that carries on
  'shape-of-genesis': () => (
    <><Ground /><Tree tree={FAMILY_TREE} lit /><Near /></>
  ),
  // Stories were heard, together, at night
  'reading-the-stories-well': () => (
    <>
      <Ground />
      <Tent x={1370} s={0.86} lit={false} />
      <Glow x={1130} y={640} r={230} />
      <Seated x={1012} s={1.05} /><Seated x={948} s={0.86} />
      <Seated x={1250} s={1.05} flip={-1} /><Seated x={1312} s={0.84} flip={-1} />
      <Flame x={1128} y={GROUND + 8} s={1.35} />
      {[[1118, 556, 2.2], [1146, 530, 1.7], [1126, 500, 1.4], [1154, 474, 1.1], [1136, 446, 1]].map(([x, y, r]) => <circle key={y} cx={x} cy={y} r={r} fill="var(--art-fire)" />)}
      <Near />
    </>
  ),
  // The road east, and rings that come round again
  'patterns-that-repeat': () => (
    <>
      {[62, 100, 138, 176, 214].map((r, i) => <circle key={r} cx="1134" cy="596" r={r} fill="none" stroke="var(--art-ring)" strokeWidth="1.6" strokeOpacity={0.62 - i * 0.11} />)}
      <circle cx="1134" cy="596" r="34" fill="var(--art-lit)" />
      <path d={MID} fill="var(--art-mid)" />
      <path d={ridge(636, 10, [[1.1, 1], [2.9, 0.4]], 1.1)} fill="var(--art-near)" />
      <path d={ROAD} fill="var(--art-lit)" fillOpacity="0.4" />
      <Figure x={1274} y={746} s={0.56} staff={-1} /><Figure x={1246} y={736} s={0.48} />
    </>
  ),
  // The boat, the bird and the deep
  'creation-and-flood': () => (
    <>
      <Glow x={1130} y={500} r={250} />
      <circle cx="1130" cy="470" r="44" fill="var(--art-lit)" fillOpacity="0.92" />
      <rect x={LEFT} y={GROUND - 26} width={W - LEFT} height="300" fill="var(--art-near)" />
      <path d="M1010,612 C1018,650 1040,668 1070,672 L1204,672 C1232,668 1252,650 1262,612 Z" fill="var(--art-ink)" />
      <path d="M1052,612 L1052,582 L1040,582 L1068,556 L1206,556 L1234,582 L1222,582 L1222,612 Z" fill="var(--art-ink)" />
      <rect x="1126" y="574" width="20" height="17" rx="2" fill="var(--art-fire)" />
      <Birds at={[[1276, 462, 1.25], [1322, 490, 0.8]]} />
      {WAVES.map((w, i) => (
        <g key={i}>
          <path d={`${w.d} V${H} H${LEFT} Z`} fill="var(--art-ink)" fillOpacity={0.2 + i * 0.09} />
          <path d={w.d} fill="none" stroke="var(--art-lit)" strokeOpacity={0.34 - i * 0.05} strokeWidth="1.4" />
        </g>
      ))}
    </>
  ),
  // A flame going down the middle, alone
  'between-the-pieces': () => (
    <>
      <Ground />
      <path d={`M1118,${GROUND - 30} L1142,${GROUND - 30} L1310,${H} L950,${H} Z`} fill="var(--art-fire)" fillOpacity="0.2" />
      <Glow x={1130} y={610} r={210} />
      <g fill="var(--art-ink)">
        {PIECES.map(([k, s]) => [-1, 1].map(side => (
          <path key={`${k}${side}`} transform={`translate(${1130 + side * (190 * s + 6)},${634 + 108 * s}) scale(${s * side * 0.8},${s * 0.8})`}
            stroke="var(--art-fire)" strokeOpacity="0.45" strokeWidth="2"
            d="M-58,6 C-62,-8 -52,-26 -26,-30 C-2,-34 22,-27 42,-24 C62,-21 76,-8 72,6 Z" />
        )))}
      </g>
      {[[26, 0.07], [15, 0.09], [6, 0.13]].map(([w, o]) => (
        <path key={w} d="M1134,566 C1108,534 1158,512 1130,474 C1108,444 1160,420 1136,372" fill="none"
          stroke="var(--art-smoke)" strokeWidth={w} strokeOpacity={o} strokeLinecap="round" style={{ filter: `blur(${w / 4}px)` }} />
      ))}
      <Flame x={1128} y={632} s={1.5} />
    </>
  ),
  // Three strangers at noon, and the tent that opens to them
  'honor-and-hospitality': () => (
    <>
      <Ground />
      <Tree tree={OAK} />
      <Glow x={1200} y={640} r={190} />
      <Tent x={1200} s={1.4} />
      <Figure x={1036} s={0.94} lean={-13} />
      <Figure x={938} s={1} staff={-1} /><Figure x={892} s={0.94} /><Figure x={846} s={0.98} staff={-1} />
      <Near />
    </>
  ),
}

const Ground = () => <><path d={MID} fill="var(--art-mid)" /><path d={ridge(646, 12, [[0.7, 1], [2.1, 0.4]], 3.2)} fill="var(--art-near)" /></>
const Near = () => <path d={NEAR} fill="var(--art-ink)" />
const Glow = ({ x, y, r }) => <circle cx={x} cy={y} r={r} fill="url(#ctx-art-glow)" />

export default function ContextArt({ scene, crop = 'plate' }) {
  const sky = useId()
  const Scene = SCENES[scene]
  if (!Scene) return null
  return (
    <svg className="ctx-art" viewBox={CROPS[crop]} preserveAspectRatio={crop === 'band' ? 'xMaxYMax slice' : 'xMidYMid slice'} aria-hidden="true">
      <defs>
        <linearGradient id={sky} x1="0" y1="0.2" x2="0" y2="0.74">
          <stop offset="0" stopColor="var(--art-sky-0)" />
          <stop offset="0.5" stopColor="var(--art-sky-1)" />
          <stop offset="0.8" stopColor="var(--art-sky-2)" />
          <stop offset="1" stopColor="var(--art-sky-3)" />
        </linearGradient>
        {/* The same in every scene, so one shared id does no harm */}
        <radialGradient id="ctx-art-glow">
          <stop offset="0" stopColor="var(--art-fire)" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="var(--art-fire)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--art-fire)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={LEFT} width={W - LEFT} height={H} fill={`url(#${sky})`} />
      <g fill="var(--art-star)">{STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fillOpacity={s.o} />)}</g>
      <path d={FAR} fill="var(--art-far)" />
      <Scene />
    </svg>
  )
}
