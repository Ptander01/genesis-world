// ContextReading: one study, read straight through. A landscape carries the
// title; below it the text runs in one column beside a contents rail whose lit
// dot follows the reading (the timeline's own idiom, stood on end). On a narrow
// screen the rail folds into a bar that names the section you are in.
//
// The rail is buttons, not anchor links: this app routes on window.location.hash,
// so a bare `#section` href would replace the route.

import { useEffect, useMemo, useRef, useState } from 'react'
import ContextArt from './ContextArt.jsx'
import ContextBlocks from './ContextBlocks.jsx'
import { GROUPS, TOPICS, SOURCES } from '../data/context/index.js'

const GROUP_LABELS = { study: 'The study', atlas: 'In the Atlas', deeper: 'Go deeper' }
const WORDS_PER_MINUTE = 210

function minutesToRead(sections) {
  let words = 0
  const walk = v => {
    if (typeof v === 'string') words += v.split(/\s+/).length
    else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (k !== 'type' && k !== 'href') walk(x) })
  }
  sections.forEach(s => { walk(s.heading); walk(s.sub); walk(s.blocks) })
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

export default function ContextReading({ topic, content, scrollParent }) {
  const [t0, t1] = Array.isArray(content.title) ? content.title : [content.title, '']
  const sections = content.sections
  const secRefs = useRef([])
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const minutes = useMemo(() => minutesToRead(sections), [sections])
  const group = GROUPS.find(g => g.id === topic.group)
  const next = TOPICS[(TOPICS.indexOf(topic) + 1) % TOPICS.length]

  // The section being read is the last one whose heading has passed a line a
  // third of the way down, or the final one once the page can go no further.
  useEffect(() => {
    if (!scrollParent) return
    let frame = 0
    const read = () => {
      frame = 0
      const { top, height } = scrollParent.getBoundingClientRect()
      const atEnd = scrollParent.scrollTop > 0 && scrollParent.scrollTop + scrollParent.clientHeight >= scrollParent.scrollHeight - 4
      let i = 0
      secRefs.current.forEach((el, k) => { if (el && el.getBoundingClientRect().top <= top + height / 3) i = k })
      setActive(atEnd ? sections.length - 1 : i)
    }
    const onScroll = () => { frame ||= requestAnimationFrame(read) }
    read()
    scrollParent.addEventListener('scroll', onScroll, { passive: true })
    return () => { scrollParent.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame) }
  }, [scrollParent, sections.length])

  const jump = i => {
    setOpen(false)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    secRefs.current[i]?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <article>
      <header className="ctx-band">
        <ContextArt scene={topic.slug} crop="band" />
        <div className="ctx-band-in">
          <a className="ctx-back" href="#/context"><span aria-hidden="true">←</span> All studies</a>
          <h1 className="ctx-title">{t0}{t1}</h1>
          {content.verse ? (
            <p className="ctx-lead">&ldquo;{content.verse.text}&rdquo; <cite>{content.verse.ref}</cite></p>
          ) : content.standfirst ? (
            <p className="ctx-lead">{content.standfirst}</p>
          ) : null}
          <p className="ctx-meta">
            {group?.title} · {minutes} minute read · Sources: {topic.sources.map(k => SOURCES[k]?.tag).filter(Boolean).join(', ')}
          </p>
        </div>
      </header>

      <div className="ctx-layout">
        <nav className={`ctx-rail${open ? ' ctx-rail--open' : ''}`} aria-label="In this study">
          <button type="button" className="ctx-rail-bar" aria-expanded={open} onClick={() => setOpen(o => !o)}>
            <span>{sections[active].heading}</span>
            <svg width="12" height="7" viewBox="0 0 10 6" fill="none" aria-hidden="true">
              <polyline points="1,1 5,5 9,1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <ol>
            {sections.map((s, i) => {
              const label = s.tab && s.tab !== sections[i - 1]?.tab
                ? content.tabLabels?.[s.tab] ?? GROUP_LABELS[s.tab] : null
              return (
                <li key={s.id} className={label && i > 0 ? 'ctx-rail-break' : undefined}>
                  {label && <span className="ctx-rail-group">{label}</span>}
                  <button type="button" className={i < active ? 'past' : undefined}
                    aria-current={i === active ? 'location' : undefined} onClick={() => jump(i)}>
                    {s.heading}
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <div className="ctx-text">
          {sections.map((s, i) => (
            <section key={s.id} className="ctx-section" ref={el => { secRefs.current[i] = el }}>
              <h2>{s.heading}</h2>
              {s.sub ? <p className="ctx-section-sub">{s.sub}</p> : null}
              <ContextBlocks blocks={s.blocks} />
            </section>
          ))}

          <a className="ctx-next" href={`#/context/${next.slug}`}>
            <ContextArt scene={next.slug} />
            <span className="ctx-next-in">
              <span className="ctx-next-l">Next study</span>
              <span className="ctx-next-name">{next.name}</span>
              <span className="ctx-next-hook">{next.hook}</span>
            </span>
          </a>
        </div>
      </div>
    </article>
  )
}
