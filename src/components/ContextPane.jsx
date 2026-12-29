// ContextPane — the #/context surface. Teaches how to read what the atlas shows,
// drawing on Fee & Stuart and the BEMA project in the app's own voice.
//
// #/context           → the index (a landscape, then one plate per study)
// #/context/<slug>     → one study, rendered by ContextReading
//
// Routing is hash-based and owned by Root.jsx; this component just takes `slug`.
// It shares the atlas shell: app-header + NavTabs + ThemeToggle from the other
// surfaces, and it scrolls in its own container (the shell locks document
// scroll).

import { useEffect, useLayoutEffect, useState } from 'react'
import NavTabs from './NavTabs.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import ContextArt from './ContextArt.jsx'
import ContextReading from './ContextReading.jsx'
import { GROUPS, TOPICS, SOURCES, topicBySlug } from '../data/context/index.js'
import '../styles/context.css'

// Per-topic content modules, lazy. The registry (index.js) is excluded — it is a
// static import above, and letting the glob match it too triggers Vite's
// INEFFECTIVE_DYNAMIC_IMPORT notice.
const CONTENT = import.meta.glob(['../data/context/*.js', '!../data/context/index.js'])

function Index() {
  return (
    <>
      <header className="ctx-band ctx-band--index">
        <ContextArt scene="index" crop="band" />
        <div className="ctx-band-in">
          <h1 className="ctx-title">Reading Genesis and Exodus Well</h1>
          <p className="ctx-lead">
            Short studies on the world behind the text and the craft of reading it, so the
            map, the timeline and the plan land the way they were meant to.
          </p>
        </div>
      </header>

      <div className="ctx-shelf">
        {GROUPS.map((g) => {
          const topics = TOPICS.filter((t) => t.group === g.id)
          if (!topics.length) return null
          return (
            <section key={g.id} className="ctx-group">
              <h2>{g.title}</h2>
              <p className="ctx-group-blurb">{g.blurb}</p>
              <div className="ctx-plates">
                {topics.map((t) => (
                  <a key={t.slug} className="ctx-plate" href={`#/context/${t.slug}`}>
                    <span className="ctx-plate-art"><ContextArt scene={t.slug} /></span>
                    <span className="ctx-plate-name">{t.name}</span>
                    <span className="ctx-plate-hook">{t.hook}</span>
                    <span className="ctx-plate-src">
                      {(t.sources || []).map((k) => SOURCES[k]?.tag).filter(Boolean).join(' · ')}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

function Missing({ slug }) {
  return (
    <div className="ctx-shelf">
      <div className="ctx-missing">
        <p>
          There&rsquo;s no context study at <code>{slug}</code> yet.
        </p>
        <a href="#/context">&larr; Back to Context</a>
      </div>
    </div>
  )
}

function Topic({ slug, scrollParent }) {
  const topic = topicBySlug(slug)
  const loader = CONTENT[`../data/context/${slug}.js`]
  const [content, setContent] = useState(null)

  useEffect(() => {
    if (!loader) return
    let alive = true
    loader().then((m) => {
      if (alive) setContent(m.default)
    })
    return () => {
      alive = false
    }
  }, [loader])

  if (!topic || !loader) return <Missing slug={slug} />
  if (!content) return null

  return <ContextReading topic={topic} content={content} scrollParent={scrollParent} />
}

export default function ContextPane({ slug = null, theme = 'dark', onThemeChange }) {
  const [scrollEl, setScrollEl] = useState(null)

  // Every page of the pane shares this scroller; each opens at its top
  useLayoutEffect(() => { scrollEl?.scrollTo(0, 0) }, [scrollEl, slug])

  return (
    <div className="ctx-page">
      <header className="app-header">
        <h1>Genesis World</h1>
        <NavTabs current="context" />
        <ThemeToggle
          theme={theme}
          onToggle={() => onThemeChange?.(theme === 'dark' ? 'light' : 'dark')}
        />
      </header>

      <div className="ctx-scroll" ref={setScrollEl}>
        {slug ? (
          <Topic key={slug} slug={slug} scrollParent={scrollEl} />
        ) : (
          <Index />
        )}
      </div>
    </div>
  )
}
