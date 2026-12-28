import { describe, expect, test } from "bun:test"
import { countWord, parseWord, stripMarks } from "@/lib/quran-words"

const text = [["الحمد لله رب العالمين", "الرحمن الرحيم"], ["رب إن إن أن"]]

test("stripMarks leaves the letters", () => {
  expect(stripMarks("الرَّحْمَٰنِ")).toBe("الرحمن")
})

test("parseWord takes one Arabic word", () => {
  expect(parseWord(" رَبِّ ")).toBe("رب")
  expect(parseWord("ٱلرحمن")).toBe("الرحمن")
  expect(parseWord("رب العالمين")).toBeNull()
  expect(parseWord("mercy")).toBeNull()
  expect(parseWord("")).toBeNull()
})

describe("countWord", () => {
  test("counts whole words with where they are", () => {
    expect(countWord(text, "رب", "word")).toEqual({
      total: 2,
      ayahs: 2,
      surahs: [
        { surah: 1, count: 1 },
        { surah: 2, count: 1 },
      ],
      forms: [{ form: "رب", count: 2 }],
      first: { surah: 1, ayah: 1 },
    })
  })

  test("a plain alef matches every alef; a hamza only itself", () => {
    expect(countWord(text, "ان", "word").total).toBe(3)
    expect(countWord(text, "إن", "word").total).toBe(2)
  })

  test("part of a word", () => {
    expect(countWord(text, "رح", "part").forms.map((f) => f.form)).toEqual(["الرحمن", "الرحيم"])
    expect(countWord(text, "رح", "word")).toMatchObject({ total: 0, first: null })
  })
})
