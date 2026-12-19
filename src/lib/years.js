// years.js — how a year is said in this app.
//
// Years are stored astronomical-style: negative for BC (-2091 = 2091 BC). Every
// surface prints them through here so "BC", "c." and "undated" mean the same
// thing everywhere.
//
//   formatYear(-2091)              → "2091 BC"
//   formatYear(-2045, 'estimate')  → "c. 2045 BC"
//   formatYear(null)               → "undated"
//
// `basis` is the provenance genesis-data.json and the reading plan carry:
//   'text' / 'anchor' — derived from Genesis's own numbers on the early anchor
//   'estimate'        — placed by judgment where the text gives no number
//   'held'            — no year of its own; the last year the story reached
//   'undated'         — Genesis 1–11, deliberately never on the BC axis

export function formatYear(year, basis) {
  if (year == null || basis === 'undated') return 'undated'
  const y = Math.round(Math.abs(year))
  const era = year < 0 ? 'BC' : 'AD'
  const label = era === 'AD' ? `AD ${y}` : `${y} BC`
  return basis === 'estimate' ? `c. ${label}` : label
}

// Axis ticks want the bare number: "2100" under a "BC" row label.
export const tickYear = year => String(Math.round(Math.abs(year)))
