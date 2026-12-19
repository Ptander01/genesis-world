import { useMemo, useState } from 'react'
import { useInView } from '../hooks/useViz.js'
import { CATEGORIES, PARALLEL_GOSPELS, GOSPEL_LABEL } from '../data/gospel-parallels.js'
import '../styles/visuals.css'

// Gospel Parallels — a synopsis matrix (item × the four Gospels). The one
// reference the analytical charts don't give: where each episode actually sits.
// It makes the Context pane's "horizontal reading" concrete, and the shared
// Gospel Lens drives it — pick a Gospel and its column lights while the others
// dim, so what each writer keeps and drops reads at a glance.
//
// Toggle between Parables and Miracles. (Events/harmony is deliberately not
// here — see the note in gospel-parallels.js.)
//
// The lit set per lens: All → every column; Synoptics → Matthew/Mark/Luke;
// a single Gospel → only that column.
const litSet = (lens) => {
  if (lens === 'Synoptics') return new Set(['matthew', 'mark', 'luke'])
  if (['Matthew', 'Mark', 'Luke', 'John'].includes(lens)) return new Set([lens.toLowerCase()])
  return new Set(PARALLEL_GOSPELS) // All
}

const has = (row, g) => Boolean(row[g])
const onlyIn = (rows, g) =>
  rows.filter((r) => has(r, g) && PARALLEL_GOSPELS.every((o) => o === g || !has(r, o))).length
const inAllSynoptics = (rows) => rows.filter((r) => has(r, 'matthew') && has(r, 'mark') && has(r, 'luke')).length
const inAllFour = (rows) => rows.filter((r) => PARALLEL_GOSPELS.every((g) => has(r, g))).length

// Per-category caption + the handful of derived counts that say something true.
const COPY = {
  parables: {
    caption: 'Every parable, tracked across the four Gospels. Luke carries the most; John, tellingly, records none.',
    stats: (rows) => [
      { n: rows.length, label: 'parables' },
      { n: onlyIn(rows, 'luke'), label: 'only in Luke' },
      { n: inAllSynoptics(rows), label: 'in all three Synoptics' },
      { n: rows.filter((r) => has(r, 'john')).length, label: 'in John' },
    ],
  },
  miracles: {
    caption: "Every miracle, across the four Gospels. Several of John's signs are his alone; only a couple are told by all four.",
    stats: (rows) => [
      { n: rows.length, label: 'miracles' },
      { n: onlyIn(rows, 'john'), label: 'only in John' },
      { n: inAllSynoptics(rows), label: 'in all three Synoptics' },
      { n: inAllFour(rows), label: 'in all four' },
    ],
  },
}

export default function GospelParallels({ lens = 'All' }) {
  const [ref, inView] = useInView()
  const [cat, setCat] = useState('parables')
  const lit = useMemo(() => litSet(lens), [lens])

  const category = CATEGORIES.find((c) => c.key === cat) ?? CATEGORIES[0]
  const rows = category.rows
  const stats = useMemo(() => COPY[cat].stats(rows), [cat, rows])

  return (
    <div className={`jw-viz${inView ? ' in' : ''}`} ref={ref}>
      <div className="jw-card">
        <div className="jw-h">Gospel Parallels</div>
        <div className="jw-cap">
          {COPY[cat].caption}{' '}
          The horizontal reading the{' '}
          <a className="jw-inline-link" href="#/context/parallel-accounts">Parallel Accounts</a> study
          describes — set the Gospel Lens above to light one witness.
        </div>

        <div className="jw-toggle" role="tablist" aria-label="Parallels category">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              role="tab"
              type="button"
              aria-selected={c.key === cat}
              className={c.key === cat ? 'on' : ''}
              onClick={() => setCat(c.key)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="jw-par-stats">
          {stats.map((s) => (
            <span key={s.label}><b>{s.n}</b> {s.label}</span>
          ))}
        </div>

        <div className="jw-scrollx">
          <table className="jw-par">
            <thead>
              <tr>
                <th className="jw-par-name" scope="col">{category.item}</th>
                {PARALLEL_GOSPELS.map((g) => (
                  <th
                    key={g}
                    scope="col"
                    className={`jw-par-col${lit.has(g) ? '' : ' jw-par-col--dim'}`}
                  >
                    {GOSPEL_LABEL[g]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name}>
                  <th className="jw-par-name" scope="row">{row.name}</th>
                  {PARALLEL_GOSPELS.map((g) => {
                    const on = lit.has(g)
                    const cls = `jw-par-cell${on ? '' : ' jw-par-cell--dim'}${row[g] ? ' jw-par-cell--has' : ''}`
                    return (
                      <td key={g} className={cls}>
                        {row[g] ? row[g] : <span className="jw-par-empty" aria-hidden="true">·</span>}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="jw-par-note">
          Chapter:verse within each Gospel. Compiled from standard Gospel harmonies.
        </p>
      </div>
    </div>
  )
}
