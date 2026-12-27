import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react'
import MapView from './MapView'
import ReaderTimeline from './ReaderTimeline.jsx'
import ReaderTimelineCompact from './ReaderTimelineCompact.jsx'
import NavTabs from './NavTabs.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import StudyLinks from './StudyLinks.jsx'
import planIndex from '../data/reading-plan/index.json'
import data from '../data/genesis-data.json'
import { formatYear } from '../lib/years.js'
import { sceneAfter } from '../lib/scenes.js'
import { verseStudyUrl } from '../lib/studyLinks.js'
import { lastOpened, noteOpened, placeIn, readDays, savePlace, setDayRead } from '../lib/readingProgress.js'
import { useMediaQuery } from '../lib/useMediaQuery.js'

// Per-day verse text is lazy — you read one day at a time. Vite turns this glob
// into one chunk per day.
const DAY_FILES = import.meta.glob('../data/reading-plan/day-*.json')

const DAYS = planIndex.days
// The map holds the story so far: the Exodus comes on with its own days
const ALL_PERIODS = new Set(data.periods.map(p => p.id))
const GENESIS_PERIODS = new Set(data.periods.filter(p => p.book !== 'Exodus').map(p => p.id))
const PLACE = new Map(data.places.map(p => [p.id, p]))
const placeName = id => PLACE.get(id)?.name ?? null
const pinned = id => Boolean(id && PLACE.get(id)?.coords)

// The plan's day numbers are day-of-year in 2027, so each day has a date.
const PLAN_YEAR = 2027
const dateOf = day => new Date(PLAN_YEAR, 0, day)
const dateLabel = day => dateOf(day).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

function todaysIndex() {
  const now = new Date()
  if (now.getFullYear() !== PLAN_YEAR) return -1
  const doy = Math.floor((now - new Date(PLAN_YEAR, 0, 0)) / 864e5)
  return DAYS.findIndex(d => d.day === doy)
}

// With no day in the URL: the day already open earlier today (coming back from a
// study, or catching up on another day), else today's reading, else wherever the
// reader was last, else the first day.
function defaultIndex() {
  const last = lastOpened()
  const lastIdx = last ? DAYS.findIndex(d => d.day === last.day) : -1
  if (last?.today && lastIdx >= 0) return lastIdx
  const today = todaysIndex()
  return today >= 0 ? today : Math.max(0, lastIdx)
}

// The verse at the top of the column is the reader's place. Resuming puts that
// verse back at the same height, so the two must share this offset.
const PLACE_TOP = 72
const placeLabel = ref => {
  const [book, c, v] = ref.split('-')
  return `${book[0].toUpperCase()}${book.slice(1)} ${c}:${v}`
}

// Genesis 1–11 is undated. While reading it the map's routes stay unrevealed —
// a year just before Abram's birth hides every itinerary — rather than showing
// all of the patriarchs' journeys at once over the story of the flood.
const BEFORE_ABRAHAM = data.dateRange[0] - 1

// A few days open on a year carried over from the day before. Whether it was an
// estimate is then a question for the data: an estimate only if nothing dated to
// that year rests on the text's own numbers.
const DATED = [...data.periods.flatMap(p => p.waypoints ?? []), ...data.events, ...data.periodEvents]
const carriedBasis = year => {
  const same = DATED.filter(x => x.year === year)
  return same.length && same.some(x => x.basis !== 'estimate') ? 'text' : 'estimate'
}

function loadDay(day) {
  const loader = DAY_FILES[`../data/reading-plan/day-${String(day).padStart(3, '0')}.json`]
  if (!loader) return Promise.reject(new Error(`no data for day ${day}`))
  return loader().then(m => m.default ?? m)
}

/**
 * A place mark, set inline at the verse where the story arrives somewhere (or
 * where a dated event begins). It is what moves the map within a chapter. Reads
 * as an annotation, not scripture: small caps, its own rule, no verse number.
 */
function Mark({ mark, on, refCb }) {
  const own = mark.placeId ? PLACE.get(mark.placeId) : null
  // Only the mark's own place is named. A mark with none (Isaac's birth, which
  // Genesis does not locate) leaves the map where it was, and must not borrow
  // that place's name as though the text put the event there.
  const where = own?.name ?? null
  const unpinned = own && !own.coords
  return (
    <div className={`rd-mark${on ? ' rd-mark--on' : ''}`} ref={refCb}>
      <span className="rd-mark-pin" aria-hidden="true" />
      {where && <span className="rd-mark-place">{where}</span>}
      {unpinned && <span className="rd-mark-tag">no pin — not locatable</span>}
      {own?.certainty === 'traditional' && <span className="rd-mark-tag">traditional site</span>}
      {own?.certainty === 'contested' && <span className="rd-mark-tag">location contested</span>}
      {/* A mark with no year of its own prints none — the held year is the
          story's, not the mark's. */}
      {mark.yearBasis !== 'held' && (
        <span className="rd-mark-when">{formatYear(mark.year, mark.yearBasis)}</span>
      )}
      <span className="rd-mark-label">{mark.label}</span>
    </div>
  )
}

/**
 * A picture of the verse just read. Its size is set before it loads: the reader
 * reopens a day by scrolling to a verse, and a late change of height would move it.
 */
function Scene({ scene }) {
  return (
    <figure className="gr-scene">
      <img src={scene.src} alt={scene.alt} width="1400" height="840" fetchPriority="low" />
      <figcaption>{scene.note}</figcaption>
    </figure>
  )
}

/**
 * Verse numbers show the chapter too whenever the chapter turns mid-passage.
 * Each one links to its verse's Hebrew, word by word, at Blue Letter Bible.
 */
function Passage({ passage, book, markAt, register, activeKey }) {
  return (
    <div className="gr-passage">
      {passage.verses.map((v, i) => {
        const m = markAt.get(`${v.c}:${v.v}`)
        const ref = `${book}-${v.c}-${v.v}`
        const scene = sceneAfter(ref)
        const turned = i > 0 && v.c !== passage.verses[i - 1].c
        return (
          <div key={`${v.c}:${v.v}`}>
            {m && <Mark mark={m.mark} on={m.key === activeKey} refCb={el => register(m.key, el)} />}
            <p className="rd-v" data-ref={ref}>
              <a
                className={`rd-vn${turned ? ' rd-vn--chapter' : ''}`}
                href={verseStudyUrl(book, v.c, v.v)}
                target="_blank" rel="noopener noreferrer"
                title={`${v.c}:${v.v} in Hebrew, word by word`}
                aria-label={`Verse ${v.v}: Hebrew word study`}
              >
                {turned ? `${v.c}:${v.v}` : v.v}
              </a>
              {v.t}
            </p>
            {scene && <Scene scene={scene} />}
          </div>
        )
      })}
    </div>
  )
}

/**
 * The reader: Genesis and Exodus a day at a time, as the 2027 plan sets them — whole
 * chapters, then the day's Psalm — with the map and the timeline tracking
 * where the story is.
 *
 * "Where am I" runs over a flat list of *stops* in document order: each section
 * head, plus each place mark inside it. A section head stands wherever the story
 * already was; a mark moves it on. Psalms have no place and no year, so the map
 * and the timeline hold where the story left them.
 */
export default function Reader({ theme = 'dark', onThemeChange, initialDay = null }) {
  const startIdx = useMemo(() => {
    const i = DAYS.findIndex(d => d.day === initialDay)
    return i >= 0 ? i : defaultIndex()
  }, [initialDay])

  const [dayIdx, setDayIdx] = useState(startIdx)
  // Day data is stamped with the day it belongs to, so switching days derives an
  // empty pane instead of needing a synchronous reset inside the loading effect.
  const [loaded, setLoaded] = useState(null)
  const [active, setActive] = useState(0)
  const [indexOpen, setIndexOpen] = useState(false)
  const [read, setRead] = useState(readDays)
  const [noticeDoneFor, setNoticeDoneFor] = useState(null)
  const narrow = useMediaQuery('(max-width: 820px)')

  const scrollerRef = useRef(null)
  const stopRefs = useRef([])
  const panToPlaceRef = useRef(null)
  const lastPannedRef = useRef(null)

  const meta = DAYS[dayIdx]
  const fresh = loaded?.day === meta.day
  const day = fresh ? loaded.data : null
  const error = fresh ? loaded.error : null
  const resumeAt = (fresh && loaded.resumeAt) || null
  const sections = useMemo(() => day?.sections ?? [], [day])

  // Load the active day, and prefetch the next one so paging forward is instant.
  useEffect(() => {
    let cancelled = false
    loadDay(meta.day)
      .then(d => { if (!cancelled) setLoaded({ day: meta.day, data: d, error: null, resumeAt: placeIn(meta.day) }) })
      .catch(e => { if (!cancelled) setLoaded({ day: meta.day, data: null, error: e.message }) })
    const next = DAYS[dayIdx + 1]
    if (next) loadDay(next.day).catch(() => {})
    return () => { cancelled = true }
  }, [meta.day, dayIdx])

  // Keep the URL shareable. replaceState doesn't fire hashchange, so this can't
  // loop back through the router.
  useEffect(() => {
    window.history.replaceState(null, '', `#/read/${meta.day}`)
    noteOpened(meta.day)
  }, [meta.day])

  useEffect(() => {
    stopRefs.current = []
    scrollerRef.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [meta.day])

  // Pick up where this day was left. Runs before paint, so the top of the day
  // never flashes by; again once the web fonts land, since they move every line,
  // unless the reader has already started scrolling.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!day || !resumeAt || !scroller) return
    let live = true
    const go = () => {
      const el = live && scroller.querySelector(`[data-ref="${resumeAt}"]`)
      if (!el) return
      const top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
      scroller.scrollTo({ top: top - PLACE_TOP, behavior: 'instant' })
    }
    const stop = () => { live = false }
    go()
    document.fonts?.ready.then(go)
    const takeover = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    takeover.forEach(t => window.addEventListener(t, stop, { passive: true }))
    return () => { stop(); takeover.forEach(t => window.removeEventListener(t, stop)) }
  }, [day, resumeAt])

  // Keep the place as the day is read: the first verse still showing. Its first
  // verse means the day hasn't been started, so nothing is kept.
  useEffect(() => {
    const scroller = scrollerRef.current
    if (!day || !scroller) return
    let timer = 0
    const save = () => {
      timer = 0
      const line = scroller.getBoundingClientRect().top + PLACE_TOP + 2
      const verses = [...scroller.querySelectorAll('[data-ref]')]
      const i = verses.findIndex(el => el.getBoundingClientRect().bottom > line)
      const el = i < 0 ? verses.at(-1) : verses[i]
      savePlace(day.day, i === 0 ? null : el?.dataset.ref)
    }
    const onScroll = () => { timer ||= setTimeout(save, 250) }
    // A phone can drop the page without another scroll or timer ever running.
    const onHide = () => { if (document.hidden && timer) { clearTimeout(timer); save() } }
    scroller.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onHide)
    return () => {
      clearTimeout(timer)
      scroller.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [day])

  const showNotice = Boolean(resumeAt) && noticeDoneFor !== meta.day
  useEffect(() => {
    if (!showNotice) return
    const t = setTimeout(() => setNoticeDoneFor(meta.day), 8000)
    return () => clearTimeout(t)
  }, [showNotice, meta.day])

  // Stops in document order: the section head, then its marks by verse.
  const { stops, markAt, indexOfKey } = useMemo(() => {
    const stops = []
    const markAt = new Map()
    sections.forEach((s, si) => {
      stops.push({
        key: `sec-${s.id}`, si, kind: s.kind,
        placeId: s.placeId, mapPlaceId: pinned(s.placeId) ? s.placeId : null,
        year: s.year, yearBasis: s.yearBasis, periodId: s.periodId,
        chapter: s.chapter, verse: 1,
      })
      for (const m of s.marks ?? []) {
        const key = `mark-${m.id}`
        stops.push({
          key, si, kind: 'mark',
          placeId: m.placeId, mapPlaceId: m.mapPlaceId,
          year: m.year, yearBasis: m.yearBasis, periodId: m.periodId,
          chapter: m.anchor.c, verse: m.anchor.v,
        })
        markAt.set(`${m.anchor.c}:${m.anchor.v}`, { mark: m, key })
      }
    })
    const indexOfKey = new Map(stops.map((s, i) => [s.key, i]))
    return { stops, markAt, indexOfKey }
  }, [sections])

  const register = useCallback((key, el) => {
    const i = indexOfKey.get(key)
    if (i != null) stopRefs.current[i] = el
  }, [indexOfKey])

  // The active stop is the last one whose top edge has passed the reading line
  // (35% down the column). Section heads are long blocks and marks short ones,
  // so "nearest centre" would let a section always win; "last passed" lets a
  // mark take over exactly when you read past it.
  const measure = useCallback(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const line = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.35
    let best = 0
    stopRefs.current.forEach((el, i) => {
      if (!el) return
      if (el.getBoundingClientRect().top <= line) best = i
    })
    setActive(prev => (prev === best ? prev : best))
  }, [])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    measure()
    scroller.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      scroller.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [measure, day])

  const stop = stops[active] ?? stops[0] ?? null
  const activeSi = stop?.si ?? -1
  const activeKey = stop?.key ?? null

  // Where the story is, for the map and the timeline. A Psalm moves nothing, so
  // it inherits the last story stop before it.
  const story = useMemo(() => {
    if (!stop) return null
    if (stop.kind !== 'psalm') return stop
    for (let i = active - 1; i >= 0; i--) if (stops[i].kind !== 'psalm') return stops[i]
    return null
  }, [stop, stops, active])

  // A stop with no year of its own shows the last one the story reached, and must
  // show it as firmly or as loosely ("c.") as it was given there.
  const storyBasis = useMemo(() => {
    for (let i = story ? stops.indexOf(story) : -1; i >= 0; i--) {
      if (stops[i].kind !== 'psalm' && stops[i].yearBasis !== 'held') return stops[i].yearBasis
    }
    return carriedBasis(story?.year)
  }, [story, stops])

  // Hold the last real position: several stops legitimately have no pin
  // (Eden, Nod, the Psalms), and jumping the map to nowhere is worse than
  // leaving it where the story last was.
  useEffect(() => {
    const placeId = story?.mapPlaceId
    if (!placeId || lastPannedRef.current === placeId) return
    lastPannedRef.current = placeId
    panToPlaceRef.current?.(placeId)
  }, [story])

  const goDay = useCallback(d => {
    const i = DAYS.findIndex(x => x.day === d)
    if (i >= 0) { setDayIdx(i); setIndexOpen(false); setNoticeDoneFor(null) }
  }, [])

  useEffect(() => {
    const onKey = e => {
      if (e.target.closest?.('input, textarea, button')) return
      if (e.key === 'ArrowRight' && dayIdx < DAYS.length - 1) goDay(DAYS[dayIdx + 1].day)
      if (e.key === 'ArrowLeft' && dayIdx > 0) goDay(DAYS[dayIdx - 1].day)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dayIdx, goDay])

  const undated = story?.periodId === 'primeval'
  const mapYear = undated ? BEFORE_ABRAHAM : (story?.year ?? meta.year ?? BEFORE_ABRAHAM)
  const totalVerses = useMemo(() => DAYS.reduce((a, d) => a + d.verseCount, 0), [])
  const dayPlaces = meta.placeIds.map(placeName).filter(Boolean)
  // The map labels only today's places (memoised per day: a new Set every
  // render would rebuild the whole map on every scroll stop).
  const labelPlaceIds = useMemo(() => new Set(meta.placeIds), [meta.placeIds])

  return (
    <div className="rd gr" data-theme={theme}>
      <div className="rd-map" aria-hidden="true">
        <div className="rd-map-layer rd-map-layer--on">
          <MapView
            activePeriods={meta.periodIds.includes('exodus') ? ALL_PERIODS : GENESIS_PERIODS}
            selectedEventId={null}
            timelineYear={mapYear}
            hoveredPlaceId={story?.mapPlaceId ?? null}
            onPlaceHover={() => {}}
            onPlaceClick={() => {}}
            isPlaying={false}
            detailPeriodId={null}
            onMapReady={fn => {
              panToPlaceRef.current = fn
              // Resuming can put the story further on before the map is ready.
              const first = lastPannedRef.current ?? DAYS[startIdx].startPlaceId
              if (first) { lastPannedRef.current = first; fn(first) }
            }}
            theme={theme}
            fitMode="slice"
            labelPlaceIds={labelPlaceIds}
          />
        </div>
        <div className="rd-map-scrim" />
      </div>

      <div className="rd-scroll" ref={scrollerRef}>
        <div className="rd-col">
          <header className="gr-dayhead">
            <div className="gr-dayhead-bar">
              <NavTabs current="reader" />
              {onThemeChange && (
                <ThemeToggle
                  theme={theme}
                  onToggle={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
                />
              )}
            </div>
            <div className="gr-dayhead-row">
              <span className="rd-kicker">
                Day {meta.day} of {DAYS.length}
                <span className="gr-daynum"> · {dateLabel(meta.day)}{read.has(meta.day) && ' · Read ✓'}</span>
              </span>
              <button className="gr-index-btn" type="button" onClick={() => setIndexOpen(o => !o)}>
                {indexOpen ? 'Close index' : `All ${DAYS.length} days`}
              </button>
            </div>
            <h1 className="gr-title">{meta.title}</h1>
            <p className="gr-subcite">and {meta.psalm}</p>
            <p className="gr-meta">
              {meta.verseCount} verses
              {meta.year == null
                ? <> · undated</>
                : <> · {[...new Set([meta.year, meta.endYear].map(y => formatYear(y)))].join('–')}</>}
              {dayPlaces.length > 0 && <> · {dayPlaces.slice(0, 5).join(' · ')}{dayPlaces.length > 5 && ' …'}</>}
            </p>
            <p className="gr-study-hint">Tap a verse number for its Hebrew. Studies and more follow each chapter.</p>
          </header>

          {indexOpen && (
            <nav className="gr-index" aria-label="Reading plan index">
              <p className="gr-index-count">{read.size} of {DAYS.length} days read. Saved in this browser only.</p>
              {DAYS.map((d, i) => (
                <button
                  key={d.day}
                  type="button"
                  className={`gr-index-item${i === dayIdx ? ' gr-index-item--on' : ''}`}
                  onClick={() => goDay(d.day)}
                >
                  <span className="gr-index-n">{d.day}</span>
                  <span className="gr-index-cite">{d.title} · {d.psalm}</span>
                  {read.has(d.day) && <span className="gr-index-read">Read ✓</span>}
                  <span className="gr-index-v">{dateOf(d.day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                </button>
              ))}
            </nav>
          )}

          {error && <p className="gr-error">Couldn’t load day {meta.day}: {error}</p>}
          {!day && !error && <p className="gr-loading">Loading day {meta.day}…</p>}

          {sections.map((s, si) => {
            const isPsalm = s.kind === 'psalm'
            const book = s.book.toLowerCase()
            const where = isPsalm ? null : placeName(s.placeId)
            return (
              <section
                key={s.id}
                ref={el => register(`sec-${s.id}`, el)}
                className={`rd-sec gr-sec${isPsalm ? ' gr-sec--psalm' : ''}${si === activeSi ? ' rd-sec--on' : ''}`}
              >
                <div className="rd-sec-head">
                  <span className="rd-day">{s.cite}</span>
                  {where && <span className="rd-place">{where}</span>}
                  {s.periodId === 'primeval' && si === sections.findIndex(x => x.periodId === 'primeval') && (
                    <span className="rd-place rd-undated">undated — before Abraham</span>
                  )}
                </div>
                {isPsalm && <p className="gr-note">The day’s Psalm. The map and the timeline hold where the story left them.</p>}
                <blockquote className="rd-verses">
                  {s.passages.map(p => (
                    <Passage
                      key={p.cite}
                      passage={p}
                      book={book}
                      markAt={isPsalm ? new Map() : markAt}
                      register={register}
                      activeKey={activeKey}
                    />
                  ))}
                </blockquote>
                <StudyLinks book={book} chapter={s.chapter} cite={s.cite} />
              </section>
            )
          })}

          <footer className="gr-foot">
            <div className="rd-end-rule" />
            {day && (
              <button
                type="button"
                className={`gr-done${read.has(meta.day) ? ' gr-done--on' : ''}`}
                aria-pressed={read.has(meta.day)}
                onClick={() => setRead(setDayRead(meta.day, !read.has(meta.day)))}
              >
                {read.has(meta.day) ? `Day ${meta.day} read ✓` : `Mark day ${meta.day} as read`}
              </button>
            )}
            <div className="gr-pager">
              <button
                type="button"
                className="gr-page"
                disabled={dayIdx === 0}
                onClick={() => goDay(DAYS[dayIdx - 1].day)}
              >← Day {dayIdx > 0 ? DAYS[dayIdx - 1].day : ''}</button>
              <span className="gr-page-of">{dayIdx + 1} / {DAYS.length}</span>
              <button
                type="button"
                className="gr-page"
                disabled={dayIdx === DAYS.length - 1}
                onClick={() => goDay(DAYS[dayIdx + 1].day)}
              >Day {dayIdx < DAYS.length - 1 ? DAYS[dayIdx + 1].day : ''} →</button>
            </div>
            <p className="rd-end-note">
              Scripture quoted from the {planIndex.translation.name} ({planIndex.translation.note}),
              fetched from {planIndex.translation.source}. Days follow {planIndex.plan}: Genesis
              and Exodus in {DAYS.length} days, {totalVerses.toLocaleString()} verses with the Psalms. Years
              follow the {data.chronology.label.toLowerCase()} ({data.chronology.anchor});{' '}
              {data.chronology.alternative}
            </p>
          </footer>
        </div>
      </div>

      {showNotice && (
        <div className="gr-resume" role="status">
          <span>Picked up at {placeLabel(resumeAt)}</span>
          <button type="button" onClick={() => {
            setNoticeDoneFor(meta.day)
            scrollerRef.current?.scrollTo({ top: 0, behavior: 'instant' })
          }}>Start of day</button>
        </div>
      )}

      {narrow ? (
        <ReaderTimelineCompact
          days={DAYS}
          activeDay={meta.day}
          stop={story}
          basis={storyBasis}
          read={read}
          onPickDay={goDay}
        />
      ) : (
        <ReaderTimeline
          days={DAYS}
          activeDay={meta.day}
          stop={story}
          read={read}
          onPickDay={goDay}
        />
      )}
    </div>
  )
}
