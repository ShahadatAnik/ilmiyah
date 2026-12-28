import { describe, expect, test } from "bun:test"
import { duas } from "@/content/duas"
import { type Page, pages } from "@/lib/pages"
import { localizePage, speakerBn } from "@/lib/pages-bn"

const BANGLA = /[\u0980-\u09FF]/
const guided = (page: Page) => page.kind === "app" || page.kind === "surah" || page.kind === "dua"

describe("Bangla page texts", () => {
  test("every page but the articles is translated", () => {
    for (const page of pages) {
      const bn = localizePage(page, "bn")
      if (page.kind === "post") {
        expect(bn).toBe(page)
        continue
      }
      expect(bn.path).toBe(page.path)
      expect(bn.lang).toBe("bn")
      for (const field of [
        "title",
        "summary",
        "description",
        "seoTitle",
        "metaDescription",
      ] as const) {
        expect(`${page.path} ${field}: ${bn[field]}`).toMatch(BANGLA)
      }
    }
  })

  test("guides and FAQs are translated, item by item", () => {
    for (const page of pages) {
      const bn = localizePage(page, "bn")
      if (!guided(page) || !("howTo" in page) || !("howTo" in bn)) continue
      expect(bn.howTo.length).toBe(page.howTo.length)
      expect(bn.faqs.length).toBe(page.faqs.length)
      for (const text of [...bn.howTo, ...bn.faqs.flatMap((f) => [f.question, f.answer])]) {
        expect(text).toMatch(BANGLA)
      }
      expect(new Set(bn.faqs.map((f) => f.question)).size).toBe(bn.faqs.length)
    }
  })

  test("English pages are left as they are", () => {
    for (const page of pages) expect(localizePage(page, "en")).toBe(page)
  })

  test("everyone a dua is attributed to has a Bangla name", () => {
    for (const dua of duas) if (dua.saidBy) expect(speakerBn(dua.saidBy)).toMatch(BANGLA)
  })
})
