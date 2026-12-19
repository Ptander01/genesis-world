#!/usr/bin/env node
/**
 * Draws the hero's three parallax layers as SVG — a Negev night over Abraham's
 * tents: "Look now toward the sky, and count the stars" (Gen 15:5).
 *
 *   node scripts/build-hero-art.mjs   → src/assets/hero/genesis-{sky,ridges,tents}.svg
 *
 * Generated rather than painted so it can be re-tuned with the palette; the
 * star field uses a seeded PRNG so the same build draws the same sky. These
 * stand in until (if ever) the hero gets painted art like Jesus's World's.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src/assets/hero')
mkdirSync(OUT, { recursive: true })
const W = 1600, H = 900

let seed = 2091
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)

// ── Sky: oxblood night grading to an ember horizon, and the stars.
const stars = []
for (let i = 0; i < 520; i++) {
  const x = rand() * W
  const y = Math.pow(rand(), 1.6) * H * 0.62            // denser overhead
  const r = rand() < 0.94 ? 0.5 + rand() * 0.9 : 1.4 + rand() * 1.1
  const o = (0.35 + rand() * 0.65) * (1 - y / (H * 0.75))
  stars.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#f6e7d2" fill-opacity="${o.toFixed(2)}"/>`)
}
writeFileSync(join(OUT, 'genesis-sky.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#07030a"/><stop offset="0.38" stop-color="#170810"/>
<stop offset="0.6" stop-color="#3a0f17"/><stop offset="0.72" stop-color="#6d2421"/>
<stop offset="0.8" stop-color="#a5502f"/><stop offset="1" stop-color="#c77a43"/>
</linearGradient>
<radialGradient id="m" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe9c4" stop-opacity="0.9"/><stop offset="1" stop-color="#ffe9c4" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#g)"/>
<g>${stars.join('')}</g>
</svg>
`)

// ── Ridge lines: smooth noise-ish profiles from summed sines.
function ridge(base, amp, freqs, phase) {
  const pts = []
  for (let x = 0; x <= W; x += 16) {
    let y = base
    freqs.forEach(([f, a], i) => { y += Math.sin((x / W) * Math.PI * 2 * f + phase + i * 1.7) * amp * a })
    pts.push(`${x},${y.toFixed(1)}`)
  }
  return `M0,${H} L${pts.join(' L')} L${W},${H} Z`
}
writeFileSync(join(OUT, 'genesis-ridges.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<defs>
<linearGradient id="r1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2a26"/><stop offset="1" stop-color="#2a1416"/></linearGradient>
<linearGradient id="r2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d1b1c"/><stop offset="1" stop-color="#1a0b0e"/></linearGradient>
</defs>
<path d="${ridge(610, 26, [[1.3, 1], [3.1, 0.45], [7, 0.15]], 0.4)}" fill="url(#r1)" fill-opacity="0.85"/>
<path d="${ridge(660, 34, [[0.9, 1], [2.3, 0.5], [5.5, 0.2]], 2.1)}" fill="url(#r2)"/>
</svg>
`)

// ── Foreground: a near hill, and three tents with a fire's glow.
const tent = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">
<path d="M-60,0 L-8,-58 L0,-62 L8,-58 L60,0 Z" fill="#120709"/>
<path d="M-8,-58 L0,-62 L8,-58 L6,0 L-6,0 Z" fill="#1d0c0f"/>
<path d="M-4,0 L0,-26 L4,0 Z" fill="#c9733d" fill-opacity="0.55"/>
</g>`
writeFileSync(join(OUT, 'genesis-tents.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">
<defs><radialGradient id="f" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#f0a05a" stop-opacity="0.45"/><stop offset="1" stop-color="#f0a05a" stop-opacity="0"/></radialGradient></defs>
<path d="${ridge(760, 30, [[0.6, 1], [1.7, 0.4]], 4.2)}" fill="#0d0507"/>
<ellipse cx="1180" cy="742" rx="120" ry="40" fill="url(#f)"/>
${tent(1080, 752, 0.9)}${tent(1250, 748, 1.15)}${tent(1390, 760, 0.75)}
</svg>
`)
console.log('hero art written to src/assets/hero/')
