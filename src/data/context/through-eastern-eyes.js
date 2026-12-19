// Through Eastern Eyes. Draws on two works that share one thesis — read the
// Gospels inside the culture that first heard them, not ours: E. Randolph
// Richards & Brandon J. O'Brien, "Misreading Scripture with Western Eyes"
// (the unexamined cultural assumptions Western readers import), and Kenneth E.
// Bailey, "Jesus Through Middle Eastern Eyes" (Middle Eastern village culture and
// Semitic literary structure). Synthesis in the app's voice; both books credited
// in Go Deeper, neither reproduced. Scripture is the World English Bible.

export default {
  slug: 'through-eastern-eyes',
  eyebrow: 'Context · How to Read a Gospel',
  title: ['Through ', 'Eastern Eyes'],
  verse: {
    text: 'While he was still far off, his father saw him, and was moved with compassion, and ran, and fell on his neck, and kissed him.',
    ref: 'Luke 15:20',
  },
  standfirst:
    'The Gospels were written for people who shared a world of honor, shame, patronage, and the village — a world so assumed it is never explained. Recover it, and scenes we thought we knew turn over.',
  tabLabels: { study: 'The Lenses', atlas: 'Worked Examples', deeper: 'Go Deeper' },
  sections: [
    {
      id: 'reading-over-their-shoulder',
      tab: 'study',
      heading: 'Reading Over Their Shoulder',
      sub: 'The assumptions we bring without noticing',
      blocks: [
        {
          type: 'p',
          text: 'Every reader carries a culture, and most of it runs below the surface — Richards & O’Brien call it the **iceberg**: the values so obvious to us that we never state them, and so never notice when we read them into a text that assumed something else. A modern Western reader hears the Gospels through individualism, a guilt-and-innocence sense of right and wrong, and the idea that faith is a private mental decision. A first-century Mediterranean hearer assumed almost the opposite.',
        },
        {
          type: 'p',
          text: 'This is not the same task as the word studies of _Reading Like a Rabbi_ or the history of _Second Temple Judaism_. It is quieter and harder to catch: not what the text says, but what everyone in the room already took for granted and so left unsaid.',
        },
        {
          type: 'callout',
          label: 'The move',
          text: 'Before asking "what does this mean to me," ask "what did this assume about honor, family, and obligation that I do not." The strangeness you find there is usually the point the first hearers felt and we miss.',
        },
      ],
    },
    {
      id: 'three-lenses',
      tab: 'study',
      heading: 'Three Lenses',
      sub: 'The social grammar the Gospels are written in',
      blocks: [
        {
          type: 'compare',
          items: [
            {
              label: 'Collective, not individual',
              text: 'Identity was carried by family, clan, and village, not the solitary self. A person’s choices raised or lowered the honor of the whole group. When a parable turns on a lost sheep or a wayward son, the community’s standing is at stake, not just one soul’s.',
            },
            {
              label: 'Honor & shame, not guilt & innocence',
              text: 'Daily life was governed by public reputation. The debates with the leaders follow a fixed pattern — **challenge and riposte**: an opponent tries in public to strip Jesus’ honor with a trap question; his answer turns it back, and the crowd, watching, awards the honor to him.',
            },
            {
              label: 'Patronage, not contract',
              text: 'Society ran on patron and client. A patron gave gifts and protection; the client owed loyalty and public gratitude. In that world **grace** (_charis_) is a costly gift that binds, and **faith** (_pistis_) is closer to loyal allegiance than to mental assent — which reshapes what "faith" and "grace" ask of a hearer.',
            },
          ],
        },
        {
          type: 'p',
          text: 'A fourth thread runs through all three: **hospitality**. To receive a guest was a sacred obligation, and to fail one shamed the whole village. That is why the friend who bangs on a neighbor’s door at midnight (Luke 11) is not being rude — the whole community is on the hook to feed an unexpected traveler, and everyone hearing the story knows it.',
        },
      ],
    },
    {
      id: 'how-the-text-is-shaped',
      tab: 'study',
      heading: 'How the Text Is Shaped',
      sub: 'Ring composition, and where the weight falls',
      blocks: [
        {
          type: 'p',
          text: 'Bailey also recovers a habit of Semitic storytelling: **chiasmus**, or ring composition. Instead of building in a straight line to a conclusion at the end, a passage folds back on itself — A · B · C · B′ · A′ — so the matching outer panels frame a turning point at the **center**. Miss the shape and you look for the point in the last sentence, where a Western argument would put it; find the shape and the emphasis is in the middle.',
        },
        {
          type: 'p',
          text: 'This is a cousin of the Hebraic reading in _Reading Like a Rabbi_ — the same conviction that the form is carrying meaning, not just delivering it. Held with the same caution, too: a reader eager to find rings can impose them where the text is simply telling a story.',
        },
        {
          type: 'xlinks',
          items: [
            { label: 'Context · Reading Like a Rabbi', href: '#/context/reading-like-a-rabbi' },
            { label: 'Context · Parable Structure', href: '#/context/parable-structure' },
          ],
        },
      ],
    },
    {
      id: 'the-running-father',
      tab: 'atlas',
      heading: 'The Running Father',
      sub: 'The prodigal son, read from inside the village',
      blocks: [
        {
          type: 'p',
          text: 'No parable rewards this reading like the one in Luke 15. Every beat lands differently once you hear it in the village.',
        },
        {
          type: 'example',
          heading: 'What the first hearers heard',
          text: [
            'The younger son asks for his share of the inheritance _while his father is alive_ — in that culture, as good as wishing him dead. It is a stunning shame, and a father within his rights to strike the boy down. This one grants it.',
            'The son wastes it among Gentiles and comes home to face not just his father but the **village**, which had its own way of cutting off a son who lost the family’s wealth to outsiders. He should be met at the edge of town with contempt.',
            'Instead the father, catching sight of him "while he was still far off," does the unthinkable for an elderly patriarch: he **runs**. To run, a robed nobleman has to gather up his garments and bare his legs — a public humiliation. He runs to reach the boy first, taking the village’s shame onto himself, and reconciles his son in the open before the community can shame him.',
          ],
          refs: 'Luke 15:11–32',
        },
        {
          type: 'p',
          text: 'Read through Western eyes it is a tender story about an individual’s repentance. Read through Eastern eyes it is about a father who bears public shame to buy back a son — grace made costly, communal, and visible. The theology was there all along; the culture is what lets you see it.',
        },
      ],
    },
    {
      id: 'the-guest-room',
      tab: 'atlas',
      heading: 'The Guest Room, Not the Inn',
      sub: 'What Luke 2:7 actually says',
      blocks: [
        {
          type: 'verse',
          text: 'She gave birth to her firstborn son. She wrapped him in bands of cloth and laid him in a feeding trough, because there was no room for them in the inn.',
          ref: 'Luke 2:7',
        },
        {
          type: 'p',
          text: 'The word rendered "inn" here is _katalyma_ — a **guest room** or lodging space, the same word Luke uses for the upper room where the Last Supper is prepared (22:11). When Luke means a commercial inn, as in the Good Samaritan, he uses a different word entirely (_pandocheion_, 10:34).',
        },
        {
          type: 'p',
          text: 'A Middle Eastern village house typically had a family room with mangers built in at the edge, where the animals were brought at night, and a separate guest room. So the picture is not a lonely stable after a cold refusal: the **guest room was full** — likely with relatives already in town for the census — so the family simply made space in the main room and laid the baby in one of its feeding troughs. Jesus is born surrounded by family, in an ordinary home, not exiled to a barn.',
        },
        {
          type: 'xlinks',
          items: [
            { label: 'Context · Second Temple Judaism', href: '#/context/second-temple-judaism' },
            { label: 'Context · Roman Occupation', href: '#/context/roman-occupation' },
          ],
        },
      ],
    },
    {
      id: 'sources',
      tab: 'deeper',
      heading: 'Sources',
      sub: 'Where this study comes from, and where to be careful',
      blocks: [
        {
          type: 'sources',
          items: [
            {
              tag: 'Richards & O’Brien',
              text: '**Misreading Scripture with Western Eyes** — the "iceberg" of unexamined assumptions, and the individualism / honor-shame / patronage lenses.',
            },
            {
              tag: 'Bailey',
              text: '**Jesus Through Middle Eastern Eyes** (and **Poet & Peasant / Through Peasant Eyes**) — Middle Eastern village culture, hospitality, ring composition, and the reading of the prodigal son and the nativity.',
            },
            {
              tag: 'Background',
              text: 'The cultural-anthropology work behind the honor-shame model (e.g. Bruce Malina, **The New Testament World**) — the frame these popular books draw on.',
            },
          ],
        },
        {
          type: 'honesty',
          text: [
            'Bailey’s method — reading first-century texts through modern Middle Eastern peasant culture and traditional Arabic and Syriac commentaries — is illuminating but genuinely contested: cultures change over two thousand years, and critics judge that he sometimes reads more into a detail than the evidence bears. The **kezazah**, the village ceremony for cutting off a wayward son, is a case in point — it is attested mainly in later rabbinic sources, so whether it stood behind Jesus’ own telling is uncertain. Take the vivid reconstructions as illuminating, not proven.',
            'Honor-shame and patronage are real and clarifying, but they are a lens, not a master key. Richards & O’Brien warn against it themselves: swapping Western blinders for a different single grid still leaves you reading with blinders. The _katalyma_-as-guest-room reading, by contrast, is widely accepted — though the traditional stable is not therefore a sin to picture.',
          ],
        },
      ],
    },
  ],
}
