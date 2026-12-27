import { memo, useEffect, useMemo, useRef, useState } from 'react'
import * as d3 from 'd3'
import data from '../data/genesis-data.json'
import relief from '../data/relief.json'
import { MAP_INK } from '../lib/mapInk'
import {
  activePlaces, eventLeg, firstYears, placeById, revealStateFor, rivalsOf, routeStops, tint,
  waypointArcLengths,
} from '../lib/routes'
import {
  INSET_H, INSET_W, NAME_SIZE, NAME_TRACK, REGION_SIZE, REGION_TRACK, ROW, SUB_SIZE,
  insetProjection as projection, insetSlot, layoutLabels,
} from '../lib/canaanInset'
import '../styles/canaan-inset.css'

// A close-up of Canaan in the corner of the atlas: the hill country's places are a
// few kilometres apart, and at the opening zoom their names pile up. It is a
// drawing at one fixed scale, not a second map engine: no zoom, no d3 selections.
// What it says about routes and places comes from lib/routes.js, as the main map's
// does. The atlas only; the reader never loads it.

const pathGen = d3.geoPath(projection)
const at = id => projection(placeById[id].coords)
const lineGen = d3.line().x(w => at(w.placeId)[0]).y(w => at(w.placeId)[1]).curve(d3.curveCatmullRom.alpha(1))
const SHEET = relief.sheets.find(s => s.id === 'canaan')
const SITES = data.places
  .filter(p => p.coords && p.kind !== 'region')
  .map(p => ({ ...p, xy: projection(p.coords) }))
  .filter(({ xy: [x, y] }) => x > 0 && x < INSET_W && y > 0 && y < INSET_H)
const SCALE_KM = 50

// Each period's route as one path. The main map cuts it into legs so that a sea
// crossing can be dashed; every leg of the story is by land.
let routes = null
function getRoutes() {
  routes ??= data.periods.flatMap(period => {
    const wps = routeStops(period)
    if (wps.length < 2) return []
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    const d = lineGen(wps)
    node.setAttribute('d', d)
    const total = node.getTotalLength()
    return [{ period, node, d, total, wps, wpLengths: waypointArcLengths(node, wps.map(w => at(w.placeId)), total) }]
  })
  return routes
}

const Ground = memo(function Ground({ base, water, ink, theme }) {
  const land = useMemo(() => pathGen(base.land), [base])
  const rivers = useMemo(() => water.rivers.map(r => pathGen({ type: 'MultiLineString', coordinates: r.lines })), [water])
  const lakes = useMemo(() => water.lakes.map(l => pathGen({ type: 'MultiPolygon', coordinates: l.rings.map(r => [r]) })), [water])
  const [x0, y0] = projection([SHEET.bounds.west, SHEET.bounds.north])
  const [x1, y1] = projection([SHEET.bounds.east, SHEET.bounds.south])
  return (
    <g>
      <rect width={INSET_W} height={INSET_H} fill={ink.land} />
      <image href={SHEET.src[theme]} x={x0} y={y0} width={x1 - x0} height={y1 - y0} preserveAspectRatio="none" />
      <path d={`M-9,-9H999V999H-9Z${land}`} fillRule="evenodd" fill={ink.sea} />
      <path d={land} fill="none" stroke={ink.coast} strokeWidth={1.1} strokeOpacity={0.9} />
      {rivers.map((d, i) => d && <path key={i} d={d} fill="none" stroke={ink.river} strokeOpacity={0.6} strokeLinejoin="round" />)}
      {lakes.map((d, i) => d && <path key={i} d={d} fill={ink.sea} stroke={ink.river} strokeOpacity={0.6} strokeWidth={0.7} />)}
    </g>
  )
})

function Routes({ ink, activePeriods, selectedEvent, year, storyWaypoint }) {
  const states = getRoutes().map(r => {
    const { period, total } = r
    const isActive = activePeriods.has(period.id)
    const isEvents = selectedEvent?.periodId === period.id
    const baseOpacity = selectedEvent ? (isEvents ? 0.3 : 0) : isActive ? 0.85 : 0
    const state = revealStateFor(period, { ...r, baseOpacity }, year, isActive, storyWaypoint)
      ?? { len: total, op: baseOpacity }
    return { ...r, ...state, isActive, isEvents }
  })
  // The traveller rides the latest-starting period under way, as on the main map
  const under = year === null ? null : states.findLast(({ period, isActive }) =>
    isActive && year >= period.dateRange[0] && year < period.dateRange[1])
  const front = under?.node.getPointAtLength(under.len)
  const drawn = states.map(({ period, d, total, wps, len, op, isActive, isEvents }) => {
    const leg = isEvents && selectedEvent.year != null ? eventLeg(wps, selectedEvent.year) : []
    const line = { d, fill: 'none', strokeLinejoin: 'round', strokeDasharray: `${total} ${total}`, strokeDashoffset: total - len }
    return (
      <g key={period.id} data-period={period.id}>
        {op > 0 && (
          <g opacity={op} data-len={len.toFixed(1)}>
            <path {...line} stroke={tint(period.color, ink.caseToward, 0.55)} strokeWidth={3.6} />
            <path {...line} stroke={period.color} strokeWidth={1.9} />
          </g>
        )}
        {leg.length > 1 && (
          <path d={lineGen(leg)} fill="none" stroke={period.color} strokeWidth={3}
            strokeOpacity={isActive ? 0.9 : 0.5} strokeLinecap="round" />
        )}
      </g>
    )
  })
  return (
    <g pointerEvents="none">
      {drawn}
      {front && (
        <g className="canaan-inset__traveller" transform={`translate(${front.x},${front.y})`}>
          <circle r={7} fill={ink.glow} fillOpacity={0.22} />
          <circle r={2.8} fill={ink.glow} stroke={ink.dotRim} strokeWidth={0.9} />
        </g>
      )}
    </g>
  )
}

const DOT_R = { 1: 3.6, 2: 2.9, 3: 2.3 }
const DOT_FILL = { 1: 1, 2: 0.8, 3: 0.6 }

const Places = memo(function Places({ ink, active, layout, unreached, hoveredId, eventPlaceId, onPick, onHover }) {
  const later = new Set(unreached.split(' '))
  const eventAt = eventPlaceId && placeById[eventPlaceId].coords ? at(eventPlaceId) : null
  const halo = { paintOrder: 'stroke', stroke: ink.halo, strokeLinejoin: 'round' }
  // Dots and names are both targets: where dots touch, the name is the way in.
  const target = id => ({
    className: 'canaan-inset__place',
    'data-place': id,
    onClick: e => { e.stopPropagation(); onPick(id) },
    onMouseEnter: () => onHover(id),
    onMouseLeave: () => onHover(null),
  })
  return (
    <g>
      {layout.lands.map(({ id, lines, x, y }) => (
        <text key={id} className="canaan-inset__land" data-place={id} x={x} textAnchor="middle" pointerEvents="none"
          fontSize={REGION_SIZE} letterSpacing={REGION_TRACK} fill={hoveredId === id ? ink.glow : ink.region}
          fillOpacity={0.85} {...halo} strokeWidth={2.4} strokeOpacity={0.6}>
          {lines.map((t, i) => <tspan key={i} x={x} y={y + 3.4 + (i - (lines.length - 1) / 2) * 11}>{t}</tspan>)}
        </text>
      ))}

      {eventAt && (
        <g fill="none" stroke={ink.glow} pointerEvents="none">
          <circle cx={eventAt[0]} cy={eventAt[1]} r={12} strokeWidth={1} strokeOpacity={0.6} />
          <circle cx={eventAt[0]} cy={eventAt[1]} r={8} strokeWidth={1.6} />
        </g>
      )}

      {layout.labels.filter(l => l.leader).map(l => (
        <line key={l.id} data-leader={l.id} x1={l.cx} y1={l.cy} x2={l.leader[0]} y2={l.leader[1]}
          stroke={hoveredId === l.id ? ink.glow : ink.labelDim} strokeWidth={0.8} strokeOpacity={0.8} pointerEvents="none" />
      ))}

      {SITES.map(place => {
        const { id, certainty, tier, xy: [x, y] } = place
        const on = active.has(id)
        const open = certainty === 'approximate' || certainty === 'contested'
        const hot = on && hoveredId === id
        const rivals = on ? rivalsOf(place).map(r => projection(r.coords)) : []
        return (
          <g key={id} {...(on ? target(id) : { pointerEvents: 'none' })}>
            {rivals.map(rival => (
              <g key={rival} fill="none" stroke={ink.mark}>
                <line x1={x} y1={y} x2={rival[0]} y2={rival[1]} strokeOpacity={0.55} strokeWidth={0.8} strokeDasharray="1 2" />
                <circle cx={rival[0]} cy={rival[1]} r={DOT_R[tier] * 0.8} strokeOpacity={0.7} strokeDasharray="1.4 1.2" />
              </g>
            ))}
            {on && <circle cx={x} cy={y} r={7} fill="transparent" />}
            <circle className="canaan-inset__dot" data-certainty={certainty} cx={x} cy={y} r={DOT_R[tier]}
              fill={!on || open ? 'none' : tier === 1 ? ink.mark : ink.markDim}
              fillOpacity={DOT_FILL[tier] * (later.has(id) ? 0.2 : 1)}
              stroke={hot ? ink.glow : on ? (open ? ink.mark : ink.dotRim) : ink.markDim}
              strokeWidth={hot ? 2 : open ? 1.1 : on && tier === 1 ? 1 : 0.6}
              strokeOpacity={on ? 1 : 0.15}
              strokeDasharray={certainty === 'approximate' ? '1.6 1.2' : undefined} />
          </g>
        )
      })}

      {layout.labels.map(({ id, name, tier, side, x, w, sub, below, nameY, box }) => (
        <g key={id} {...target(id)}>
          <rect x={box.x0} y={box.y0} width={w} height={box.y1 - box.y0} fill="transparent" />
          <text className="canaan-inset__name" x={x} y={nameY + 3.6} textAnchor={side > 0 ? 'start' : 'end'}
            fontSize={NAME_SIZE[tier]} letterSpacing={NAME_TRACK}
            fill={hoveredId === id ? ink.glow : tier === 3 ? ink.labelDim : ink.label}
            {...halo} strokeWidth={2.4} strokeOpacity={0.75}>
            <tspan>{name}</tspan>
            {sub && (
              <tspan className="canaan-inset__sub" fontSize={SUB_SIZE} letterSpacing={0}
                {...(below ? { x, dy: ROW * 0.8 } : { dx: 4 })}>{sub}</tspan>
            )}
          </text>
        </g>
      ))}
    </g>
  )
})

function Chart({ assets, theme, activePeriods, selectedEvent, timelineYear, storyWaypoint, hoveredPlaceId, onPick, onHover }) {
  const ink = MAP_INK[theme]
  const active = useMemo(() => activePlaces(activePeriods, selectedEvent), [activePeriods, selectedEvent])
  const layout = useMemo(() => layoutLabels(active), [active])
  const first = useMemo(() => firstYears(activePeriods), [activePeriods])
  // A string, so that the places redraw only when one of them is reached and not on
  // every frame of play
  const unreached = timelineYear === null ? ''
    : Object.keys(first).filter(id => first[id] > timelineYear).join(' ')
  const [[x0], [x1]] = [projection([35, 32]), projection([35 + SCALE_KM / (111.195 * Math.cos(32 * Math.PI / 180)), 32])]
  return (
    <svg className="canaan-inset__map" viewBox={`0 0 ${INSET_W} ${INSET_H}`} width={INSET_W} height={INSET_H} aria-hidden="true">
      <Ground base={assets.base} water={assets.water} ink={ink} theme={theme} />
      <Routes ink={ink} activePeriods={activePeriods} selectedEvent={selectedEvent} year={timelineYear} storyWaypoint={storyWaypoint} />
      <Places ink={ink} active={active} layout={layout} unreached={unreached} hoveredId={hoveredPlaceId}
        eventPlaceId={selectedEvent?.placeId ?? null} onPick={onPick} onHover={onHover} />
      <g className="canaan-inset__scale" stroke={ink.scale} fill="none">
        <path d={`M12,46V52M12,49H${12 + x1 - x0}M${12 + x1 - x0},46V52`} />
        <text x={18 + x1 - x0} y={52} fill={ink.scale} stroke="none">{SCALE_KM} km</text>
      </g>
    </svg>
  )
}

export default function CanaanInset({
  theme, away, activePeriods, selectedEvent, timelineYear, storyWaypoint, hoveredPlaceId,
  onZoom, onPlaceClick, onPlaceHover,
}) {
  const rootRef = useRef(null)
  const [size, setSize] = useState(null)
  const [assets, setAssets] = useState(null)

  useEffect(() => {
    const pane = rootRef.current.parentElement
    const ro = new ResizeObserver(() => setSize([pane.clientWidth, pane.clientHeight]))
    ro.observe(pane)
    return () => ro.disconnect()
  }, [])

  const slot = size && insetSlot(...size, { eventOpen: !!selectedEvent, storyOpen: timelineYear !== null })
  const wantsCard = slot === 'left' || slot === 'right'

  // The same lazy files the main map swaps in, so the inset costs no first paint
  // and a phone never fetches its relief. The fonts because labels are measured.
  useEffect(() => {
    if (!wantsCard || assets) return
    let cancelled = false
    const load = () => Promise.all([
      import('../data/basemap-crescent.json'),
      import('../data/water-crescent.json'),
      document.fonts.load('11px Cinzel'),
      document.fonts.load('italic 600 11px "Cormorant Garamond"'),
    ]).then(([base, water]) => {
      if (!cancelled) setAssets({ base: base.default ?? base, water: water.default ?? water })
    }).catch(() => {})        // no inset, and the chip stands in
    const ric = window.requestIdleCallback
    const id = ric ? ric(load, { timeout: 8000 }) : setTimeout(load, 3000)
    return () => {
      cancelled = true
      ;(ric ? window.cancelIdleCallback : clearTimeout)(id)
    }
  }, [wantsCard, assets])

  // Handlers ride a ref, so the memoised places don't redraw with every App render
  const live = useRef({})
  useEffect(() => { live.current = { onPlaceClick, onPlaceHover, away } })
  const [onPick, onHover] = useMemo(() => [
    id => live.current.onPlaceClick(id),
    // Stepping aside takes the card from under the pointer; that is not a hover
    // ending, and it must not put out the glow of the place just clicked.
    id => { if (!live.current.away) live.current.onPlaceHover(id) },
  ], [])

  const card = wantsCard && assets
  const place = card ? slot : selectedEvent && size?.[0] > 768 ? 'chip canaan-inset--beside' : 'chip'
  return (
    <div ref={rootRef} hidden={!size || slot === 'none'} inert={away} onClick={onZoom} title={card ? undefined : 'Zoom the map to Canaan'}
      className={`canaan-inset ${card ? 'canaan-inset--card ' : ''}canaan-inset--${place}${away ? ' canaan-inset--away' : ''}`}>
      {card && (
        <Chart assets={assets} theme={theme === 'light' ? 'light' : 'dark'} activePeriods={activePeriods}
          selectedEvent={selectedEvent} timelineYear={timelineYear} storyWaypoint={storyWaypoint}
          hoveredPlaceId={hoveredPlaceId} onPick={onPick} onHover={onHover} />
      )}
      {/* The keyboard's way in; its click bubbles to the card's */}
      <button type="button" className="canaan-inset__btn" aria-label="Zoom the map to Canaan">
        <svg width="11" height="11" viewBox="0 0 11 11" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
          <circle cx="4.6" cy="4.6" r="3.6" /><path d="M7.4 7.4 10.2 10.2M4.6 3v3.2M3 4.6h3.2" />
        </svg>
        Canaan
      </button>
    </div>
  )
}
