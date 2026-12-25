// readingProgress.js — which days are read, and where each unfinished day was
// left. Kept in this browser only (localStorage), so two devices don't agree;
// the reader says so where it shows the count.
//
// A place is a verse ("genesis-13-5"), never a scroll offset: the same day is a
// different height on a phone, in another font, or with a card open.
//
// Every write re-reads first, so a second tab's progress isn't overwritten.
// Storage can be missing, full or corrupt; the reader then simply forgets.

const KEY = 'gw-reading-v1'

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) ?? {}
    return { read: { ...s.read }, places: { ...s.places }, last: s.last ?? null }
  } catch {
    return { read: {}, places: {}, last: null }
  }
}

function change(fn) {
  const s = load()
  fn(s)
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode, or full */ }
  return s
}

const localDate = () => {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

const asSet = s => new Set(Object.keys(s.read).map(Number))

/** The plan days marked read. */
export const readDays = () => asSet(load())

/** Mark a day read or unread. Finishing a day forgets the place kept in it. */
export function setDayRead(day, on) {
  return asSet(change(s => {
    if (on) { s.read[day] = localDate(); delete s.places[day] } else delete s.read[day]
  }))
}

/** Where a day was left, or null: at its start, never opened, or finished. */
export function placeIn(day) {
  const s = load()
  return s.read[day] ? null : (s.places[day] ?? null)
}

/** Keep the verse at the top of the column; null means the day's start. */
export function savePlace(day, ref) {
  change(s => {
    if (ref && !s.read[day]) s.places[day] = ref
    else delete s.places[day]
  })
}

export const noteOpened = day => { change(s => { s.last = { day, on: localDate() } }) }

/** The day last open in the reader: { day, today } or null. */
export function lastOpened() {
  const { last } = load()
  return last ? { day: last.day, today: last.on === localDate() } : null
}
