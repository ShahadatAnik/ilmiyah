import { describe, expect, test } from "bun:test"
import {
  i18n,
  LOCALE_STORAGE_KEY,
  localeOfPath,
  localeScript,
  localizePath,
  stripLocale,
} from "@/lib/locale"
import { surahs } from "@/lib/surahs"

describe("paths", () => {
  test("reads the language of an address", () => {
    expect(localeOfPath("/en")).toBe("en")
    expect(localeOfPath("/en/surah/2#ayah-255")).toBe("en")
    expect(localeOfPath("/en?q=x")).toBe("en")
    expect(localeOfPath("/")).toBe("bn")
    expect(localeOfPath("/enx")).toBe("bn")
  })

  test("adds and strips the prefix, and back again", () => {
    expect(localizePath("/", "en")).toBe("/en")
    expect(localizePath("/surah/2", "en")).toBe("/en/surah/2")
    expect(localizePath("/surah/2", "bn")).toBe("/surah/2")
    for (const path of ["/", "/surah/2", "/quran-data"]) {
      expect(stripLocale(localizePath(path, "en"))).toBe(path)
    }
    expect(stripLocale("/en/")).toBe("/")
  })
})

describe("localeScript", () => {
  /** Runs the script as if at `path`; where it goes, or null when it stays. */
  const run = (saved: string | null, path: string) => {
    const { pathname, search, hash } = new URL(path, "https://x.test")
    let target = null as string | null
    const replace = (url: string) => {
      target = url
    }
    new Function("location", "localStorage", localeScript)(
      { pathname, search, hash, replace },
      { getItem: (key: string) => (key === LOCALE_STORAGE_KEY ? saved : null) }
    )
    return target
  }

  test("sends a reader who picked English to the English page", () => {
    expect(run("en", "/")).toBe("/en")
    expect(run("en", "/surah/2?x=1#ayah-255")).toBe("/en/surah/2?x=1#ayah-255")
  })

  test("stays put otherwise", () => {
    expect(run("en", "/en")).toBeNull()
    expect(run("en", "/en/surah/2")).toBeNull()
    expect(run("bn", "/surah/2")).toBeNull()
    expect(run(null, "/")).toBeNull()
  })
})

test("numbers, digits and counts", () => {
  expect(i18n("en").n(330709)).toBe("330,709")
  expect(i18n("bn").n(330709)).toBe("৩,৩০,৭০৯")
  expect(i18n("bn").n("2:255")).toBe("২:২৫৫")
  expect(i18n("en").ayahs(1)).toBe("1 ayah")
  expect(i18n("bn").ayahs(7)).toBe("৭ আয়াত")
})

test("every surah has a Bangla name of its own", () => {
  const names = surahs.map(i18n("bn").surahName)
  expect(names.every((name) => /^[\u0980-\u09FF\s-]+$/.test(name))).toBe(true)
  expect(new Set(names).size).toBe(114)
})
