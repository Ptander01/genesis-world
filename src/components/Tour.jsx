import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PHONE, useMediaQuery } from '../lib/useMediaQuery.js'

// A first-run walkthrough of the atlas. The app has a lot of surface — a layers
// pane with three filter modes, two top-level tabs, a timeline with four
// disclosure states and a drill-down, and a play mode — and none of it
// announces itself. This points at each in turn.
//
// The tour is read-only: the veil swallows clicks rather than letting you drive
// the app mid-step, so no step can leave the atlas in a state a later step
// contradicts. `spot` is the element to cut out of the scrim; `spotMobile` is
// the stand-in for a target that lives in the off-canvas panel on small
// screens, and `phone` replaces any of a step's fields there. A step whose
// target is missing or collapsed falls back to a centred card, so nothing ever
// points at empty space.
const STEPS = [
  {
    spot: null,
    title: 'From Ur to Sinai',
    body: 'Genesis and Exodus laid over the map, the calendar and the text: the primeval history, then Abraham, Isaac and Jacob, Joseph, and the Exodus — five periods and fifty-three places, from the Persian Gulf to the Nile. Ninety seconds and you will know where all of it lives.',
  },
  {
    spot: '.nav-tabs',
    title: 'Atlas and Reader',
    body: 'The Atlas is the map and timeline in front of you. The Reader is Genesis and Exodus a day at a time — twenty-nine days, with each day’s Psalm — and this same map follows the story as you scroll.',
  },
  {
    spot: '.fp-tabs',
    spotMobile: '.fp-mobile-toggle',
    title: 'Periods, Events, Places',
    body: 'Three ways into the data. Periods draws each journey as a route. Events lists the marquee moments and everything else that happens in each period. Places sorts every location by how well it is known.',
  },
  {
    spot: '.fp-period-list',
    spotMobile: '.fp-mobile-toggle',
    title: 'Honest places',
    body: 'Tick a period to draw its route. A solid dot is a site identified with confidence; an open dashed ring means the area is known but not the spot; a contested site shows its rival too. Eden gets no pin at all — Genesis names it, but it cannot be located.',
  },
  {
    spot: '.tl-state-nav',
    title: 'Four levels of timeline',
    body: 'The timeline discloses in stages: the period bars, then the event flags, then their labels, then the events alone with their dates. The years are the early chronology (Abram born 2166 BC); Genesis 1–11 is left undated on purpose.',
    phone: {
      spot: '.atl-events',
      title: 'Twenty events',
      body: 'Slide this row and tap an event for its story, its place and its verses. The years are the early chronology (Abram born 2166 BC); the names in italics are from Genesis 1–11, which is left undated on purpose.',
    },
  },
  {
    spot: '.timeline-bar',
    title: 'Drill into a period',
    body: 'Click a period bar to show or hide its route. Its Open end, or a double click, goes inside: every stop at its length of stay and the events of that period, and a click on any of them zooms the map there. Drag anywhere on the timeline to scrub the year, and the map draws the routes as you go.',
    phone: {
      spot: '.atl-axis',
      body: 'Tap a period to open it: every stop at its length of stay and the events of that period. Tap one and the map goes there.',
    },
  },
  {
    spot: '.story-btn',
    title: 'Or just watch it',
    body: 'Abraham to Sinai plays the whole dated span end to end — the routes draw themselves, the map follows, and a caption names each place as it arrives. Step through walks the same story one stop at a time, with buttons (or the arrow keys) to go back and forward. The PLAY tab under the timeline holds the transport controls and speed.',
    phone: {
      body: 'Abraham to Sinai plays the whole dated span end to end — the routes draw themselves, the map follows, and a caption names each place as it arrives. Step through walks the same story one stop at a time. While it is open, the slider at the foot moves the year and the button beside it sets the speed.',
    },
  },
  {
    spot: null,
    title: 'That is the whole map',
    body: 'Reopen this any time from the ? beside the theme switch in the header.',
  },
]

const PAD = 8            // breathing room between the spotlight and its target
const GAP = 14           // between spotlight and card
const MARGIN = 12        // keep the card clear of the viewport edges

export default function Tour({ onClose }) {
  const [i, setI] = useState(0)
  const holeRef = useRef(null)
  const cardRef = useRef(null)

  const phone = useMediaQuery(PHONE)
  const step = useMemo(() => phone ? { ...STEPS[i], ...STEPS[i].phone } : STEPS[i], [i, phone])
  const last = i === STEPS.length - 1

  const close = useCallback(() => {
    localStorage.setItem('gw-tour-done', '1')
    onClose?.()
  }, [onClose])

  // Layout is measured and applied imperatively rather than held in state: the
  // spotlight has to read the live rect of an element this component does not
  // own, and re-rendering to store what we just measured buys nothing.
  const place = useCallback(() => {
    const hole = holeRef.current
    const card = cardRef.current
    if (!card) return

    const onFallback = phone && !!step.spotMobile
    const sel = onFallback ? step.spotMobile : step.spot
    // Three consecutive steps describe the layers panel, which is off-canvas on
    // small screens; without this the copy talks about controls that are not on
    // screen and the spotlight sits on the same hamburger each time.
    card.dataset.fallback = onFallback ? '1' : ''
    const el = sel ? document.querySelector(sel) : null
    const r = el?.getBoundingClientRect()
    const lit = !!r && r.width >= 4 && r.height >= 4 && r.right > 0 && r.left < window.innerWidth

    if (hole) {
      hole.style.display = lit ? '' : 'none'
      if (lit) {
        hole.style.top = `${r.top - PAD}px`
        hole.style.left = `${r.left - PAD}px`
        hole.style.width = `${r.width + PAD * 2}px`
        hole.style.height = `${r.height + PAD * 2}px`
      }
    }

    if (!lit) {
      card.style.top = '50%'
      card.style.left = '50%'
      card.style.transform = 'translate(-50%,-50%)'
      return
    }
    card.style.transform = 'none'
    const h = card.offsetHeight, w = card.offsetWidth
    const below = r.bottom + PAD + GAP
    const top = below + h + MARGIN <= window.innerHeight
      ? below
      : Math.max(MARGIN, r.top - PAD - GAP - h)
    card.style.top = `${top}px`
    card.style.left = `${Math.min(
      Math.max(MARGIN, r.left + r.width / 2 - w / 2),
      window.innerWidth - w - MARGIN,
    )}px`
  }, [step, phone])

  useLayoutEffect(() => {
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [place])

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); close() }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault()
        if (last) close(); else setI(n => n + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault(); setI(n => Math.max(0, n - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, last])

  useEffect(() => { cardRef.current?.focus() }, [])

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="How to use this atlas">
      <div className="tour-veil" onClick={close} />
      <div className="tour-hole" ref={holeRef} aria-hidden="true" />

      <div className="tour-card" ref={cardRef} tabIndex={-1}>
        <div className="tour-card__head">
          <span className="tour-card__count">{i + 1} / {STEPS.length}</span>
          <button className="tour-card__skip" onClick={close}>{last ? 'Close' : 'Skip'}</button>
        </div>

        <h2 className="tour-card__title">{step.title}</h2>
        <p className="tour-card__body">{step.body}</p>
        {step.spotMobile && (
          <p className="tour-card__hint">Tap ☰ to open the panel.</p>
        )}

        <div className="tour-card__foot">
          <div className="tour-dots" aria-hidden="true">
            {STEPS.map((s, n) => (
              <span key={s.title} className={`tour-dot${n === i ? ' tour-dot--on' : ''}`} />
            ))}
          </div>
          <div className="tour-card__nav">
            {i > 0 && <button className="tour-btn" onClick={() => setI(n => n - 1)}>Back</button>}
            <button
              className="tour-btn tour-btn--primary"
              onClick={() => { if (last) close(); else setI(n => n + 1) }}
            >{last ? 'Explore' : 'Next'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
