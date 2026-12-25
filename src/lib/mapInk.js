// The map's own palette. Hardcoded here rather than in tokens.css because d3
// writes these as attributes, per theme. The ground is deliberately desaturated —
// umber on dark, parchment on light — so the period routes and the place marks
// carry the colour; the crimson belongs to the chrome, not the land.
//
// `land` and `relief` are also read by scripts/build-terrain.mjs, which bakes them
// into the shaded-relief images. Change either and re-run that script.
export const MAP_INK = {
  dark: {
    sea: '#0c0b0d', land: '#2b241c', coast: '#5c4c3a', halo: '#110d0b',
    border: '#3b3127', graticule: '#1b1613',
    relief: { shadow: '#0e0a08', light: '#8d7a5e', low: '#1d1813', high: '#4b4032', shadowK: 0.9, lightK: 0.5 },
    river: '#66797f', riverLabel: '#93a6ab',
    // Place marks: gold for "on", as the chrome is; a desaturated stone for the
    // rest. `dotRim` is the ground colour, so a dot reads as cut out of it.
    mark: '#d4a85a', markDim: '#a89a88', dotRim: '#120d0b', label: '#d4a85a', labelDim: '#b6a690',
    region: '#c7aaa3', glow: '#f0c878', caseToward: '#0f0b09', inkToward: '#f4ebe4',
    scale: '#94706a', castFlood: '#000',
  },
  light: {
    sea: '#c6cccb', land: '#dccfb3', coast: '#9b8c74', halo: '#ece3d0',
    border: '#b6a78e', graticule: '#a9a698',
    relief: { shadow: '#8a7655', light: '#fffaec', low: '#d3c6a8', high: '#e9dfc8', shadowK: 0.66, lightK: 0.6 },
    river: '#7f979c', riverLabel: '#4f6a70',
    // Gold reads olive on parchment, so the light theme's "on" is the crimson
    // accent — the same switch tokens.css makes for the chrome.
    mark: '#8e1f2b', markDim: '#7d6f62', dotRim: '#f3ecdf', label: '#7a1a25', labelDim: '#6a5d50',
    region: '#5e4440', glow: '#b3313f', caseToward: '#f6efe9', inkToward: '#2b1a1a',
    scale: '#8c726b', castFlood: '#6b5a3a',
  },
}
