// The story scenes: one picture for each flag event, keyed by the event's id.
// Drawn by scripts/build-scenes.mjs. `after` is the verse a scene follows in the
// reader. It comes after the verse it draws, never before, so the words are read
// first. The note says where the drawing had to choose, or what the text leaves
// open; it is not a caption that repeats the verse. `focus` is how far down the
// picture its subject sits, for places that show only a band of it.

const FILES = import.meta.glob('../assets/scenes/*.webp', { eager: true, query: '?url', import: 'default' })

const SCENES = {
  creation: {
    after: 'genesis-1-3', focus: 62,
    alt: 'Light breaks along the horizon over dark, empty water.',
    note: 'There is no sun here. The lights in the sky are set on the fourth day (1:14–19).',
  },
  fall: {
    after: 'genesis-3-24', focus: 82,
    alt: 'A flaming sword hangs beside a garden of dark trees while a man and a woman walk away into thorny ground.',
    note: 'The cherubim are not drawn, because Genesis does not say what they looked like.',
  },
  flood: {
    after: 'genesis-7-18', focus: 72,
    alt: 'A long, low wooden ship with one lit window, riding a dark sea under heavy rain.',
    note: 'Drawn ten times as long as it is high, by the cubits of 6:15. Genesis does not say what shape the hull was.',
  },
  babel: {
    after: 'genesis-11-4', focus: 62,
    alt: 'Workers carry bricks up an unfinished stepped tower on a plain, with a kiln smoking and low houses around it.',
    note: 'Genesis gives the brick and the tar but no shape. The steps are borrowed from the temple towers of Mesopotamia.',
  },
  call: {
    after: 'genesis-12-5', focus: 94,
    alt: 'People, loaded donkeys and sheep walk away from a small walled town as the sun comes up behind it.',
    note: 'Genesis gives Abram’s age, seventy-five, but no hour of the day. The sunrise is a choice.',
  },
  covenant: {
    after: 'genesis-15-17', focus: 80,
    alt: 'Night. A smoking clay furnace and a flaming torch stand on a path between the halves of three animals and two whole birds, while Abram sleeps to one side.',
    note: 'Genesis names only the furnace and the torch as passing between. Abram lies in the deep sleep of 15:12.',
  },
  sodom: {
    after: 'genesis-19-28', focus: 78,
    alt: 'Abraham stands on a ridge in the early morning, looking across a plain at a great column of smoke.',
    note: 'What Abraham sees is the smoke. No city is drawn, because where it stood is contested.',
  },
  binding: {
    after: 'genesis-22-8', focus: 86,
    alt: 'Abraham and Isaac climb a stony hill together, Isaac with wood on his back and Abraham carrying a pot of fire. Two men and a donkey wait far below.',
    note: 'Isaac carries the wood and Abraham the fire (22:6). The young men wait below with the donkey (22:5).',
  },
  ladder: {
    after: 'genesis-28-12', focus: 95,
    alt: 'Night. Jacob sleeps with his head on a stone while small figures of light go up and down a broad stairway that rises into brightness.',
    note: 'The Hebrew word, sullam, is found nowhere else in the Bible. Older versions say “ladder”.',
  },
  peniel: {
    after: 'genesis-32-31', focus: 78,
    alt: 'Jacob, bent over his staff, limps beside a winding stream as a huge sun rises behind him.',
    note: 'The man he wrestled never gives his name (32:29).',
  },
  sold: {
    after: 'genesis-37-28', focus: 94,
    alt: 'A line of camels heads into the sunset with Joseph on foot behind them. A merchant pays the brothers, who stand around an empty pit with a striped coat over its stones.',
    note: 'Nine brothers are at the pit. Reuben is away (37:29), and the chapter never mentions Benjamin.',
  },
  raised: {
    after: 'genesis-41-49', focus: 96,
    alt: 'Joseph, in white linen, directs workers carrying heaps of golden grain up to domed granaries beside the Nile.',
    note: 'Genesis says only that the food was stored in the cities (41:48). The domed granaries, filled from the top, are copied from Egyptian tomb scenes.',
  },
  reunion: {
    after: 'genesis-45-14', focus: 92,
    alt: 'Joseph and Benjamin hold each other in a shaft of light in a pillared hall while ten brothers look on from the shadows.',
    note: 'Everyone else has been sent out (45:1). The other ten brothers look on.',
  },
  blessing: {
    after: 'genesis-49-2', focus: 84,
    alt: 'Jacob sits up on his bed with one hand raised, by lamplight, with his twelve sons gathered around him.',
    note: 'All twelve sons are here. The chapter gives no hour, so the night and the lamp are a choice.',
  },
  bush: {
    after: 'exodus-3-6', focus: 76,
    alt: 'Moses hides his face from a bush full of fire whose leaves are still green. His sandals and staff lie on the ground, and a mountain stands behind.',
    note: 'The Hebrew word, seneh, is used in the Bible only for this bush, so which plant it was is a guess. The leaves are green because the fire did not burn them (3:2).',
  },
  passover: {
    after: 'exodus-12-28', focus: 92,
    alt: 'Evening under a full moon. A man brushes blood on the doorpost of a lit brick house with a bunch of hyssop while a child holds the basin. Down the street others do the same.',
    note: 'The Hebrew months followed the moon, so on the fourteenth evening (12:6) it is full.',
  },
  sea: {
    after: 'exodus-14-22', focus: 80,
    alt: 'Israel walks along the sea floor at night between two high walls of water, with flocks, bundles and a coffin on poles. A pillar of fire and cloud stands far behind them.',
    note: 'The pillar has moved behind them and lights the way (14:19–20). The coffin is Joseph’s, carried out of Egypt as he asked (13:19; Genesis 50:25–26).',
  },
  commandments: {
    after: 'exodus-20-21', focus: 82,
    alt: 'Moses climbs alone toward black cloud and fire on top of a smoking mountain, with lightning on both sides. The people stand far back behind a line of stones.',
    note: 'The line of stones stands for the bounds set around the mountain (19:12). Exodus does not say how they were marked.',
  },
  calf: {
    after: 'exodus-32-19', focus: 70,
    alt: 'Moses stands over the broken pieces of two stone tablets, with Joshua behind him. Below, people dance in a ring around a small golden calf and a smoking altar.',
    note: 'The calf is small because it was made from earrings (32:3). Exodus gives neither its size nor the hour.',
  },
  tabernacle: {
    after: 'exodus-40-38', focus: 62,
    alt: 'Night. A cloud with fire in it stands over a tent inside a long linen court. Moses waits outside the tent, and the lit tents of the camp spread all around.',
    note: 'Laid out by the measurements in chapters 26 and 27, and seen from the east, where the gate was. Exodus does not say whether the roof was flat or pitched.',
  },
}

for (const [id, s] of Object.entries(SCENES)) s.src = FILES[`../assets/scenes/${id}.webp`]
const BY_VERSE = new Map(Object.values(SCENES).map(s => [s.after, s]))

/** The scene that follows a verse, by its reader ref (`genesis-28-12`), or null. */
export const sceneAfter = ref => BY_VERSE.get(ref) ?? null

/** The scene for a flag event, or null. */
export const sceneOf = eventId => SCENES[eventId] ?? null
