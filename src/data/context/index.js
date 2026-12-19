// Context — topic registry for the #/context pane.
//
// Empty for v1. The engine (ContextPane / ContextStudy / ContextGuide /
// ContextBlocks) is kept from Jesus's World so Genesis studies can drop in later:
// add an entry to TOPICS and a sibling module src/data/context/<slug>.js, and
// the Context tab appears in NavTabs on its own (it is hidden while TOPICS is
// empty).
//
// `format` picks the renderer:
//   'study' → ContextStudy  — tabbed: Study / In the Atlas / Go Deeper
//   'guide' → ContextGuide  — one continuous read with a section rail
//
// Planned (phase 3): ANE parallels (Enuma Elish, the Gilgamesh flood), the
// toledot structure, covenant forms, honor and hospitality in the patriarchal
// narratives.

export const GROUPS = [
  {
    id: 'how-to-read',
    part: 'Part I',
    title: 'How to Read Genesis',
    blurb: 'Its structure, its genres, and what it is — and is not — answering.',
  },
  {
    id: 'world-behind',
    part: 'Part II',
    title: 'The World Behind the Text',
    blurb: 'The ancient Near East the patriarchs walked through.',
  },
]

export const SOURCES = {}

export const TOPICS = []

export const topicBySlug = (slug) => TOPICS.find((t) => t.slug === slug) || null
