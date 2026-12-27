import { useMemo, useState } from 'react'
import * as d3 from 'd3'
import data from '../data/genesis-data.json'
import TimelineDefs from './TimelineDefs'
import { mat } from '../utils/timelineMaterial'
import { formatYear, tickYear } from '../lib/years.js'
import { DOMAIN, GAP, PERIODS, PRIMEVAL, bcScale, prologueFraction, yearTicks } from '../lib/readerAxis.js'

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
const LANE_H = 7.5        // two lanes: the periods overlap in time
const LANE_GAP = 1.5
const BAND_H = LANE_H * 2 + LANE_GAP
const DAY_Y = 37          // the day-picker rail
const DAY_H = 8
const SVG_H = 52

const xScale = bcScale(DOMAIN, [AX0, X1])

// Every fifty years. The chronology caption stands over the break, where there are
// no years to label.
const CHRON_X = GAP ? xScale((GAP[0] + GAP[1]) / 2) : X1 - 60
const YEAR_TICKS = yearTicks(-2150, 50)
const HINT_KEY = 'gw-reader-tl-hint'

/**
 * The reader's orientation strip. Two rows doing two different jobs, because
 * one row cannot do both honestly:
 *
 *   BC   — the chronological axis: an undated "Before Abraham" band for
 *          Genesis 1–11, then the dated periods on a linear BC scale
 *          (early chronology) with one marked break, Israel's silent years in
 *          Egypt, and a marker for where the story is.
 *   DAYS — an evenly spaced rail, one segment per reading day.
 *
 * They are separate because the plan is non-uniform in time: days 1–3 have no
 * year at all, day 16 spans fifty-three years, and days 20–28 fall inside one. A day marked read shows
 * as a filled dot on the rail. Phones get ReaderTimelineCompact instead.
 *
 * In the prologue the marker moves by narrative position (chapter and verse
 * through 1:1–11:26), never by an invented year.
 */
export default function ReaderTimeline({ days, activeDay, stop, read, onPickDay }) {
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
    markerX = PRO_X0 + 8 + prologueFraction(stop) * (PRO_X1 - PRO_X0 - 16)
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
        <defs>
          {[...PERIODS, ...(PRIMEVAL ? [{ id: PRIMEVAL.id, color: PRIMEVAL.color }] : [])].map(p => (
            <g key={p.id}>
              <linearGradient id={`rtl-fill-${p.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={d3.interpolateRgb(p.color, '#fff')(0.28)} />
                <stop offset="55%" stopColor={p.color} />
                <stop offset="100%" stopColor={d3.interpolateRgb(p.color, '#000')(0.18)} />
              </linearGradient>
              <filter id={`rtl-glow-${p.id}`} x="-10%" y="-150%" width="120%" height="400%">
                <feDropShadow dx="0" dy="0" stdDeviation="2.2" floodColor={p.color} floodOpacity="0.55" />
              </filter>
            </g>
          ))}
        </defs>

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
            <rect x={PRO_X0} y={BAND_Y} width={PRO_X1 - PRO_X0} height={BAND_H} rx={5}
              fill={inPrologue ? `url(#rtl-fill-${PRIMEVAL.id})` : PRIMEVAL.color}
              fillOpacity={inPrologue ? 0.85 : 0.05}
              stroke={PRIMEVAL.color} strokeOpacity={inPrologue ? 0.7 : 0.4} strokeWidth={1}
              strokeDasharray="3 2.5" vectorEffect="non-scaling-stroke"
              filter={inPrologue ? `url(#rtl-glow-${PRIMEVAL.id})` : null} />
            <text className="gr-tl-pro" x={(PRO_X0 + PRO_X1) / 2} y={BAND_Y - 6} textAnchor="middle">
              BEFORE ABRAHAM
            </text>
          </g>
        )}

        {/* a break in the axis between the prologue and the dated years */}
        <text className="gr-tl-break" x={(PRO_X1 + AX0) / 2} y={BAND_Y + BAND_H / 2 + 3} textAnchor="middle">⋯</text>

        {/* The years Exodus 1:7 passes over, closed up on the axis */}
        {GAP && (
          <g
            onMouseEnter={() => setTip({
              key: 'gap', x: xScale((GAP[0] + GAP[1]) / 2),
              label: `${formatYear(GAP[0])} – ${formatYear(GAP[1], 'estimate')}`,
              sub: 'Israel in Egypt: years the text passes over, so the axis skips them',
            })}
            onMouseLeave={() => clear('gap')}
          >
            <rect x={xScale(GAP[0])} y={BAND_Y - 4} width={xScale(GAP[1]) - xScale(GAP[0])} height={BAND_H + 8} fill="transparent" />
            <text className="gr-tl-break" x={xScale((GAP[0] + GAP[1]) / 2)} y={BAND_Y + BAND_H / 2 + 3} textAnchor="middle">⋯</text>
          </g>
        )}

        {/* ── the dated periods, laned ── */}
        {PERIODS.map(p => {
          const x1 = xScale(Math.max(DOMAIN[0], p.dr[0]))
          const x2 = Math.max(xScale(Math.min(DOMAIN[1], p.dr[1])), x1 + 6)
          const y = BAND_Y + p.lane * (LANE_H + LANE_GAP)
          const on = !inPrologue && stop?.periodId === p.id
          const rx = LANE_H / 2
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
              {/* Hairline track, then the lit fill: a vertical gradient in the
                  period's own hue with a catch-light along its top, glowing in
                  its own colour while the story is in it. */}
              <rect x={x1} y={y} width={x2 - x1} height={LANE_H} rx={rx}
                fill={on ? `url(#rtl-fill-${p.id})` : p.color}
                fillOpacity={on ? 0.95 : 0.2}
                stroke={p.color} strokeOpacity={on ? 0 : 0.35} strokeWidth={1}
                vectorEffect="non-scaling-stroke"
                filter={on ? `url(#rtl-glow-${p.id})` : null} />
              <line x1={x1 + rx} x2={x2 - rx} y1={y + 0.8} y2={y + 0.8}
                stroke="var(--bevel-hi)" strokeOpacity={on ? 0.55 : 0.18} strokeWidth={1}
                vectorEffect="non-scaling-stroke" pointerEvents="none" />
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
            key: 'chron', x: CHRON_X,
            label: `${data.chronology.label} · ${data.chronology.anchor}`,
            sub: data.chronology.alternative,
          })}
          onMouseLeave={() => clear('chron')}
        >
          <text className="gr-tl-chron" x={CHRON_X} y={BAND_Y - 6} textAnchor="middle">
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
        <rect x={X0 - 6} y={DAY_Y} width={X1 - X0 + 12} height={DAY_H} rx={DAY_H / 2}
          fill="var(--well-bg)" stroke="var(--panel-rule)" strokeWidth={1}
          vectorEffect="non-scaling-stroke" pointerEvents="none" />

        {days.map((d, i) => {
          const x = dayX(i)
          const on = i === activeIdx
          const hot = tip?.key === d.day
          const cite = `${d.title} · ${d.psalm}`
          const done = read.has(d.day)
          return (
            <g key={d.day}
              className="gr-tl-tick"
              role="button"
              aria-label={`Day ${d.day}: ${cite}${done ? ', read' : ''}`}
              onClick={() => pick(i)}
              onMouseEnter={() => setTip({ key: d.day, x, label: `Day ${d.day}${done ? ' · read' : ''}`, sub: cite })}
              onMouseLeave={() => clear(d.day)}
            >
              {/* Full-height hit target — the tick itself is 1px wide */}
              <rect x={x - step / 2} y={DAY_Y - 3} width={step} height={DAY_H + 6} fill="transparent" />
              <line x1={x} x2={x} y1={DAY_Y + 2} y2={DAY_Y + DAY_H - 2}
                stroke={on ? 'var(--accent)' : 'var(--cream-dim)'}
                strokeWidth={on ? 2.2 : 1}
                strokeOpacity={on ? 1 : (hot ? 0.95 : 0.45)}
                vectorEffect="non-scaling-stroke" shapeRendering="crispEdges" />
              {done && !on && (
                <circle cx={x} cy={DAY_Y + DAY_H / 2} r={3} fill="var(--accent)" fillOpacity={hot ? 1 : 0.8} />
              )}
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
