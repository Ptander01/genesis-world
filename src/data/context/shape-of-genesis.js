// The Shape of Genesis. The toledot headings ("these are the generations of…")
// as the book's own table of contents, and why the atlas has four periods.
// The heading list, the count and the side-branch-first order are read straight
// off the text; BEMA 7 and 8 supply the "preface" reading and the genealogy
// example. Scripture is the World English Bible.

export default {
  slug: 'shape-of-genesis',
  eyebrow: 'Context · How to Read Genesis',
  title: ['The Shape of ', 'Genesis'],
  verse: {
    text: 'This is the history of the generations of the heavens and of the earth when they were created, in the day that Yahweh God made the earth and the heavens.',
    ref: 'Genesis 2:4',
  },
  tabLabels: { study: 'The Structure', atlas: 'In the Atlas' },
  sections: [
    {
      id: 'its-own-headings',
      tab: 'study',
      heading: 'A Book with Its Own Headings',
      sub: 'One repeated line does the work of chapter titles',
      blocks: [
        {
          type: 'p',
          text: 'The chapter numbers in Genesis were added many centuries after it was written. The book has an older set of dividers, and they are part of the text. Again and again a new section opens with the same line: “This is the history of the generations of…”',
        },
        {
          type: 'p',
          text: 'The Hebrew word is **toledot**, from a verb for giving birth. It means what someone or something brought forth: descendants, and the story of what became of them. The English title says much the same thing. _Genesis_ is Greek for birth or origin.',
        },
        {
          type: 'p',
          text: 'Laid end to end, the headings make a table of contents:',
        },
        {
          type: 'list',
          items: [
            '**The heavens and the earth** (2:4): the garden, the fall, Cain and Abel',
            '**Adam** (5:1): ten generations, down to Noah',
            '**Noah** (6:9): the flood',
            '**Noah’s sons** (10:1): the nations, and Babel',
            '**Shem** (11:10): ten generations, down to Abram',
            '**Terah** (11:27): the story of Abraham',
            '**Ishmael** (25:12): a short list',
            '**Isaac** (25:19): the story of Jacob and Esau',
            '**Esau** (36:1, repeated at 36:9): another list',
            '**Jacob** (37:2): the story of Joseph and his brothers',
          ],
        },
        {
          type: 'p',
          text: 'That is ten headings, five on each side of the line between the whole world and one family. The story of creation in 1:1–2:3 stands in front of them all, with no heading of its own.',
        },
      ],
    },
    {
      id: 'named-for-the-father',
      tab: 'study',
      heading: 'Named for the Father, About the Children',
      sub: 'Why there is no “generations of Abraham”',
      blocks: [
        {
          type: 'p',
          text: 'Look for Abraham in that list and he is missing. His whole story comes under his father’s name, Terah. Jacob’s comes under Isaac’s name, and Joseph’s under Jacob’s. A heading names a parent, and the section tells what came of him.',
        },
        {
          type: 'callout',
          label: 'What the headings ask',
          text: 'Each one asks the same question: what will come of this person? In a book where one wife after another cannot have children, and brothers keep trying to get rid of each other, that is the suspense. Will there be a next generation at all?',
        },
        {
          type: 'p',
          text: 'The order matters too. When a family divides, Genesis usually follows the side branch first, briefly, and then returns to the main line at length. Cain’s descendants come before Seth’s, Ishmael’s before Isaac’s, Esau’s before Jacob’s. The other brothers are not erased. They get their names, their children and their lands written down, and then the story narrows.',
        },
      ],
    },
    {
      id: 'reading-the-lists',
      tab: 'study',
      heading: 'How to Read the Lists',
      sub: 'The dull parts are carrying the plot',
      blocks: [
        {
          type: 'p',
          text: 'Most of us skim a genealogy. Its first hearers would have listened for the place where the pattern breaks. In chapter 5 the pattern is a drumbeat: he lived, he had children, he died. Then it reaches Enoch, who “walked with God” (5:24), and the line “then he died” never comes.',
        },
        {
          type: 'example',
          heading: 'The sentence that stops the line',
          text: [
            'Genesis 11 runs from Shem to Terah in a steady rhythm of fathers and sons. Then, with Abram barely introduced, comes this: “Sarai was barren. She had no child” (11:30).',
            'In a list whose whole business is births, that is a brick wall. BEMA’s eighth episode, _Buried in a Genealogy_, makes the case for slowing down right here. We usually say Abraham’s story starts with his call in chapter 12. It has already started, inside a family tree, with a line that has come to an end.',
            'So when God says “I will make of you a great nation” in 12:2, the reader already knows why that is impossible.',
          ],
          refs: 'Genesis 11:10–30 · 12:1–3',
        },
      ],
    },
    {
      id: 'the-preface',
      tab: 'study',
      heading: 'The Preface',
      sub: 'What chapters 1–11 are doing there',
      blocks: [
        {
          type: 'p',
          text: 'The first eleven chapters cover the whole world. The next thirty-nine cover four generations of one household. BEMA calls chapters 1–11 the **preface**: they set out the problem that Abraham’s family is called to help mend. Violence spreads, trust breaks, and at Babel people try to make a name for themselves (11:4). In the next chapter God tells one man, “I will … make your name great” (12:2), and says why: “All the families of the earth will be blessed through you” (12:3).',
        },
        {
          type: 'p',
          text: 'That is the hinge of the book. The family list in chapter 10 is there so that “all the families of the earth” will mean something when we reach it.',
        },
      ],
    },
    {
      id: 'four-periods',
      tab: 'atlas',
      heading: 'Where the Four Periods Come From',
      sub: 'The atlas divides the book where the book does',
      blocks: [
        {
          type: 'p',
          text: 'The periods in the atlas are drawn from these headings:',
        },
        {
          type: 'compare',
          items: [
            {
              label: 'Primeval · 1:1–11:26',
              text: 'Creation and the first five headings. The atlas gives it no dates and draws no route for it.',
            },
            {
              label: 'Abraham · 11:27–25:18',
              text: 'The generations of Terah, closing with Ishmael’s list.',
            },
            {
              label: 'Isaac & Jacob · 25:19–37:1',
              text: 'The generations of Isaac, closing with Esau’s list.',
            },
            {
              label: 'Joseph · 37:2–50:26',
              text: 'The generations of Jacob, to the end of the book.',
            },
          ],
        },
        {
          type: 'p',
          text: 'On the timeline the last three overlap. That is not a mistake. By Genesis’s own numbers Abraham lives until his grandsons are fifteen, yet his death is told before their birth. The book finishes one generation’s section before it opens the next, even when the years run side by side.',
        },
        {
          type: 'xlinks',
          items: [
            { label: 'Open the Atlas', href: '#/' },
            { label: 'Day 1 · Genesis 1–3', href: '#/read/1' },
            { label: 'Day 3 · Genesis 8–11', href: '#/read/3' },
            { label: 'Day 8 · Genesis 25–28', href: '#/read/8' },
          ],
        },
        {
          type: 'callout',
          label: 'Try this as you read',
          text: 'Mark each “generations of” when you come to it. You will meet them on days 1, 2, 3, 8 and 11. Each time, ask whose name is on the heading, and whose story it turns out to be.',
        },
      ],
    },
    {
      id: 'beyond-genesis',
      tab: 'atlas',
      heading: 'The Heading That Kept Going',
      sub: 'From Genesis to the first line of the New Testament',
      blocks: [
        {
          type: 'p',
          text: 'The same formula appears twice more in the Old Testament’s story. Numbers 3:1 uses it for Aaron and Moses. Ruth 4:18 uses it for Perez, the son born to Judah and Tamar in Genesis 38, and follows his line to David.',
        },
        {
          type: 'verse',
          text: 'The book of the genealogy of Jesus Christ, the son of David, the son of Abraham.',
          ref: 'Matthew 1:1',
        },
        {
          type: 'p',
          text: 'Matthew opens his Gospel with a phrase that sounds like Genesis 5:1, “the book of the generations of Adam.” In Greek the words match, _biblos geneseos_, the phrase the old Greek translation uses at 5:1. A reader who knew the first book would hear one more heading, and the old question with it: what will come of this family?',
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
              tag: 'BEMA',
              text: '**Episode 7, The Preface**: Genesis 1–11 as one designed unit that prepares for Abraham.',
              href: 'https://www.bemadiscipleship.com/7',
            },
            {
              tag: 'BEMA',
              text: '**Episode 8, Buried in a Genealogy**: a close reading of the family list in 11:27–32.',
              href: 'https://www.bemadiscipleship.com/8',
            },
            {
              tag: 'BibleProject',
              text: '**Guide to the Book of Genesis**: the two halves of the book and the hinge at chapter 12, with their overview videos.',
              href: 'https://bibleproject.com/guides/book-of-genesis/',
            },
            {
              tag: 'Primary',
              text: '**Genesis 2:4, 5:1, 6:9, 10:1, 11:10, 11:27, 25:12, 25:19, 36:1, 36:9 and 37:2**, the headings themselves.',
            },
          ],
        },
        {
          type: 'honesty',
          text: [
            '**Ten or eleven?** The phrase occurs eleven times. Esau’s heading appears twice (36:1 and 36:9), so many count ten sections. Some set 5:1 apart, because it alone says “the book of the generations.”',
            '**Is 2:4 a beginning or an ending?** Some readers take its first half as the close of the creation account in chapter 1. This study takes it as a heading, since every other one introduces what follows. A theory from the 1930s, that the lines are signatures closing a series of ancient tablets, has found few supporters for the same reason.',
            '**The grand design.** BEMA also lays Genesis 1–11 out as one large mirrored pattern, with Noah’s name at its center (5:28–29). Marty Solomon tells how a student spotted it at a whiteboard. It is a suggestive arrangement, not an agreed one. The headings are in the text for anyone to see, and larger patterns should be held more loosely.',
          ],
        },
      ],
    },
  ],
}
