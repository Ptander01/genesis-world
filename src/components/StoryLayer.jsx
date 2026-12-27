import { useEffect, useMemo } from 'react'
import data from '../data/genesis-data.json'
import ScriptureReveal from './ScriptureReveal.jsx'
import StepIcon from './StepIcon.jsx'
import { BEATS } from '../lib/storyBeats.js'
import { sceneOf } from '../lib/scenes.js'
import { formatYear } from '../lib/years.js'

const [PLAY_FROM, PLAY_TO] = data.dateRange

export default function StoryLayer({
  timelineYear, beatIndex, canPrev, canNext, isPlaying,
  onStoryPlay, onPlay, onPause, onStep, onExit, cardRef,
}) {
  const beat = BEATS[beatIndex] ?? null
  const scene = beat?.event ? sceneOf(beat.event.id) : null

  // Fetch the next picture while this stop is told, so it is there on arrival
  useEffect(() => {
    if (beatIndex < 0) return
    const next = BEATS.slice(beatIndex + 1).find(b => b.event && sceneOf(b.event.id))
    if (next) new Image().src = sceneOf(next.event.id).src
  }, [beatIndex])

  // Flag events that fall in the year being played, other than the one the
  // caption is already named for. Not while stops are told by month: the whole
  // escape from Egypt falls in one year, so every flag of it would be listed.
  const happening = useMemo(() => {
    if (timelineYear === null || !Number.isInteger(beat?.year ?? 0)) return []
    return data.events.filter(e =>
      e.year != null && Number.isInteger(e.year) && Math.abs(e.year - timelineYear) < 1 && e.id !== beat?.event?.id)
  }, [timelineYear, beat])

  if (timelineYear === null) {
    return (
      <div className="story-entry">
        <button className="story-btn" onClick={onStoryPlay}>
          <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
            <path d="M0 0 L10 6 L0 12 Z" fill="currentColor" />
          </svg>
          <span>Abraham to Sinai</span>
          <span className="story-btn__sub">{formatYear(PLAY_FROM)}–{formatYear(PLAY_TO)}</span>
        </button>
        <button className="story-btn" onClick={() => onStep(1)} title="Walk the story one stop at a time">
          <span>Step through</span>
          <StepIcon dir={1} />
        </button>
      </div>
    )
  }

  if (!beat) return null

  return (
    <div className="story-caption" ref={cardRef}>
      {/* Only the text is keyed by beat, so it fades in anew at each stop while
          the buttons below stay mounted and keep keyboard focus. */}
      <div className="story-caption__body" key={beatIndex} aria-live={isPlaying ? 'off' : 'polite'}>
        {scene && (
          <img className="story-caption__scene" src={scene.src} alt={scene.alt} width="1400" height="840"
            style={{ objectPosition: `50% ${scene.focus}%` }} />
        )}
        <div className="story-caption__top">
          <span className="story-caption__badge" style={{ color: beat.color }}>
            {beat.periodName}
          </span>
          <span className="story-caption__year">{formatYear(timelineYear, beat.basis === 'estimate' ? 'estimate' : undefined)}</span>
        </div>
        <div className="story-caption__city">
          {beat.event ? beat.event.name : beat.placeName}
          {beat.event && beat.placeName && !beat.event.name.includes(beat.placeName) && <span className="story-caption__at">{beat.placeName}</span>}
        </div>
        {beat.note && <div className="story-caption__note">{beat.note}</div>}
        <div className="story-caption__foot">
          {beat.ref ? <span className="story-caption__ref">{beat.ref}</span> : <span />}
          {happening.length > 0 && (
            <span className="story-caption__writing">
              ✦ {happening.map(b => b.abbrev).join(' · ')}
            </span>
          )}
        </div>
        {beat.ref && <ScriptureReveal passageRef={beat.ref} dense className="story-caption__scr" />}
      </div>
      <div className="story-nav" role="group" aria-label="Story controls">
        <span className="story-nav__count">{beatIndex + 1} of {BEATS.length}</span>
        <div className="story-nav__btns">
          <button type="button" className="story-nav__btn" disabled={!canPrev} onClick={() => onStep(-1)}
            aria-label="Previous stop" title="Previous stop (←)"><StepIcon dir={-1} /></button>
          <button type="button" className="story-nav__btn story-nav__btn--play" onClick={isPlaying ? onPause : onPlay}
            aria-label={isPlaying ? 'Pause' : 'Play from here'} title={isPlaying ? 'Pause' : 'Play from here'}>
            {isPlaying
              ? <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0h3.4v12H0zM6.6 0H10v12H6.6z" fill="currentColor" /></svg>
              : <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0 L10 6 L0 12 Z" fill="currentColor" /></svg>}
          </button>
          <button type="button" className="story-nav__btn" disabled={!canNext} onClick={() => onStep(1)}
            aria-label="Next stop" title="Next stop (→)"><StepIcon dir={1} /></button>
        </div>
        <button type="button" className="story-nav__exit" onClick={onExit}>Exit</button>
      </div>
    </div>
  )
}
