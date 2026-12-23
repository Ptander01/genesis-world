import { useId, useState } from 'react'
import { studyLinks } from '../lib/studyLinks.js'

/**
 * "Go deeper", at the end of a chapter: closed until asked for, so the reading
 * runs on undisturbed. Everything opens in a new tab, which leaves the reader
 * at the verse it was on.
 */
export default function StudyLinks({ book, chapter, cite }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <aside className={`gr-study${open ? ' gr-study--open' : ''}`} aria-label={`Study links for ${cite}`}>
      <button type="button" className="gr-study-toggle" aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(o => !o)}>
        <span className="gr-study-title">Go deeper on {cite}</span>
        <span className="gr-study-sub">Commentary · Hebrew &amp; Greek · Living it today</span>
        <svg className="gr-study-caret" width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true">
          <polyline points="1,1 5,5 9,1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div id={id} className="gr-study-body" hidden={!open}>
        {studyLinks(book, chapter).map(g => (
          <div className="gr-study-group" key={g.title}>
            <h3 className="gr-study-h">{g.title}</h3>
            <ul>
              {g.links.map(l => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer">
                    <span className="gr-study-site">{l.site} <span aria-hidden="true">↗</span></span>
                    <span className="gr-study-what">{l.what}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="gr-study-tip">For a single verse, tap its number in the text to see its Hebrew word by word.</p>
      </div>
    </aside>
  )
}
