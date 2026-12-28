import { type Surah, surahs } from "@/lib/surahs"

/**
 * The number patterns on /quran-data: surah numbers added to ayah counts, and letter values.
 * They are worked out here from the surah list, so the page can't state a sum that isn't so.
 */

export interface SurahSum {
  surah: Surah
  /** The surah's number plus its number of ayahs. */
  total: number
  even: boolean
  /** Another surah has the same total. */
  repeated: boolean
}

const totals = surahs.map((surah) => surah.number + surah.ayahs)

export const surahSums: readonly SurahSum[] = surahs.map((surah, i) => {
  const total = totals[i] ?? 0
  return {
    surah,
    total,
    even: total % 2 === 0,
    repeated: totals.filter((other) => other === total).length > 1,
  }
})

/** How the 114 totals are split in two. */
export type SumSplit = "even" | "repeated"

/** How many totals are in each half and what they add up to, in the first `upTo` surahs. */
export function splitSums(split: SumSplit, upTo = surahSums.length) {
  const result = { yes: { count: 0, sum: 0 }, no: { count: 0, sum: 0 } }
  for (const item of surahSums.slice(0, upTo)) {
    const half = item[split] ? result.yes : result.no
    half.count++
    half.sum += item.total
  }
  return result
}

/** The letters in abjad order: 1–10, then tens to 100, then hundreds to 1000. */
const ABJAD = "ابجدهوزحطيكلمنسعفصقرشتثخذضظغ"

export const letterValues: readonly (readonly [letter: string, value: number])[] = [...ABJAD].map(
  (letter, i) => [letter, ((i % 9) + 1) * 10 ** Math.floor(i / 9)]
)

/** Letters written in another shape take the value of the letter they are written on. */
const SAME_LETTER: Record<string, string> = { أ: "ا", إ: "ا", آ: "ا", ى: "ي", ة: "ه" }
const letterValue = new Map(letterValues)

/** The letter values of a word or phrase without vowel marks, added up. */
export const abjad = (text: string) =>
  [...text].reduce((sum, letter) => sum + (letterValue.get(SAME_LETTER[letter] ?? letter) ?? 0), 0)

export interface AbjadPart {
  text: string
  value: number
  /** The sum up to and including this part. */
  upTo: number
}

/** The sum in steps: word by word for a phrase, letter by letter for a single word. */
export function abjadParts(text: string): AbjadPart[] {
  let upTo = 0
  return (text.includes(" ") ? text.split(" ") : [...text]).map((part) => {
    const value = abjad(part)
    upTo += value
    return { text: part, value, upTo }
  })
}
