// The reader's story scenes: which verse each picture follows, and what is said
// of it. Drawn by scripts/build-scenes.mjs. A scene comes after the verse it
// draws, never before, so the words are read first. The note says where the
// drawing had to choose, or what the text leaves open; it is not a caption that
// repeats the verse.

import flood from '../assets/scenes/flood.webp'
import covenant from '../assets/scenes/covenant.webp'
import ladder from '../assets/scenes/ladder.webp'

const SCENES = {
  'genesis-7-18': {
    src: flood,
    alt: 'A long, low wooden ship with one lit window, riding a dark sea under heavy rain.',
    note: 'Drawn ten times as long as it is high, by the cubits of 6:15. Genesis does not say what shape the hull was.',
  },
  'genesis-15-17': {
    src: covenant,
    alt: 'Night. A smoking clay furnace and a flaming torch stand on a path between the halves of three animals and two whole birds, while Abram sleeps to one side.',
    note: 'Genesis names only the furnace and the torch as passing between. Abram lies in the deep sleep of 15:12.',
  },
  'genesis-28-12': {
    src: ladder,
    alt: 'Night. Jacob sleeps with his head on a stone while small figures of light go up and down a broad stairway that rises into brightness.',
    note: 'The Hebrew word, sullam, is found nowhere else in the Bible. Older versions say “ladder”.',
  },
}

/** The scene that follows a verse, by its reader ref (`genesis-28-12`), or null. */
export const sceneAfter = ref => SCENES[ref] ?? null
