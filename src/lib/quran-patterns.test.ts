import { describe, expect, test } from "bun:test"
import { abjadPhrases } from "@/content/quran-data"
import { abjad, abjadParts, letterValues, splitSums, surahSums } from "@/lib/quran-patterns"
import { quranStats } from "@/lib/quran-stats"
import { stripMarks } from "@/lib/quran-words"
import { getSurah, surahs } from "@/lib/surahs"

describe("surah number + ayahs", () => {
  test("even totals add up to the ayahs, odd ones to the surah numbers", () => {
    const { yes, no } = splitSums("even")
    expect(yes).toEqual({ count: 57, sum: 6236 })
    expect(no).toEqual({ count: 57, sum: 6555 })
    expect(yes.sum).toBe(quranStats.totals.ayahs)
    expect(no.sum).toBe(surahs.reduce((sum, s) => sum + s.number, 0))
  })

  test("repeated totals over single ones give 1.618", () => {
    const { yes, no } = splitSums("repeated")
    expect(yes).toEqual({ count: 74, sum: 7906 })
    expect(no).toEqual({ count: 40, sum: 4885 })
    expect((yes.sum / no.sum).toFixed(3)).toBe(((1 + Math.sqrt(5)) / 2).toFixed(3))
  })

  test("part of the way", () => {
    // Al-Fatihah 1 + 7 = 8, Al-Baqarah 2 + 286 = 288, Ali 'Imran 3 + 200 = 203.
    expect(surahSums.slice(0, 3).map((s) => s.total)).toEqual([8, 288, 203])
    expect(splitSums("even", 3)).toEqual({
      yes: { count: 2, sum: 296 },
      no: { count: 1, sum: 203 },
    })
  })
})

describe("abjad", () => {
  test("letter values", () => {
    expect(letterValues).toHaveLength(28)
    const values = Object.fromEntries(letterValues)
    expect([values.ا, values.ط, values.ي, values.ص, values.ق, values.ظ, values.غ]).toEqual([
      1, 9, 10, 90, 100, 900, 1000,
    ])
    expect(abjad("إلى")).toBe(abjad("الي"))
  })

  test("the phrases on the page have the stated values", () => {
    for (const { text, value } of abjadPhrases) {
      expect(abjad(text)).toBe(value)
      expect(abjadParts(text).at(-1)?.upTo).toBe(value)
    }
  })
})

test("surahs and the Bismillah", () => {
  expect(stripMarks(getSurah(57)?.arabic ?? "")).toContain("الحديد")
  expect(getSurah(70)?.ayahs).toBe(surahs.length - 70)
  const { above, ayahs } = quranStats.bismillah
  expect(above + ayahs.length).toBe(surahs.length)
})
