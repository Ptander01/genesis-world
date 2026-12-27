import { useEffect, useId, useState } from 'react'
import data from '../data/genesis-data.json'
import { formatYear, tickYear } from '../lib/years.js'
import { DOMAIN, GAP, PERIODS, PRIMEVAL, bcScale, prologueFraction } from '../lib/readerAxis.js'

const PLACE_NAME = new Map(data.places.map(p => [p.id, p.name]))

// Percent across the axis. The prologue band has a fixed share, then a gap, so
// it never reads as the first stretch of the BC years.
const PRO_W = 19
const AX0 = 22
const pct = bcScale(DOMAIN, [AX0, 100])
const TICKS = [-2100, -1900, -1500]

/**
 * The reader's timeline on a phone. The wide strip squeezed to 375px left its
 * labels a few pixels wide, so here one line says when, where and which day, and
 * a tap opens the axis and the days at a size to read and touch. All HTML: there
 * is nothing to stretch.
 */
export default function ReaderTimelineCompact({ days, activeDay, stop, basis, read, onPickDay }) {
  const [open, setOpen] = useState(false)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const onKey = e => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const inPrologue = stop?.periodId === 'primeval'
  const year = inPrologue ? null : (stop?.year ?? null)
  const place = stop?.placeId ? PLACE_NAME.get(stop.placeId) : null
  const when = inPrologue ? 'Undated' : year != null ? formatYear(year, basis) : null
  const where = place ?? (inPrologue ? 'before Abraham' : null)

  const markerX = inPrologue ? prologueFraction(stop) * PRO_W
    : year != null ? pct(Math.min(Math.max(year, DOMAIN[0]), DOMAIN[1])) : null

  return (
    <>
      {open && <div className="gr-tlc-away" onClick={() => setOpen(false)} />}
      <div className={`gr-timeline gr-tlc${open ? ' gr-tlc--open' : ''}`}>
        <button type="button" className="gr-tlc-bar" aria-expanded={open} aria-controls={id}
          aria-label={`Timeline: ${[when, where].filter(Boolean).join(', ')}. Day ${activeDay} of ${days.length}`}
          onClick={() => setOpen(o => !o)}>
          <span className="gr-tlc-now">
            {when && <span className="gr-tlc-when">{when}</span>}
            {where && <span className="gr-tlc-where">{where}</span>}
          </span>
          <span className="gr-tlc-day">Day {activeDay} of {days.length}</span>
          <svg className="gr-tlc-caret" width="12" height="7" viewBox="0 0 10 6" fill="none" aria-hidden="true">
            <polyline points="1,5 5,1 9,5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div id={id} className="gr-tlc-sheet" hidden={!open}>
          <div className="gr-tlc-axis" aria-hidden="true">
            <div className={`gr-tlc-pro${inPrologue ? ' on' : ''}`} style={{ width: `${PRO_W}%`, '--c': PRIMEVAL.color }}>
              Before Abraham
            </div>
            {PERIODS.map(p => (
              <div key={p.id}
                className={`gr-tlc-period${!inPrologue && stop?.periodId === p.id ? ' on' : ''}`}
                style={{ left: `${pct(p.dr[0])}%`, width: `${pct(p.dr[1]) - pct(p.dr[0])}%`, '--lane': p.lane, '--c': p.color }}>
                {p.name}
              </div>
            ))}
            {TICKS.map(y => (
              <span key={y} className="gr-tlc-tick" style={{ left: `${pct(y)}%` }}>{tickYear(y)} BC</span>
            ))}
            {GAP && <span className="gr-tlc-gap" style={{ left: `${pct((GAP[0] + GAP[1]) / 2)}%` }}>⋯</span>}
            {markerX != null && <span className="gr-tlc-marker" style={{ left: `${markerX}%` }} />}
          </div>
          <p className="gr-tlc-chron">
            Genesis 1–11 is undated. Years follow the {data.chronology.label.toLowerCase()} ({data.chronology.anchor}). The dots mark some 280 years in Egypt that the text passes over.
          </p>

          <div className="gr-tlc-days">
            {days.map(d => (
              <button key={d.day} type="button"
                className={`gr-tlc-pick${d.day === activeDay ? ' on' : ''}${read.has(d.day) ? ' read' : ''}`}
                aria-current={d.day === activeDay ? 'true' : undefined}
                aria-label={`Day ${d.day}: ${d.title}, ${d.psalm}${read.has(d.day) ? ', read' : ''}`}
                onClick={() => { setOpen(false); onPickDay(d.day) }}>
                <span className="gr-tlc-pick-n">Day {d.day}{read.has(d.day) && ' ✓'}</span>
                <span className="gr-tlc-pick-c">{d.title.replace('Genesis ', 'Gen ').replace('Exodus ', 'Exod ')}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
