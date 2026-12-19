import { useRef, useEffect, useState, useMemo } from 'react'
import data from '../data/genesis-data.json'
import { buildStopLayout } from '../utils/stopLayout'
import TimelineDefs from './TimelineDefs'
import { mat } from '../utils/timelineMaterial'

const P = mat('pet')

const SVG_H    = 130
const TRACK_Y  = 78   // horizontal track line
const ERA_Y    = 14   // era label text baseline
const ABOVE_Y  = 58   // label baseline for events above track
const BELOW_Y  = 96   // label baseline for events below track
const SUB_OFF  = 11   // sublabel offset from label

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

export default function EventTrack({ period, timelineYear, onPlaceHover, hoveredPlaceId }) {
  const [pulsing,   setPulsing]   = useState(new Set())
  const [hoveredId, setHoveredId] = useState(null)
  const prevYearRef = useRef(null)
  const pulsedRef   = useRef(new Set())

  const { stops, totalWidth, xFromYear } = useMemo(
    () => buildStopLayout(period),
    [period]
  )

  // The period's flag events and its period events, merged into one dated row.
  // An event is a flag iff it is in data.events — one definition, no `type`
  // field to drift. Undated events (Genesis 1–11) have no x on this track.
  const events = useMemo(
    () => [
      ...data.events.filter(e => e.periodId === period.id).map(e => ({ id: e.id, year: e.year, label: e.name, sublabel: e.when, ref: e.ref, placeId: e.placeId, type: 'major' })),
      ...data.periodEvents.filter(e => e.periodId === period.id).map(e => ({ ...e, type: 'minor' })),
    ].filter(e => e.year != null).sort((a, b) => a.year - b.year),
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
    <div className="pet-scroll">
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
          const x    = xFromYear(evt.year)
          const s    = TYPE_STYLE[evt.type] ?? TYPE_STYLE.minor
          const above = i % 2 === 0
          const evtCity    = evt.placeId ?? placeForYear(period, evt.year)
          const cityMatch  = hoveredPlaceId && evtCity === hoveredPlaceId
          const isHovered  = hoveredId === evt.id || cityMatch
          const isPulsing  = pulsing.has(evt.id)
          const labelY = above ? ABOVE_Y : BELOW_Y
          const connY1 = above ? TRACK_Y - s.r - 2 : TRACK_Y + s.r + 2
          const connY2 = above ? labelY + 4        : labelY - 12

          return (
            <g
              key={evt.id}
              style={{ cursor: 'default' }}
              onMouseEnter={() => { setHoveredId(evt.id); onPlaceHover?.(evtCity) }}
              onMouseLeave={() => { setHoveredId(null); onPlaceHover?.(null) }}
            >
              {/* Connector line */}
              <line
                x1={x} y1={connY1} x2={x} y2={connY2}
                stroke="var(--accent)" strokeWidth={0.8} strokeOpacity={isHovered ? 0.7 : 0.3}
              />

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

              {/* Labels (always shown, fade slightly when not hovered) */}
              <text
                x={x} y={above ? labelY - SUB_OFF : labelY}
                textAnchor="middle"
                fontFamily="Cinzel, serif" fontSize={8.5} letterSpacing={0.5}
                fill={isHovered ? 'var(--accent-lt)' : 'var(--cream-dim)'}
                fillOpacity={isHovered ? 1 : 0.75}
              >
                {evt.label}
              </text>
              <text
                x={x} y={above ? labelY : labelY + SUB_OFF}
                textAnchor="middle"
                fontFamily="Cormorant Garamond, serif" fontSize={9} fontStyle="italic"
                fill="var(--muted)"
                fillOpacity={isHovered ? 0.9 : 0.6}
              >
                {evt.sublabel}
              </text>

              {/* Ref shown on hover */}
              {isHovered && (
                <text
                  x={x} y={above ? labelY + SUB_OFF : labelY + SUB_OFF * 2}
                  textAnchor="middle"
                  fontFamily="Cinzel, serif" fontSize={7.5} letterSpacing={0.5}
                  fill="var(--accent)" fillOpacity={0.7}
                >
                  {evt.ref}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
