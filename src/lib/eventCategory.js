// What kind of thing happened at a place — the vocabulary for `placeEvents`,
// which PlaceTrack draws as one thread per place in the drill-down.
//
// Genesis's placeEvents are not compiled yet (January), so this keeps the
// engine's four generic categories until that data decides its own. Marker
// styling and legends key off `category`; nothing reads any other field.
export const CATEGORY_CFG = {
  miracle:   { shape: 'diamond', color: '#d4a85a', size: 7, label: 'Sign or wonder' },
  teaching:  { shape: 'circle',  color: '#4A7C6F', size: 5, label: 'Teaching' },
  encounter: { shape: 'circle',  color: '#7B6FA0', size: 5, label: 'Encounter or calling' },
  event:     { shape: 'diamond', color: '#B85042', size: 6, label: 'Turning point' },
}

const FALLBACK = CATEGORY_CFG.event

/** Styling for a placeEvent. Falls back gracefully if `category` is missing. */
export function categoryOf(event) {
  return CATEGORY_CFG[event?.category] ?? FALLBACK
}

/** Legend rows, in the order they should read. */
export const CATEGORY_LEGEND = ['miracle', 'teaching', 'encounter', 'event'].map(k => ({
  shape: CATEGORY_CFG[k].shape,
  color: CATEGORY_CFG[k].color,
  size: CATEGORY_CFG[k].shape === 'diamond' ? 5 : 4,
  label: CATEGORY_CFG[k].label,
}))
