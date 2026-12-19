import { useEffect, useState, lazy, Suspense } from 'react'
import { Analytics } from '@vercel/analytics/react'
import App from './App.jsx'
import HeroLanding from './components/HeroLanding.jsx'
import Tour from './components/Tour.jsx'

// The reader and the context pane are separate surfaces, lazy so the atlas's
// first paint doesn't carry them.
const Reader = lazy(() => import('./components/Reader.jsx'))
const ContextPane = lazy(() => import('./components/ContextPane.jsx'))

// The route is the hash minus any `?query`, so a query never leaks into route
// matching or analytics.
const routeOf = () => window.location.hash.replace(/^#/, '').split('?')[0]

export default function Root() {
  const [route, setRoute] = useState(routeOf)
  // The reader is a different mode, not a different app — it shares the atlas's
  // theme so crossing between them doesn't flash.
  const [theme, setTheme] = useState(() => localStorage.getItem('gw-theme') || 'dark')
  // Hero shows once per session, on the atlas route only. Persisted so navigating to
  // the reader and back doesn't re-trigger it.
  const [entered, setEntered] = useState(() => sessionStorage.getItem('gw-entered') === '1')
  // The walkthrough runs once ever (localStorage, unlike the hero's per-session
  // flag) and is reopenable from the header. It points at atlas chrome, so it
  // waits for the hero to be dismissed and for that chrome to exist.
  const [tourOpen, setTourOpen] = useState(false)

  useEffect(() => {
    const onHash = () => setRoute(routeOf())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!entered || route.replace(/^\//, '') !== '') return
    if (localStorage.getItem('gw-tour-done') === '1') return
    const t = setTimeout(() => setTourOpen(true), 700)
    return () => clearTimeout(t)
  }, [entered, route])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('gw-theme', theme)
  }, [theme])

  // Vercel Web Analytics only sees History-API navigation — its script patches
  // `pushState` and listens for `popstate`, and carries no `hashchange` handler
  // at all. Left to auto-track on a hash router it records one view per full page
  // load and nothing after, so the atlas and the reader collapse into `/`.
  // Passing `route` turns auto-tracking off and reports a pageview whenever these
  // two change instead.
  //
  // `route` is the grouping key and `path` the concrete URL, so the 16 reading
  // days report as one row rather than 16. The empty hash has to become `/`:
  // the component skips the pageview when either value is falsy, which would
  // leave the atlas — the most visited surface — recording nothing at all.
  const vaPath  = route || '/'
  const vaRoute = /^\/read\/\d+$/.test(route)
    ? '/read/:day'
    : /^\/context\/[a-z0-9-]+$/.test(route)
      ? '/context/:topic'
      : vaPath

  const reader = /^\/read(?:\/(\d+))?$/.exec(route)
  const context = /^\/context(?:\/([a-z0-9-]+))?$/.exec(route)

  let body
  if (context) {
    body = (
      <Suspense fallback={null}>
        <ContextPane slug={context[1] || null} theme={theme} onThemeChange={setTheme} />
      </Suspense>
    )
  } else if (reader) {
    body = (
      <Suspense fallback={null}>
        <Reader
          // Keyed by the requested day so a link to another day remounts on it.
          // The reader's own paging uses replaceState, which fires no
          // hashchange, so turning pages never remounts it.
          key={reader[1] ?? 'today'}
          theme={theme}
          onThemeChange={setTheme}
          initialDay={reader[1] ? Number(reader[1]) : null}
        />
      </Suspense>
    )
  } else {
    body = (
      <>
        <App
          theme={theme}
          onThemeChange={setTheme}
          onShowTour={() => setTourOpen(true)}
        />
        {!entered && (
          <HeroLanding onEnter={() => { setEntered(true); sessionStorage.setItem('gw-entered', '1') }} />
        )}
        {tourOpen && entered && <Tour onClose={() => setTourOpen(false)} />}
      </>
    )
  }

  return (
    <>
      {body}
      <Analytics route={vaRoute} path={vaPath} />
    </>
  )
}
