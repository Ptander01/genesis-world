#!/usr/bin/env node
/**
 * Builds the Genesis and Exodus days of the 2027 reading plan into the data the reader
 * consumes. Reproducible: re-run it any time the plan table or
 * src/data/genesis-data.json changes. Nothing downstream is hand-edited — fix the
 * table below or the data file, and re-run.
 *
 *   node scripts/build-reading-plan.mjs            # uses the HTTP cache
 *   node scripts/build-reading-plan.mjs --refetch  # ignores the cache
 *
 * Output: src/data/reading-plan/index.json   (29 days: citations, years, places —
 *                                             small, imported eagerly)
 *         src/data/reading-plan/day-NNN.json (verse text + marks — lazy per day)
 *
 * ── The plan ──
 * "One Story That Leads to Jesus — Reading Plan 2027", which runs the Bible in
 * canonical order with one Psalm a day. Day numbers are the plan's own, which are
 * day-of-year (Genesis is days 1–16, Exodus days 17–29). Each day is a run of whole
 * chapters of one book, plus Psalm n on day n.
 *
 * ── Sections and marks ──
 * The plan has no sub-day breaks, so the section unit is the chapter — each
 * chapter is one section, then the day's Psalm. Chapters are too coarse
 * for the map on their own (chapter 12 alone runs Haran → Shechem → Bethel → the
 * Negev → Egypt), so the location spine is carried by *marks*: every waypoint,
 * flag event and period event in genesis-data.json that has a ref becomes a mark
 * anchored at the first verse of that ref. The reader treats sections and marks
 * alike as "stops" in document order, so the map moves within a chapter.
 *
 * ── Years: no clamping, no invented dates ──
 * The Gospels reader clamped years non-decreasing. Genesis cannot be clamped:
 * it narrates out of order on purpose (Abraham dies at 25:8, fifteen years
 * *after* the twins born at 25:24; Isaac dies at 35:29, thirteen years after
 * Joseph is sold in ch. 37). A stop with no year of its own holds the last one
 * seen, marked `yearBasis: 'held'`. Genesis 1–11 is undated: its stops carry
 * year null, and no interpolation is allowed to invent one. Psalms carry no
 * place and no year — the map and the timeline hold where the story left them.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const OUT_DIR = join(ROOT, 'src/data/reading-plan')
const CACHE_FILE = join(HERE, '.chapter-cache.json')
const REFETCH = process.argv.includes('--refetch')

const TRANSLATION = { id: 'web', name: 'World English Bible', note: 'Public Domain', source: 'bible-api.com' }
const PLAN_NAME = 'One Story That Leads to Jesus — Reading Plan 2027'

// ─────────────────────────────────────────────────────────────────────────────
// The plan, verbatim from the print edition (day · chapters · Psalm).
// This table is the source of truth.
// ─────────────────────────────────────────────────────────────────────────────
const PLAN = `
1\tGenesis 1–3\tPsalm 1
2\tGenesis 4–7\tPsalm 2
3\tGenesis 8–11\tPsalm 3
4\tGenesis 12–15\tPsalm 4
5\tGenesis 16–18\tPsalm 5
6\tGenesis 19–21\tPsalm 6
7\tGenesis 22–24\tPsalm 7
8\tGenesis 25–28\tPsalm 8
9\tGenesis 29–31\tPsalm 9
10\tGenesis 32–34\tPsalm 10
11\tGenesis 35–37\tPsalm 11
12\tGenesis 38–40\tPsalm 12
13\tGenesis 41–42\tPsalm 13
14\tGenesis 43–45\tPsalm 14
15\tGenesis 46–47\tPsalm 15
16\tGenesis 48–50\tPsalm 16
17\tExodus 1–3\tPsalm 17
18\tExodus 4–6\tPsalm 18
19\tExodus 7–9\tPsalm 19
20\tExodus 10–12\tPsalm 20
21\tExodus 13–15\tPsalm 21
22\tExodus 16–18\tPsalm 22
23\tExodus 19–21\tPsalm 23
24\tExodus 22–24\tPsalm 24
25\tExodus 25–27\tPsalm 25
26\tExodus 28–29\tPsalm 26
27\tExodus 30–31\tPsalm 27
28\tExodus 32–34\tPsalm 28
29\tExodus 35–40\tPsalm 29
`.trim()

// What each book must come to: every chapter once, every verse of the WEB.
// `abbr` is how genesis-data.json cites it.
const BOOKS = {
  Genesis: { abbr: 'Gen', chapters: 50, verses: 1533 },
  Exodus: { abbr: 'Exod', chapters: 40, verses: 1213 },
}

const dash = s => s.replace(/[–—−]/g, '-')

function parsePlan(text) {
  return text.split('\n').filter(Boolean).map(raw => {
    const [dayStr, reading, ps] = dash(raw).split('\t')
    const g = /^(\w+) (\d+)(?:-(\d+))?$/.exec(reading.trim())
    const p = /^Psalm (\d+)$/.exec(ps.trim())
    if (!g || !BOOKS[g[1]] || !p) throw new Error(`unparsed plan row: ${raw}`)
    const book = g[1], c1 = +g[2], c2 = g[3] ? +g[3] : c1
    const chapters = []
    for (let c = c1; c <= c2; c++) chapters.push(c)
    return { day: +dayStr, book, chapters, psalm: +p[1], cite: `${book} ${c1}${c2 > c1 ? `–${c2}` : ''}` }
  })
}

// ── Chapter fetching ────────────────────────────────────────────────────────
// bible-api.com caps a request at two chapters, so the primitive is one whole
// chapter at a time, cached.

const cache = (!REFETCH && existsSync(CACHE_FILE)) ? JSON.parse(readFileSync(CACHE_FILE, 'utf8')) : {}
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function getChapter(book, n) {
  const key = `${book} ${n}`
  if (cache[key]) return cache[key]
  const url = `https://bible-api.com/${encodeURIComponent(key)}?translation=web`
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url)
      if (res.status === 429) { await sleep(4000 * attempt); continue }
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      // Trim only the ends: interior line breaks are the WEB's poetry lineation
      // (Lamech's song, Jacob's blessing, every Psalm) and the reader keeps them.
      cache[key] = (data.verses ?? []).map(v => ({ c: v.chapter, v: v.verse, t: (v.text ?? '').trim() }))
      process.stdout.write(`  ${key} (${cache[key].length}v)\n`)
      await sleep(900)
      return cache[key]
    } catch (err) {
      if (attempt === 4) throw new Error(`${key}: ${err.message}`)
      await sleep(2000 * attempt)
    }
  }
}

// ── The data file ───────────────────────────────────────────────────────────

const data = JSON.parse(readFileSync(join(ROOT, 'src/data/genesis-data.json'), 'utf8'))
const PLACES = new Map(data.places.map(p => [p.id, p]))
const PERIODS = data.periods

// Period by position in the text, from each period's declared span — never by
// year, because the periods overlap in time (Abraham dies when the twins are 15).
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1])
const bookOf = p => p.book ?? 'Genesis'
function periodAt(book, c, v) {
  const p = PERIODS.find(p => bookOf(p) === book && before(p.span[0], [c, v]) && before([c, v], p.span[1]))
  return p?.id ?? null
}

// First verse of a ref: "Gen 23:17-20" → { book: 'Genesis', c: 23, v: 17 }
const BY_ABBR = Object.fromEntries(Object.entries(BOOKS).map(([book, b]) => [b.abbr, book]))
function anchorOf(ref) {
  const m = /(\w+)\s+(\d+):(\d+)/.exec(dash(ref ?? ''))
  return m && BY_ABBR[m[1]] ? { book: BY_ABBR[m[1]], c: +m[2], v: +m[3] } : null
}

// Every located, referenced item becomes a candidate mark. Precedence when two
// share an anchor verse: the itinerary (where the patriarch is) beats a flag
// event, which beats a period event.
const RANK = { waypoint: 0, event: 1, periodEvent: 2 }
const candidates = []
for (const p of PERIODS) {
  for (const w of p.waypoints) {
    candidates.push({ kind: 'waypoint', periodId: p.id, placeId: w.placeId, year: w.year, basis: w.basis, label: w.note, ref: w.ref })
  }
}
for (const e of data.events) {
  // `markRef` moves the mark off the ref's first verse when the place arrives
  // later in the story — the Flood reaches Ararat at 8:4, not at 6:9.
  candidates.push({ kind: 'event', periodId: e.periodId, placeId: e.placeId, year: e.year, basis: e.basis, label: e.name, ref: e.ref, markRef: e.markRef, eventId: e.id })
}
for (const e of data.periodEvents) {
  candidates.push({ kind: 'periodEvent', periodId: e.periodId, placeId: e.placeId, year: e.year, basis: e.basis ?? (e.year == null ? 'undated' : 'text'), label: e.label, ref: e.ref, markRef: e.markRef })
}

const marksByVerse = new Map()
const badPlaces = []
for (const c of candidates) {
  const a = anchorOf(c.markRef ?? c.ref)
  if (!a) continue
  // A mark with neither a place nor a year moves nothing; it isn't a stop.
  if (!c.placeId && c.year == null) continue
  if (c.placeId && !PLACES.has(c.placeId)) badPlaces.push(`${c.ref} → ${c.placeId}`)
  const k = `${a.book} ${a.c}:${a.v}`
  const prev = marksByVerse.get(k)
  if (!prev || RANK[c.kind] < RANK[prev.kind]) marksByVerse.set(k, { ...c, anchor: { c: a.c, v: a.v } })
}

// ── Build ───────────────────────────────────────────────────────────────────

const days = parsePlan(PLAN)

// Integrity: every chapter of every book exactly once.
const problems = []
for (const [book, { chapters }] of Object.entries(BOOKS)) {
  const covered = days.filter(d => d.book === book).flatMap(d => d.chapters)
  for (let c = 1; c <= chapters; c++) {
    const n = covered.filter(x => x === c).length
    if (n !== 1) problems.push(`${book} ${c} is read ${n} times`)
  }
}

mkdirSync(OUT_DIR, { recursive: true })
for (const f of readdirSync(OUT_DIR)) if (/^day-\d+\.json$/.test(f)) unlinkSync(join(OUT_DIR, f))

// Running position, carried across sections and days in reading order.
let here = { placeId: null, year: null }
const bookVerses = Object.fromEntries(Object.keys(BOOKS).map(b => [b, 0]))
let psalmVerses = 0, markCount = 0, totalBytes = 0
const usedMarks = new Set()

const index = {
  _readme: 'Generated by scripts/build-reading-plan.mjs — do not hand-edit. Verse text lives in the per-day files; this index carries only what the day picker and the timeline need.',
  plan: PLAN_NAME,
  translation: TRANSLATION,
  days: [],
}

const stopYears = []

for (const d of days) {
  const sections = []

  for (const c of d.chapters) {
    const verses = await getChapter(d.book, c)
    bookVerses[d.book] += verses.length
    totalBytes += verses.reduce((a, v) => a + v.t.length, 0)

    // The section's own stop sits at the chapter head: it is wherever the story
    // already was, unless a mark anchors on verse 1.
    const periodId = periodAt(d.book, c, 1)
    const head = marksByVerse.get(`${d.book} ${c}:1`)
    const startPlace = head?.placeId ?? here.placeId
    const undated = PERIODS.find(p => p.id === periodId)?.dateRange == null
    const startYear = undated ? null : (head?.year ?? here.year)

    const marks = []
    for (const v of verses) {
      const m = marksByVerse.get(`${d.book} ${c}:${v.v}`)
      if (!m) continue
      usedMarks.add(`${d.book} ${c}:${v.v}`)
      const mPeriod = periodAt(d.book, c, v.v)
      const mUndated = PERIODS.find(p => p.id === mPeriod)?.dateRange == null
      // A mark without a pinnable place of its own leaves the map where it was —
      // that includes Eden and Nod, which are named but cannot be located, and
      // so are labelled at their own mark and never carried forward. Without a
      // year of its own a mark holds the running year — except inside the
      // undated prologue, where nothing may acquire a BC year.
      const pinnable = m.placeId && PLACES.get(m.placeId)?.coords
      const placeId = pinnable ? m.placeId : here.placeId
      const year = mUndated ? null : (m.year ?? here.year)
      marks.push({
        id: `m${c}-${v.v}`,
        anchor: m.anchor,
        placeId: m.placeId ?? null,
        mapPlaceId: placeId,
        year,
        yearBasis: mUndated ? 'undated' : (m.year != null ? m.basis : 'held'),
        periodId: mPeriod,
        label: m.label,
        ref: m.ref,
        kind: m.kind,
        eventId: m.eventId ?? null,
      })
      here = { placeId, year: mUndated ? here.year : year }
      if (!mUndated && year != null) stopYears.push(year)
      markCount++
    }

    sections.push({
      id: `d${d.day}-${BOOKS[d.book].abbr.toLowerCase()}${c}`,
      kind: 'story',
      book: d.book,
      cite: `${d.book} ${c}`,
      chapter: c,
      placeId: startPlace,
      year: startYear,
      yearBasis: undated ? 'undated' : (head?.year != null ? head.basis : 'held'),
      periodId,
      verseCount: verses.length,
      passages: [{ cite: `${d.book} ${c}`, book: d.book, verses }],
      marks,
    })
  }

  // The day's Psalm: no place, no year, no period. Everything holds.
  const ps = await getChapter('Psalms', d.psalm)
  psalmVerses += ps.length
  totalBytes += ps.reduce((a, v) => a + v.t.length, 0)
  sections.push({
    id: `d${d.day}-ps${d.psalm}`,
    kind: 'psalm',
    book: 'Psalm',
    cite: `Psalm ${d.psalm}`,
    chapter: d.psalm,
    placeId: null,
    year: null,
    yearBasis: 'none',
    periodId: null,
    verseCount: ps.length,
    passages: [{ cite: `Psalm ${d.psalm}`, book: 'Psalms', verses: ps }],
    marks: [],
  })

  const dayOut = { day: d.day, translation: TRANSLATION, sections }
  writeFileSync(join(OUT_DIR, `day-${String(d.day).padStart(3, '0')}.json`), JSON.stringify(dayOut))

  const told = sections.filter(s => s.kind === 'story')
  const stops = told.flatMap(s => [s, ...s.marks])
  const years = stops.map(s => s.year).filter(y => y != null)
  const placeIds = [...new Set(stops.map(s => s.mapPlaceId ?? s.placeId)
    .filter(id => id && PLACES.get(id)?.coords))]
  index.days.push({
    day: d.day,
    cite: `${d.cite} | Psalm ${d.psalm}`,
    title: d.cite,
    psalm: `Psalm ${d.psalm}`,
    year: years.length ? years[0] : null,
    endYear: years.length ? years[years.length - 1] : null,
    periodIds: [...new Set(stops.map(s => s.periodId).filter(Boolean))],
    // The first place to pan to when the day opens: where the day *starts*,
    // which may be carried over from the previous day.
    startPlaceId: told[0]?.placeId && PLACES.get(told[0].placeId)?.coords ? told[0].placeId : null,
    placeIds,
    sectionCount: sections.length,
    verseCount: sections.reduce((a, s) => a + s.verseCount, 0),
  })
}

writeFileSync(join(OUT_DIR, 'index.json'), JSON.stringify(index, null, 1))
writeFileSync(CACHE_FILE, JSON.stringify(cache))

const unused = [...marksByVerse.keys()].filter(k => !usedMarks.has(k))

console.log(`\nplan      ${PLAN_NAME}`)
console.log(`days      ${days.length} (plan days ${days[0].day}–${days[days.length - 1].day})`)
console.log(`verses    ${Object.entries(bookVerses).map(([b, n]) => `${b} ${n}`).join(' · ')} · Psalms ${psalmVerses}`)
console.log(`text      ${(totalBytes / 1024).toFixed(0)} KB`)
console.log(`marks     ${markCount} anchored (of ${marksByVerse.size} candidates)`)
console.log(`years     ${stopYears.length ? `${Math.min(...stopYears)} … ${Math.max(...stopYears)}` : '—'}`)
for (const [book, { verses }] of Object.entries(BOOKS)) {
  if (bookVerses[book] !== verses) problems.push(`${book} has ${bookVerses[book]} verses, not ${verses}`)
}
if (problems.length) console.log(`\n!! the plan does not come out right:\n  ${problems.join('\n  ')}`)
if (badPlaces.length) console.log(`\n!! place ids not in genesis-data.json:\n  ${badPlaces.join('\n  ')}`)
if (unused.length) console.log(`\n!! marks whose anchor verse was never read: ${unused.join(', ')}`)
if (problems.length || badPlaces.length) process.exitCode = 1
