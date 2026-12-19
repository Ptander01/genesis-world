import { useState, useRef, useEffect, useMemo } from 'react'
import data from '../data/genesis-data.json'

// Only places with coordinates are searchable — a result for Eden would have
// nowhere to pan to.
const allPlaces = data.places.filter(p => p.coords)
const allEvents = data.events
const periodById = Object.fromEntries(data.periods.map(p => [p.id, p]))

function scoreMatch(text, query) {
  const t = text.toLowerCase()
  const q = query.toLowerCase()
  if (t.startsWith(q)) return 2
  if (t.includes(q))   return 1
  return 0
}

function search(query) {
  if (!query.trim()) return []
  const q = query.trim()

  const places = allPlaces
    .map(c => ({ score: Math.max(scoreMatch(c.name, q), scoreMatch(c.modernName ?? '', q)), item: c }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(x => ({ type: 'place', id: x.item.id, label: x.item.name, sub: x.item.modernName, item: x.item }))

  const events = allEvents
    .map(b => ({ score: Math.max(scoreMatch(b.abbrev, q), scoreMatch(b.name, q)), item: b }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(x => ({
      type: 'event', id: x.item.id, label: x.item.name, sub: x.item.when,
      color: periodById[x.item.periodId]?.color, item: x.item,
    }))

  return [...places, ...events]
}

export default function SearchBar({ onPlaceSelect, onEventSelect }) {
  const [query,   setQuery]   = useState('')
  const [focused, setFocused] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const inputRef  = useRef(null)
  const wrapRef   = useRef(null)

  // Derived, not stored: results are a pure function of the query. (Jesus's
  // World copied them into state from an effect, which re-rendered twice per
  // keystroke and tripped react-hooks/set-state-in-effect.)
  const results = useMemo(() => search(query), [query])

  useEffect(() => {
    function onClickOutside(e) {
      if (!wrapRef.current?.contains(e.target)) setFocused(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  function select(result) {
    if (result.type === 'place') onPlaceSelect(result.id)
    else                         onEventSelect(result.id)
    setQuery('')
    setFocused(false)
    inputRef.current?.blur()
  }

  function onKeyDown(e) {
    if (!results.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx(i => Math.min(i + 1, results.length - 1)) }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setActiveIdx(i => Math.max(i - 1, 0)) }
    if (e.key === 'Enter' && activeIdx >= 0) select(results[activeIdx])
    if (e.key === 'Escape') { setFocused(false); inputRef.current?.blur() }
  }

  const showDropdown = focused && results.length > 0

  return (
    <div className="sb-wrap" ref={wrapRef}>
      <div className="sb-input-row">
        <svg className="sb-icon" width="12" height="12" viewBox="0 0 12 12" fill="none">
          <circle cx="5" cy="5" r="3.5" stroke="currentColor" strokeWidth="1.2"/>
          <line x1="7.8" y1="7.8" x2="11" y2="11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
        <input
          ref={inputRef}
          className="sb-input"
          type="text"
          placeholder="Search places or events…"
          value={query}
          onChange={e => { setQuery(e.target.value); setActiveIdx(-1) }}
          onFocus={() => setFocused(true)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          spellCheck={false}
        />
        {query && (
          <button className="sb-clear" onClick={() => { setQuery(''); inputRef.current?.focus() }}>✕</button>
        )}
      </div>

      {showDropdown && (
        <div className="sb-dropdown">
          {results.map((r, i) => (
            <button
              key={`${r.type}-${r.id}`}
              className={`sb-result${i === activeIdx ? ' sb-result--active' : ''}`}
              onMouseDown={e => { e.preventDefault(); select(r) }}
              onMouseEnter={() => setActiveIdx(i)}
            >
              <span className="sb-result-icon">
                {r.type === 'place'
                  ? <svg width="8" height="8" viewBox="0 0 8 8"><circle cx="4" cy="4" r="3" fill="currentColor" fillOpacity="0.6"/></svg>
                  : <svg width="8" height="8" viewBox="0 0 8 8"><polygon points="4,0 8,4 4,8 0,4" fill={r.color ?? 'currentColor'} fillOpacity="0.7"/></svg>
                }
              </span>
              <span className="sb-result-label">{r.label}</span>
              {r.sub && <span className="sb-result-sub">{r.sub}</span>}
              <span className="sb-result-type">{r.type === 'place' ? 'PLACE' : 'EVENT'}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
