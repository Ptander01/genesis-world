/**
 * Where to go deeper on a chapter: outside commentary, word study and
 * application, by book ("genesis" | "psalm") and chapter.
 *
 * Free, no sign-in, and every link lands on the chapter itself rather than on a
 * site's front page. Run `node scripts/check-study-links.mjs` after editing:
 * it fetches each one and checks the page is about the right chapter.
 *
 * Genesis and the Psalms are Hebrew, so the word study is Hebrew. The Greek
 * here is the Septuagint, the translation the New Testament writers quote.
 */

// Blue Letter Bible numbers chapters through the whole Bible: Genesis 1 is 1,
// Psalm 1 is 479.
const BLB = { genesis: { slug: 'gen', offset: 0 }, psalm: { slug: 'psa', offset: 478 } }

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
  psalm: [
    [[1], `${PS1}personal-integrity-in-work-psalm-1/`, 'Personal integrity'],
    [[2], `${PS1}obedience-to-god-psalm-2/`, 'Obedience to God'],
    [[4, 6, 7], `${PS1}foes-and-opponents-psalms-4-6-7-17/`, 'When people oppose you'],
    [[8], `${PS1}authority-psalm-8/`, 'Using authority well'],
    [[15], `${PS1}business-ethics-psalms-15-24-34/`, 'Doing business honestly'],
  ],
}

function applyLink(book, c) {
  const hit = APPLY[book].find(([chapters]) => chapters.includes(c))
  return hit && { site: 'Theology of Work', what: hit[2], url: TOW + hit[1] }
}

/** Grouped links for one chapter: [{ title, links: [{ site, what, url }] }]. */
export function studyLinks(book, c) {
  const psalm = book === 'psalm'
  const blb = BLB[book].slug
  const pad3 = String(c).padStart(3, '0')
  const groups = [
    {
      title: 'Context & explanation',
      links: [
        { site: 'Enduring Word', what: 'David Guzik, verse by verse in plain language', url: `https://enduringword.com/bible-commentary/${book}-${c}/` },
        !psalm && { site: 'BibleRef', what: 'What the chapter means, in brief', url: `https://www.bibleref.com/Genesis/${c}/Genesis-chapter-${c}.html` },
        psalm && { site: 'Treasury of David', what: 'Charles Spurgeon’s classic on the Psalms', url: `https://archive.spurgeon.org/treasury/ps${pad3}.php` },
        { site: 'Matthew Henry', what: 'The classic 1700s commentary, complete', url: `https://www.blueletterbible.org/Comm/mhc/${psalm ? 'Psa/Psa' : 'Gen/Gen'}_${pad3}.cfm` },
      ],
    },
    {
      title: 'Hebrew & Greek',
      links: [
        { site: 'Blue Letter Bible', what: 'Hebrew word by word, with Strong’s lexicon', url: verseStudyUrl(book, c, 1) },
        { site: 'STEP Bible', what: 'English over Hebrew; tap a word for its meaning', url: `https://www.stepbible.org/?q=version=ESV|version=OHB|reference=${psalm ? 'Psa' : 'Gen'}.${c}&options=HVGUN` },
        { site: 'Septuagint', what: 'The Greek Old Testament', url: `https://www.blueletterbible.org/lxx/${blb}/${c}/1/` },
      ],
    },
    {
      title: 'Living it today',
      links: [
        applyLink(book, c),
        { site: 'BibleProject', what: 'Short video: the big picture and why it matters', url: `https://bibleproject.com/videos/${psalm ? 'psalms' : c <= 11 ? 'genesis-1-11' : 'genesis-12-50'}/` },
      ],
    },
  ]
  return groups.map(g => ({ ...g, links: g.links.filter(Boolean) }))
}
