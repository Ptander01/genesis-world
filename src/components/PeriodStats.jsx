import { useMemo } from 'react'
import data from '../data/genesis-data.json'

const placeById = Object.fromEntries(data.places.map(c => [c.id, c]))

function haversineKm([lon1, lat1], [lon2, lat2]) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/** Distance, years and places for one period, in the drill-down's header. */
export default function PeriodStats({ period }) {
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
