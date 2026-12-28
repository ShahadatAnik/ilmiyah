import { getWriter } from "@/content/writers"
import { i18n, type Locale, localizePath } from "@/lib/locale"
import {
  type AppPage,
  appPages,
  type DuaPage,
  type IndexPage,
  ogImagePath,
  type Page,
  type PostPage,
  pageSlug,
  type SurahPage,
  surahPages,
} from "@/lib/pages"
import { localizePage } from "@/lib/pages-bn"
import { site } from "@/lib/site"

/** Size of every generated Open Graph image (see scripts/generate-og-images.tsx). */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const

interface SeoInput {
  /** Full document title. */
  title: string
  description: string
  /** Path of the page without a language prefix, used for the canonical URL. */
  path: string
  /** Language version being described. */
  lang: Locale
  /**
   * Whether the page exists as an English and a Bangla version. Articles don't: they are the
   * same Bangla text under both, so /blog/… is the canonical one.
   */
  translated?: boolean
  /** Public path of the page's Open Graph image. */
  image: string
  imageAlt: string
  type?: "website" | "article"
  locale?: string
}

export const absoluteUrl = (path: string) => new URL(path, site.url).toString()

/** Title, description, canonical, Open Graph and Twitter tags for a route's `head()`. */
export function seo({
  title,
  description,
  path,
  image,
  imageAlt,
  type = "website",
  lang,
  translated = true,
  locale = lang === "bn" ? site.localeBn : site.locale,
}: SeoInput) {
  const url = absoluteUrl(translated ? localizePath(path, lang) : path)
  const imageUrl = absoluteUrl(image)
  // Each version names both; the default (Bangla) is the one for every other language.
  const alternates = translated
    ? [
        { rel: "alternate", hrefLang: "en", href: absoluteUrl(localizePath(path, "en")) },
        { rel: "alternate", hrefLang: "bn", href: absoluteUrl(path) },
        { rel: "alternate", hrefLang: "x-default", href: absoluteUrl(path) },
      ]
    : []

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: type },
      { property: "og:site_name", content: site.name },
      { property: "og:locale", content: locale },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: imageUrl },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: String(OG_IMAGE_SIZE.width) },
      { property: "og:image:height", content: String(OG_IMAGE_SIZE.height) },
      { property: "og:image:alt", content: imageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: imageUrl },
      { name: "twitter:image:alt", content: imageAlt },
    ],
    links: [{ rel: "canonical", href: url }, ...alternates],
  }
}

/** A JSON-LD `<script>` entry for a route's `head().scripts`. */
export function jsonLd(graph: Record<string, unknown>[]) {
  return {
    type: "application/ld+json",
    // Escape "<" so the JSON can never close the script tag early.
    children: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(
      /</g,
      "\\u003c"
    ),
  }
}

const ids = {
  website: `${site.url}/#website`,
  author: `${site.url}/#author`,
  quran: `${site.url}/#quran`,
}

const authorNode = {
  "@type": "Person",
  "@id": ids.author,
  name: site.author.name,
  url: site.author.url,
  sameAs: site.social.map((s) => s.href),
}

const websiteNode = {
  "@type": "WebSite",
  "@id": ids.website,
  name: site.name,
  alternateName: site.nameBn,
  url: absoluteUrl("/"),
  description: site.description,
  inLanguage: ["en", "bn"],
  publisher: { "@id": ids.author },
}

/** The Quran as a Book, which every surah page is a Chapter of. */
const quranNode = {
  "@type": "Book",
  "@id": ids.quran,
  name: "The Holy Quran",
  alternateName: ["Al-Quran", "القرآن الكريم", "আল কুরআন"],
  inLanguage: "ar",
  numberOfPages: 604,
  url: absoluteUrl("/surah"),
}

const breadcrumbs = (locale: Locale, trail: readonly { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: i18n(locale).t("Home", "হোম"), path: "/" }, ...trail].map(
    (crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(localizePath(crumb.path, locale)),
    })
  ),
})

const faqPage = (faqs: AppPage["faqs"]) => ({
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
})

const itemList = (name: string, items: readonly Page[], locale: Locale) => ({
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: localizePage(item, locale).title,
    // Articles have one address in both languages.
    url: absoluteUrl(item.kind === "post" ? item.path : localizePath(item.path, locale)),
  })),
})

/** `page` is already in the language `lang`. */
function pageHead(page: Page, lang: Locale, extra: Partial<SeoInput> = {}) {
  return seo({
    title: `${page.seoTitle} | ${i18n(lang).t(site.name, site.nameBn)}`,
    lang,
    description: page.metaDescription,
    path: page.path,
    image: ogImagePath(pageSlug(page)),
    imageAlt: `${page.title}: ${page.summary}`,
    ...extra,
  })
}

/** Head tags and structured data (WebSite, author, main sections) for the home page. */
export function homeSeo(locale: Locale) {
  const { t } = i18n(locale)
  return {
    ...seo({
      title: t(site.homeTitle, site.homeTitleBn),
      description: t(site.description, site.descriptionBn),
      path: "/",
      lang: locale,
      image: ogImagePath("home"),
      imageAlt: `${site.name}: ${site.tagline}`,
    }),
    scripts: [
      jsonLd([
        websiteNode,
        authorNode,
        itemList(t(`${site.name} sections`, "ইলমিয়াহর পাতাগুলো"), [...appPages], locale),
      ]),
    ],
  }
}

function surahSeo(page: SurahPage, locale: Locale) {
  const { t } = i18n(locale)
  const url = absoluteUrl(localizePath(page.path, locale))
  const { surah } = page
  return {
    ...pageHead(page, locale),
    scripts: [
      jsonLd([
        {
          "@type": "Chapter",
          "@id": `${url}#chapter`,
          name: t(`Surah ${surah.name}`, page.title),
          alternateName: [surah.arabic, surah.altName, surah.meaning, surah.meaningBn],
          headline: page.title,
          description: page.metaDescription,
          url,
          image: absoluteUrl(ogImagePath(pageSlug(page))),
          position: surah.number,
          inLanguage: ["ar", "bn"],
          isPartOf: { "@id": ids.quran },
          isAccessibleForFree: true,
          publisher: { "@id": ids.author },
        },
        breadcrumbs(locale, [
          { name: t("Surahs", "সূরা"), path: "/surah" },
          { name: page.title, path: page.path },
        ]),
        faqPage(page.faqs),
        quranNode,
        websiteNode,
        authorNode,
      ]),
    ],
  }
}

function duaSeo(page: DuaPage, locale: Locale) {
  const { t, surahName } = i18n(locale)
  const url = absoluteUrl(localizePath(page.path, locale))
  const surahUrl = absoluteUrl(
    localizePath(surahPages[page.surah.number - 1]?.path ?? "/surah", locale)
  )
  return {
    ...pageHead(page, locale),
    scripts: [
      jsonLd([
        {
          "@type": "WebPage",
          "@id": `${url}#page`,
          name: page.title,
          alternateName: page.dua.titleBn,
          headline: page.seoTitle,
          description: page.metaDescription,
          url,
          image: absoluteUrl(ogImagePath(pageSlug(page))),
          inLanguage: ["ar", "bn", "en"],
          isAccessibleForFree: true,
          isPartOf: { "@id": ids.website },
          about: {
            "@type": "Chapter",
            name: t(`Surah ${page.surah.name}`, `সূরা ${surahName(page.surah)}`),
            url: surahUrl,
            position: page.surah.number,
            isPartOf: { "@id": ids.quran },
          },
          publisher: { "@id": ids.author },
        },
        breadcrumbs(locale, [
          { name: t("Duas", "দোয়া"), path: "/duas" },
          { name: page.title, path: page.path },
        ]),
        faqPage(page.faqs),
        quranNode,
        websiteNode,
        authorNode,
      ]),
    ],
  }
}

function appSeo(page: AppPage, locale: Locale) {
  const url = absoluteUrl(localizePath(page.path, locale))
  return {
    ...pageHead(page, locale),
    scripts: [
      jsonLd([
        {
          "@type": "WebApplication",
          "@id": `${url}#app`,
          name: page.title,
          description: page.metaDescription,
          url,
          image: absoluteUrl(ogImagePath(pageSlug(page))),
          applicationCategory: "ReferenceApplication",
          operatingSystem: "Any",
          browserRequirements: "Requires JavaScript",
          inLanguage: ["en", "bn"],
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          author: { "@id": ids.author },
          isPartOf: { "@id": ids.website },
        },
        breadcrumbs(locale, [{ name: page.title, path: page.path }]),
        faqPage(page.faqs),
        websiteNode,
        authorNode,
      ]),
    ],
  }
}

function postSeo(page: PostPage) {
  const url = absoluteUrl(page.path)
  const writer = getWriter(page.post.writer)
  // One Bangla text under both languages: always described as /blog/….
  const head = pageHead(page, "bn", { type: "article", translated: false })
  const series = page.post.series
  return {
    ...head,
    meta: [
      ...head.meta,
      { property: "article:published_time", content: page.post.date },
      { property: "article:author", content: writer.name },
      { property: "article:section", content: series?.name ?? "Islam" },
    ],
    scripts: [
      jsonLd([
        {
          "@type": "Article",
          "@id": `${url}#article`,
          headline: page.title,
          description: page.metaDescription,
          url,
          mainEntityOfPage: url,
          image: absoluteUrl(ogImagePath(pageSlug(page))),
          datePublished: page.post.date,
          inLanguage: "bn",
          author: {
            "@type": "Person",
            name: writer.name,
            ...(writer.links[0] && { url: writer.links[0].href }),
          },
          publisher: { "@id": ids.author },
          isPartOf: series
            ? [{ "@id": ids.website }, { "@type": "CreativeWorkSeries", name: series.name }]
            : { "@id": ids.website },
          ...(series && { position: series.part }),
        },
        breadcrumbs("bn", [
          { name: "প্রবন্ধ", path: "/blog" },
          { name: page.post.shortTitle, path: page.path },
        ]),
        websiteNode,
        authorNode,
      ]),
    ],
  }
}

/** Index pages (surah list, articles, writers): CollectionPage with the list it shows. */
export function indexSeo(index: IndexPage, items: readonly Page[], locale: Locale) {
  const page = localizePage(index, locale)
  const url = absoluteUrl(localizePath(page.path, locale))
  return {
    ...pageHead(page, locale),
    scripts: [
      jsonLd([
        {
          "@type": page.path === "/writers" ? "AboutPage" : "CollectionPage",
          "@id": `${url}#page`,
          name: page.title,
          description: page.metaDescription,
          url,
          isPartOf: { "@id": ids.website },
          ...(items.length > 0 && { mainEntity: itemList(page.title, items, locale) }),
        },
        breadcrumbs(locale, [{ name: page.title, path: page.path }]),
        websiteNode,
        authorNode,
      ]),
    ],
  }
}

/** Head tags and structured data for any page in the registry. */
export function pageSeo(page: Exclude<Page, IndexPage>, locale: Locale) {
  switch (page.kind) {
    case "surah":
      return surahSeo(localizePage(page, locale), locale)
    case "post":
      return postSeo(page)
    case "app":
      return appSeo(localizePage(page, locale), locale)
    case "dua":
      return duaSeo(localizePage(page, locale), locale)
  }
}
