import { useEffect, useRef } from 'react'
import data from '../data/genesis-data.json'
import { formatYear, tickYear } from '../lib/years.js'
import { DOMAIN, PERIODS } from '../lib/readerAxis.js'

const pct = y => ((y - DOMAIN[0]) / (DOMAIN[1] - DOMAIN[0])) * 100
const TICKS = [-2100, -2000, -1900]
const SPEEDS = [1, 2, 0.5]
const COLOR = Object.fromEntries(data.periods.map(p => [p.id, p.color]))
const DATED = data.events.filter(e => e.year != null)

/**
 * The atlas's timeline on a phone. The desktop console is one SVG stretched to fit,
 * and its lettering came out a few pixels wide. This is plain HTML: the periods, to
 * open one, and the flag events, to open one. While the story is told it is only a
 * slider for the year, because the map needs the room.
 */
export default function AtlasTimelineCompact({
  timelineYear, activePeriods, selectedEventId, playSpeed,
  onYearChange, onSpeedChange, onPeriodOpen, onEventSelect,
}) {
  const rowRef = useRef(null)

  // Bring the open event's chip into the row's view, wherever it was opened from
  useEffect(() => {
    const row = rowRef.current
    const chip = row?.querySelector('[aria-pressed="true"]')
    if (chip) row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: 'smooth' })
  }, [selectedEventId])

  if (timelineYear !== null) {
    return (
      <div className="atl atl--story">
        <div className="atl-scrub">
          {PERIODS.map(p => (
            <span key={p.id} className="atl-band" aria-hidden="true"
              style={{ left: `${pct(p.dr[0])}%`, width: `${pct(p.dr[1]) - pct(p.dr[0])}%`, '--lane': p.lane, '--c': p.color }} />
          ))}
          <input type="range" min={DOMAIN[0]} max={DOMAIN[1]} step="1" value={Math.round(timelineYear)}
            aria-label="Year" aria-valuetext={formatYear(Math.round(timelineYear))}
            onChange={e => onYearChange(+e.target.value)} />
        </div>
        <button type="button" className="atl-speed" aria-label={`Playback speed ${playSpeed}×. Change`}
          onClick={() => onSpeedChange(SPEEDS[(SPEEDS.indexOf(playSpeed) + 1) % SPEEDS.length])}>
          {playSpeed === 0.5 ? '½' : playSpeed}×
        </button>
      </div>
    )
  }

  return (
    <div className="atl">
      <div className="atl-axis">
        {PERIODS.map(p => (
          <button key={p.id} type="button" className={`atl-period${activePeriods.has(p.id) ? ' on' : ''}`}
            aria-label={`Open ${p.name}, ${formatYear(p.dr[0])} to ${formatYear(p.dr[1])}`}
            style={{ left: `${pct(p.dr[0])}%`, width: `${pct(p.dr[1]) - pct(p.dr[0])}%`, '--lane': p.lane, '--c': p.color }}
            onClick={() => onPeriodOpen(p.id)}>
            {p.name}
          </button>
        ))}
        <span className="atl-line" aria-hidden="true" />
        {DATED.map(e => (
          <span key={e.id} aria-hidden="true" className={`atl-mark${e.id === selectedEventId ? ' on' : ''}`}
            style={{ left: `${pct(e.year)}%`, '--c': COLOR[e.periodId] }} />
        ))}
        {TICKS.map(y => (
          <span key={y} className="atl-tick" style={{ left: `${pct(y)}%` }}>{tickYear(y)} BC</span>
        ))}
      </div>
      <div className="atl-events" ref={rowRef} role="group" aria-label="Events">
        {data.events.map(e => (
          <button key={e.id} type="button" aria-pressed={e.id === selectedEventId}
            className={`atl-event${e.year == null ? ' atl-event--undated' : ''}`}
            style={{ '--c': COLOR[e.periodId] }} onClick={() => onEventSelect(e.id)}>
            {e.abbrev}
          </button>
        ))}
      </div>
    </div>
  )
}
