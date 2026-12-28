import { describe, expect, test } from "bun:test"
import { prophetNames, quotedGroups, sampleWords, wordMeanings } from "@/content/quran-data"
import plain from "@/data/quran-plain.json"
import { niceScale } from "@/lib/chart-scale"
import { quranStats, surahFigures, surahFiguresByRevelation } from "@/lib/quran-stats"
import { countWord } from "@/lib/quran-words"
import { surahs } from "@/lib/surahs"

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0)
const { totals, places, letters, histogram, common, prophets, quoted } = quranStats

describe("quran stats", () => {
  test("the parts add up to the totals", () => {
    expect(sum(surahFigures.map((f) => f.ayahs))).toBe(totals.ayahs)
    expect(sum(surahFigures.map((f) => f.words))).toBe(totals.words)
    expect(sum(surahFigures.map((f) => f.letters))).toBe(totals.letters)
    expect(sum(letters.map(([, count]) => count))).toBe(totals.letters)
    expect(sum(histogram)).toBe(totals.ayahs)
    expect(places.Meccan.words + places.Medinan.words).toBe(totals.words)
    expect(places.Meccan.surahs + places.Medinan.surahs).toBe(114)
  })

  test("the word counter's text agrees with the figures", () => {
    expect(plain.map((ayahs) => ayahs.length)).toEqual(surahs.map((s) => s.ayahs))
    for (const [word, count] of common) {
      const forms = countWord(plain, word, "word").forms
      expect(forms.find((f) => f.form === word)?.count).toBe(count)
    }
  })

  test("each quoted count is the sum of the forms listed for it", () => {
    for (const { count, forms } of Object.values(quoted)) {
      expect(sum(forms.map(([, n]) => n))).toBe(count)
    }
    for (const group of quotedGroups) expect(group.quoted).toHaveLength(group.ids.length)
  })

  test("every figure has its texts, and the sample words are in the text", () => {
    expect(prophets).toHaveLength(25)
    for (const { id } of prophets) expect(prophetNames[id]).toBeDefined()
    for (const [word] of common) expect(wordMeanings[word]).toBeDefined()
    for (const { word } of sampleWords) {
      expect(countWord(plain, word, "word").total).toBeGreaterThan(0)
    }
  })

  test("surahs in order of revelation", () => {
    expect(surahFiguresByRevelation.map((f) => f.surah.revelationOrder)).toEqual(
      Array.from({ length: 114 }, (_, i) => i + 1)
    )
  })
})

test("niceScale covers the maximum in whole, round steps", () => {
  expect(niceScale(286)).toEqual({ top: 300, step: 100 })
  expect(niceScale(27.1)).toEqual({ top: 30, step: 10 })
  expect(niceScale(1)).toEqual({ top: 1, step: 1 })
  expect(niceScale(0)).toEqual({ top: 1, step: 1 })
})
