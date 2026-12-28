import { describe, expect, test } from "bun:test"
import { appPages, postPages, surahPages } from "@/lib/pages"
import { absoluteUrl, homeSeo, indexSeo, jsonLd, pageSeo, seo } from "@/lib/seo"
import { site } from "@/lib/site"

type Graph = { "@graph": Record<string, unknown>[] }
const graphOf = (head: { scripts: { children: string }[] }) =>
  (JSON.parse(head.scripts[0]?.children ?? "{}") as Graph)["@graph"]
const meta = (head: ReturnType<typeof seo>, key: string) =>
  head.meta.find((m) => ("property" in m && m.property === key) || ("name" in m && m.name === key))

describe("seo", () => {
  const head = seo({
    title: "T",
    description: "D",
    path: "/surah/2",
    lang: "bn",
    image: "/og/surah-2.png",
    imageAlt: "A",
  })

  const alternates = [
    { rel: "alternate", hrefLang: "en", href: `${site.url}/en/surah/2` },
    { rel: "alternate", hrefLang: "bn", href: `${site.url}/surah/2` },
    { rel: "alternate", hrefLang: "x-default", href: `${site.url}/surah/2` },
  ]

  test("emits a canonical URL on the site host and both language versions", () => {
    expect(head.links).toEqual([{ rel: "canonical", href: `${site.url}/surah/2` }, ...alternates])
  })

  test("an English page is its own canonical and names the same versions", () => {
    const english = seo({
      title: "T",
      description: "D",
      path: "/surah/2",
      lang: "en",
      image: "/og/surah-2.png",
      imageAlt: "A",
    })
    expect(english.links).toEqual([
      { rel: "canonical", href: `${site.url}/en/surah/2` },
      ...alternates,
    ])
    expect(meta(english, "og:locale")).toMatchObject({ content: "en_US" })
    expect(meta(head, "og:locale")).toMatchObject({ content: "bn_BD" })
  })

  test("an article has one address in both languages", () => {
    const post = postPages[0]
    if (!post) throw new Error("missing")
    const canonical = [{ rel: "canonical", href: `${site.url}${post.path}` }]
    expect(pageSeo(post, "en").links).toEqual(canonical)
    expect(pageSeo(post, "bn").links).toEqual(canonical)
  })

  test("emits absolute Open Graph and Twitter image URLs with dimensions", () => {
    expect(meta(head, "og:image")).toMatchObject({ content: `${site.url}/og/surah-2.png` })
    expect(meta(head, "og:image:width")).toMatchObject({ content: "1200" })
    expect(meta(head, "og:image:height")).toMatchObject({ content: "630" })
    expect(meta(head, "twitter:card")).toMatchObject({ content: "summary_large_image" })
  })
})

test("jsonLd escapes '<' so the script tag can't be closed early", () => {
  const script = jsonLd([{ name: "</script><script>alert(1)</script>" }])
  expect(script.type).toBe("application/ld+json")
  expect(script.children).not.toContain("<")
  expect(JSON.parse(script.children)["@graph"][0].name).toBe("</script><script>alert(1)</script>")
})

test("absoluteUrl", () => {
  expect(absoluteUrl("/")).toBe(`${site.url}/`)
  expect(absoluteUrl("/blog/x")).toBe(`${site.url}/blog/x`)
})

describe("structured data", () => {
  test("home page has WebSite, Person and an ItemList of sections", () => {
    const types = graphOf(homeSeo("en")).map((n) => n["@type"])
    expect(types).toEqual(["WebSite", "Person", "ItemList"])
  })

  test("surah pages are Chapters of the Quran, with breadcrumbs and FAQ", () => {
    const page = surahPages[35]
    if (!page) throw new Error("missing")
    const graph = graphOf(pageSeo(page, "en"))
    expect(graph.map((n) => n["@type"])).toEqual([
      "Chapter",
      "BreadcrumbList",
      "FAQPage",
      "Book",
      "WebSite",
      "Person",
    ])
    expect(graph[0]).toMatchObject({ position: 36, name: "Surah Ya-Sin" })
  })

  test("FAQ structured data matches the visible FAQ exactly", () => {
    for (const page of [...surahPages, ...appPages.filter((p) => p.kind === "app")]) {
      if (page.kind !== "surah" && page.kind !== "app") continue
      const faq = graphOf(pageSeo(page, "en")).find((n) => n["@type"] === "FAQPage") as {
        mainEntity: { name: string; acceptedAnswer: { text: string } }[]
      }
      expect(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(
        page.faqs.map((f) => [f.question, f.answer])
      )
    }
  })

  test("articles are Bangla Articles with a publish date and series position", () => {
    const page = postPages.find((p) => p.post.slug === "dua-for-prophet-part-3")
    if (!page) throw new Error("missing")
    const head = pageSeo(page, "bn")
    const article = graphOf(head)[0]
    expect(article).toMatchObject({
      "@type": "Article",
      inLanguage: "bn",
      datePublished: "2022-12-09",
      position: 3,
    })
    expect(head.meta).toContainEqual({ property: "og:type", content: "article" })
    expect(head.meta).toContainEqual({ property: "og:locale", content: "bn_BD" })
  })

  test("breadcrumbs end at the page itself", () => {
    const page = surahPages[0]
    if (!page) throw new Error("missing")
    const crumbs = graphOf(pageSeo(page, "bn")).find((n) => n["@type"] === "BreadcrumbList") as {
      itemListElement: { item: string }[]
    }
    expect(crumbs.itemListElement.map((c) => c.item)).toEqual([
      `${site.url}/`,
      `${site.url}/surah`,
      `${site.url}/surah/1`,
    ])
  })

  test("index pages list what they show", () => {
    const blog = appPages.find((p) => p.path === "/blog")
    if (blog?.kind !== "index") throw new Error("missing")
    const graph = graphOf(indexSeo(blog, postPages, "bn"))
    expect(graph[0]).toMatchObject({
      "@type": "CollectionPage",
      mainEntity: { numberOfItems: postPages.length },
    })
  })
})
