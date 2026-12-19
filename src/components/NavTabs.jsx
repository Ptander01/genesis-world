// NavTabs — the app-shell mode switcher, rendered in the header of each surface
// so every mode is one click from the others. Routes are hash-based (see
// Root.jsx); `current` marks the active surface.
//
// Context is listed only once it has studies: the pane's engine is kept, but a
// tab leading to an empty page is worse than no tab.
import { TOPICS } from '../data/context/index.js'

const MODES = [
  { key: 'atlas', label: 'Atlas', hash: '' },
  { key: 'reader', label: 'Reader', hash: '/read' },
  ...(TOPICS.length ? [{ key: 'context', label: 'Context', hash: '/context' }] : []),
]

export default function NavTabs({ current }) {
  return (
    <nav className="nav-tabs" aria-label="App sections">
      {MODES.map((m) => (
        <a
          key={m.key}
          href={`#${m.hash}`}
          className={`nav-tab${current === m.key ? ' nav-tab--on' : ''}`}
          aria-current={current === m.key ? 'page' : undefined}
        >
          {m.label}
        </a>
      ))}
    </nav>
  )
}
