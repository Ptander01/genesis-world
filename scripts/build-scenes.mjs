#!/usr/bin/env node
/**
 * Draws the reader's story scenes: one picture for a moment in the story, in the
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
import { W, H, DEFS, prng } from './scenes/kit.mjs'
import * as primeval from './scenes/primeval.mjs'
import * as abraham from './scenes/abraham.mjs'
import * as jacobJoseph from './scenes/jacob-joseph.mjs'
import * as exodus from './scenes/exodus.mjs'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src/assets/scenes')
mkdirSync(OUT, { recursive: true })
const PX = 1400
const M = 70       // drawn past the edges and cropped, or every blur fades out at the frame

// Each export draws one scene, and its name is the file's name and the event's id
const SCENES = { ...primeval, ...abraham, ...jacobJoseph, ...exodus }
const only = process.argv.slice(2)
for (const [id, draw] of Object.entries(SCENES)) {
  if (only.length && !only.includes(id)) continue
  const { defs, body } = draw()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PX + 2 * M}" height="${PX * H / W + 2 * M}" viewBox="${-M * W / PX} ${-M * W / PX} ${W + 2 * M * W / PX} ${H + 2 * M * W / PX}"><defs>${DEFS}${defs}</defs>${body}<rect width="${W}" height="${H}" fill="url(#vig)"/></svg>`
  const file = join(OUT, `${id}.webp`)
  // A breath of grain: without it the dark skies break into flat patches
  const r = prng(id.length * 101), h = PX * H / W
  const grain = Buffer.from(Uint8Array.from({ length: PX * h }, () => 128 + (r() + r() + r() - 1.5) * 18))
  await sharp(await sharp(Buffer.from(svg)).extract({ left: M, top: M, width: PX, height: h }).removeAlpha().png().toBuffer())
    .composite([{ input: grain, raw: { width: PX, height: h, channels: 1 }, blend: 'soft-light' }])
    .webp({ quality: 86, smartSubsample: true }).toFile(file)
  console.log(`${id}.webp  ${Math.round(statSync(file).size / 1024)} kB`)
}
