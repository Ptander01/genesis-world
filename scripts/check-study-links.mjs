// Fetches every study link the reader can show and checks that each page is
// about the chapter it is linked from. Run after editing src/lib/studyLinks.js.
//   node scripts/check-study-links.mjs
// A few requests at a time per site, all sites at once: under a minute.
import { appStudies, studyLinks, verseStudyUrl } from '../src/lib/studyLinks.js'
import { TOPICS, topicBySlug } from '../src/data/context/index.js'

const PER_HOST = 4
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36'
// Sites whose page titles don't name the chapter: status alone is checked
const NO_CHAPTER = /theologyofwork|bibleproject|rabbisacks|zondervan|bemadiscipleship/
// A page can load, with the right title, and hold no commentary at all (one
// site's Psalms did). Fewer words than this is a shell. Exempt:
// pages built in the browser, episode pages, and lists of essays.
const MIN_WORDS = 700
const APP_PAGE = /bibleproject|stepbible|rabbisacks|zondervan|bemadiscipleship/
const words = html => html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length

let bad = 0
const jobs = new Map()
const add = (url, c, what = '') => { if (!jobs.has(url)) jobs.set(url, [c, what]) }
// An episode page must carry the title we print beside its link
const plain = t => t.replace(/&quot;/g, '"').replace(/[“”]/g, '"').replace(/&amp;/g, '&')
const wrongEpisode = (title, what) => !plain(title).includes(plain(what.split(': ')[0]))
for (const [book, n] of [['genesis', 50], ['exodus', 40], ['psalm', 29]]) {
  for (let c = 1; c <= n; c++) {
    studyLinks(book, c).forEach(g => g.links.forEach(l => add(l.url, c, l.what)))
    const groups = studyLinks(book, c)
    if (groups.some(g => g.links.length === 0)) console.log(`EMPTY GROUP ${book} ${c}`)
  }
}
// The app's own studies: each one a chapter names must exist, and each be named
const named = new Set()
for (const [book, n] of [['genesis', 50], ['exodus', 40]]) {
  for (let c = 1; c <= n; c++) {
    for (const s of appStudies(book, c)) {
      named.add(s.slug)
      if (!topicBySlug(s.slug)) { bad++; console.log(`NO STUDY ${s.slug} (${book} ${c})`) }
    }
  }
}
for (const t of TOPICS) if (!named.has(t.slug)) { bad++; console.log(`STUDY NEVER LINKED ${t.slug}`) }
add(verseStudyUrl('genesis', 50, 26), 50)
add(verseStudyUrl('exodus', 40, 38), 40)
add(verseStudyUrl('psalm', 29, 11), 29)

const byHost = Map.groupBy([...jobs], ([url]) => new URL(url).host)
await Promise.all([...byHost].map(async ([host, list]) => {
  const queue = [...list]
  let ok = 0
  await Promise.all(Array.from({ length: PER_HOST }, async () => {
    for (let job; (job = queue.shift());) {
      const [url, [c, what]] = job
      let why = ''
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) })
          const html = await res.text()
          const title = html.match(/<title[^>]*>([^<]*)/i)?.[1].trim() ?? ''
          why = !res.ok ? `HTTP ${res.status}`
            : !NO_CHAPTER.test(url) && !new RegExp(`(^|\\D)${c}(\\D|$)`).test(title) ? `title is "${title}"`
            : /bemadiscipleship/.test(url) && wrongEpisode(title, what) ? `episode is "${title}"`
            : !APP_PAGE.test(url) && words(html) < MIN_WORDS ? `only ${words(html)} words` : ''
        } catch (e) { why = e.message }
        if (!why) break
      }
      if (why) { bad++; console.log(`BAD  ${url}  ${why}`) } else ok++
    }
  }))
  console.log(`${host}: ${ok}/${list.length} ok`)
}))
console.log(bad ? `${bad} broken` : `All ${jobs.size} links good`)
process.exitCode = bad ? 1 : 0
