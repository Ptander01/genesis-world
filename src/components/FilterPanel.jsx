import { useState, useMemo } from 'react'
import data from '../data/genesis-data.json'
import ScriptureReveal from './ScriptureReveal.jsx'
import { formatYear } from '../lib/years.js'

const placeName = id => data.places.find(c => c.id === id)?.name ?? id
const periodOf = id => data.periods.find(p => p.id === id)

// The Places tab groups by how well each place is known, strongest first — the
// honesty rule made browsable rather than buried in tooltips.
const CERTAINTY_ORDER = ['secure', 'probable', 'approximate', 'traditional', 'contested', 'region', 'unknown']

export default function FilterPanel({
  activePeriods,
  selectedEventId,
  viewMode,
  onPeriodToggle,
  onEventSelect,
  onViewModeChange,
  onLocate,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)

  // Period events grouped by period, in text order (the order they are told
  // in, which is not always the order they happened in).
  const eventsByPeriod = useMemo(() => data.periods.map(p => [
    p, data.periodEvents.filter(e => e.periodId === p.id),
  ]).filter(([, list]) => list.length), [])

  const placesByCertainty = useMemo(() => CERTAINTY_ORDER.map(c => [
    c, data.places.filter(p => p.certainty === c).sort((a, b) => a.name.localeCompare(b.name)),
  ]).filter(([, list]) => list.length), [])

  const allActive  = data.periods.every(j => activePeriods.has(j.id))
  const noneActive = data.periods.every(j => !activePeriods.has(j.id))

  function selectAll() {
    data.periods.filter(j => !activePeriods.has(j.id)).forEach(j => onPeriodToggle(j.id))
  }
  function clearAll() {
    data.periods.filter(j => activePeriods.has(j.id)).forEach(j => onPeriodToggle(j.id))
  }

  return (
    <>
      {/* Mobile hamburger toggle — only visible on small screens */}
      <button
        className="fp-mobile-toggle"
        onClick={() => setMobileOpen(o => !o)}
        aria-label="Toggle filters"
      >
        {mobileOpen ? '✕' : '☰'}
      </button>

      {/* Backdrop — mobile only, closes panel on tap */}
      {mobileOpen && (
        <div className="fp-backdrop" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`fp${mobileOpen ? ' fp--open' : ''}`}>
        {/* ── Mode toggle ── */}
        <div className="fp-tabs">
          <button
            className={`fp-tab ${viewMode === 'periods' ? 'fp-tab--active' : ''}`}
            onClick={() => onViewModeChange('periods')}
          >Periods</button>
          <button
            className={`fp-tab ${viewMode === 'events' ? 'fp-tab--active' : ''}`}
            onClick={() => onViewModeChange('events')}
          >Events</button>
          <button
            className={`fp-tab ${viewMode === 'places' ? 'fp-tab--active' : ''}`}
            onClick={() => onViewModeChange('places')}
          >Places</button>
        </div>

        {/* ── Periods ── */}
        {viewMode === 'periods' && (
          <>
            <div className="fp-toolbar">
              <button className="fp-link" onClick={selectAll} disabled={allActive}>
                Select All
              </button>
              <span className="fp-sep">·</span>
              <button className="fp-link" onClick={clearAll} disabled={noneActive}>
                Clear All
              </button>
            </div>

            <div className="fp-period-list">
              {data.periods.map(period => {
                const active = activePeriods.has(period.id)
                const undated = !period.dateRange
                return (
                  <label
                    key={period.id}
                    className={`fp-period-row ${active ? '' : 'fp-period-row--dim'}`}
                    style={{ '--jc': period.color, background: 'transparent' }}
                  >
                    <input
                      type="checkbox"
                      className="fp-check"
                      checked={active}
                      onChange={() => onPeriodToggle(period.id)}
                    />
                    <svg className="fp-line-swatch" width="36" height="10" aria-hidden="true">
                      <line
                        x1="2" y1="5" x2="34" y2="5"
                        stroke={period.color}
                        strokeWidth={undated ? 1.5 : 2.5}
                        strokeDasharray={undated ? '5 3' : undefined}
                        strokeLinecap="round"
                        strokeOpacity="0.9"
                      />
                    </svg>
                    <span className="fp-period-text">
                      <span className={`fp-period-name ${undated ? 'fp-em' : ''}`}>
                        {period.name}
                      </span>
                      <span className="fp-period-date">
                        {period.book === 'Exodus' ? 'Exod' : 'Gen'} {period.chapters} · {undated
                          ? 'undated'
                          : `${formatYear(period.dateRange[0])}–${formatYear(period.dateRange[1])}`}
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
            <div className="fp-attr-legend">
              <span className="fp-muted">
                The primeval history has no itinerary and no dates; its places
                (Ararat, Babel) show when it is on.
              </span>
            </div>
          </>
        )}

        {/* ── Events ── */}
        {viewMode === 'events' && (
          <>
            <div className="fp-book-grid">
              {data.events.map(ev => {
                const color    = periodOf(ev.periodId)?.color ?? '#a89a88'
                const selected = selectedEventId === ev.id
                return (
                  <button
                    key={ev.id}
                    className={`fp-pill ${selected ? 'fp-pill--on' : ''} ${ev.year == null ? 'fp-em' : ''}`}
                    onClick={() => { setMobileOpen(false); onEventSelect(selected ? null : ev.id) }}
                    title={`${ev.name} · ${ev.when}`}
                  >
                    <span className="fp-pill-dot" style={{ background: color }} />
                    {ev.abbrev}
                  </button>
                )
              })}
            </div>

            <div className="fp-attr-legend">
              <span className="fp-muted fp-em">Italic = undated (Genesis 1–11)</span>
            </div>

            {eventsByPeriod.map(([period, list]) => (
              <div key={period.id} className="fp-evt-cat">
                <div className="fp-evt-cat-head">
                  <span className="fp-evt-dot" style={{ background: period.color }} />
                  {period.name}
                  <span className="fp-evt-count">{list.length}</span>
                </div>
                {list.map(e => (
                  <div key={e.id} className="fp-evt-item">
                    <button
                      type="button"
                      className="fp-evt-row"
                      onClick={() => { if (e.placeId) { setMobileOpen(false); onLocate?.(e.placeId) } }}
                      disabled={!e.placeId}
                      title={`${e.label} — ${e.ref}`}
                    >
                      <span className="fp-evt-name">{e.label}</span>
                      <span className="fp-evt-loc">{e.placeId ? placeName(e.placeId) : '—'}</span>
                    </button>
                    <ScriptureReveal passageRef={e.ref} dense />
                  </div>
                ))}
              </div>
            ))}
          </>
        )}

        {/* ── Places, by certainty ── */}
        {viewMode === 'places' && (
          <>
            {placesByCertainty.map(([cert, list]) => (
              <div key={cert} className="fp-evt-cat">
                <div className="fp-evt-cat-head fp-cert-head">
                  <span className={`fp-cert-mark fp-cert-mark--${cert}`} aria-hidden="true" />
                  {cert}
                  <span className="fp-evt-count">{list.length}</span>
                </div>
                <div className="fp-cert-note">{data.certaintyKey[cert]}</div>
                {list.map(p => (
                  <div key={p.id} className="fp-evt-item">
                    <button
                      type="button"
                      className="fp-evt-row"
                      onClick={() => { if (p.coords) { setMobileOpen(false); onLocate?.(p.id) } }}
                      disabled={!p.coords}
                      title={p.identification}
                    >
                      <span className="fp-evt-name">{p.name}</span>
                      <span className="fp-evt-loc">{p.modernName}</span>
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </>
        )}

        <div className="fp-layer-divider" />
        <div className="fp-attr-credit">
          Place identifications checked against{' '}
          <a href="https://www.openbible.info/geo/" target="_blank" rel="noreferrer">OpenBible.info</a>
          {' '}(CC BY 4.0)
        </div>
        <div className="fp-attr-credit">
          Rivers and coasts are modern lines; the Dead Sea is a provisional
          reconstruction. Relief from SRTM and GMTED2010, courtesy of the U.S.
          Geological Survey, and ETOPO1, NOAA. Water and coasts from Natural Earth
          and ©{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>
          {' '}(ODbL)
        </div>
      </aside>
    </>
  )
}
