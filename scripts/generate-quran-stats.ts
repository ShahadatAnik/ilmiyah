/**
 * Counts everything on /quran-data from the bundled Quran text (src/data/quran):
 *   - src/data/quran-stats.json   the figures the charts show
 *   - src/data/quran-plain.json   every ayah without vowel marks, for the word counter
 *
 * Run by hand after `fetch:quran` (`bun run generate:stats`) and commit the output. The
 * counting rules live here and in src/lib/quran-words.ts, and are stated on the page: another
 * rule (or another edition's spelling) gives other numbers.
 */
import { join } from "node:path"
import surahs from "../src/data/surahs.json"
import { stripMarks } from "../src/lib/quran-words"

const dataDir = join(import.meta.dir, "..", "src", "data")

interface Word {
  surah: number
  ayah: number
  /** Without vowel marks. */
  plain: string
  /** As written, with vowel marks. */
  marked: string
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

const words: Word[] = []
const plain: string[][] = []
let sajdas = 0
let bismillahAbove = 0
for (const { number } of surahs) {
  const file = join(dataDir, "quran", `${String(number).padStart(3, "0")}.json`)
  const text = (await Bun.file(file).json()) as {
    bismillah?: string
    ayahs: { ar: string; sajda?: true }[]
  }
  if (text.bismillah) bismillahAbove++
  plain.push(
    text.ayahs.map((ayah, index) => {
      if (ayah.sajda) sajdas++
      const tokens = ayah.ar
        .split(/\s+/)
        .map((marked) => ({ marked, plain: stripMarks(marked) }))
        .filter((token) => token.plain)
      for (const token of tokens) words.push({ surah: number, ayah: index + 1, ...token })
      return tokens.map((token) => token.plain).join(" ")
    })
  )
}

// ---------- letters ----------

/** Letters are counted by shape, so each hamza seat counts with the letter that carries it. */
const LETTER_GROUP: Record<string, string> = {
  أ: "ا",
  إ: "ا",
  آ: "ا",
  ؤ: "و",
  ئ: "ي",
  ى: "ي",
  ة: "ه",
}
const tally = (items: Iterable<string>) => {
  const counts = new Map<string, number>()
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])
}
const letters = tally(words.flatMap((w) => [...w.plain].map((c) => LETTER_GROUP[c] ?? c)))
const letterTotal = letters.reduce((sum, [, count]) => sum + count, 0)
assert(letters.length === 29, `28 letters and the hamza, got ${letters.length}`)

// ---------- ayah lengths ----------

const lengths = plain.flatMap((ayahs, s) =>
  ayahs.map((ayah, a) => ({ surah: s + 1, ayah: a + 1, words: ayah.split(" ").length }))
)
/** Ayahs of 1–5 words, 6–10 … 46–50, then 51 and more. */
const histogram = Array.from({ length: 11 }, (_, i) =>
  i < 10
    ? lengths.filter((l) => l.words > i * 5 && l.words <= (i + 1) * 5).length
    : lengths.filter((l) => l.words > 50).length
)
const longest = lengths.reduce((a, b) => (b.words > a.words ? b : a))

// ---------- prophets ----------

/** A name with the letters Arabic writes onto the front of a word (and, so, by, to, like). */
const named = (name: string) => new RegExp(`^[وفأ]?[بلك]?(?:${name})$`)

/**
 * The 25 prophets named in the Quran. `only` / `not` list ayahs by hand where the same
 * spelling is also an ordinary word: "righteous" (Salih), "Jews" (Hud), "he lives" (Yahya).
 */
const PROPHETS: { id: string; name: string; only?: string[]; not?: string[]; expect: number }[] = [
  { id: "musa", name: "موسى", expect: 136 },
  { id: "ibrahim", name: "إبراهيم", expect: 69 },
  { id: "nuh", name: "نوحا?", expect: 43 },
  { id: "yusuf", name: "يوسف", expect: 27 },
  { id: "lut", name: "لوطا?", expect: 27 },
  { id: "adam", name: "آدم", expect: 25 },
  { id: "isa", name: "عيسى", expect: 25 },
  { id: "harun", name: "هارون", expect: 20 },
  { id: "ishaq", name: "إسحاق", expect: 17 },
  { id: "sulayman", name: "سليمان", expect: 17 },
  { id: "dawud", name: "داوود", expect: 16 },
  { id: "yaqub", name: "يعقوب", expect: 16 },
  { id: "ismail", name: "إسماعيل", expect: 12 },
  { id: "shuayb", name: "شعيبا?", expect: 11 },
  {
    id: "salih",
    name: "صالحا?",
    only: ["7:73", "7:75", "7:77", "11:61", "11:62", "11:66", "11:89", "26:142", "27:45"],
    expect: 9,
  },
  { id: "hud", name: "هودا?", not: ["2:111", "2:135", "2:140"], expect: 7 },
  { id: "zakariya", name: "زكريا", expect: 7 },
  { id: "yahya", name: "يحيى", not: ["8:42", "20:74", "87:13"], expect: 5 },
  { id: "ayyub", name: "أيوب", expect: 4 },
  { id: "yunus", name: "يونس", expect: 4 },
  { id: "muhammad", name: "محمد", expect: 4 },
  { id: "idris", name: "إدريس", expect: 2 },
  { id: "dhul-kifl", name: "الكفل", expect: 2 },
  { id: "ilyas", name: "إلياس", expect: 2 },
  { id: "al-yasa", name: "اليسع", expect: 2 },
]
const prophets = PROPHETS.map(({ id, name, only, not, expect }) => {
  const pattern = named(name)
  const count = words.filter((w) => {
    const reference = `${w.surah}:${w.ayah}`
    return pattern.test(w.plain) && (!only || only.includes(reference)) && !not?.includes(reference)
  }).length
  assert(count === expect, `${id}: expected ${expect}, counted ${count}`)
  return { id, count }
})

// ---------- often-quoted counts ----------

/** Every written form that counts towards a figure, with how often each occurs. */
const forms = (match: (word: Word) => boolean) => {
  const list = tally(words.filter(match).map((w) => w.plain))
  return { count: list.reduce((sum, [, n]) => sum + n, 0), forms: list }
}
const plainIs = (pattern: RegExp) => (w: Word) => pattern.test(w.plain)
/** The first vowel marks tell apart words spelled alike: مَلَك angel, مَلِك king; بَرّ land, بِرّ piety. */
const ANGEL = /مَلَك/u
const LAND = /بَرّ/u

const quoted = {
  day: forms(plainIs(/^[وفبل]{0,2}(?:ال)?يوما?$/)),
  month: forms(plainIs(/^[وفبل]?(?:ال)?شهرا?$/)),
  dunya: forms(plainIs(/دنيا$/)),
  akhirah: forms(plainIs(/آخرة$/)),
  man: forms((w) => /^[وفل]?رجلا?$/.test(w.plain)),
  woman: forms(plainIs(/^[ول]?امرأ[ةت](?:ه|ك|ي)?$/)),
  angel: forms(
    (w) =>
      /ملائك/.test(w.plain) ||
      (/^[وفبل]?(?:ال)?ملك(?:ا|ين)?$/.test(w.plain) && ANGEL.test(w.marked))
  ),
  satan: forms(plainIs(/شيطان|شياطين/)),
  sea: forms(plainIs(/^[وفب]?(?:ال)?بحر$/)),
  // In 52:28 the same word is a name of Allah: al-Barr, the Kind.
  land: forms(
    (w) =>
      /^[وفب]?(?:ال)?بر$/.test(w.plain) && LAND.test(w.marked) && !(w.surah === 52 && w.ayah === 28)
  ),
}

// ---------- Bismillah ----------

const bismillah = {
  above: bismillahAbove,
  ayahs: plain.flatMap((ayahs, s) =>
    ayahs.flatMap((ayah, a) =>
      ayah.includes("بسم الله الرحمن الرحيم") ? [{ surah: s + 1, ayah: a + 1 }] : []
    )
  ),
}
assert(
  bismillah.above === 112 &&
    bismillah.ayahs.map((a) => `${a.surah}:${a.ayah}`).join() === "1:1,27:30",
  `Bismillah above 112 surahs and in 1:1 and 27:30, got ${JSON.stringify(bismillah)}`
)

// ---------- totals ----------

const allah = forms(plainIs(/^(?:[وفأبت]|وت|أب)?الله$|^[وف]?لله$|^آلله$/))
const perSurah = plain.map((ayahs) => {
  const text = ayahs.join(" ")
  return [text.split(" ").length, text.replaceAll(" ", "").length]
})
const byPlace = (place: string) => {
  const list = surahs.filter((s) => s.revelation === place)
  return {
    surahs: list.length,
    ayahs: list.reduce((sum, s) => sum + s.ayahs, 0),
    words: list.reduce((sum, s) => sum + (perSurah[s.number - 1]?.[0] ?? 0), 0),
  }
}

assert(lengths.length === 6236, `6236 ayahs, got ${lengths.length}`)
const stats = {
  totals: {
    ayahs: lengths.length,
    words: words.length,
    letters: letterTotal,
    forms: new Set(words.map((w) => w.plain)).size,
    sajdas,
    allah: allah.count,
  },
  places: { Meccan: byPlace("Meccan"), Medinan: byPlace("Medinan") },
  /** [words, letters] per surah, in order. */
  surahs: perSurah,
  letters,
  histogram,
  longest,
  bismillah,
  common: tally(words.map((w) => w.plain)).slice(0, 10),
  prophets,
  quoted,
}

await Bun.write(join(dataDir, "quran-stats.json"), `${JSON.stringify(stats)}\n`)
await Bun.write(join(dataDir, "quran-plain.json"), `${JSON.stringify(plain)}\n`)
console.log(JSON.stringify({ ...stats, surahs: undefined }, null, 1).slice(0, 6500))
