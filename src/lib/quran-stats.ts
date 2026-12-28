import data from "@/data/quran-stats.json"
import { type Revelation, type Surah, surahs } from "@/lib/surahs"

/** The figures on /quran-data, made by scripts/generate-quran-stats.ts. */
export interface QuranStats {
  totals: {
    ayahs: number
    words: number
    letters: number
    /** Different written forms, without vowel marks. */
    forms: number
    sajdas: number
    /** "Allah", with the letters joined to it. */
    allah: number
  }
  places: Record<Revelation, { surahs: number; ayahs: number; words: number }>
  /** Words and letters of each surah, in order. */
  surahs: [words: number, letters: number][]
  letters: [letter: string, count: number][]
  /** Ayahs of 1–5 words, 6–10 … 46–50, then 51 and more. */
  histogram: number[]
  longest: { surah: number; ayah: number; words: number }
  /** "Bismillahir-Rahmanir-Rahim": surahs that open with it, and ayahs that contain it. */
  bismillah: { above: number; ayahs: { surah: number; ayah: number }[] }
  common: [word: string, count: number][]
  prophets: { id: string; count: number }[]
  quoted: Record<QuotedId, { count: number; forms: [form: string, count: number][] }>
}

export type QuotedId =
  | "day"
  | "month"
  | "dunya"
  | "akhirah"
  | "man"
  | "woman"
  | "angel"
  | "satan"
  | "sea"
  | "land"

export const quranStats = data as unknown as QuranStats

export interface SurahFigures {
  surah: Surah
  ayahs: number
  words: number
  letters: number
  /** Average words in an ayah. */
  wordsPerAyah: number
}

export const surahFigures: readonly SurahFigures[] = surahs.map((surah, i) => {
  const [words, letters] = quranStats.surahs[i] ?? [0, 0]
  return { surah, ayahs: surah.ayahs, words, letters, wordsPerAyah: words / surah.ayahs }
})

/** The same, in the traditional order of revelation. */
export const surahFiguresByRevelation: readonly SurahFigures[] = [...surahFigures].sort(
  (a, b) => a.surah.revelationOrder - b.surah.revelationOrder
)
