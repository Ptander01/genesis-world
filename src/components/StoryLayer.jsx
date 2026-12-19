import { useMemo } from 'react'
import data from '../data/genesis-data.json'
import ScriptureReveal from './ScriptureReveal.jsx'
import { formatYear } from '../lib/years.js'

const placeById = Object.fromEntries(data.places.map(c => [c.id, c]))

// Every itinerary stop across the dated periods, sorted by year — the story
// "beats" play mode narrates. Periods overlap, so a year can carry beats from
// two of them; the later one in the list wins, which is the one that started
// most recently.
const BEATS = data.periods
  .flatMap(p =>
    p.waypoints.map(wp => ({
      ...wp,
      periodId: p.id,
      periodName: p.shortName,
      color: p.color,
    }))
  )
  .filter(b => b.year != null)
  .sort((a, b) => a.year - b.year)

const [PLAY_FROM, PLAY_TO] = data.dateRange

export default function StoryLayer({ timelineYear, onStoryPlay }) {
  const beat = useMemo(() => {
    if (timelineYear === null) return null
    let cur = null
    for (const b of BEATS) {
      if (b.year <= timelineYear) cur = b
      else break
    }
    if (!cur) return null
    const place = placeById[cur.placeId]
    return {
      key: `${cur.periodId}-${cur.placeId}-${cur.year}`,
      placeName: place?.name ?? cur.placeId,
      note: cur.note,
      ref: cur.ref,
      periodName: cur.periodName,
      color: cur.color,
      basis: cur.basis,
    }
  }, [timelineYear])

  // Flag events that fall in the year being played
  const happening = useMemo(() => {
    if (timelineYear === null) return []
    return data.events.filter(e => e.year != null && Math.abs(e.year - timelineYear) < 1)
  }, [timelineYear])

  if (timelineYear === null) {
    return (
      <div className="story-entry">
        <button className="story-btn" onClick={onStoryPlay}>
          <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
            <path d="M0 0 L10 6 L0 12 Z" fill="currentColor" />
          </svg>
          <span>The Patriarchs</span>
          <span className="story-btn__sub">{formatYear(PLAY_FROM)}–{formatYear(PLAY_TO)}</span>
        </button>
      </div>
    )
  }

  if (!beat) return null

  return (
    <div className="story-caption" key={beat.key}>
      <div className="story-caption__top">
        <span className="story-caption__badge" style={{ color: beat.color }}>
          {beat.periodName}
        </span>
        <span className="story-caption__year">{formatYear(timelineYear, beat.basis === 'estimate' ? 'estimate' : undefined)}</span>
      </div>
      <div className="story-caption__city">{beat.placeName}</div>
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
  )
}
