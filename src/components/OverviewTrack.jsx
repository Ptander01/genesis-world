import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { formatYear } from '../lib/years.js'
import { axisYears, inGap } from '../lib/bcAxis.js'

const BAR_Y = 5, BAR_H = 15, LANE_GAP = 2
const TICK_GAP = 60    // closest two year labels may sit

/**
 * The overview timeline at the drill-down's own scale: every period, with the
 * open one exactly as long as the rows beneath it and scrolling in step.
 *
 * Inside the open period a year sits where its stop does; outside it, years run
 * on evenly at the open period's average width per year.
 */
export default function OverviewTrack({ period, bars, layout, timelineYear, storyWaypoint }) {
  const scrollRef = useRef(null)

  const { lead, width, xOf, ticks } = useMemo(() => {
    const [start, end] = period.dateRange
    const from = Math.min(...bars.map(b => b.dr[0]))
    const to   = Math.max(...bars.map(b => b.dr[1]))
    const x0 = layout.xFromYear(start), x1 = layout.xFromYear(end)
    const perYear = (x1 - x0) / (end - start)
    const lead = (axisYears(start) - axisYears(from)) * perYear
    const xOf = year => lead + (
      year < start ? x0 - (axisYears(start) - axisYears(year)) * perYear
        : year > end ? x1 + (axisYears(year) - axisYears(end)) * perYear
          : layout.xFromYear(year))

    // Over the open period, the year each stop was reached, right above its dot.
    // A plain ruler misleads there: the rows stretch crowded years so far that
    // 2095 would stand over an event of 2091. Outside it, every tenth year.
    const ticks = layout.stops.map(({ wp, x, w }) => ({
      x: lead + x + w / 2, stop: true, text: formatYear(wp.year, wp.basis).replace(' BC', ''),
    }))
    for (let y = Math.ceil(from / 10) * 10; y <= to; y += 10) {
      if ((y >= start && y <= end) || inGap(y)) continue
      const x = xOf(y)
      if (ticks.every(t => Math.abs(t.x - x) >= TICK_GAP)) ticks.push({ x, text: String(-y) })
    }
    return { lead, width: lead + layout.totalWidth + (axisYears(to) - axisYears(end)) * perYear, xOf, ticks }
  }, [period, bars, layout])

  // Two-way scroll link with the rows. Each side ignores the one event its own
  // move sets off, or they would push each other about. The overview can go on
  // past the period's ends, where the rows simply stop.
  useLayoutEffect(() => {
    const over = scrollRef.current
    const rows = over?.closest('.tl-detail-body')?.querySelector('.tld-period-scroll .tld-track-area')
    if (!rows) return
    const expected = new Map()
    const move = (el, left) => {
      const to = Math.round(Math.max(0, Math.min(left, el.scrollWidth - el.clientWidth)))
      if (Math.abs(el.scrollLeft - to) < 1) return
      expected.set(el, to)
      el.scrollLeft = to
    }
    const echoed = el => {
      const echo = expected.has(el) && Math.abs(el.scrollLeft - expected.get(el)) < 1.5
      expected.delete(el)
      return echo
    }
    const onRows = () => { if (!echoed(rows)) move(over, rows.scrollLeft + lead) }
    const onOver = () => { if (!echoed(over)) move(rows, over.scrollLeft - lead) }
    move(over, rows.scrollLeft + lead)
    rows.addEventListener('scroll', onRows)
    over.addEventListener('scroll', onOver)
    return () => {
      rows.removeEventListener('scroll', onRows)
      over.removeEventListener('scroll', onOver)
    }
  }, [lead, width])

  // The year being told; a stop picked by hand is marked at its own dot
  const headX = useMemo(() => {
    if (timelineYear === null || timelineYear === undefined) return null
    const stop = storyWaypoint && layout.stops.find(s => s.wp === storyWaypoint)
    return stop ? lead + stop.x + stop.w / 2 : xOf(timelineYear)
  }, [timelineYear, storyWaypoint, layout, lead, xOf])

  // Story mode can run on into another period; keep the marker in sight there
  const [start, end] = period.dateRange
  const outside = timelineYear !== null && (timelineYear < start || timelineYear > end)
  useEffect(() => {
    const over = scrollRef.current
    if (outside && headX !== null && over) over.scrollLeft = headX - over.clientWidth / 2
  }, [outside, headX])

  return (
    <div className="tlo">
      <div className="tld-label-col tlo-label"><span className="tld-label-name">Years BC</span></div>
      <div className="tlo-scroll" ref={scrollRef}>
        <div className="tlo-inner" style={{ width }}>
          {bars.map(bar => {
            const open = bar.id === period.id
            const x = xOf(bar.dr[0])
            return (
              <button
                key={bar.id}
                type="button"
                className={`tlo-bar${open ? ' tlo-bar--open' : ''}`}
                // The timeline's own click handler opens the period named here
                data-bar-open={open ? undefined : bar.id}
                disabled={open}
                title={open ? undefined : `Open ${bar.name}`}
                style={{
                  '--bar': bar.color, left: x, width: xOf(bar.dr[1]) - x,
                  top: BAR_Y + bar.lane * (BAR_H + LANE_GAP), height: BAR_H,
                }}
              >
                <span>{bar.name}</span>
              </button>
            )
          })}
          {ticks.map(t => <span key={t.x} className={`tlo-tick${t.stop ? ' tlo-tick--stop' : ''}`} style={{ left: t.x }}>{t.text}</span>)}
          {headX !== null && <span className="tlo-head" style={{ left: headX }} />}
        </div>
      </div>
    </div>
  )
}
