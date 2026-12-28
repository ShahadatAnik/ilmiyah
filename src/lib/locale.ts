import { surahNamesBn } from "@/content/surah-names-bn"
import { toBanglaDigits } from "@/lib/bangla"
import { STORAGE_PREFIX } from "@/lib/site"
import type { Revelation, Surah } from "@/lib/surahs"

/**
 * The site in two languages. Bangla, the default, is at the root ("/surah/2") and English
 * under /en ("/en/surah/2"); both are the same routes. The router strips and adds the prefix (see
 * src/router.tsx), so links and route files only ever deal with the path without it.
 */
export type Locale = "en" | "bn"

export const LOCALES: readonly Locale[] = ["bn", "en"]
export const DEFAULT_LOCALE: Locale = "bn"

const PREFIX = "/en"

/** The language of a public path or href: "/en/surah/2?x=1" → "en". */
export function localeOfPath(path: string): Locale {
  const pathname = path.split(/[?#]/, 1)[0]
  return pathname === PREFIX || pathname?.startsWith(`${PREFIX}/`) ? "en" : "bn"
}

/** "/en/surah/2" → "/surah/2", "/en" → "/"; other paths stay as they are. */
export const stripLocale = (pathname: string) =>
  localeOfPath(pathname) === "en" ? pathname.slice(PREFIX.length) || "/" : pathname

/** The public path of a page in a language: "/surah/2" → "/en/surah/2", "/" → "/en". */
export const localizePath = (path: string, locale: Locale) =>
  locale === DEFAULT_LOCALE ? path : path === "/" ? PREFIX : `${PREFIX}${path}`

/** Where the language picked in the settings is saved ("en" or "bn", as plain text). */
export const LOCALE_STORAGE_KEY = `${STORAGE_PREFIX}locale`

/**
 * Inline script, first in <head>: a reader who picked English and opens a default-language
 * address goes to the English page before anything is painted. An address with /en is always
 * followed as it is. Visitors who never picked (and crawlers) get the page they asked for.
 */
export const localeScript = `(function(){try{var l=location;if(localStorage.getItem(${JSON.stringify(LOCALE_STORAGE_KEY)})==="en"&&!/^\\/en(\\/|$)/.test(l.pathname))l.replace("${PREFIX}"+(l.pathname==="/"?"":l.pathname)+l.search+l.hash)}catch(e){}})()`

/** Saves the language and loads this same page (search and ayah included) in it. */
export function switchLocale(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // Storage blocked: the language still changes for this visit, through the address.
  }
  const { pathname, search, hash } = window.location
  window.location.assign(`${localizePath(stripLocale(pathname), locale)}${search}${hash}`)
}

export interface I18n {
  locale: Locale
  /** Picks the text for the language: t("Copy", "কপি"). Both sit where they are used. */
  t: (en: string, bn: string) => string
  /** A number (or text with numbers) in the language's digits; numbers get separators. */
  n: (value: number | string) => string
  surahName: (surah: Surah) => string
  surahMeaning: (surah: Surah) => string
  revelation: (place: Revelation) => string
  /** "7 ayahs", "১ আয়াত". */
  ayahs: (count: number) => string
}

const en: I18n = {
  locale: "en",
  t: (text) => text,
  n: (value) => (typeof value === "number" ? value.toLocaleString("en") : value),
  surahName: (surah) => surah.name,
  surahMeaning: (surah) => surah.meaning,
  revelation: (place) => place,
  ayahs: (count) => `${count.toLocaleString("en")} ${count === 1 ? "ayah" : "ayahs"}`,
}

/** "77797" → "৭৭,৭৯৭": grouped as Bangla does, in lakhs (৩,৩০,৭০৯). */
const banglaNumber = (value: number) => toBanglaDigits(value.toLocaleString("en-IN"))

const bn: I18n = {
  locale: "bn",
  t: (_, text) => text,
  n: (value) => (typeof value === "number" ? banglaNumber(value) : toBanglaDigits(value)),
  surahName: (surah) => surahNamesBn[surah.number - 1] ?? surah.name,
  surahMeaning: (surah) => surah.meaningBn,
  revelation: (place) => (place === "Meccan" ? "মাক্কী" : "মাদানী"),
  ayahs: (count) => `${banglaNumber(count)} আয়াত`,
}

export const i18n = (locale: Locale): I18n => (locale === "bn" ? bn : en)
