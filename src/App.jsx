import { useState, useEffect, useRef, useMemo } from 'react'
import MapView from './components/MapView'
import CanaanInset from './components/CanaanInset'
import FilterPanel from './components/FilterPanel'
import TimelineBar from './components/TimelineBar'
import EventPanel from './components/EventPanel'
import PlayControls from './components/PlayControls'
import StoryLayer from './components/StoryLayer'
import SearchBar from './components/SearchBar'
import ThemeToggle from './components/ThemeToggle'
import NavTabs from './components/NavTabs'
import data from './data/genesis-data.json'
import { BEATS, beatIndexAt, beatBounds } from './lib/storyBeats.js'
import { formatYear } from './lib/years.js'
import { CANAAN_FRAME } from './lib/canaanInset.js'
import './index.css'

// Play runs the dated span: Abram's birth to Joseph's death, early chronology.
const [PLAY_START, PLAY_END] = data.dateRange

// Roughly the story card and its margin, in px: the first step pans the map
// before there is a card on screen to measure
const STORY_CARD_H = 200
// Seconds of playback per year. 360 years at 1× is three minutes — slow enough
// to read the captions, fast enough that the four centuries feel like a story.
const SECONDS_PER_YEAR = 0.5

// Curated first load: the whole Fertile Crescent at k=1 — Ur, Haran, Canaan
// and Egypt all in frame, with Abraham's route lit — rather than zoomed into
// any one corner of it. anchorX is centred because the frame is already wide.
const INITIAL_FOCUS = { lon: 38.5, lat: 33.8, scale: 1, anchorX: 0.56 }

// A link may deep-link the atlas with a filter view preselected,
// e.g. `#/?view=places`. App re-mounts when Root switches to the atlas branch,
// so a lazy initializer picks this up on arrival without an effect.
const VIEW_VALUES = ['periods', 'events', 'places']
const viewFromHash = () => {
  const q = window.location.hash.split('?')[1]
  const v = q && new URLSearchParams(q).get('view')
  return v && VIEW_VALUES.includes(v) ? v : null
}

export default function App({ theme = 'dark', onThemeChange, onShowTour }) {
  const [activePeriods, setActivePeriods]   = useState(() => new Set(['abraham']))
  const [selectedEventId, setSelectedEventId] = useState(null)
  const [viewMode, setViewMode]             = useState(() => viewFromHash() ?? 'periods')
  const [timelineYear, setTimelineYear]     = useState(null)
  const [hoveredPlaceId, setHoveredPlaceId] = useState(null)
  const [isPlaying, setIsPlaying]           = useState(false)
  const [playSpeed, setPlaySpeed]           = useState(1)
  const [detailPeriodId, setDetailPeriodIdState]  = useState(null)
  // The stop reached by the previous / next buttons. Null while the year alone
  // decides the stop (playing, scrubbing): several stops can share one year, so
  // a hand-picked one has to be remembered by index.
  const [stepIndex, setStepIndex]           = useState(null)
  // Place tracks reset whenever the drilled-in period changes. Done in the
  // setter rather than in an effect on detailPeriodId — the effect version is
  // what tripped react-hooks/set-state-in-effect in Jesus's World.
  const [activePlaceTracks, setActivePlaceTracks] = useState(new Set())
  const setDetailPeriodId = id => { setDetailPeriodIdState(id); setActivePlaceTracks(new Set()) }
  const panToPlaceRef = useRef(null)
  const zoomToFrameRef = useRef(null)
  // The main map is itself close in on Canaan, so the inset steps aside
  const [nearCanaan, setNearCanaan]         = useState(false)

  const playFrameRef           = useRef(null)
  const playStartTimeRef       = useRef(null)
  const playStartYearRef       = useRef(PLAY_START)
  const playSpeedRef           = useRef(1)
  const playEndRef             = useRef(PLAY_END)
  const detailPeriodIdRef      = useRef(null)
  const lastActivatedRef       = useRef(new Set())

  useEffect(() => { playSpeedRef.current = playSpeed }, [playSpeed])
  useEffect(() => { detailPeriodIdRef.current = detailPeriodId }, [detailPeriodId])

  const selectedEvent   = useMemo(() => {
    if (!selectedEventId) return null
    return data.events.find(b => b.id === selectedEventId) ?? null
  }, [selectedEventId])

  const highlightRange = selectedEvent?.year != null ? [selectedEvent.year, selectedEvent.year] : null

  const picked = stepIndex === null ? null : BEATS[stepIndex]
  const beatIndex = stepIndex ?? beatIndexAt(timelineYear)
  const [firstBeat, lastBeat] = beatBounds(detailPeriodId)
  const canPrev = beatIndex > firstBeat
  const canNext = beatIndex < lastBeat

  // Hand control back to the year: drop the picked stop and its map glow
  function clearStep() {
    if (stepIndex === null) return
    setStepIndex(null)
    setHoveredPlaceId(null)
  }

  // Hop to the previous or next stop. Always pauses: a button that moved the
  // story only for playback to run on past it would be no control at all.
  function handleStep(dir) {
    if (dir < 0 ? !canPrev : !canNext) return
    const i = Math.min(lastBeat, Math.max(firstBeat, beatIndex + dir))
    const beat = BEATS[i]
    handlePause()
    setSelectedEventId(null)
    setStepIndex(i)
    setTimelineYear(beat.year)
    setActivePeriods(new Set(
      data.periods.filter(p => p.dateRange && p.dateRange[0] <= beat.year).map(p => p.id)
    ))
    setHoveredPlaceId(beat.placeId)
    panToPlaceRef.current?.(beat.placeId, { coveredBelow: STORY_CARD_H })
  }

  function stopFrame() {
    if (playFrameRef.current) {
      cancelAnimationFrame(playFrameRef.current)
      playFrameRef.current = null
    }
  }

  function startPlayLoop(fromYear) {
    playStartYearRef.current = fromYear
    playStartTimeRef.current = performance.now()

    function tick(now) {
      const elapsed      = now - playStartTimeRef.current
      const yearsElapsed = (elapsed / 1000) * playSpeedRef.current / SECONDS_PER_YEAR
      const newYear      = Math.min(playStartYearRef.current + yearsElapsed, playEndRef.current)

      setTimelineYear(newYear)

      // Activate periods as their start year is reached (only on change)
      const shouldBeActive = data.periods
        .filter(j => j.dateRange && j.dateRange[0] <= newYear)
        .map(j => j.id)
      const prev = lastActivatedRef.current
      const newlyActive = shouldBeActive.filter(id => !prev.has(id))
      if (newlyActive.length > 0) {
        newlyActive.forEach(id => prev.add(id))
        setActivePeriods(new Set(prev))
      }

      if (newYear >= playEndRef.current) {
        setIsPlaying(false)
        playFrameRef.current = null
        return
      }
      playFrameRef.current = requestAnimationFrame(tick)
    }

    playFrameRef.current = requestAnimationFrame(tick)
  }

  function handlePlay() {
    const detailId  = detailPeriodIdRef.current
    const detailJrn = detailId ? data.periods.find(j => j.id === detailId && j.dateRange) : null
    const effectiveStart = detailJrn ? detailJrn.dateRange[0] : PLAY_START
    const effectiveEnd   = detailJrn ? detailJrn.dateRange[1] : PLAY_END
    playEndRef.current   = effectiveEnd

    const from = (timelineYear !== null && timelineYear >= effectiveStart && timelineYear < effectiveEnd)
      ? timelineYear
      : effectiveStart

    // Seed lastActivatedRef with periods already active before the start year
    lastActivatedRef.current = new Set(
      data.periods.filter(j => j.dateRange && j.dateRange[0] <= from).map(j => j.id)
    )
    clearStep()
    setIsPlaying(true)
    startPlayLoop(from)
  }

  function handlePause() {
    stopFrame()
    setIsPlaying(false)
  }

  function handleReset() {
    stopFrame()
    setIsPlaying(false)
    clearStep()
    setTimelineYear(null)
    setActivePeriods(new Set())
    setSelectedEventId(null)
    lastActivatedRef.current = new Set()
  }

  function handleSpeedChange(speed) {
    setPlaySpeed(speed)
    playSpeedRef.current = speed
    if (isPlaying) {
      stopFrame()
      // Restart from current year with new speed
      const from = timelineYear ?? PLAY_START
      playStartYearRef.current = from
      playStartTimeRef.current = performance.now()

      function tick(now) {
        const elapsed      = now - playStartTimeRef.current
        const yearsElapsed = (elapsed / 1000) * playSpeedRef.current / SECONDS_PER_YEAR
        const newYear      = Math.min(playStartYearRef.current + yearsElapsed, playEndRef.current)

        setTimelineYear(newYear)

        const shouldBeActive = data.periods
          .filter(j => j.dateRange && j.dateRange[0] <= newYear)
          .map(j => j.id)
        const prev = lastActivatedRef.current
        const newlyActive = shouldBeActive.filter(id => !prev.has(id))
        if (newlyActive.length > 0) {
          newlyActive.forEach(id => prev.add(id))
          setActivePeriods(new Set(prev))
        }

        if (newYear >= playEndRef.current) {
          setIsPlaying(false)
          playFrameRef.current = null
          return
        }
        playFrameRef.current = requestAnimationFrame(tick)
      }

      playFrameRef.current = requestAnimationFrame(tick)
    }
  }

  function handlePeriodToggle(periodId) {
    if (isPlaying) handlePause()
    setActivePeriods(prev => {
      const next = new Set(prev)
      if (next.has(periodId)) next.delete(periodId)
      else next.add(periodId)
      return next
    })
  }

  function handleEventSelect(eventId) {
    if (isPlaying) handlePause()
    setSelectedEventId(prev => prev === eventId ? null : eventId)
  }

  function handleYearChange(year) {
    if (isPlaying) handlePause()
    clearStep()
    setTimelineYear(year)
  }

  // Story mode entry — exit detail/event focus and play the whole dated span
  function handleStoryPlay() {
    setDetailPeriodId(null)
    detailPeriodIdRef.current = null // handlePlay reads the ref synchronously
    setSelectedEventId(null)
    handlePlay()
  }

  function handlePlaceTrackToggle(placeId) {
    setActivePlaceTracks(prev => {
      const next = new Set(prev)
      if (next.has(placeId)) next.delete(placeId)
      else next.add(placeId)
      return next
    })
  }

  // Selecting a place on the map pans to it; there are no town plans here.
  function handlePlaceLocate(placeId) {
    setHoveredPlaceId(placeId)
    panToPlaceRef.current?.(placeId)
  }

  // The inset's own click. Playback would pan the map straight back, so it pauses.
  function handleCanaanZoom() {
    if (isPlaying) handlePause()
    zoomToFrameRef.current?.({ coveredBelow: timelineYear === null ? 0 : STORY_CARD_H })
  }

  // Leaving the story puts the atlas back as it opened, with Abraham's route lit
  function handleStoryExit() {
    handleReset()
    setActivePeriods(new Set(['abraham']))
  }

  // Arrow keys walk the story once it is open
  const stepRef = useRef(null)
  useEffect(() => { stepRef.current = timelineYear === null ? null : handleStep })
  useEffect(() => {
    const onKey = e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select')) return
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (dir && stepRef.current) { e.preventDefault(); stepRef.current(dir) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => () => stopFrame(), [])

  return (
    <div className="app">
      <header className="app-header">
        <h1>Genesis World</h1>
        <NavTabs current="atlas" />
        <SearchBar
          onPlaceSelect={handlePlaceLocate}
          onEventSelect={eventId => {
            setSelectedEventId(eventId)
            setViewMode('events')
          }}
        />
        <button
          className="tour-help"
          onClick={onShowTour}
          aria-label="How to use this atlas"
          title="How to use this atlas"
        >?</button>
        <ThemeToggle
          theme={theme}
          onToggle={() => onThemeChange?.(theme === 'dark' ? 'light' : 'dark')}
        />
      </header>
      <div className="app-body">
        <div className="map-container">
          <FilterPanel
            activePeriods={activePeriods}
            selectedEventId={selectedEventId}
            viewMode={viewMode}
            onPeriodToggle={handlePeriodToggle}
            onEventSelect={handleEventSelect}
            onViewModeChange={setViewMode}
            onLocate={handlePlaceLocate}
          />
          <MapView
            activePeriods={activePeriods}
            selectedEventId={selectedEventId}
            timelineYear={timelineYear}
            storyWaypoint={picked?.waypoint ?? null}
            hoveredPlaceId={hoveredPlaceId}
            onMapReady={(panFn, frameFn) => { panToPlaceRef.current = panFn; zoomToFrameRef.current = frameFn }}
            frame={CANAAN_FRAME}
            onFrameNear={setNearCanaan}
            onPlaceHover={setHoveredPlaceId}
            onPlaceClick={handlePlaceLocate}
            isPlaying={isPlaying}
            detailPeriodId={detailPeriodId}
            theme={theme}
            initialFocus={INITIAL_FOCUS}
          />
          <CanaanInset
            theme={theme}
            away={nearCanaan}
            activePeriods={activePeriods}
            selectedEvent={selectedEvent}
            timelineYear={timelineYear}
            storyWaypoint={picked?.waypoint ?? null}
            hoveredPlaceId={hoveredPlaceId}
            onZoom={handleCanaanZoom}
            onPlaceClick={handlePlaceLocate}
            onPlaceHover={setHoveredPlaceId}
          />
          <StoryLayer
            timelineYear={timelineYear}
            beatIndex={beatIndex}
            canPrev={canPrev}
            canNext={canNext}
            isPlaying={isPlaying}
            onStoryPlay={handleStoryPlay}
            onPlay={handlePlay}
            onPause={handlePause}
            onStep={handleStep}
            onExit={handleStoryExit}
          />
          <EventPanel
            event={selectedEvent}
            onClose={() => handleEventSelect(null)}
          />
        </div>
      </div>
      <TimelineBar
        activePeriods={activePeriods}
        selectedEventId={selectedEventId}
        timelineYear={timelineYear}
        scrubNote={picked && `${formatYear(picked.year, picked.basis)} · ${picked.placeName}`}
        storyWaypoint={picked?.waypoint ?? null}
        onYearChange={handleYearChange}
        onEventClick={handleEventSelect}
        highlightRange={highlightRange}
        isPlaying={isPlaying}
        detailPeriodId={detailPeriodId}
        onDetailPeriodChange={setDetailPeriodId}
        placeEvents={data.placeEvents}
        activePlaceTracks={activePlaceTracks}
        onPlaceTrackToggle={handlePlaceTrackToggle}
        onPlaceHover={setHoveredPlaceId}
        hoveredPlaceId={hoveredPlaceId}
      />
      <PlayControls
        isPlaying={isPlaying}
        playSpeed={playSpeed}
        onPlay={handlePlay}
        onPause={handlePause}
        onReset={handleReset}
        onStep={handleStep}
        canPrev={canPrev}
        canNext={canNext}
        onSpeedChange={handleSpeedChange}
      />
    </div>
  )
}
