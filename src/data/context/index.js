// Context — topic registry for the #/context pane.
//
// To add a study: an entry in TOPICS here plus a sibling module
// src/data/context/<slug>.js (default export). ContextPane loads the module
// lazily by slug; the Context tab shows in NavTabs while TOPICS is non-empty.
// Every `sources` id must exist in SOURCES (the index card prints its tag).
//
// `format` picks the renderer:
//   'study' → ContextStudy  — tabbed: Study / In the Atlas / Go Deeper
//   'guide' → ContextGuide  — one continuous read with a section rail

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

export const SOURCES = {
  bema: {
    tag: 'BEMA',
    label: 'The BEMA Podcast',
    by: 'Marty Solomon & Brent Billings',
    url: 'https://www.bemadiscipleship.com/episodes',
  },
  bibleProject: {
    tag: 'BibleProject',
    label: 'BibleProject',
    by: 'Tim Mackie & Jon Collins',
    url: 'https://bibleproject.com/guides/book-of-genesis/',
  },
  feeStuart: {
    tag: 'Fee & Stuart',
    label: 'How to Read the Bible for All Its Worth',
    by: 'Gordon D. Fee & Douglas Stuart',
  },
  sacks: {
    tag: 'Rabbi Sacks',
    label: 'Covenant & Conversation',
    by: 'Jonathan Sacks',
    url: 'https://rabbisacks.org/covenant-conversation/',
  },
  ancientTexts: {
    tag: 'Ancient texts',
    label: 'Mesopotamian and Syrian texts in translation',
    by: 'Various translators',
  },
  richardsOBrien: {
    tag: 'Richards & O’Brien',
    label: 'Misreading Scripture with Western Eyes',
    by: 'E. Randolph Richards & Brandon J. O’Brien',
  },
  bailey: {
    tag: 'Bailey',
    label: 'Jacob & the Prodigal',
    by: 'Kenneth E. Bailey',
  },
}

export const TOPICS = [
  {
    slug: 'shape-of-genesis',
    group: 'how-to-read',
    kind: 'Structure',
    name: 'The Shape of Genesis',
    hook: 'The book has its own chapter headings. Learn to hear them, and the family lists start to carry the plot.',
    format: 'study',
    accent: '#a48bc3',
    sources: ['bibleProject', 'bema'],
  },
  {
    slug: 'reading-the-stories-well',
    group: 'how-to-read',
    kind: 'Method',
    name: 'Reading the Stories Well',
    hook: 'Genesis tells you what people did, not always whether they should have. How to read a story that will not hand you a moral.',
    format: 'study',
    accent: '#c9973f',
    sources: ['feeStuart', 'bema', 'bibleProject'],
  },
  {
    slug: 'patterns-that-repeat',
    group: 'how-to-read',
    kind: 'Themes',
    name: 'Patterns That Repeat',
    hook: 'The younger brother, the road east, the goat and the garment. Four threads from Eden to Joseph.',
    format: 'study',
    accent: '#77a678',
    sources: ['bibleProject', 'sacks', 'bema'],
  },
  {
    slug: 'creation-and-flood',
    group: 'world-behind',
    kind: 'Neighbors',
    name: 'Creation and Flood Among the Neighbors',
    hook: 'Genesis 1–9 beside Enuma Elish, Atrahasis and Gilgamesh: what they share, and where Genesis turns away.',
    format: 'guide',
    accent: '#4fa8ad',
    sources: ['ancientTexts', 'bema'],
  },
  {
    slug: 'between-the-pieces',
    group: 'world-behind',
    kind: 'Covenant',
    name: 'Walking Between the Pieces',
    hook: 'Split animals, darkness and a moving flame. What Abram saw in Genesis 15, and who never had to walk.',
    format: 'guide',
    accent: '#c4574f',
    sources: ['ancientTexts', 'bema'],
  },
  {
    slug: 'honor-and-hospitality',
    group: 'world-behind',
    kind: 'Culture',
    name: 'Honor, Hospitality and the Family Tent',
    hook: 'Why Abraham ran, why Esau wept, and what a stranger was owed. The unwritten rules of the patriarchs.',
    format: 'guide',
    accent: '#749bcc',
    sources: ['richardsOBrien', 'bailey', 'bema'],
  },
]

export const topicBySlug = (slug) => TOPICS.find((t) => t.slug === slug) || null
