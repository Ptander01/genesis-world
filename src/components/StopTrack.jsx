import { useState, useMemo, useEffect, useRef } from 'react'
import data from '../data/genesis-data.json'
import { buildStopLayout, STOP_MARGIN_X, STOP_LABEL_W } from '../utils/stopLayout'
import TimelineDefs from './TimelineDefs'
import { mat } from '../utils/timelineMaterial'

const P = mat('pst')

const SVG_H   = 148
const TRACK_Y = 74
// Line to label. Clears the largest dot, and is the same for every stop so the
// names sit in two straight rows and a small stop's never meets a big neighbour
const LABEL_OFF = 23

const placeById = Object.fromEntries(
  data.places.map(c => [c.id, c])
)

function stopRadius(durationDays) {
  if (!durationDays || durationDays < 7)  return 3.5
  if (durationDays < 30)   return 5
  if (durationDays < 90)   return 7.5
  if (durationDays < 365)  return 11
  return 17
}

function formatDuration(days) {
  if (!days || days < 1) return ''
  if (days === 1) return '1 day'
  if (days < 7)  return `${days} days`
  if (days < 14) return '1 wk'
  if (days < 30) return `${Math.round(days / 7)} wks`
  if (days < 365) return `${Math.round(days / 30)} mo`
  return `${Math.round(days / 365)} yr`
}

export default function StopTrack({ period, timelineYear, storyWaypoint, onPlaceHover, hoveredPlaceId, onStopClick }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  const { stops, totalWidth } = useMemo(() => {
    if (!period) return { stops: [], totalWidth: 400 }
    const layout = buildStopLayout(period)
    return {
      stops: layout.stops.map((s, i) => ({ ...s, city: placeById[s.wp.placeId], i })),
      totalWidth: layout.totalWidth,
    }
  }, [period])

  const currentStopIdx = useMemo(() => {
    // A stop picked by hand is exactly itself; several can share its year
    const picked = storyWaypoint ? stops.findIndex(s => s.wp === storyWaypoint) : -1
    if (picked >= 0) return picked
    if (timelineYear === null || timelineYear === undefined || !stops.length) return -1
    for (let i = 0; i < stops.length; i++) {
      const { wp } = stops[i]
      const dep = wp.year + (wp.durationDays || 1) / 365
      if (timelineYear >= wp.year && timelineYear <= dep) return i
    }
    return -1
  }, [timelineYear, storyWaypoint, stops])

  // Keep the stop being told in view: the row is wider than most screens
  const rootRef = useRef(null)
  useEffect(() => {
    const area = rootRef.current?.closest('.tld-track-area')
    const stop = stops[currentStopIdx]
    if (!area || !stop) return
    area.scrollTo({ left: stop.x + stop.w / 2 - area.clientWidth / 2, behavior: 'smooth' })
  }, [currentStopIdx, stops])

  if (!period) return null

  return (
    <div className="pst-scroll" ref={rootRef} style={{ width: totalWidth, height: SVG_H }}>
      <svg width={totalWidth} height={SVG_H} style={{ display: 'block', overflow: 'visible' }}>
        <TimelineDefs id="pst" />
        <defs>
          <filter id="pst-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="3.5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Dashed track line */}
        <line
          x1={STOP_MARGIN_X} y1={TRACK_Y}
          x2={totalWidth - STOP_MARGIN_X} y2={TRACK_Y}
          stroke={period.color} strokeWidth={1} strokeOpacity={0.25} strokeDasharray="4 4"
        />

        {stops.map(({ wp, x, w, i }) => {
          const cx       = x + w / 2
          const hovered  = hoveredIdx === i || (hoveredPlaceId && wp.placeId === hoveredPlaceId)
          const active   = i === currentStopIdx
          const r        = stopRadius(wp.durationDays)
          const major    = (wp.durationDays || 0) > 90
          const above    = i % 2 === 0
          const dotColor  = (hovered || active) ? 'var(--accent)' : (major ? 'var(--accent)' : period.color)
          const dotOpacity = (hovered || active) ? 1 : (major ? 0.55 : 0.35)

          return (
            <g
              key={`${wp.placeId}-${i}`}
              onMouseEnter={() => { setHoveredIdx(i); onPlaceHover?.(wp.placeId) }}
              onMouseLeave={() => { setHoveredIdx(null); onPlaceHover?.(null) }}
              onClick={() => onStopClick?.(wp)}
              style={{ cursor: 'pointer' }}
            >
              {/* Connector line to label */}
              <line
                x1={cx} y1={above ? TRACK_Y - r : TRACK_Y + r}
                x2={cx} y2={above ? TRACK_Y - LABEL_OFF + 1 : TRACK_Y + LABEL_OFF - 1}
                stroke="var(--accent)" strokeWidth={0.8}
                strokeOpacity={(hovered || active) ? 0.5 : 0.2}
              />

              {/* A ring under the pointer: a click takes the map there */}
              {hovered && (
                <circle cx={cx} cy={TRACK_Y} r={r + 4}
                  fill="none" stroke="var(--accent)" strokeWidth={0.8} strokeOpacity={0.5}
                  strokeDasharray="2 2" />
              )}

              {/* City dot — coloured core, domed highlight, bevelled rim */}
              <circle
                cx={cx} cy={TRACK_Y} r={r}
                fill={dotColor}
                fillOpacity={dotColor === 'var(--accent)' ? dotOpacity * 0.5 : dotOpacity * 0.3}
                stroke={dotColor}
                strokeWidth={1.2}
                strokeOpacity={dotOpacity}
                filter={(hovered || active) ? 'url(#pst-glow)' : P.cast}
              />
              <circle
                cx={cx} cy={TRACK_Y} r={r}
                fill={P.dome}
                style={{ pointerEvents: 'none' }}
              />
              <circle
                cx={cx} cy={TRACK_Y} r={Math.max(0.5, r - 0.6)}
                fill="none" stroke={P.bevel} strokeWidth={1}
                style={{ pointerEvents: 'none' }}
              />
            </g>
          )
        })}
      </svg>

      {/* Labels are HTML so a long name wraps inside its slot */}
      {stops.map(({ wp, city, x, w, i }) => {
        const lit   = hoveredIdx === i || i === currentStopIdx || (hoveredPlaceId && wp.placeId === hoveredPlaceId)
        const major = (wp.durationDays || 0) > 90
        return (
          <div
            key={`${wp.placeId}-${i}`}
            className={`tld-tag${major ? ' tld-tag--major' : ''}${lit ? ' tld-tag--lit' : ''}`}
            style={{
              left: x + w / 2, width: STOP_LABEL_W,
              cursor: 'pointer',
              ...(i % 2 === 0 ? { bottom: SVG_H - TRACK_Y + LABEL_OFF } : { top: TRACK_Y + LABEL_OFF }),
            }}
            onMouseEnter={() => { setHoveredIdx(i); onPlaceHover?.(wp.placeId) }}
            onMouseLeave={() => { setHoveredIdx(null); onPlaceHover?.(null) }}
            onClick={() => onStopClick?.(wp)}
          >
            <span className="tld-tag-name">{city ? city.name : wp.placeId}</span>
            <span className="tld-tag-sub">{formatDuration(wp.durationDays)}</span>
          </div>
        )
      })}
    </div>
  )
}
