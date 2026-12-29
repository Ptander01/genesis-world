/**
 * Where to go deeper on a chapter: outside commentary, word study and
 * application, by book ("genesis" | "exodus" | "psalm") and chapter.
 *
 * The voices are Patrick's pick: BEMA, BibleProject and Fee & Stuart, the same
 * sources as the Context page in Jesus's World, rather than the older Protestant
 * commentaries. All free but the one book, no sign-in, and matched to the chapter. Run `node scripts/check-study-links.mjs` after editing:
 * it fetches each one and checks the page is about the right chapter.
 *
 * Genesis, Exodus and the Psalms are Hebrew, so the word study is Hebrew. The Greek
 * here is the Septuagint, the translation the New Testament writers quote.
 */

import { topicBySlug } from '../data/context/index.js'

// Blue Letter Bible numbers chapters through the whole Bible: Genesis 1 is 1,
// Exodus 1 is 51, Psalm 1 is 479.
const BLB = { genesis: { slug: 'gen', offset: 0 }, exodus: { slug: 'exo', offset: 50 }, psalm: { slug: 'psa', offset: 478 } }

/** One verse's Hebrew, word by word, with Strong's numbers and lexicon entries. */
export function verseStudyUrl(book, c, v) {
  const { slug, offset } = BLB[book]
  return `https://www.blueletterbible.org/kjv/${slug}/${c}/${v}/t_conc_${offset + c}${String(v).padStart(3, '0')}`
}

const TOW = 'https://www.theologyofwork.org/old-testament/'
const G1 = 'genesis-1-11-and-work/'
const G12 = 'genesis-12-50-and-work/'
const ABE = `${G12}abraham-genesis-121-2511/`
const JAC = `${G12}jacob-genesis-2519-4933/`
const JOS = `${G12}joseph-genesis-372-5026/`
const PS1 = 'psalms-and-work/book-1-psalms-141/'
const EGY = 'exodus-and-work/israel-in-egypt-exodus-111316/'
const WAY = 'exodus-and-work/israel-at-the-red-sea-and-on-the-way-to-sinai-exodus-1317-1827/'
const SIN = 'exodus-and-work/israel-at-mount-sinai-exodus-191-4038/'
const RULES = `${SIN}instructions-about-work-exodus-201-17-and-211-239/`

// Theology of Work divides by passage, not chapter, so the match is made by
// hand: [chapters, page, what the page is about]. A chapter with no page of its
// own gets the one on the whole life it belongs to.
const APPLY = {
  genesis: [
    [[1], `${G1}god-creates-the-world-genesis-11-23/`, 'God creates the world'],
    [[2], `${G1}god-creates-and-equips-people-to-work-genesis-126-225/`, 'Made in God’s image, given work to do'],
    [[3], `${G1}people-fall-into-sin-in-work-genesis-31-24/`, 'How the Fall reaches into daily work'],
    [[4], `${G1}people-work-in-a-fallen-creation-genesis-4-8/the-first-murder-genesis-41-25/`, 'Cain, Abel and anger'],
    [[5], `${G1}people-work-in-a-fallen-creation-genesis-4-8/`, 'Living in a fallen creation'],
    [[6, 7, 8], `${G1}people-work-in-a-fallen-creation-genesis-4-8/god-says-enough-and-creates-a-new-world-genesis-69-819/`, 'Noah and a new world'],
    [[9], `${G1}god-works-to-keep-his-promise-genesis-9-11/gods-covenant-with-noah-genesis-91-19/`, 'God’s covenant with Noah'],
    [[10, 11], `${G1}god-works-to-keep-his-promise-genesis-9-11/noahs-descendants-and-the-tower-of-babel-genesis-101-1132/`, 'Babel and ambition'],
    [[12], `${ABE}abrahams-faithfulness-contrasted-with-the-faithlessness-of-babel-genesis-12/`, 'Abraham’s faith against Babel’s'],
    [[13], `${ABE}abraham-and-lot-parted-genesis-133-18/`, 'Abraham and Lot settle a conflict'],
    [[16], `${ABE}the-god-who-sees-genesis-161-15/`, 'The God who sees Hagar'],
    [[18], `${ABE}abraham-and-sarahs-hospitality-genesis-181-15/`, 'Abraham and Sarah’s hospitality'],
    [[20, 21], `${ABE}abrahams-dispute-with-abimelech-genesis-201-16-2122-34/`, 'Honesty and the dispute with Abimelech'],
    [[23], `${ABE}a-burial-plot-for-sarah-genesis-231-20/`, 'Fair dealing over Sarah’s burial plot'],
    [[14, 15, 17, 19, 22], ABE, 'Abraham’s life as a whole'],
    [[24, 26], `${G12}isaac-genesis-211-3529/`, 'Isaac’s life as a whole'],
    [[25, 27], `${JAC}jacob-unethical-procurement-of-esaus-birthright-and-blessing-genesis-2519-3/`, 'Getting the right thing the wrong way'],
    [[30, 31], `${JAC}jacob-gains-his-fortune-genesis-30-31/`, 'Jacob, Laban and an unfair boss'],
    [[32, 33], `${JAC}jacobs-transformation-and-reconciliation-with-esau-genesis-3233/`, 'Jacob changed and reconciled'],
    [[28, 29, 34, 35, 36], JAC, 'Jacob’s life as a whole'],
    [[37], `${JOS}joseph-rejected-and-sold-into-slavery-by-his-brothers-genesis-372-36/`, 'Joseph rejected by his brothers'],
    [[39], `${JOS}the-schemes-of-potiphars-wife-and-josephs-imprisonment-genesis-391-20/`, 'Integrity that costs something'],
    [[40], `${JOS}josephs-interpretation-of-dreams-in-prison-genesis-3920-4023/`, 'Faithful when forgotten'],
    [[41], `${JOS}josephs-promotion-by-pharaoh-genesis-411-45/`, 'Joseph raised to serve'],
    [[42, 43], `${JOS}josephs-dealings-with-his-brothers-genesis-42-43/`, 'Joseph meets his brothers again'],
    [[44, 45], `${JOS}judahs-transformation-to-a-man-of-god-genesis-441-4515/`, 'Judah’s change of heart'],
    [[46], `${JOS}jacobs-familys-move-to-egypt-genesis-4516-4712/`, 'The family moves to Egypt'],
    [[47], `${JOS}josephs-successful-management-of-the-food-crisis-genesis-4146-57-4713-26/`, 'Leading through a crisis'],
    [[50], `${JOS}god-meant-all-for-good-genesis-5015-21/`, '“God meant it for good”'],
    [[38, 48, 49], JOS, 'Joseph and his brothers as a whole'],
  ],
  exodus: [
    [[1], `${EGY}the-work-of-midwifery-and-mothering-exodus-115-210/`, 'The midwives, and work that saves lives'],
    [[2, 3, 4], `${EGY}gods-call-to-moses-exodus-211-322/`, 'God’s call to Moses'],
    [[5, 6], `${EGY}gods-work-of-redemption-for-israel-exodus-51-628/`, 'What God does to redeem a people'],
    [[7, 8, 9, 10, 11, 12], `${EGY}moses-and-aaron-announce-gods-judgment-to-pharaoh-exodus-71-1251/`, 'Speaking hard truth to power'],
    [[18], `${WAY}the-work-of-justice-among-the-people-of-israel-exodus-181-27/`, 'Jethro teaches Moses to share the load'],
    [[13, 14, 15, 16, 17], WAY, 'The sea, the manna and learning to trust'],
    [[20], `${RULES}the-ten-commandments-exodus-201-17/`, 'The Ten Commandments at work'],
    [[21, 22, 23], `${RULES}case-laws-in-the-book-of-the-covenant-exodus-211-2333/`, 'Laws for fairness between neighbors'],
    [[19, 24], `${SIN}the-meaning-of-law-in-exodus-exodus-191-2418/`, 'What “law” means in Exodus'],
    [[25, 26, 27, 28, 29, 30, 31, 35, 36, 37, 38, 39, 40], `${SIN}the-tabernacle-exodus-251-4038/`, 'The tabernacle, and skill as a gift of the Spirit'],
    [[32, 33, 34], SIN, 'Israel at Sinai as a whole'],
  ],
  psalm: [
    [[1], `${PS1}personal-integrity-in-work-psalm-1/`, 'Personal integrity'],
    [[2], `${PS1}obedience-to-god-psalm-2/`, 'Obedience to God'],
    [[4, 6, 7, 17], `${PS1}foes-and-opponents-psalms-4-6-7-17/`, 'When people oppose you'],
    [[8], `${PS1}authority-psalm-8/`, 'Using authority well'],
    [[15, 24], `${PS1}business-ethics-psalms-15-24-34/`, 'Doing business honestly'],
    [[20], `${PS1}trusting-god-in-the-face-of-institutional-pressure-psalm-20/`, 'Trusting God under pressure'],
    [[23], `${PS1}gods-presence-in-our-struggles-at-work-psalm-23/`, 'God’s presence in hard places'],
    [[25], `${PS1}gods-guidance-in-our-work-psalm-25/`, 'Asking God for guidance'],
  ],
}

// BEMA walks Genesis and Exodus in its first season (episodes 1-23) and returns to the
// Psalms years later. Chapters were matched from the episodes' transcripts.
// [chapters, episode, its title, what it covers]
const BEMA = {
  genesis: [
    [[1], 1, 'Trust the Story', 'the creation poem'],
    [[2, 3], 2, 'Knowing When to Say “Enough”', 'Adam, Eve and the garden'],
    [[4, 5], 3, 'Master the Beast', 'Cain and Abel'],
    [[6, 7, 8], 4, 'His Bow in the Clouds', 'Noah and the flood'],
    [[9], 5, 'A Misplaced Curse', 'Noah after the flood'],
    [[10, 11], 6, 'A Tale of a Tower', 'the tower of Babel'],
    [[12, 13, 14], 9, 'Letting Go', 'Abram in Canaan and Egypt'],
    [[15, 16, 17], 10, 'Walking the Blood Path', 'the covenant with Abram'],
    [[18, 19, 20, 21, 22], 11, 'Here I Am', 'God finds a partner in Abraham'],
    [[23, 24, 25, 26], 12, 'A Mission Realized', 'the life of Isaac'],
    [[27, 28, 29, 30, 31], 13, 'Grappling with God, Part 1', 'the life of Jacob'],
    [[32, 33, 34, 35, 36], 14, 'Grappling with God, Part 2', 'the life of Jacob'],
    [[37, 38, 39, 40], 15, 'Into the Pit', 'the life of Joseph, part 1'],
    [[41, 42, 43, 44, 45, 46, 47, 48, 49, 50], 16, 'Out of the Pit', 'the life of Joseph, part 2'],
  ],
  exodus: [
    [[1, 2, 3, 4, 5, 6], 17, 'A God Who Hears the Cry', 'Israel in slavery and the call of Moses'],
    [[7, 8, 9, 10, 11, 12, 13], 19, 'A Strengthened Heart', 'the plagues and the Passover'],
    [[14, 15, 16], 20, 'With All Your Heart', 'crossing the sea, and the first test'],
    [[17, 18], 21, 'With All Your Soul & “Very”', 'the tests on the way to Sinai'],
    [[19, 20, 21, 22, 23], 22, 'Under the Chuppah', 'Sinai as a wedding, and the Ten Commandments'],
    [null, 23, 'Falling on Joyful Faces', 'the tabernacle'],
  ],
  psalm: [
    [[8], 382, 'Small, Not Insignificant', 'on Psalm 8'],
    [[13], 380, 'The Hidden Face', 'on Psalm 13'],
    [[23], 381, 'A Sheep in the Mirror', 'on Psalm 23'],
    [null, 379, 'Every Season of Life', 'how the Psalms teach us to pray'],
  ],
}

// The closest BibleProject piece to each chapter; the rest get the overview.
const BP = {
  genesis: [
    [[1], 'videos/genesis-1', 'Video: Genesis 1, visually explained'],
    [[2], 'videos/priests-of-eden', 'Video: Eden as a temple garden'],
    [[3, 4, 5, 6, 7, 8], 'podcasts/gods-spirit-flood-narrative', 'Podcast: from Eden to the flood'],
    [[9, 10, 11], 'videos/genesis-1-11', 'Video: how Genesis 1–11 fits together'],
    [[12, 13, 18], 'podcasts/under-trees-yahweh', 'Podcast: where Abraham meets God'],
    [[14], 'videos/abraham-and-melchizedek', 'Video: Abraham and Melchizedek'],
    [[16], 'articles/what-hagar-and-ishmaels-story-reveals-about-gods-purposes', 'Article: Hagar and Ishmael'],
    [[17, 20, 21, 22], 'podcasts/trees-testing-and-blessing', 'Podcast: Abraham tested and blessed'],
    [[25, 27], 'podcasts/why-cant-jacob-and-esau-both-be-blessed', 'Podcast: why only one brother is blessed'],
    [[28, 29, 30, 31, 32, 33], 'podcasts/wrestling-god-blessing', 'Podcast: Jacob wrestles for a blessing'],
    [[37, 39], 'podcasts/joseph-exile', 'Podcast: Joseph the exile'],
    [[40, 41, 42, 43, 44, 45], 'podcasts/joseph-suffering-servant', 'Podcast: Joseph the suffering servant'],
    [null, 'videos/genesis-12-50', 'Video: how Genesis 12–50 fits together'],
  ],
  exodus: [
    [[2], 'podcasts/moses-intercessor-mount-sinai', 'Podcast: Moses, from the river to the mountain'],
    [[3], 'videos/yhwh-lord', 'Video: the name God gives Moses'],
    [[4], 'podcasts/did-god-try-kill-moses', 'Podcast: the strange night at 4:24, and other questions'],
    [[5, 6, 7], 'articles/pharaohs-heart-grew-harder', 'Article: who hardened Pharaoh’s heart?'],
    [[8, 9, 10], 'podcasts/why-are-there-10-plagues', 'Podcast: why there are ten plagues'],
    [[11, 12], 'podcasts/plague-firstborn', 'Podcast: the plague of the firstborn'],
    [[13, 14], 'podcasts/day-lord-part-2-pharaoh-vs-warrior-god', 'Podcast: Pharaoh against the warrior God'],
    [[15, 16, 17, 18], 'podcasts/israel-tests-yahweh', 'Podcast: Israel tested in the wilderness'],
    [[19], 'podcasts/testing-mount-sinai', 'Podcast: the test at Mount Sinai'],
    [[20], 'guides/the-10-commandments', 'Guide: the Ten Commandments'],
    [[21, 22, 23], 'videos/law', 'Video: what the laws are for'],
    [[24, 25], 'podcasts/whats-so-special-about-tabernacle', 'Podcast: what is special about the tabernacle'],
    [[26, 27, 30], 'podcasts/why-does-tabernacle-furniture-even-matter', 'Podcast: why the furniture matters'],
    [[28, 29, 39], 'articles/priestly-clothing-in-the-royal-priesthood', 'Article: why the priests shine'],
    [[31], 'podcasts/cathedral-time', 'Podcast: the Sabbath and the tabernacle'],
    [[32, 33, 40], 'podcasts/why-moses-couldnt-enter-tabernacle', 'Podcast: the calf, and why Moses could not go in'],
    [[34], 'videos/character-of-god-exodus', 'Video: Exodus 34:6–7, line by line'],
    [[1], 'videos/exodus-1-18', 'Video: how Exodus 1–18 fits together'],
    [null, 'videos/exodus-19-40', 'Video: how Exodus 19–40 fits together'],
  ],
  psalm: [
    [[1], 'videos/psalm-1', 'Video: Psalm 1, visually explained'],
    [[2], 'podcasts/anointed-king-psalms', 'Podcast: the anointed king in the Psalms'],
    [[8], 'videos/psalm-8', 'Video: Psalm 8, visually explained'],
    [[23], 'articles/what-does-psalm-23-lord-my-shepherd-mean', 'Article: what Psalm 23 means'],
    [null, 'guides/book-of-psalms', 'Guide: how the Psalms are designed'],
  ],
}

// Rabbi Sacks wrote on the weekly Torah portions, so a chapter gets the portion
// it (mostly) falls in: [last chapter, portion page, portion name].
const SACKS = {
  genesis: [
    [5, 'bereishit', 'Bereishit'], [11, 'noach', 'Noach'], [17, 'lech-lecha', 'Lech Lecha'],
    [22, 'vayera', 'Vayera'], [24, 'chayei-sarah', 'Chayei Sarah'], [27, 'toldot', 'Toldot'],
    [31, 'vayetse', 'Vayetse'], [36, 'vayishlach', 'Vayishlach'], [40, 'vayeshev', 'Vayeshev'],
    [43, 'mikketz', 'Mikketz'], [47, 'vayigash', 'Vayigash'], [50, 'vayechi', 'Vayechi'],
  ],
  exodus: [
    [5, 'shemot', 'Shemot'], [9, 'vaera', 'Vaera'], [12, 'bo', 'Bo'], [17, 'beshallach', 'Beshallach'],
    [20, 'yitro', 'Yitro'], [24, 'mishpatim', 'Mishpatim'], [26, 'terumah', 'Terumah'],
    [29, 'tetzaveh', 'Tetzaveh'], [34, 'ki-tissa', 'Ki Tissa'], [37, 'vayakhel', 'Vayakhel'], [40, 'pekudei', 'Pekudei'],
  ],
}

// The app's own Context studies, only where a study really discusses the chapter:
// [chapter, study, what it says about this chapter]. A chapter can have two, or none.
const STUDIES = {
  genesis: [
    [1, 'creation-and-flood', 'Genesis 1 beside Babylon’s creation story'],
    [2, 'shape-of-genesis', 'The heading at 2:4, first of ten'],
    [3, 'patterns-that-repeat', 'Where the road east begins'],
    [4, 'patterns-that-repeat', 'The first pair of brothers'],
    [5, 'shape-of-genesis', 'How to read a family list'],
    [6, 'creation-and-flood', 'Why the flood comes, here and in Atrahasis'],
    [7, 'creation-and-flood', 'Noah’s flood beside Gilgamesh'],
    [8, 'creation-and-flood', 'The birds and the sacrifice, here and in Gilgamesh'],
    [9, 'creation-and-flood', 'After the water: the bow in the cloud'],
    [10, 'shape-of-genesis', 'What the list of nations is for'],
    [11, 'shape-of-genesis', 'The family list that stops at Sarai'],
    [12, 'reading-the-stories-well', 'Abram in Egypt, worked through'],
    [13, 'patterns-that-repeat', 'Lot takes the road east'],
    [15, 'between-the-pieces', 'What Abram saw, and who walked'],
    [16, 'patterns-that-repeat', 'Hagar, and blessing that spills over'],
    [17, 'between-the-pieces', 'Does Abram have a part?'],
    [18, 'honor-and-hospitality', 'Why Abraham ran'],
    [19, 'honor-and-hospitality', 'The same guests in Sodom'],
    [20, 'reading-the-stories-well', 'The sister story again: how bad was the lie?'],
    [21, 'patterns-that-repeat', 'Ishmael is not forgotten'],
    [22, 'between-the-pieces', 'God swears again, after Moriah'],
    [23, 'honor-and-hospitality', 'Why Abraham insists on paying'],
    [24, 'honor-and-hospitality', 'Meeting at the well'],
    [25, 'honor-and-hospitality', 'What a birthright was'],
    [25, 'shape-of-genesis', 'Ishmael’s heading, then Isaac’s'],
    [26, 'reading-the-stories-well', 'The sister story, a third time'],
    [27, 'honor-and-hospitality', 'What a blessing was, and why Esau wept'],
    [27, 'patterns-that-repeat', 'The garment and the goat'],
    [29, 'honor-and-hospitality', 'Jacob at the well'],
    [33, 'honor-and-hospitality', 'Esau, the one who ran'],
    [34, 'honor-and-hospitality', 'Honor and shame after Shechem'],
    [36, 'shape-of-genesis', 'Why Esau’s family gets its own section'],
    [37, 'patterns-that-repeat', 'The garment and the goat, again'],
    [38, 'reading-the-stories-well', 'Judah and Tamar, worked through'],
    [39, 'patterns-that-repeat', 'Potiphar’s house, blessed because of Joseph'],
    [41, 'patterns-that-repeat', 'Bread for all countries'],
    [42, 'patterns-that-repeat', 'Who recognizes whom'],
    [44, 'reading-the-stories-well', 'Judah offers himself'],
    [45, 'patterns-that-repeat', 'How four stories of brothers end'],
    [48, 'patterns-that-repeat', 'Jacob crosses his hands'],
    [50, 'reading-the-stories-well', '“God meant it for good”'],
  ],
  exodus: [
    [4, 'night-of-the-passover', '“Israel is my son, my firstborn”'],
    [11, 'night-of-the-passover', 'Why the firstborn'],
    [12, 'night-of-the-passover', 'What “Passover” means, and the blood on the door'],
    [13, 'night-of-the-passover', 'The story told to a child'],
    [19, 'ten-words', 'Treaty or wedding? What happens at Sinai'],
    [20, 'ten-words', 'Rescue first, then ten words'],
    [24, 'ten-words', 'The covenant sealed, and a meal'],
    [25, 'a-tent-in-the-middle', '“That I may dwell among them”'],
    [26, 'a-tent-in-the-middle', 'Cherubim, and the way back to Eden'],
    [27, 'a-tent-in-the-middle', 'A gate on the east side, and Pharaoh’s camp'],
    [29, 'a-tent-in-the-middle', 'What the rescue was for'],
    [31, 'a-tent-in-the-middle', 'The seventh speech, and the Sabbath'],
    [32, 'ten-words', 'The tablets broken'],
    [32, 'a-tent-in-the-middle', 'The calf between the plans and the building'],
    [33, 'a-tent-in-the-middle', 'Will God still come?'],
    [34, 'ten-words', 'The same words, written again'],
    [35, 'a-tent-in-the-middle', 'Why it is all told twice'],
    [36, 'a-tent-in-the-middle', 'More gold than they could use'],
    [39, 'a-tent-in-the-middle', 'Echoes of Genesis 1'],
    [40, 'a-tent-in-the-middle', 'Why Moses could not go in'],
  ],
}

/** This app's own studies of a chapter: [{ slug, name, what, href }]. */
export function appStudies(book, c) {
  return (STUDIES[book] ?? []).filter(([ch]) => ch === c).map(([, slug, what]) => (
    { slug, name: topicBySlug(slug)?.name, what, href: `#/context/${slug}` }
  ))
}

// First row naming the chapter; a row with null chapters is the fallback
const rowFor = (rows, c) => rows.find(([chapters]) => !chapters || chapters.includes(c))

/** Grouped links for one chapter: [{ title, links: [{ site, what, url }] }]. */
export function studyLinks(book, c) {
  const psalm = book === 'psalm'
  const blb = BLB[book].slug

  const [, ep, epTitle, epAbout] = rowFor(BEMA[book], c)
  const bema = { site: 'BEMA podcast', what: `${epTitle}: ${epAbout}`, url: `https://www.bemadiscipleship.com/${ep}` }
  const [, bpPath, bpWhat] = rowFor(BP[book], c)
  const portion = SACKS[book]?.find(([last]) => c <= last)
  const apply = rowFor(APPLY[book], c)

  const groups = [
    {
      title: 'Context & explanation',
      links: [
        !psalm && bema,
        { site: 'BibleProject', what: bpWhat, url: `https://bibleproject.com/${bpPath}/` },
        // Not on Genesis 1-11: his page on chapter 6 offers ark sightings as
        // historical evidence, which this atlas can't vouch for.
        (book !== 'genesis' || c >= 12) && { site: 'Enduring Word', what: 'David Guzik, verse by verse in plain language', url: `https://enduringword.com/bible-commentary/${book}-${c}/` },
        { site: 'Fee & Stuart', what: `Book: How to Read the Bible for All Its Worth, ch. ${psalm ? '11 on the Psalms' : '5 on Old Testament stories'}`, url: 'https://zondervanacademic.com/products/how-to-read-the-bible-for-all-its-worth-4th' },
      ],
    },
    {
      title: 'Hebrew & Greek',
      links: [
        { site: 'Blue Letter Bible', what: 'Hebrew word by word, with Strong’s lexicon', url: verseStudyUrl(book, c, 1) },
        { site: 'STEP Bible', what: 'English over Hebrew; tap a word for its meaning', url: `https://www.stepbible.org/?q=version=ESV|version=OHB|reference=${{ genesis: 'Gen', exodus: 'Exo', psalm: 'Psa' }[book]}.${c}&options=HVGUN` },
        { site: 'Septuagint', what: 'The Greek Old Testament', url: `https://www.blueletterbible.org/lxx/${blb}/${c}/1/` },
      ],
    },
    {
      title: 'Living it today',
      links: [
        psalm && bema,
        portion && { site: 'Rabbi Sacks', what: `Jewish essays on this portion, ${portion[2]}`, url: `https://rabbisacks.org/covenant-conversation/${portion[1]}/` },
        apply && { site: 'Theology of Work', what: apply[2], url: TOW + apply[1] },
      ],
    },
  ]
  return groups.map(g => ({ ...g, links: g.links.filter(Boolean) }))
}
