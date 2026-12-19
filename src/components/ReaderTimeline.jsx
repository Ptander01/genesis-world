import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import data from '../data/genesis-data.json'
import TimelineDefs from './TimelineDefs'
import { mat, bevelRect } from '../utils/timelineMaterial'
import { formatYear, tickYear } from '../lib/years.js'

const M = mat('rtl')

const TW = 1200
const X0 = 62
const X1 = TW - 30

// The undated prologue sits left of the BC axis, with a gap between them so it
// never reads as the axis's own first stretch. Its width is a design choice, not
// a duration: Genesis 1–11 has no defensible dates to scale it by.
const PRO_X0 = X0
const PRO_X1 = X0 + 150
const AX0 = PRO_X1 + 22

const BAND_Y = 15
const LANE_H = 6.5        // two lanes: the periods overlap in time
const BAND_H = LANE_H * 2
const DAY_Y = 34          // the day-picker rail
const DAY_H = 9
const SVG_H = 50

const DOMAIN = data.dateRange                 // [-2166, -1806]
const xScale = d3.scaleLinear().domain(DOMAIN).range([AX0, X1])

const PRIMEVAL = data.periods.find(p => !p.dateRange)

// Dated periods, each assigned the first lane it fits in without overlapping.
// Abraham (2166–1991) and Isaac & Jacob (2006–1899) overlap by fifteen years —
// Abraham dies when the twins are fifteen — so they cannot share a lane without
// one hiding the other.
const PERIODS = (() => {
  const laneEnds = []
  return data.periods.filter(p => p.dateRange).map(p => {
    let lane = laneEnds.findIndex(end => end <= p.dateRange[0])
    if (lane < 0) { lane = laneEnds.length; laneEnds.push(p.dateRange[1]) }
    else laneEnds[lane] = p.dateRange[1]
    return { id: p.id, color: p.color, dr: p.dateRange, name: p.shortName, lane }
  })
})()

// Every fifty years — except where the chronology caption sits at the right end.
const CHRON_W = 120
const YEAR_TICKS = d3.range(-2150, DOMAIN[1], 50).filter(y => xScale(y) < X1 - CHRON_W)
const HINT_KEY = 'gw-reader-tl-hint'

/**
 * The reader's orientation strip. Two rows doing two different jobs, because
 * one row cannot do both honestly:
 *
 *   BC   — the chronological axis: an undated "Before Abraham" band for
 *          Genesis 1–11, then the three dated periods on a linear BC scale
 *          (early chronology), and a marker for where the story is.
 *   DAYS — an evenly spaced rail, one segment per reading day, 1–16.
 *
 * They are separate because the plan is non-uniform in time: days 1–3 have no
 * year at all, and day 16 alone spans fifty-three years.
 *
 * In the prologue the marker moves by narrative position (chapter and verse
 * through 1:1–11:26), never by an invented year.
 */
export default function ReaderTimeline({ days, activeDay, stop, onPickDay }) {
  // One tip for both rows. No <title> elements anywhere in this SVG: <title>
  // draws the browser's own unstyled tooltip, which duplicates or replaces this
  // pill. Accessible names come from aria-label instead.
  const [tip, setTip] = useState(null)   // { key, x, label, sub }
  const [hintDone, setHintDone] = useState(
    () => typeof localStorage !== 'undefined' && localStorage.getItem(HINT_KEY) === '1'
  )

  const n = days.length
  const step = (X1 - X0) / Math.max(1, n - 1)
  const dayX = i => X0 + i * step

  const activeIdx = useMemo(() => days.findIndex(d => d.day === activeDay), [days, activeDay])

  const inPrologue = stop?.periodId === 'primeval'
  const year = inPrologue ? null : (stop?.year ?? null)
  let markerX = null
  if (inPrologue && PRIMEVAL) {
    // 1:1 → 11:26, by chapter with the verse as a fraction of a chapter.
    const [[c0], [c1]] = PRIMEVAL.span
    const t = ((stop.chapter - c0) + Math.min(stop.verse ?? 1, 30) / 31) / (c1 - c0 + 1)
    markerX = PRO_X0 + 8 + Math.max(0, Math.min(1, t)) * (PRO_X1 - PRO_X0 - 16)
  } else if (year != null) {
    markerX = xScale(Math.min(Math.max(year, DOMAIN[0]), DOMAIN[1]))
  }

  function pick(i) {
    if (!hintDone) {
      setHintDone(true)
      try { localStorage.setItem(HINT_KEY, '1') } catch { /* private mode — hint just returns next session */ }
    }
    onPickDay?.(days[i].day)
  }

  const clear = key => setTip(t => (t && t.key === key ? null : t))
  const proBev = bevelRect({ x: PRO_X0, y: BAND_Y, w: PRO_X1 - PRO_X0, h: BAND_H, rx: 4 })

  return (
    <div className="gr-timeline">
      {/* Tooltip is HTML, not SVG: the strip stretches with preserveAspectRatio
          ="none", which would squash proportional text, and this way the pill
          reuses the same glass/lip tokens as the rest of the chrome. Clamped off
          the edges so a long citation near either end stays on screen. */}
      {tip && (
        <div
          className="gr-tl-tip"
          style={{ left: `${Math.min(Math.max((tip.x / TW) * 100, 14), 86)}%` }}
          role="presentation"
        >
          <span className="gr-tl-tip-n">{tip.label}</span>
          <span className="gr-tl-tip-cite">{tip.sub}</span>
        </div>
      )}

      <svg viewBox={`0 0 ${TW} ${SVG_H}`} preserveAspectRatio="none" className="gr-tl-svg">
        <TimelineDefs id="rtl" />

        <text className="gr-tl-rowlabel" x={30} y={BAND_Y + BAND_H / 2 + 3.5} textAnchor="middle">BC</text>
        <text className="gr-tl-rowlabel" x={30} y={DAY_Y + DAY_H / 2 + 3.5} textAnchor="middle">DAYS</text>

        {/* ── the undated prologue ── */}
        {PRIMEVAL && (
          <g
            aria-label={`${PRIMEVAL.shortName}, Genesis ${PRIMEVAL.chapters}, undated`}
            onMouseEnter={() => setTip({
              key: 'primeval',
              x: (PRO_X0 + PRO_X1) / 2,
              label: `${PRIMEVAL.shortName} · undated`,
              sub: `Genesis ${PRIMEVAL.chapters} — told in narrative order, not placed on the BC axis`,
            })}
            onMouseLeave={() => clear('primeval')}
          >
            <rect x={PRO_X0} y={BAND_Y} width={PRO_X1 - PRO_X0} height={BAND_H} rx={4}
              fill={PRIMEVAL.color} fillOpacity={inPrologue ? 0.55 : 0.14}
              stroke={PRIMEVAL.color} strokeOpacity={0.55} strokeWidth={1}
              strokeDasharray="3 2.5" vectorEffect="non-scaling-stroke"
              filter={inPrologue ? M.cast : M.groove} />
            <rect x={proBev.x} y={proBev.y} width={proBev.w} height={proBev.h} rx={proBev.rx}
              fill={M.sheen} stroke={M.bevel} strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              opacity={inPrologue ? 1 : 0.4} pointerEvents="none" />
            <text className="gr-tl-pro" x={(PRO_X0 + PRO_X1) / 2} y={BAND_Y - 6} textAnchor="middle">
              BEFORE ABRAHAM
            </text>
          </g>
        )}

        {/* a break in the axis between the prologue and the dated years */}
        <text className="gr-tl-break" x={(PRO_X1 + AX0) / 2} y={BAND_Y + BAND_H / 2 + 3} textAnchor="middle">⋯</text>

        {/* ── the dated periods, laned ── */}
        {PERIODS.map(p => {
          const x1 = xScale(Math.max(DOMAIN[0], p.dr[0]))
          const x2 = Math.max(xScale(Math.min(DOMAIN[1], p.dr[1])), x1 + 6)
          const y = BAND_Y + p.lane * LANE_H
          const on = !inPrologue && stop?.periodId === p.id
          const bev = bevelRect({ x: x1, y, w: x2 - x1, h: LANE_H, rx: 3 })
          return (
            <g key={p.id}
              aria-label={`${p.name}, ${formatYear(p.dr[0])} to ${formatYear(p.dr[1])}`}
              onMouseEnter={() => setTip({
                key: p.id,
                x: (x1 + x2) / 2,
                label: p.name,
                sub: `${formatYear(p.dr[0])} – ${formatYear(p.dr[1])} · ${data.chronology.label.toLowerCase()}`,
              })}
              onMouseLeave={() => clear(p.id)}
            >
              <rect x={x1} y={y} width={x2 - x1} height={LANE_H} rx={3}
                fill={p.color} fillOpacity={on ? 0.66 : 0.18}
                filter={on ? M.cast : M.groove} />
              <rect x={bev.x} y={bev.y} width={bev.w} height={bev.h} rx={bev.rx}
                fill={M.sheen} stroke={M.bevel} strokeWidth={1}
                vectorEffect="non-scaling-stroke"
                opacity={on ? 1 : 0.4} pointerEvents="none" />
            </g>
          )
        })}

        {YEAR_TICKS.map(y => (
          <g key={y}>
            <line x1={xScale(y)} x2={xScale(y)} y1={BAND_Y - 4} y2={BAND_Y - 1}
              stroke="var(--border-lt)" strokeWidth={1}
              vectorEffect="non-scaling-stroke" shapeRendering="crispEdges" />
            <text className="gr-tl-year" x={xScale(y)} y={BAND_Y - 6} textAnchor="middle">{tickYear(y)}</text>
          </g>
        ))}

        {/* Which chronology the axis uses — said on the axis itself. */}
        <g
          onMouseEnter={() => setTip({
            key: 'chron', x: X1 - 60,
            label: `${data.chronology.label} · ${data.chronology.anchor}`,
            sub: data.chronology.alternative,
          })}
          onMouseLeave={() => clear('chron')}
        >
          <text className="gr-tl-chron" x={X1} y={BAND_Y - 6} textAnchor="end">
            {data.chronology.label.toUpperCase()} ⓘ
          </text>
        </g>

        {markerX != null && (
          <g pointerEvents="none">
            <line x1={markerX} x2={markerX} y1={BAND_Y - 2} y2={BAND_Y + BAND_H + 2}
              stroke="var(--accent)" strokeWidth={1} strokeOpacity={0.75}
              strokeDasharray="3 2" vectorEffect="non-scaling-stroke"
              shapeRendering="crispEdges" />
            <circle cx={markerX} cy={BAND_Y + BAND_H / 2} r={5}
              fill="var(--accent)" fillOpacity={0.92}
              stroke="var(--bg)" strokeWidth={1.4} filter={M.cast} />
            <circle cx={markerX} cy={BAND_Y + BAND_H / 2} r={5} fill={M.dome} />
            <circle cx={markerX} cy={BAND_Y + BAND_H / 2} r={4.4}
              fill="none" stroke={M.bevel} strokeWidth={1}
              vectorEffect="non-scaling-stroke" />
          </g>
        )}

        {/* ── the day rail: a recessed groove the ticks sit in, so it reads as a
              control rather than as more axis furniture ── */}
        <rect x={X0 - 6} y={DAY_Y} width={X1 - X0 + 12} height={DAY_H} rx={4}
          fill="var(--well-bg)" filter={M.groove} pointerEvents="none" />

        {days.map((d, i) => {
          const x = dayX(i)
          const on = i === activeIdx
          const hot = tip?.key === d.day
          const cite = `${d.title} · ${d.psalm}`
          return (
            <g key={d.day}
              className="gr-tl-tick"
              role="button"
              aria-label={`Day ${d.day}: ${cite}`}
              onClick={() => pick(i)}
              onMouseEnter={() => setTip({ key: d.day, x, label: `Day ${d.day}`, sub: cite })}
              onMouseLeave={() => clear(d.day)}
            >
              {/* Full-height hit target — the tick itself is 1px wide */}
              <rect x={x - step / 2} y={DAY_Y - 3} width={step} height={DAY_H + 6} fill="transparent" />
              <line x1={x} x2={x} y1={DAY_Y + 2} y2={DAY_Y + DAY_H - 2}
                stroke={on ? 'var(--accent)' : 'var(--cream-dim)'}
                strokeWidth={on ? 2.2 : 1}
                strokeOpacity={on ? 1 : (hot ? 0.95 : 0.45)}
                vectorEffect="non-scaling-stroke" shapeRendering="crispEdges" />
            </g>
          )
        })}

        {/* The day you're on, echoed as a knob on the rail */}
        {activeIdx >= 0 && (
          <g pointerEvents="none">
            <circle cx={dayX(activeIdx)} cy={DAY_Y + DAY_H / 2} r={4.6}
              fill="var(--accent)" fillOpacity={0.95}
              stroke="var(--bg)" strokeWidth={1.3} filter={M.cast} />
            <circle cx={dayX(activeIdx)} cy={DAY_Y + DAY_H / 2} r={4.6} fill={M.dome} />
            <circle cx={dayX(activeIdx)} cy={DAY_Y + DAY_H / 2} r={4}
              fill="none" stroke={M.bevel} strokeWidth={1}
              vectorEffect="non-scaling-stroke" />
          </g>
        )}
      </svg>

      {!hintDone && (
        <span className="gr-tl-hint" aria-hidden="true">Click any day below to jump</span>
      )}
    </div>
  )
}
