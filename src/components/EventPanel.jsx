import data from '../data/genesis-data.json'
import ScriptureReveal from './ScriptureReveal.jsx'
import { sceneOf } from '../lib/scenes.js'

const placeById = Object.fromEntries(data.places.map(p => [p.id, p]))
const periodById = Object.fromEntries(data.periods.map(p => [p.id, p]))

// The side panel for a selected flag event. Its date line says what kind of
// date it is: from the text's own numbers, an estimate, or undated.
function dateNote(ev) {
  if (ev.year == null) return 'Genesis 1–11 is not dated on this atlas.'
  if (ev.basis === 'estimate') return `Estimated — the text gives no number here. ${data.chronology.label}.`
  if (periodById[ev.periodId]?.book === 'Exodus') return `Counted back from Solomon's temple by 1 Kings 6:1 (${data.chronology.label.toLowerCase()}). Many scholars place the Exodus in the 1200s BC.`
  return `From Genesis's own numbers, on the ${data.chronology.label.toLowerCase()} (${data.chronology.anchor}).`
}

export default function EventPanel({ event, onClose, sheetRef }) {
  const place = event?.placeId ? placeById[event.placeId] : null
  const period = event ? periodById[event.periodId] : null
  const scene = event ? sceneOf(event.id) : null

  return (
    <div className={`bdp${event ? ' bdp--open' : ''}`} ref={event ? sheetRef : null}>
      {event && (
        <>
          <button className="bdp-close" onClick={onClose}>Clear ×</button>

          <h2 className="bdp-title">{event.name}</h2>

          <div className="bdp-badge">
            {event.when}
            {period && <span className="bdp-badge-period"> · {period.name}</span>}
          </div>
          <div className="bdp-attr-note">{dateNote(event)}</div>

          {scene && (
            <figure className="bdp-scene" key={event.id}>
              <img src={scene.src} alt={scene.alt} width="1400" height="840" />
              <figcaption>{scene.note}</figcaption>
            </figure>
          )}

          {place && (
            <div className="bdp-section">
              <div className="bdp-label">Setting</div>
              <div className="bdp-writing-loc">
                <span className="bdp-city-name">{place.name}</span>
                <span className="bdp-province">{place.modernName}</span>
              </div>
              <div className={`bdp-cert bdp-cert--${place.certainty}`}>
                {data.certaintyKey[place.certainty]}
              </div>
              {place.identification && <div className="bdp-ident">{place.identification}</div>}
            </div>
          )}

          {event.theme && (
            <div className="bdp-section">
              <div className="bdp-label">Theme</div>
              <div className="bdp-theme">{event.theme}</div>
            </div>
          )}

          {event.keyVerse && (
            <div className="bdp-verse">
              <div className="bdp-verse-label">Key Verse</div>
              <div className="bdp-verse-ref">{event.keyVerse}</div>
              <ScriptureReveal passageRef={event.keyVerse} label="Read this verse" />
            </div>
          )}

          {event.ref && (
            <div className="bdp-section">
              <div className="bdp-label">Scripture</div>
              <div className="bdp-ref-full">{event.ref}</div>
              <ScriptureReveal passageRef={event.ref} label="Read the full account" />
            </div>
          )}
        </>
      )}
    </div>
  )
}
