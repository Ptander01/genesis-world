import { useRef, useEffect, useState, useMemo } from 'react'
import { buildStopLayout, EVENT_LABEL_W } from '../utils/stopLayout'
import TimelineDefs from './TimelineDefs'
import { mat } from '../utils/timelineMaterial'

const P = mat('pet')

const SVG_H     = 204
const TRACK_Y   = 102  // horizontal track line
const ERA_Y     = 14   // era label text baseline
const LABEL_OFF = 17   // line to label, clearing the largest marker

// `major` = a flag event (data.events), `minor` = a period event. That is the
// only distinction the data draws; nothing else may render.
const TYPE_STYLE = {
  major:  { fill: 'var(--accent)', r: 9,  glow: true  },
  minor:  { fill: 'var(--accent-dim)', r: 5,  glow: false },
}

function placeForYear(period, year) {
  const wps = period.waypoints
  for (const wp of wps) {
    const dep = wp.year + (wp.durationDays || 1) / 365
    if (year >= wp.year && year <= dep) return wp.placeId
  }
  // fallback: nearest waypoint by arrival year
  return wps.reduce((best, wp) =>
    Math.abs(wp.year - year) < Math.abs(best.year - year) ? wp : best
  , wps[0])?.placeId ?? null
}

export default function EventTrack({ period, timelineYear, onPlaceHover, onPlaceZoom, hoveredPlaceId }) {
  const [pulsing,   setPulsing]   = useState(new Set())
  const [hoveredId, setHoveredId] = useState(null)
  const prevYearRef = useRef(null)
  const pulsedRef   = useRef(new Set())

  const { stops, events, totalWidth, xFromYear } = useMemo(
    () => buildStopLayout(period),
    [period]
  )

  const eraLabels = period.eraLabels ?? []

  // Pulse animation when scrubber crosses an event year forward
  useEffect(() => {
    if (timelineYear === null) return
    const prev = prevYearRef.current

    events.forEach(evt => {
      if (prev !== null && prev < evt.year && timelineYear >= evt.year) {
        if (!pulsedRef.current.has(evt.id)) {
          pulsedRef.current.add(evt.id)
          setPulsing(s => new Set([...s, evt.id]))
          setTimeout(() => setPulsing(s => { const n = new Set(s); n.delete(evt.id); return n }), 700)
        }
      }
      // Reset pulsed flag when scrubbing backward past the event
      if (prev !== null && prev >= evt.year && timelineYear < evt.year) {
        pulsedRef.current.delete(evt.id)
      }
    })

    prevYearRef.current = timelineYear
  }, [timelineYear, events])

  if (!period || stops.length === 0) return null

  return (
    <div className="pet-scroll" style={{ width: totalWidth, height: SVG_H }}>
      <svg width={totalWidth} height={SVG_H} style={{ display: 'block', overflow: 'visible' }}>
        <TimelineDefs id="pet" />
        <defs>
          <filter id="pet-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3.5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Track line */}
        <line
          x1={8} y1={TRACK_Y} x2={totalWidth - 8} y2={TRACK_Y}
          stroke="var(--accent)" strokeWidth={1} strokeOpacity={0.2} strokeDasharray="4 4"
        />

        {/* Era labels + dividers */}
        {eraLabels.map((era, i) => {
          const x0 = xFromYear(era.startYear)
          const x1 = xFromYear(era.endYear)
          const mx = (x0 + x1) / 2
          return (
            <g key={i}>
              <line x1={x0 + 2} y1={ERA_Y + 4} x2={mx - 42} y2={ERA_Y + 4} stroke="var(--border)" strokeWidth={0.5} />
              <text
                x={mx} y={ERA_Y}
                textAnchor="middle"
                fontFamily="Cinzel, serif" fontSize={8} letterSpacing={2.5}
                fill="var(--muted)"
              >
                {era.label}
              </text>
              <line x1={mx + 42} y1={ERA_Y + 4} x2={x1 - 2} y2={ERA_Y + 4} stroke="var(--border)" strokeWidth={0.5} />
            </g>
          )
        })}

        {/* Event markers */}
        {events.map((evt, i) => {
          const x    = evt.x
          const s    = TYPE_STYLE[evt.type] ?? TYPE_STYLE.minor
          const above = i % 2 === 0
          const evtCity    = evt.placeId ?? placeForYear(period, evt.year)
          const cityMatch  = hoveredPlaceId && evtCity === hoveredPlaceId
          const isHovered  = hoveredId === evt.id || cityMatch
          const isPulsing  = pulsing.has(evt.id)
          const connY1 = above ? TRACK_Y - s.r : TRACK_Y + s.r
          const connY2 = above ? TRACK_Y - LABEL_OFF + 1 : TRACK_Y + LABEL_OFF - 1

          return (
            <g
              key={evt.id}
              style={{ cursor: 'pointer' }}
              onClick={() => onPlaceZoom?.(evtCity)}
              onMouseEnter={() => { setHoveredId(evt.id); onPlaceHover?.(evtCity) }}
              onMouseLeave={() => { setHoveredId(null); onPlaceHover?.(null) }}
            >
              {/* Connector line */}
              <line
                x1={x} y1={connY1} x2={x} y2={connY2}
                stroke="var(--accent)" strokeWidth={0.8} strokeOpacity={isHovered ? 0.7 : 0.3}
              />

              {/* A ring under the pointer: a click takes the map there */}
              {isHovered && (
                <circle cx={x} cy={TRACK_Y} r={s.r + 4}
                  fill="none" stroke="var(--accent)" strokeWidth={0.8} strokeOpacity={0.5}
                  strokeDasharray="2 2" />
              )}

              {/* Marker */}
              {s.diamond ? (
                <g
                  transform={`translate(${x},${TRACK_Y}) rotate(45) ${isPulsing ? 'scale(1.6)' : ''}`}
                  style={{ transformOrigin: `${x}px ${TRACK_Y}px`, transformBox: 'fill-box' }}
                  filter={s.glow ? 'url(#pet-glow)' : undefined}
                >
                  <rect
                    x={-s.size / 2} y={-s.size / 2}
                    width={s.size} height={s.size}
                    fill={s.fill}
                    fillOpacity={isHovered ? 1 : 0.85}
                    className={isPulsing ? 'pet-pulse' : ''}
                  />
                  {/* Sheen rides the 45° rotation, so the diamond reads as lit
                      from the upper-left facet rather than dead flat */}
                  <rect
                    x={-s.size / 2} y={-s.size / 2}
                    width={s.size} height={s.size}
                    fill={P.sheen} stroke={P.bevel} strokeWidth={0.8}
                    style={{ pointerEvents: 'none' }}
                  />
                </g>
              ) : (
                <g filter={s.glow ? 'url(#pet-glow)' : P.cast}>
                  <circle
                    cx={x} cy={TRACK_Y} r={isPulsing ? s.r * 1.6 : s.r}
                    fill={s.fill}
                    fillOpacity={isHovered ? 1 : 0.85}
                    stroke={s.stroke}
                    strokeWidth={s.stroke ? 1.5 : 0}
                    className={isPulsing ? 'pet-pulse' : ''}
                  />
                  <circle
                    cx={x} cy={TRACK_Y} r={isPulsing ? s.r * 1.6 : s.r}
                    fill={P.dome}
                    className={isPulsing ? 'pet-pulse' : ''}
                    style={{ pointerEvents: 'none' }}
                  />
                  <circle
                    cx={x} cy={TRACK_Y} r={Math.max(0.5, (isPulsing ? s.r * 1.6 : s.r) - 0.6)}
                    fill="none" stroke={P.bevel} strokeWidth={1}
                    className={isPulsing ? 'pet-pulse' : ''}
                    style={{ pointerEvents: 'none' }}
                  />
                </g>
              )}
            </g>
          )
        })}
      </svg>

      {/* Labels are HTML so long ones wrap inside their slot */}
      {events.map((evt, i) => {
        const lit = hoveredId === evt.id
          || (hoveredPlaceId && (evt.placeId ?? placeForYear(period, evt.year)) === hoveredPlaceId)
        return (
          <div
            key={evt.id}
            className={`tld-tag${evt.type === 'major' ? ' tld-tag--major' : ''}${lit ? ' tld-tag--lit' : ''}`}
            title={evt.ref}
            style={{
              left: evt.x, width: EVENT_LABEL_W, cursor: 'pointer',
              ...(i % 2 === 0 ? { bottom: SVG_H - TRACK_Y + LABEL_OFF } : { top: TRACK_Y + LABEL_OFF }),
            }}
            onMouseEnter={() => { setHoveredId(evt.id); onPlaceHover?.(evt.placeId ?? placeForYear(period, evt.year)) }}
            onMouseLeave={() => { setHoveredId(null); onPlaceHover?.(null) }}
            onClick={() => onPlaceZoom?.(evt.placeId ?? placeForYear(period, evt.year))}
          >
            <span className="tld-tag-name">{evt.label}</span>
            <span className="tld-tag-sub">{evt.sublabel}</span>
          </div>
        )
      })}
    </div>
  )
}
