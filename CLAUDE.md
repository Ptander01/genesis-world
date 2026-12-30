# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Genesis World** — an interactive atlas and reader for Genesis and Exodus: a D3 map of the
Fertile Crescent, a BC timeline, and a day-by-day reader that follows Patrick's
2027 plan. Same engine and glass/lip UI as Jesus's World
(`~/jesus-world`, which began as Paul's World), in crimson. The founding brief
is `GENESIS-HANDOFF.md`; the portable UI write-up is `GLASS-UI-KIT.md`.

## Commands

```bash
npm run dev -- --port 5201 --strictPort   # dev server (5173 and 5199 are taken)
npm run build                             # production build to dist/
npm run lint                              # ESLint — keep it at zero
node scripts/check-study-links.mjs        # fetches every reader study link (~30 s); run after editing studyLinks.js
```

`.claude/launch.json` (gitignored) runs the dev server on 5201. There is no test
suite: verify by running the app, and assert on computed attributes rather than
screenshots (see "The Claude browser pane" below).

Generators — re-run after editing their inputs, **never hand-edit their output**:

```bash
node scripts/build-reading-plan.mjs   # src/data/reading-plan/ (--refetch bypasses the HTTP cache)
node scripts/crop-basemap.mjs         # src/data/basemap-crescent.json
node scripts/build-hero-art.mjs       # src/assets/hero/genesis-*.svg
node scripts/build-scenes.mjs         # src/assets/scenes/*.webp (needs sharp; name a scene to draw only that one)
node scripts/build-terrain.mjs        # public/relief/*.webp + src/data/relief.json (needs sharp, a devDependency)
node scripts/build-water.mjs          # src/data/water-crescent.json
```

Not yet ported (still Levant-only from Jesus's World; January work):
`generate_regions.py`. Its old output was deleted rather than shown patchily at
this scale. `scripts/recolor-css.py` is a one-off record of the green→crimson CSS
migration, not something to re-run.

## Workflow

Patrick reviews on localhost and says "push" / "deploy" explicitly. Commit
freely; don't push unasked.

Live at **https://genesis-world-lime.vercel.app** (Vercel project
`genesis-world`; `genesis-world.vercel.app` belongs to someone else). Repo
github.com/Ptander01/genesis-world; Vercel deploys `main` on push. Git pushes
over HTTPS with a fine-grained PAT ("anderson-dashboard mac") scoped to
selected repos — a new repo must be added to that token or pushes 403.

## Architecture

React 19 + Vite, JSX only, `d3` v7, `topojson-client`, `world-atlas` (50m for
first paint). Hash router in `src/Root.jsx`.

```
Root.jsx                 — hash router; theme; hero/tour flags; the one <Analytics>
├── HeroLanding.jsx      — pinned parallax over three generated SVG layers; once per session
├── Tour.jsx             — first-run walkthrough; once ever (localStorage gw-tour-done)
├── App.jsx        (#)   — the Atlas
│   ├── NavTabs.jsx      — Atlas / Reader / Context (Context shows while TOPICS is non-empty)
│   ├── SearchBar.jsx · ThemeToggle.jsx
│   ├── FilterPanel.jsx  — Periods / Events / Places (places grouped by certainty)
│   ├── MapView.jsx      — the map
│   ├── CanaanInset.jsx  — close-up of Canaan in the corner, or a button where there is no room
│   ├── StoryLayer.jsx   — "The Patriarchs" / "Step through" buttons + caption card with previous / play / next
│   ├── EventPanel.jsx   — selected flag event: date basis, setting, certainty
│   ├── TimelineBar.jsx  — BC axis, laned period bars, 4-state flags, place thread
│   │   └── TimelineDetail.jsx → OverviewTrack · StopTrack · EventTrack · PlaceTrack
│   ├── PlayControls.jsx
│   └── AtlasTimelineCompact.jsx — the phone's timeline, in place of the two above
├── Reader.jsx     (#/read, #/read/<day>)
│   ├── MapView.jsx      — reused, fitMode="slice", labels only the day's places
│   ├── StudyLinks.jsx   — the app's own studies, then "Go deeper", after each chapter and Psalm
│   ├── ReaderTimeline.jsx — Before Abraham band + BC axis, and a DAYS rail (above 820px)
│   └── ReaderTimelineCompact.jsx — the phone's one-line bar and its sheet (820px and below)
└── ContextPane.jsx (#/context) — nine studies, from src/data/context/
```

Storage keys: `gw-theme`, `gw-entered` (session), `gw-tour-done`,
`gw-reader-tl-hint`, `gw-reading-v1` (days read, places kept, last day open),
`gw-scripture-cache-v1` (session).

### Data — `src/data/genesis-data.json` (hand-curated)

The vocabulary was renamed on day one so no field name lies about what it holds
(Jesus's World kept Paul's `journeys`/`books`/`churchEvents` and paid for it):

- `periods` — five: `exodus` (Exod 1:1–40:38, `"book": "Exodus"`; a period without
  `book` is Genesis) after four from Genesis's own toledot structure: `primeval` (1:1–11:26,
  **undated**: `dateRange: null`, no waypoints), `abraham` (11:27–25:18),
  `jacob` = Isaac & Jacob (25:19–37:1), `joseph` (37:2–50:26). Each has `span`
  (text position, `[[c,v],[c,v]]`), `dateRange` (BC as negatives), colours, and
  `waypoints[]` (`placeId`, `year`, `basis`, `durationDays`, `note`, `ref`, optional `by`).
  **Periods overlap in time** (Abraham dies when the twins are 15), so anything
  that asks "which period is this year in" takes the latest-starting one, and
  anything that asks "which period is this verse in" uses `span`, never year.
- `events` — the 20 flag chips (14 Genesis, 6 Exodus). **This array is the flag roster** — one
  definition; nothing else decides what is a flag. `year` null for the four
  primeval ones; `when` is the display string; `markRef` optionally moves the
  reader's mark off the ref's first verse (the Flood reaches Ararat at 8:4).
- `periodEvents` — everything else located/dated in a period. Optional `basis`.
- `placeEvents` — empty; the drill-down PLACES row waits for it (January).
- `places` — 53, each with `kind` (`site`|`region`), `coords` (null = **no pin**:
  Eden, Nod), `certainty`, `tier`, `identification` (prose), `openbible` (the
  OpenBible.info confidence score it was checked against, CC-BY), optional
  `alt` for a contested place's rivals (Sodom → Tall el-Hammam): one object or a list
  (the sea crossing and Sinai have three each). Read it through `rivalsOf` in `routes.js`.
- `chronology` — what the BC years rest on (early anchor, Abram 2166 BC) and the
  alternative (Middle Bronze, c. 1900–1700). The UI says which it uses.
- `certaintyKey` — the legend text for each certainty tier.

**Exodus is dated by month.** From the bush to Sinai all is 1446 BC, so its years carry
fractions (Passover −1445.75, tabernacle −1444.79 = 1445 BC) to keep the order.
`formatYear`/`tickYear` round with `Math.floor`; never print a year any other way. The
years rest on 1 Kings 6:1, and the event panel names the 1200s BC view.

`basis` on any year: `text`/`anchor` (from Genesis's numbers), `estimate`,
`held` (reader only: no year of its own), `undated`. `src/lib/years.js`
`formatYear(year, basis)` is the one way a year is printed ("2091 BC",
"c. 2045 BC", "undated").

### The honesty rules this data carries

- **Genesis 1–11 never touches the BC axis.** Ussher-style dates are not
  defensible, and on a linear axis they would crush the patriarchs into a
  sliver. Prologue stops carry year null; nothing interpolates one.
- **No pin without a place.** Eden and Nod are named at their marks in the
  reader ("no pin — not locatable") and never drawn or carried forward.
- **Certainty is drawn, not just told.** Solid dot = secure/probable; open
  dashed ring = approximate; open ring + dotted link to a rival ring =
  contested; label sublines say "traditional site" / "location contested";
  regions are letterspaced italic area labels, never dots.
- **Estimates say so** — "c." in labels, italic flag chips, and the event
  panel's date line.

### MapView (`src/components/MapView.jsx`)

Projection: `geoMercator().center([38.5, 33.8]).scale(2700)` — at k=1 the frame
holds Ur, Haran, the Nile delta and Ararat. `K_MIN 0.85` keeps the frame inside
the cropped basemap (lon 18–60, lat 16–46); `K_MAX 24` separates Bethel from Ai.
`panScaleFor(place)`: regions 1.8, Canaan sites 4.5, elsewhere 2.2.

Colours live in `MAP_INK` (`src/lib/mapInk.js`, per theme), not tokens — d3 writes
them as attributes, and `build-terrain.mjs` bakes `land` and `relief` into the
relief images, so **re-run it after changing either**. The ground is desaturated umber/parchment; the crimson
belongs to the chrome; light theme's "on" is crimson because gold reads olive.

Engine pieces carried from Jesus's World and still load-bearing:
- the per-segment route system (invisible spine, sampled sub-paths, casing
  tinted from the route's own hue via `tint()` — never `d3.color().brighter()`),
  `waypointArcLengths` (adds up the spine's own curve commands: exact, and a
  search with `getPointAtLength` made redraws 2–3× slower), progressive reveal by year, chevrons, the traveller marker;
- `applyZoomStyling` (type sizes 1/k, lines k^0.6, point marks capped at k=8);
- `segModes` sea/land classification (every leg is land; it samples the
  straight line, so Dothan → Egypt needs `"by": "land"` on its waypoint);
- the cropped basemap lazy-swap — **never rewind rings at runtime**.

**Names are placed for the zoom** (`src/lib/labelLayout.js`): they keep their size on
screen while places spread apart, so `placeLabels` works the layout out again at
each zoom, and only then: it does not depend on the pan. A name and its
"traditional site" line are one block, measured in the real fonts. Each tries the
spots round its dot, then rows further out joined to the dot by a line; `COST` says
what it avoids (other names, dots, routes, standing nearer another place's dot).
Larger places choose first and never move for smaller ones. A name with no clear
room is hidden, except tier 1, the reader's day places, and `toldPlaceId`: the place the
story or open event is at, which chooses first. Type sizes live in
`SITE_TYPE` and its neighbours there, used for both measuring and drawing.

Handlers ride refs (`onPlaceClickRef`, `onPlaceHoverRef`): the reader passes
inline no-ops, and putting them in the render effect's deps would rebuild the
map every render. The hover glow is set as attributes with no transition.

`src/lib/routes.js` holds what a route and a place look like at a given moment
(reveal by year, active places, an event's leg), shared with the inset so the two
maps cannot disagree. The scale bar is redrawn by the zoom handler: the longest
round distance that fits, at the latitude mid-frame. Anything set on a label must go
as 1/k, letter-spacing included.

**Sizes answer to the pane, not only the zoom.** A viewBox unit is a third of a pixel
on a phone, so `upscaleFor` draws type and marks up to 3× larger there: `applyZoomStyling`
and `placeLabels` take the zoom *over that*. A pan centres its place in the part of the
pane no card covers (`clearPane`, measured from the `covers` refs) and comes in closer on
a tall pane, so call `panToPlaceRef` a frame after the card or sheet appears (`panClear`).

### The atlas on a phone (`AtlasTimelineCompact.jsx`, `styles/atlas-phone.css`)

`PHONE` in `useMediaQuery.js`: 768px wide and below, or 500px high and below (a phone on
its side); the CSS repeats it. While the story is told (`.app--story`) the map gets the
room: search goes, the timeline is a year slider with a speed button, and the card docks
at the foot, or beside the map on its side. Otherwise the timeline is plain HTML: period
buttons and a row of all the events. `TimelineBar` is used on a phone only for the period
drill-down, which starting the story closes. The desktop's four flag states, its place
row and the Play tab have no phone version. A tour step's `phone` field replaces its text.

### The Canaan inset (`CanaanInset.jsx`, `src/lib/canaanInset.js`, `canaan-inset.css`)

Atlas only. A React drawing at one fixed scale, not a second map engine: same data,
`MAP_INK` and `canaan` relief sheet, no zoom. It loads its files at idle.

- **Dots never move; names do, on leader lines.** `LABEL_PLAN` gives each place a
  side and a stack, and `spread` moves a stack's rows the least that clears them.
  A new site inside the frame needs a row there or it gets no name. A land's name
  with no clear ground is left out. Widths are measured, so the fonts load first.
- `insetSlot` decides where it stands: top right; beside the filter panel while the
  event panel is open; else a small "Canaan" button (always at 768px and below).
  It repeats the sizes of the panels in `index.css`, so change them together.
- MapView's `frame` prop draws the outline and reports through `onFrameNear` when
  the main map is itself close in, and the inset steps aside. Both are unset in the
  reader. Clicking it zooms the main map in, and pauses playback, which would
  otherwise pan straight back.

### Relief and water

Bottom to top: land colour → relief sheets (both in `groundRef`) → sea →
graticule → coast → modern borders → rivers → lakes → routes → region and water
names → dots → labels.

- **The sea is painted over the land**, as one rectangle with the land cut out.
  So the relief needs no clip path and no blend mode, both of which cost on every
  frame of a pan. The sheets are opaque, finished ground, one set per theme.
- **`groundRef` is React's, not d3's.** The render effect empties and rebuilds
  `mapGRef` on every filter or day change, and a rebuilt `<image>` blinks. The
  zoom handler sets the same transform on both groups.
- Three sheets, each finer and smaller, feathered into the one below: `wide` (the
  whole basemap), `crescent`, `canaan`. A sheet is fetched only once the zoom
  passes its `minK`, and never before the page is idle.
- No contours: the relief carries the shape, and lines would compete with routes.
- `WATER_LABELS` in MapView places the water names by hand, clear of the places.

`build-water.mjs` draws from an allow-list, so no modern reservoir can slip in.
Natural Earth gives the long rivers and highland lakes; OpenStreetMap the Jordan
and Galilee (ODbL: the credit in FilterPanel is required). **Rivers and coasts are
the modern lines and say so**; old courses and the old Gulf shore are debated, so
none is drawn. The one reconstruction is the Dead Sea, marked
`provisional-reconstruction`: everything under −390 m joined to the lake, because
today's is split by evaporation ponds. Kagan et al. 2015 (abstract only read) has
it near −370 m in the Middle Bronze Age and below −414 m in the Late Bronze. The
elevation survey is modern too, so reservoirs show in the relief as flat floors.

### The Reader (`Reader.jsx`, `ReaderTimeline.jsx`, `scripts/build-reading-plan.mjs`)

Plan: **"One Story That Leads to Jesus — Reading Plan 2027"** (canonical order,
one Psalm a day). Genesis is plan days 1–16 and Exodus 17–29 (Leviticus starts at day
30, not built); day numbers are day-of-year, so a
day has a date (`dateLabel`). With no day in the URL the reader opens on the day
already open earlier today, else today's, else the last one open (`defaultIndex`).

The generator holds the plan table verbatim and emits `index.json` plus
`day-NNN.json` (zero-padded). It checks every Genesis chapter is read exactly
once (50 chapters, 1,533 verses), every Exodus one (40, 1,213), and that every place
id exists. `BOOKS` there holds each book's name, abbreviation and counts.

- A section has `kind` (`story` | `psalm`) and `book`; verse refs are `exodus-3-2`.
  The Exodus route and its rival sites come onto the reader's map only on Exodus days.
- **Sections** are chapters (the plan has no sub-day breaks), then the Psalm.
- **Marks** carry the location spine: every waypoint / flag event / period
  event with a ref becomes a mark at its first verse (precedence waypoint >
  event > period event when two share a verse). A mark with neither place nor
  year is dropped. Section heads stand wherever the story already was.
- **Years are not clamped.** Genesis narrates out of order on purpose (Abraham's
  death at 25:8 precedes the twins' birth at 25:24 in the text and follows it
  in time). A stop without a year holds the last one (`held`).
- **Psalms** have no place, year or period: map and timeline hold.

Reader stops = section heads + marks in document order; the active stop is the
*last one whose top has passed* a line 35% down the column. The map pans to
the stop's `mapPlaceId`; in the prologue the map year is set just before
Abram's birth so no route is revealed over the flood.

`Root.jsx` keys the Reader by the requested day so a link to another day
remounts it; the reader's own paging uses `replaceState` (no hashchange).

**Progress** (`src/lib/readingProgress.js`): a day is marked read by hand at its
foot, never by scrolling. An unfinished day reopens at the first verse that was
showing: a verse id (`data-ref`), never a scroll offset, since a day's height
changes with the screen and the fonts. Restoring and saving share `PLACE_TOP`.
Marking a day read drops its place. It is per browser, and the index says so.

**Story scenes** (`src/lib/scenes.js`, `scripts/build-scenes.mjs`): one picture for
each of the 20 flag events, keyed by event id.
Shown in three places: the reader (after the verse it draws, never before it),
the atlas event panel, and the playback caption, which shows only a band of it
(`focus` says how far down the subject sits). The drawings are in
`scripts/scenes/`: `kit.mjs` holds the shared figures, animals, light and filters,
and each exported function in the other files is one scene, named by its
event id. They are images, not inline SVG like ContextArt, because blur would cost
a phone every frame of a scroll. They keep the hour the text gives, so there is one
version for both themes. A scene draws only what its verses say: no faces, no
picture of God, no wings on angels, and the right number of people (nine brothers
at the pit, ten in the hall, twelve at the bed). The tabernacle is a true projection
in cubits, so change its camera (`EYE`, `CAM`), never a measurement. A scene's `note` says where the drawing
had to choose or what the text leaves open. The reader's `<img>` has a fixed size
and is not lazy: the reader reopens at a verse, and a late height would move it.

ReaderTimeline: an undated **Before Abraham** band (narrative position, by
chapter/verse) left of a linear BC axis; periods in two lanes because they
overlap; the chronology named on the axis with the alternative on hover; an
evenly spaced DAYS rail (positioned by year, days would pile up). Its SVG
stretches to fit, which made its labels unreadable on a phone, so at 820px and
below `ReaderTimelineCompact` replaces it, in plain HTML. Both read the axis from
`src/lib/readerAxis.js`.

Layout is Jesus's World's: a real 50/50 split above 820px with
`fitMode="slice"`, overlay below. Verse text uses `white-space: pre-line` —
the WEB's line breaks are poetry lineation.

### Story stops (`src/lib/storyBeats.js`)

`BEATS` is the one ordered list that play mode narrates and the previous / next
buttons walk: every dated waypoint in itinerary order, with dated flag events
merged in. **A year does not identify a stop** (four share 2091 BC), so a stop
reached by hand is App's `stepIndex`; it also tells MapView how far to draw the
route (`storyWaypoint`) and the timeline tag what to say (`scrubNote`). Playing,
scrubbing or exiting clears it and the year decides again. In the
single-period view the walk stays inside that period.

### Context studies (`#/context`, `src/data/context/`)

Nine studies in three parts (the third, "Out of Egypt", is Exodus). `index.js` is the registry (`GROUPS`, `SOURCES`,
`TOPICS`); each topic's content is a sibling `<slug>.js`, loaded lazily by slug.
`ContextReading.jsx` renders every study as one page with a contents rail; a
section's optional `tab` only groups the rail (`tabLabels` names the groups). The
blocks a section can hold are the `case`s in `ContextBlocks.jsx`; a `sources`
item takes an optional `href`, shown as "Open source".

The look, redesigned because the first version (from Jesus's World) read as
generic cards: a landscape from `ContextArt.jsx` carries each title, and the text
is Cormorant on the bare ground. Only a callout (glass) and a worked example
(well) are ever boxed; no tag pills, coloured card edges or letterspaced
micro-caps. A new study needs its own scene in `SCENES`, keyed by slug. Scene
colours are the `--art-*` properties in `context.css`, so light theme turns night
to dawn. Numerals are lining there: Cormorant's old-style 1 makes 1:1 read I:I.

Rules for the writing: original prose that credits and links its sources and
never reproduces them; scripture is the WEB, quoted exactly; claims about the
ancient world checked against a source that was actually opened; and every study
ends with a "Where readers differ" (`honesty`) block. Findings to keep:

- BEMA 4 quotes a Gilgamesh in which the flood is sent because of human noise.
  That motive is from Atrahasis; the linked Gilgamesh XI gives no reason.
- BEMA 10's "blood path" as a betrothal rite has no ancient text we could find.
  The evidence is treaties and grants, and only Genesis 15 and Jeremiah 34 show
  anyone walking between the pieces.
- BEMA 22's wedding at Sinai is a real and old Jewish reading (Jeremiah 2:2, the
  Mekhilta), but its marriage contract of about ten terms, with a stone copy each,
  has no ancient text we could find. In the Talmud the mountain overhead is a threat.
- "As Yahweh commanded Moses" comes seven times in Exodus 40 and seven in 39, and
  Yahweh speaks to Moses seven times in 25–31, counting only the narrator's lines.

Fee & Stuart, Bailey, and Richards & O'Brien were not read in full: they are
paraphrased from summaries, reviews and publisher descriptions, never quoted.

### Study links (`src/lib/studyLinks.js`)

`STUDIES` maps chapters, by book, to the app's own Context studies, only where a study
really discusses that chapter. Add rows when a study is added: the checker fails
on a study no chapter links to.

Patrick prefers BEMA, BibleProject and Fee & Stuart (the Jesus's World Context
sources) to older Protestant commentaries; Matthew Henry, Spurgeon and BibleRef
were removed at his request. David Guzik (Enduring Word) stays for Genesis 12–50
and the Psalms only: his Genesis 6 page lists ark sightings as evidence. BEMA
chapters were matched from episode transcripts, BibleProject's from the chapters
its pages cite, Rabbi Sacks's by weekly portion.

Verse numbers link to Blue Letter Bible's Hebrew interlinear (`t_conc_` +
chapter counted through the whole Bible + 3-digit verse). Theology of Work is
divided by passage, so its chapter match is a hand-made table. A 200 with the
right title is not proof of a page: christianity.com's Matthew Henry has empty
Psalms, which is why the checker also counts words.

### The BC axis (`src/lib/bcAxis.js`)

Every timeline measures with it. The 276 years from Joseph's death to the store cities
are closed up to 34 and marked "⋯", or they would take a third of the width: place
things with `bcScale`/`axisYears`, never `scaleLinear` on raw years. Playback has the
same problem, so `playYear` (`storyBeats.js`) is its clock: half a second a year, 1.5 s
for the gap, and 4 s between stops less than a year apart.

### TimelineBar

BC domain `dateRange` padded, less the gap. Capsule bars are laned like the
reader's (`CAPSULE_BARS[].lane`). Only dated events are flags; the undated
prologue band on this timeline is still to do (January). The 4-state flag
system, `packRow`, `getP` morphing, dock magnification and the `pbw-`/`tls-`
SVG id prefixes are unchanged from Jesus's World — read that repo's
CLAUDE.md for their history. Selecting a dated event opens `PlaceStoryRow`: every
itinerary visit and period event at that event's place, across all periods.

**A period bar is its route's switch**: a click is `handlePeriodToggle`, the same state as
the Periods list. Its "OPEN ›" end (`data-bar-open`) or a double click opens the drill-down,
and opening turns the route on. The switch redraws the bar between the two clicks.
Anything clickable drawn on that svg must be excluded from the scrub drag's `filter`.

**The overview is stretched to the pane** (`preserveAspectRatio="none"`), so anything that
must keep its shape undoes that: `timelineStretch.js` keeps the stretch in `--tl-k`, and
`.tl-true` (via `room(sel, n)`) scales by it, growing up to `--room`. New text or dots there
need it. It sets a CSS transform, which overrides a `transform` attribute: put it on an inner `g`.

A click on a stop or event in the drill-down zooms the map to it: `panToPlaceRef(id, { close: true })`,
nearer than a pan, and never backing out except to see a region whole.

The drill-down's rows share `src/utils/stopLayout.js`: time first, legibility
second. Every stop has a minimum slot plus width for its length of stay, events
that would collide are pushed along (many share a year), and labels are
fixed-width wrapped HTML alternating above and below the line, so they cannot
overlap. The row scrolls sideways; its scrollbar is deliberately always visible.
The overview and both rows fill the 448px panel exactly, so a change to either `SVG_H` needs that
height and `TimelineDetail`'s STOPS label height changed with it.

`OverviewTrack` is the overview at the drill-down's scale: the open period's bar
is as long as the rows below and the two scroll as one. Over the open period it
labels each stop's own year above its dot, never a plain ruler: the rows stretch
crowded years, so round years there would stand over the wrong events. It can
scroll on past a period's end, where the rows stop. To test the scroll link use
real wheel events; setting `scrollLeft` from a script in the browser pane may
not fire `scroll` until the next frame.

### Analytics (`Root.jsx`)

Vercel Web Analytics only sees History-API navigation, and this app routes on
the hash, so `Root` passes `route`/`path` to a single `<Analytics>`. **The empty
hash must become `/`**, or the atlas records nothing. Reader days group as
`/read/:day`. Web Analytics must also be enabled in the Vercel dashboard.

### Styles

- `src/styles/tokens.css` — palette (dark oxblood/gold, light parchment/crimson,
  `--crimson` for secondary emphasis), the glass/lip/well/rail/sheen/bevel
  material (see GLASS-UI-KIT.md), period swatches `--p-*` (must match
  `periods[].color`).
- `src/index.css` — atlas chrome; `src/styles/reading.css` — reader;
  `hero.css`, `context.css`.
- Floating panels, cards and tips use the panel glass tokens (`--panel-bg`,
  `--panel-blur`, `--panel-shadow`, `--radius-panel`/`--radius-card`); the fixed
  chrome (header, console, reader timeline) uses `--chrome-bg` with the
  `--hairline-gold` edge. Both flip per theme, so a panel needs no light override.
- Components reference tokens; they don't invent shadows or panel colours.

## Gotchas (each was a real cost, here or in Jesus's World)

1. **Generated files are never hand-edited.** Fix the input, re-run.
2. **Vite inlines small assets as data URIs.** An SVG data URI contains spaces,
   so a CSS `url(${x})` must be quoted — the hero's small layers silently
   rendered as `none` until it was.
3. **SVG ids are document-scoped** — every inline SVG gets its own defs prefix.
4. **Cinzel ships only 400/600/700.**
5. **The Claude browser pane** may draw only about a frame a second, so a map pan there
   looks stuck; time and phone checks are truer in headless Chrome. It can run with `document.hidden`, so d3
   transitions may not finish; it can open at 0×0 (`resize_window` first); its
   screenshots can catch a pan mid-flight. Assert on attributes and computed
   styles. Its `scroll-behavior: smooth` also means scroll in a test, then wait.
6. **Check the data before trusting a label** — including GENESIS-HANDOFF.md
   (it calls Ur "secure"; OpenBible scores the identification 703/1000, so it is
   `probable` here).
