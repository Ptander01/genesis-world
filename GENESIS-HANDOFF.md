# Handoff — "Genesis World": a Genesis atlas + reader in crimson

**What this is:** a complete handoff to start a new project — an interactive
**Genesis** dashboard (map + timeline + reader, the same UI/UX as Jesus's World)
in a **rich crimson / deep red** aesthetic, ready for Patrick's whole-Bible
read-through starting **January 1, 2027**. It says where every existing piece
lives, what to copy, what to throw away, what must change, and which traps cost
the last project weeks.

It updates `HANDOFF-TEMPLATE.md` (the Paul's World → Gospels handoff) with what
that reskin actually taught us. Written 2026-12-19.

---

## Paste this into the new Claude Code session

> I'm starting a new project: a Genesis atlas and reader with the same UI/UX as
> my Jesus's World app, in a crimson / deep red aesthetic. Read
> `/Users/patrickanderson/jesus-world/GENESIS-HANDOFF.md` in full, then
> `/Users/patrickanderson/jesus-world/CLAUDE.md` and
> `/Users/patrickanderson/jesus-world/GLASS-UI-KIT.md`. Ask me the open questions
> in §13 before building. I need the reader working by January 1.

---

## 1. The product in one paragraph

A single-page app with three synchronised surfaces, driven by one data file and
one clock. A **Reader**: the day's Genesis chapters in a reading column, with a
map pane beside it that pans to wherever the text is set, and a strip at the
bottom showing where the day falls in time and in the plan. An **Atlas**: a D3
map of the ancient Near East, where the patriarchs' itineraries are drawn as
routes and revealed progressively. A **Timeline**: period capsules, flag chips
for the marquee events, and drill-down swim lanes. Same glass/lip material, same
Cinzel / Cormorant / Lora type, same dark + parchment themes. The chrome goes
crimson instead of forest green.

**The reader is the priority.** Patrick reads Genesis in the first weeks of
January, so the reader must work on day 1. Everything else can land while he
reads.

---

## 2. Where everything lives

| What | Where |
|---|---|
| **Jesus's World** — the engine to copy (latest, most-fixed) | `/Users/patrickanderson/jesus-world` · github.com/Ptander01/Jesus-World · live at jesus-world.vercel.app |
| Its architecture reference | `jesus-world/CLAUDE.md` (long; read it all, especially MapView, TimelineBar, the Reader, Analytics) |
| Its status + backlog | `jesus-world/PROJECT-STATUS.md`, `jesus-world/HANDOFF.md` |
| **The glass/lip UI kit** (portable write-up of the look) | `jesus-world/GLASS-UI-KIT.md` |
| Earlier version of the same UI handoff (navy era) | `/Users/patrickanderson/bible-timeline/UI-STYLE-HANDOFF.md` |
| The previous app-to-app handoff (Paul → Gospels) | `jesus-world/HANDOFF-TEMPLATE.md` |
| **Paul's World** — the original engine; wide-extent map config | `/Users/patrickanderson/pauls-world` · github.com/Ptander01/pauls-world |
| **Bible Timeline** — already has Genesis chronology data | `/Users/patrickanderson/bible-timeline/src/data/bible-data.json` (`eras`, `events`, `figures`) · github.com/Ptander01/bible-timeline |
| **Bible Study Library** — study-page format, if a Context pane is added | `/Users/patrickanderson/bible-study-library` · ptander01.github.io/Bible-Study-Library |
| Jesus's World Claude memory (lessons, not code) | `~/.claude/projects/-Users-patrickanderson-jesus-world/memory/` — the new project gets its *own* memory dir, so the lessons that matter are copied into this file |

### The code inside jesus-world, by job

| Job | Files |
|---|---|
| Routing + shared state (lens, theme) + analytics | `src/Root.jsx` |
| Atlas shell, play loop, all cross-surface state | `src/App.jsx` |
| The map | `src/components/MapView.jsx` (1,630 lines) |
| Overview timeline + 4-state flags | `src/components/TimelineBar.jsx` (1,353 lines) |
| Timeline drill-down | `TimelineDetail.jsx`, `PaulStopTrack.jsx`, `PaulEventTrack.jsx`, `ChurchTrack.jsx`, `src/utils/stopLayout.js` |
| SVG material (bevel, sheen, groove) | `src/components/TimelineDefs.jsx`, `src/utils/timelineMaterial.js` |
| **The Reader** | `src/components/GospelReader.jsx`, `ReaderTimeline.jsx`, `src/styles/reading.css` |
| Reader data generator | `scripts/build-reading-plan.mjs` → `src/data/reading-plan/` |
| Map data generators | `scripts/crop-basemap.mjs`, `build-water.mjs`, `build-terrain.mjs`, `generate_regions.py` |
| Gospel-only extras (drop) | `JerusalemDiagram.jsx`, `SitePlan.jsx`, `scripts/build-site-plans.mjs`, `scripts/build-landmarks.mjs`, `src/data/passion-reading.json` |
| Side panel, filters, search, story, play | `BookDetailPanel.jsx`, `FilterPanel.jsx`, `SearchBar.jsx`, `StoryLayer.jsx`, `PlayControls.jsx` |
| Chrome | `NavTabs.jsx`, `ThemeToggle.jsx` (the 3-D toggle), `HeroLanding.jsx`, `Tour.jsx` |
| Charts page (phase 3) | `VisualsDemo.jsx` + chart components, `src/styles/visuals.css`, `src/lib/analysis.js` |
| Context pane (phase 3) | `ContextPane.jsx`, `ContextStudy.jsx`, `ContextGuide.jsx`, `ContextBlocks.jsx`, `src/data/context/`, `src/styles/context.css` |
| Tokens + global styles | `src/styles/tokens.css`, `src/index.css` (2,927 lines) |

---

## 3. Recommended approach

**Copy jesus-world, not pauls-world.** jesus-world is the same engine with two
years of fixes on top, plus the Reader, which pauls-world never had.

**Then rename the data vocabulary on day one. This is the single most important
instruction in this file.** Jesus's World was a reskin of Paul's World that kept
Paul's field names: `journeys` meant periods, `books` meant marquee events,
`churchEvents` meant things that happened at a place, `paulEvents` meant
per-period events. Nearly every serious bug found in that project came from an
inherited name being quietly wrong. Examples:
- a timeline that drew 26 of 41 route segments;
- a sea/land classifier that never fired;
- a route colour that was really the UI accent;
- a ±0.5-year date padding meant for Paul's whole-year dates.

Don't carry that debt forward a second time:

| jesus-world name | Genesis name |
|---|---|
| `gospels-data.json` | `genesis-data.json` |
| `journeys` (periods, each with `waypoints`) | `periods` (keep `waypoints` — they really are itineraries now) |
| `books` (marquee events, the flag chips) | `events` |
| `paulEvents` | `periodEvents` |
| `churchEvents` / `churchId` | `placeEvents` / `placeId` |
| `cities` | `places` |
| `PaulStopTrack` / `PaulEventTrack` / `ChurchTrack` | `StopTrack` / `EventTrack` / `PlaceTrack` |
| `BookDetailPanel` | `EventPanel` |
| `GospelReader` | `Reader` |
| `parables`, `gospels[]`, `src/lib/attestation.js` | drop — single-book app |
| the **Gospel Lens** (`lens` in Root, `TimelineBar`, `FilterPanel`, charts) | drop for v1. It's load-bearing in several components, so remove it cleanly. It could come back later as a "figure lens" (Abraham / Isaac / Jacob / Joseph). |

Do the rename in one dedicated step, build after each file, and grep for the old
names until none remain. Budget about two hours. It pays for itself the first
time something breaks.

---

## 4. Bootstrap

```bash
cd ~
rsync -a \
  --exclude node_modules --exclude dist --exclude .git --exclude .DS_Store \
  --exclude 'scripts/.chapter-cache.json' --exclude 'scripts/.water-cache.json' \
  --exclude 'scripts/.landmarks-cache.json' --exclude 'scripts/.terrain-cache' \
  --exclude '.claude' \
  jesus-world/ genesis-world/
cd genesis-world
git init && npm install
```

Then:

1. **Pin a new dev port.** 5173 is taken and 5199 is Jesus's World, so use
   **5201**. `.claude/` is gitignored, so recreate `.claude/launch.json`:
   ```json
   { "version": "0.0.1", "configurations": [ { "name": "dev",
     "runtimeExecutable": "npm",
     "runtimeArgs": ["run", "dev", "--", "--port", "5201", "--strictPort"],
     "port": 5201 } ] }
   ```
2. Update `package.json` `name`, `index.html` `<title>`, and the README.
3. Delete the Gospel-only files listed in §2. Keep the Context and Charts
   *engines* if you'll want them later, but empty their data.
4. Rewrite `CLAUDE.md` for this project as you go. Don't let it describe
   Gospels code that no longer exists.
5. Fix the three inherited lint errors (`SearchBar.jsx` setState-in-effect,
   `PaulEventTrack.jsx` unused `subY`, `App.jsx` setState-in-effect) so the new
   repo starts at **zero**. Jesus's World tolerated them as a baseline; a fresh
   repo shouldn't.
6. Create a GitHub repo under `Ptander01` and import it into Vercel. Enable
   **Web Analytics** in the Vercel dashboard; the package alone doesn't turn it
   on.

---

## 5. Data model for Genesis

### Periods — follow Genesis's own structure

Genesis is organised by its **toledot** formula, "these are the generations
of…", at 2:4, 5:1, 6:9, 10:1, 11:10, 11:27, 25:12, 25:19, 36:1 and 37:2.
That gives natural, text-derived periods:

| id | Period | Chapters | Dated? |
|---|---|---|---|
| `primeval` | Primeval History | 1–11 | **no** (see §6) |
| `abraham` | Abraham | 11:27–25:18 | yes |
| `jacob` | Isaac & Jacob | 25:19–36:43 | yes |
| `joseph` | Joseph | 37–50 | yes |

(Splitting Isaac from Jacob gives five periods. That's Patrick's call.)

### Itineraries — this engine was built for exactly this

Each dated period gets `waypoints` (place, year, duration, note, ref). Examples:
- **Abraham:** Ur → Haran → Shechem → Bethel/Ai → the Negev → Egypt → back to Bethel
  → Hebron/Mamre → Gerar → Beersheba → Moriah.
- **Jacob:** Beersheba → Bethel → Haran (Paddan-aram) → Mahanaim/Peniel → Succoth
  → Shechem → Bethel → Ephrath → Hebron.
- **Joseph:** Hebron → Shechem → Dothan → Egypt; then the family's descent →
  Beersheba → Goshen; burials at Machpelah.

### Places carry a certainty tier — Genesis's version of the honesty rule

Many Genesis sites are secure, some are probable, some are traditional only,
and a few are unknown. Give every place `certainty: 'secure' | 'probable' |
'traditional' | 'unknown'` and draw them differently:
- unknown places get **no pin** (Eden);
- traditional places are labelled as such;
- regions are drawn as regions, not points.

Starting identifications to **verify against OpenBible.info's Bible geocoding
data**, which publishes a confidence score per identification and is CC-BY. That
is the same source jesus-world's regions cite.

| Place | Identification | Certainty |
|---|---|---|
| Ur | Tell el-Muqayyar, southern Iraq | secure |
| Haran | Harran, SE Turkey | secure |
| Shechem | Tell Balata, Nablus | secure |
| Bethel | Beitin | probable |
| Hebron / Mamre | el-Khalil | secure / traditional |
| Beersheba | Tel Sheva | secure |
| Gerar | Tel Haror | probable |
| Dothan | Tell Dothan | secure |
| Goshen | eastern Nile delta | region |
| Peniel, Mahanaim | Jabbok valley | approximate |
| Moriah | Temple Mount (per 2 Chr 3:1) | traditional |
| Sodom & Gomorrah | south of the Dead Sea vs. Tall el-Hammam (north) | **contested — say so** |
| Ararat | the region of Urartu (the Armenian highlands), *not* the peak | region |
| Babel / Shinar | Babylon / lower Mesopotamia | region |
| Eden | unknown | **no pin** |

### Events (the flag chips)

About 14–16, for example: Creation, the Fall, the Flood, Babel, the Call of
Abram (12), the Covenant (15), Sodom (19), the Binding of Isaac (22), Jacob's
Ladder (28), Peniel (32), Joseph sold (37), Joseph raised (41), the Reunion (45),
Jacob's Blessing (49). Primeval events sit in the undated band (§6), not on the
BC axis.

**Lesson carried from jesus-world:** keep **one** definition of what makes an
event a flag. The flag roster there was supposed to be "`paulEvents` where
`type === 'major'`", and the two drifted apart.

---

## 6. Chronology — where the honesty rule bites hardest

`bible-timeline/src/data/bible-data.json` already holds Genesis chronology. The
patriarchs' dates in it are internally consistent:
- Abram born **2166 BC** (75 when he leaves Haran; Isaac born when he is 100);
- Jacob born 2006;
- Joseph born 1916, sold at 17, raised at 30;
- the family enters Egypt in 1876 BC, with Jacob 130;
- Joseph dies 1806 at 110.

Be precise about what is solid and what isn't:
- **The intervals come from Genesis's own numbers.** That part is the text.
- **The absolute anchor is the contested part.** 2166 BC comes from the "early"
  chronology (the 1446 BC Exodus, per 1 Kgs 6:1, plus 430 years from Exod 12:40
  in the Masoretic text). Many scholars place Abraham later, roughly the Middle
  Bronze Age, around 1900–1700 BC.

Label the timeline axis with which chronology it uses, and say so in the UI.

**Do not put Genesis 1–11 on the BC axis.** bible-timeline dates Creation at
4000 BC, the Flood at 2400 and Babel at 2200. Those are Ussher-style
reconstructions, not dates anyone can defend. On a linear axis they would also
give the primeval band about 85% of the width and crush the 360 patriarchal years
into a sliver. Render Gen 1–11 as an **undated prologue band** ("Before
Abraham") to the left of the dated axis, with its events in narrative order.

---

## 7. The map — what transfers and what must change

| Piece | Status |
|---|---|
| `crop-basemap.mjs` | **Reusable as-is.** Its box is lon 22–50, lat 20–44, which already contains Ur (46.1E, 31.0N), Haran (39.0E, 36.9N), the Nile delta and Ararat. Just re-run it. |
| MapView projection | **Must change.** jesus-world uses `geoMercator().center([35.4, 32.4]).scale(12500)`, zoomed into the Levant. Pauls-world uses `center([26, 37]).scale(950)`, the whole Mediterranean. Genesis needs the Fertile Crescent: start around **center [37.5, 33], scale ≈ 3000**, and verify that Ur and the Nile delta are both in frame at k=1. Re-tune `K_MIN` / `K_MAX` so you can zoom into Canaan. |
| Map colours | **Hardcoded in `MapView.jsx`**, not in tokens: land `#21402b`, coast `#0d2016`, halo `#0a1710`, borders, and the rest, each with a light pair. Re-derive them for the new palette. |
| `RELIEF_HIGHLANDS` in MapView | Levant coordinates. Replace with Fertile Crescent highlands (Taurus, Zagros, Judean hills, Sinai). |
| `build-terrain.mjs` | Its `BOX` is Levant-only (lon 34.55–36.25, lat 30.75–33.55) at **z10**. The Fertile Crescent at z10 would be ~2,000 tiles, so drop to **z7** (~40 tiles) or z8. Rethink the contour levels. The **bathymetry trap** still applies: the DEM includes the sea floor, so any sub-sea-level contour needs a `region` box or it traces the Mediterranean, Red Sea and Persian Gulf shelves. |
| `build-water.mjs` | Its Overpass query fetches Galilee, the Dead Sea and the Jordan. Genesis needs the **Euphrates, Tigris, Nile, Jordan and Dead Sea**, plus the Gulf. **Exclude modern reservoirs explicitly.** Atatürk, Keban and al-Assad sit on the Euphrates itself, and Nasser on the Nile; jesus-world already documents excluding them. |
| Ancient Persian Gulf shoreline | It lay well inland of today's in the 3rd millennium BC, but how far is debated. Mark it `provisional-reconstruction` or don't draw it. Same rule as the Dead Sea and Lake Huleh reconstructions that `build-terrain.mjs` refuses to ship. |
| `generate_regions.py` | **Rewrite.** It draws the 7 Herodian regions. Genesis-era "regions" are peoples and lands, not states: Shinar, Aram / Paddan-aram, Canaan, Egypt, Seir/Edom, plus Gerar's "Philistines". Whether the Philistines in Genesis are an anachronism is debated; say so. Prefer **soft labels or zones over crisp polygons**, which would claim borders nobody can draw. Keep the d3-geo gotcha documented in the script: rings must be wound planar-clockwise or the fill floods the map. |
| Route engine, sea/land classifier, chevrons, progressive reveal, `tint()` | **Reusable.** Re-check `segModes` against the new extent. In jesus-world it classified **0 of 42** legs as sea, and drew the boat crossing of the Sea of Galilee as a road, until the water layer existed. |
| Period route colours | Regenerate with the same method jesus-world documents in `tokens.css`: OKLCH, equal L and C, hues ≥45° apart, kept well away from the land hue and from the **crimson / gold chrome** (hue ~20–30° and ~80°). |

---

## 8. The Reader

`scripts/build-reading-plan.mjs` is the most reusable generator.
- It fetches **WEB** (public domain) from **bible-api.com** one chapter at a
  time, because the API caps requests at two chapters and every open-ended range
  form fails.
- It caches to `scripts/.chapter-cache.json` and slices passages locally.

Changes for Genesis:

1. **Replace the `PLAN` table.** The table's day numbers are **day-of-year** in
   Patrick's one-year plan: the Gospels run days 286–324. Get the **Genesis rows
   of that same plan** from Patrick (§13), so the numbering stays consistent
   across the year. If it is a chronological plan, Job may sit inside Genesis.
   Decide with him whether those days appear.
2. Keep the plan-table conventions:
   - `|` separates readings within a day;
   - `;` continues the same book;
   - `,` separates disjoint loci in one chapter;
   - `[additional reading: …]` marks disputed text;
   - half-verse markers are kept in the displayed citation.
3. Replace `LOCATION_OVERRIDES` and the auto-location spine. It derives each
   section's place from refs in the data file, so it'll work once
   `genesis-data.json` has refs.
4. **The year spine assumes every section has a year.** It clamps years
   non-decreasing and interpolates gaps. Primeval sections have **no year**, so
   handle `null` explicitly; don't let interpolation invent one. BC years are
   negative, so "non-decreasing" means moving toward zero.
5. Drop the curated-scenes merge (`passion-reading.json`) or replace it with
   Genesis commentary later.

`ReaderTimeline.jsx` keeps its two rows: a true chronological axis plus an
evenly spaced **DAYS** rail. Positioned by year, days pile onto one point and
become unclickable, which is why that rail exists. Its AD axis becomes a **BC
axis**: format negatives as "2091 BC" and add the undated primeval segment.

Keep the reader layout exactly. The 50/50 split, `MapView fitMode="slice"` and
the `panToCity` coordinate-space fix are all documented in jesus-world's CLAUDE.md.

---

## 9. The Timeline

- `xScale` domain `[29, 33.5]` (AD years) → the chosen BC span, e.g.
  `[-2166, -1806]`, plus the undated prologue band on the left. Format tick
  labels as BC.
- Keep the 4-state flag system and **`packRow`**. Genesis events cluster too:
  the visit at Mamre and the fall of Sodom (18–19) are a day apart, and
  Jacob's flight, Peniel and the meeting with Esau (31–33) fall within weeks.
  On a 360-year axis those collide just as Passion Week did.
- Keep `vector-effect: non-scaling-stroke` and `crispEdges` on the stretched SVG.

---

## 10. The crimson aesthetic

Same material system (see `GLASS-UI-KIT.md`). Only the palette tokens and the
tinted material tokens change. A starting point to tune with Patrick on localhost:

```css
:root {                         /* dark — oxblood ground, crimson surfaces, gold "on" */
  --bg:#170a0c; --surface:#2a1114; --surface-2:#36171b; --surface-3:#441e23;
  --accent:#d4a85a; --accent-dim:#8a6630; --accent-lt:#f0c878;
  --cream:#f4ebe4; --cream-dim:#c7aaa3; --muted:#94706a;
  --border:#4d2126; --border-lt:#642c33;
  --crimson:#9e1b2c;            /* secondary emphasis: title spans, hover rims */

  --glass-bg: rgba(23,10,12,0.60);
  --pill-bg:        linear-gradient(150deg,#3a1519 0%,#2b0f12 50%,#1f0a0d 100%);
  --pill-bg-active: linear-gradient(150deg,#1a080a 0%,#2e1013 50%,#401a1e 100%);
  --well-bg: rgba(12,3,5,0.62);
  --rail-bg: linear-gradient(180deg,rgba(58,22,27,0.85) 0%,rgba(32,12,15,0.92) 100%);
  --tip-bg:  rgba(20,7,9,0.96);
}
[data-theme="light"] {          /* warm parchment, crimson "on" */
  --bg:#f6efe9; --surface:#efe4dc; --surface-2:#e6d8ce; --surface-3:#dccabe;
  --accent:#8e1f2b; --accent-dim:#6e1821; --accent-lt:#b3313f;
  --cream:#2b1a1a; --cream-dim:#5e4440; --muted:#8c726b;
  --border:#d6c2b8; --border-lt:#c1a99e;
}
```

Gold on parchment reads olive, so the light theme switches its accent to
crimson. If it does, re-tint the gold glow in `--lip-hover` and `--lip-in-gold`
(their `rgba(201,168,76,…)` / `rgba(160,120,40,…)` terms) to match.

**The recolour checklist:**
- Tokens alone won't do it. `index.css` has hardcoded green gradients, e.g.
  `.app-header` and `.fp`: `grep -nE "rgba\((1|2)[0-9],\s?[2-5][0-9]" src/index.css`.
- **The last reskin missed one.** `.story-caption` (the play-mode narration
  card, `index.css:507` in jesus-world) is still Paul's World navy
  (`rgba(20, 26, 46, …)`) inside the green app. Grep for leftovers of **both**
  green and navy.
- The map colours are in `MapView.jsx` (§7).
- The 3-D theme toggle has its own literal colours. They're neutral and fine.
- Keep the map ground **desaturated** (umber on dark, parchment on light), not
  red, so routes and terrain stay legible. The crimson belongs to the chrome.

---

## 11. Rules that carry over (each one was a real cost)

1. **Generated files are never hand-edited.** That covers the reading plan,
   basemap, water, terrain and regions. Re-run the generator.
2. **The honesty rule.** Reconstructions are marked as reconstructions, and
   generators validate their output rather than ship a plausible wrong answer.
   Anachronistic modern data (reservoirs, modern borders) is excluded or pushed
   to the bottom of the layer stack. Anything added to the map declares what it is.
3. **Analytics must stay wired to the hash router.** Vercel's tracker only sees
   History-API navigation, so `Root.jsx` passes `route`/`path` to a single
   `<Analytics>`. The **empty hash must become `/`**, or the most-visited surface
   records nothing. Read the Analytics section of jesus-world's CLAUDE.md before
   touching it.
4. **The Claude browser pane behaves differently from a real browser.**
   - It runs with `document.hidden === true`, so d3 transitions may never
     complete.
   - It opens at a 0×0 viewport: call `resize_window` before measuring anything.
   - Its screenshots can fail to paint elements that are present.
   - Assert on computed styles and attributes, not on screenshots.
5. **Cinzel ships only 400/600/700.** 500 silently falls back to 400. Headings
   at 400 read refined.
6. **SVG ids are document-scoped.** Every inline SVG needs its own defs prefix.
7. **Check the data before trusting a label, and measure before trusting a
   description**, including this file.
8. **Workflow:** Patrick reviews on localhost and says "push" / "deploy"
   explicitly. Commit freely; don't push unasked.

---

## 12. Phasing

| When | Scope |
|---|---|
| **By Jan 1** (needed to read along) | Bootstrap + rename (§3–4) · crimson tokens · `genesis-data.json` skeleton (periods, places with certainty, events) · reading plan generated · Reader working with map pan and day picker · deployed |
| January (while reading) | Fertile Crescent terrain, water and regions · timeline with BC axis, prologue band and flags · itinerary routes and play mode · drill-down |
| Later | Charts page · Context pane with Genesis studies (ANE parallels such as Enuma Elish and the Gilgamesh flood; the toledot structure; covenant forms; honor and hospitality in the patriarchal narratives) |

---

## 13. Ask Patrick these first

1. **The reading plan.** Which one-year plan are you following? Can you share its
   Genesis rows? Jesus's World uses its day-of-year numbers (Gospels = days
   286–324). Is it chronological, with Job inside Genesis?
2. **Chronology.** Early anchor (Abram 2166 BC) as the default, with the later
   view noted? Or show both?
3. **Name and URL.** "Genesis World"? Repo name and Vercel project.
4. **Palette.** Crimson chrome with gold "on" in dark and crimson "on" in light,
   as in §10? Map ground in umber/parchment rather than red?
5. **Jan 1 scope.** Is reader + map + simple timeline enough for day 1, with the
   rest during January?
