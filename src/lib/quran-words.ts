/**
 * Counting words in the Quran's text without its vowel marks: shared by the script that
 * makes the /quran-data figures and by the word counter on that page.
 */

/** Vowel signs, Quranic annotation marks and tatweel. */
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g

export const stripMarks = (text: string) => text.normalize("NFC").replace(MARKS, "")

/** "word": the whole written word; "part": anywhere inside a word (prefixes, endings). */
export type MatchMode = "word" | "part"

export interface WordCount {
  /** Times it occurs. */
  total: number
  /** Ayahs it occurs in. */
  ayahs: number
  /** Occurrences per surah, for the surahs it occurs in, in Quran order. */
  surahs: { surah: number; count: number }[]
  /** The written forms that matched, most frequent first. */
  forms: { form: string; count: number }[]
  /** Where it occurs first. */
  first: { surah: number; ayah: number } | null
}

const LETTERS = /^[\u0621-\u064A]+$/

/** What the reader typed, ready to count: one Arabic word, or null. */
export function parseWord(input: string): string | null {
  const word = stripMarks(input.trim().replaceAll("ٱ", "ا"))
  return LETTERS.test(word) ? word : null
}

/** A plain alef matches every alef, as people type it; أ, إ and آ match only themselves. */
const patternOf = (word: string, mode: MatchMode) => {
  const letters = word.replaceAll("ا", "[اأإآ]")
  return new RegExp(mode === "word" ? `^${letters}$` : letters)
}

/** Counts a word (from parseWord) in the text: ayahs per surah, words separated by spaces. */
export function countWord(
  text: readonly (readonly string[])[],
  word: string,
  mode: MatchMode
): WordCount {
  const pattern = patternOf(word, mode)
  const forms = new Map<string, number>()
  const surahs: WordCount["surahs"] = []
  let total = 0
  let ayahs = 0
  let first: WordCount["first"] = null
  text.forEach((surah, s) => {
    let count = 0
    surah.forEach((ayah, a) => {
      const matches = ayah.split(" ").filter((w) => pattern.test(w))
      if (matches.length === 0) return
      first ??= { surah: s + 1, ayah: a + 1 }
      count += matches.length
      ayahs++
      for (const form of matches) forms.set(form, (forms.get(form) ?? 0) + 1)
    })
    if (count > 0) surahs.push({ surah: s + 1, count })
    total += count
  })
  return {
    total,
    ayahs,
    surahs,
    forms: [...forms].map(([form, count]) => ({ form, count })).sort((a, b) => b.count - a.count),
    first,
  }
}
