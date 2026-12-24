import { useMemo, useRef, useEffect, useState } from 'react'
import StopTrack from './StopTrack'
import EventTrack from './EventTrack'
import PlaceTrack from './PlaceTrack'
import data from '../data/genesis-data.json'
import { CATEGORY_LEGEND } from '../lib/eventCategory.js'

const placeById = Object.fromEntries(data.places.map(c => [c.id, c]))

function haversineKm([lon1, lat1], [lon2, lat2]) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function PeriodStats({ period }) {
  const { totalDays, totalKm, cityCount } = useMemo(() => {
    const wps = period.waypoints
    let km = 0
    for (let i = 1; i < wps.length; i++) {
      const a = placeById[wps[i - 1].placeId]?.coords
      const b = placeById[wps[i].placeId]?.coords
      if (a && b) km += haversineKm(a, b)
    }
    const days = wps.reduce((s, w) => s + (w.durationDays || 0), 0)
    const unique = new Set(wps.map(w => w.placeId)).size
    return { totalDays: days, totalKm: Math.round(km), cityCount: unique }
  }, [period])

  const years = Math.round(totalDays / 365 * 10) / 10

  return (
    <div className="jstat-bar">
      <span className="jstat-item">
        <span className="jstat-val">{totalKm.toLocaleString()}</span>
        <span className="jstat-unit">km</span>
      </span>
      <span className="jstat-sep">·</span>
      <span className="jstat-item">
        <span className="jstat-val">{years}</span>
        <span className="jstat-unit">yrs</span>
      </span>
      <span className="jstat-sep">·</span>
      <span className="jstat-item">
        <span className="jstat-val">{cityCount}</span>
        <span className="jstat-unit">places</span>
      </span>
    </div>
  )
}

function LMarkSvg({ shape, color, size = 4 }) {
  const cx = 7, cy = 7
  return (
    <svg width={14} height={14} style={{ overflow: 'visible', display: 'block', flexShrink: 0 }}>
      {shape === 'circle' && (
        <circle cx={cx} cy={cy} r={size}
          fill={color} fillOpacity={0.45}
          stroke={color} strokeWidth={1} strokeOpacity={0.85} />
      )}
      {shape === 'diamond' && (
        <polygon points={`${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`}
          fill={color} fillOpacity={0.35}
          stroke={color} strokeWidth={1} strokeOpacity={0.85} />
      )}
      {shape === 'bar' && (
        <rect x={1} y={cy - 3} width={12} height={6} rx={2}
          fill={color} fillOpacity={0.3}
          stroke={color} strokeWidth={1} strokeOpacity={0.65} />
      )}
    </svg>
  )
}

function LabelCol({ sections }) {
  return (
    <div className="tld-label-col">
      {sections.map((sec, i) => (
        <div
          key={i}
          className="tld-label-section"
          style={sec.flex ? { flex: sec.flex } : { height: sec.height }}
        >
          <span className="tld-label-name">{sec.name}</span>
          {/* legend tooltip shown on hover over the whole section */}
          <div className="tld-legend-icons">
            {sec.items.map((item, j) => <LMarkSvg key={j} {...item} />)}
          </div>
          <div className="tld-legend-popup">
            {sec.items.map((item, j) => (
              <div key={j} className="tld-legend-entry">
                <LMarkSvg {...item} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function StopNoteCard({ stop, city, onClose }) {
  if (!stop) return null
  return (
    <div className="snc">
      <div className="snc-header">
        <span className="snc-city">{city?.name ?? stop.placeId}</span>
        {city?.modernName && <span className="snc-modern">{city.modernName}</span>}
        <button className="snc-close" onClick={onClose}>✕</button>
      </div>
      {stop.note && <p className="snc-note">{stop.note}</p>}
      {stop.ref && <span className="snc-ref">{stop.ref}</span>}
    </div>
  )
}

export default function TimelineDetail({
  period,
  placeEvents,
  activePlaceTracks,
  onPlaceTrackToggle,
  timelineYear,
  storyWaypoint,
  onPlaceHover,
  hoveredPlaceId,
}) {
  const periodPlaceEvents = useMemo(
    () => (period ? placeEvents.filter(e => e.periodId === period.id) : []),
    [placeEvents, period]
  )

  const placeIds = useMemo(() => {
    const seen = new Set()
    const ids  = []
    for (const ev of periodPlaceEvents) {
      if (!seen.has(ev.placeId)) { seen.add(ev.placeId); ids.push(ev.placeId) }
    }
    return ids
  }, [periodPlaceEvents])

  // Scroll sync on the inner .tld-track-area elements
  const bodyRef    = useRef(null)
  const syncingRef = useRef(false)

  useEffect(() => {
    const body = bodyRef.current
    if (!body) return

    const containers = Array.from(body.querySelectorAll('.tld-track-area'))
    if (containers.length < 2) return

    function onScroll(e) {
      if (syncingRef.current) return
      syncingRef.current = true
      const { scrollLeft } = e.currentTarget
      containers.forEach(el => { if (el !== e.currentTarget) el.scrollLeft = scrollLeft })
      requestAnimationFrame(() => { syncingRef.current = false })
    }

    containers.forEach(el => el.addEventListener('scroll', onScroll))
    return () => containers.forEach(el => el.removeEventListener('scroll', onScroll))
  }, [activePlaceTracks])

  const [selectedStop, setSelectedStop] = useState(null)

  if (!period) return null

  const jColor = period.color

  return (
    <div className="tl-detail-body" ref={bodyRef}>
      <PeriodStats period={period} />

      {/* Row 1: stops + events */}
      <div className="tld-period-scroll">
        <LabelCol sections={[
          {
            name: 'STOPS',
            height: 148,
            items: [
              { shape: 'circle', color: jColor,    size: 3,   label: 'Stop (dot size = length of stay)' },
              { shape: 'circle', color: 'var(--accent)', size: 5,   label: 'Extended stay (>3 months)' },
            ],
          },
          {
            name: 'EVENTS',
            flex: 1,
            items: [
              { shape: 'circle',  color: 'var(--accent)', size: 5,   label: 'Flag event' },
              { shape: 'circle',  color: 'var(--accent-dim)', size: 3,   label: 'Event in this period' },
            ],
          },
        ]} />
        <div className="tld-track-area">
          <StopTrack period={period} timelineYear={timelineYear} storyWaypoint={storyWaypoint} onPlaceHover={onPlaceHover} hoveredPlaceId={hoveredPlaceId} onStopClick={setSelectedStop} />
          <EventTrack period={period} timelineYear={timelineYear} onPlaceHover={onPlaceHover} hoveredPlaceId={hoveredPlaceId} />
        </div>
      </div>

      {/* Row 2: one thread per place touched in this period */}
      {placeIds.length > 0 && (
        <div className="tld-letters-scroll">
          <LabelCol sections={[
            {
              name: 'PLACES',
              flex: 1,
              items: CATEGORY_LEGEND,
            },
          ]} />
          <div className="tld-track-area tld-track-area--letters">
            <div className="tld-place-section">
              <div className="ct-pills">
                {placeIds.map(placeId => {
                  const active = activePlaceTracks.has(placeId)
                  return (
                    <button
                      key={placeId}
                      className={`ct-pill${active ? ' ct-pill--active' : ''}${hoveredPlaceId === placeId ? ' ct-pill--hot' : ''}`}
                      style={{ '--pill-color': period.color }}
                      onClick={() => onPlaceTrackToggle(placeId)}
                      onMouseEnter={() => onPlaceHover?.(placeId)}
                      onMouseLeave={() => onPlaceHover?.(null)}
                    >
                      <span
                        className="ct-pill-dot"
                        style={{ background: active ? period.color : undefined }}
                      />
                      {placeById[placeId]?.name ?? placeId}
                    </button>
                  )
                })}
              </div>

              {placeIds.some(id => activePlaceTracks.has(id)) &&
                placeIds
                  .filter(id => activePlaceTracks.has(id))
                  .map(placeId => (
                    <PlaceTrack
                      key={placeId}
                      period={period}
                      placeId={placeId}
                      events={periodPlaceEvents.filter(e => e.placeId === placeId)}
                      timelineYear={timelineYear}
                      onPlaceHover={onPlaceHover}
                      hoveredPlaceId={hoveredPlaceId}
                    />
                  ))
              }
            </div>
          </div>
        </div>
      )}

      {selectedStop && (
        <StopNoteCard
          stop={selectedStop}
          city={placeById[selectedStop.placeId]}
          onClose={() => setSelectedStop(null)}
        />
      )}
    </div>
  )
}
