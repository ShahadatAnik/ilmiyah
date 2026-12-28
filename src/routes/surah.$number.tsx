import { createFileRoute, Link, notFound } from "@tanstack/react-router"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useRef } from "react"
import { useI18n } from "@/components/locale-provider"
import { SurahNumber } from "@/components/page-card"
import { PageGuide } from "@/components/page-guide"
import { PageLayout } from "@/components/page-layout"
import { ArabicNameAside, HeaderFacts, ReadingActions } from "@/components/reading-header"
import { SurahSkeleton } from "@/components/skeletons"
import { SurahPlayButton } from "@/components/surah-play-button"
import { SurahReader } from "@/components/surah-reader"
import { SurahStickyBar } from "@/components/surah-sticky-bar"
import { getSurahPage, ordinal, pageByPath, type SurahPage } from "@/lib/pages"
import { localizePage } from "@/lib/pages-bn"
import { loadSurahText } from "@/lib/quran-data"
import { pageSeo } from "@/lib/seo"
import { adjacentSurahs, parseSurahNumber } from "@/lib/surahs"

/** Registry entry for the URL segment, or a 404 for anything that isn't 1–114. */
function surahPageFor(segment: string): SurahPage {
  const number = parseSurahNumber(segment)
  const page = number ? getSurahPage(number) : undefined
  if (!page) throw notFound()
  return page
}

export const Route = createFileRoute("/surah/$number")({
  loader: async ({ params }) => {
    const page = surahPageFor(params.number)
    return { text: await loadSurahText(page.surah.number) }
  },
  head: ({ params, match }) => {
    const number = parseSurahNumber(params.number)
    const page = number ? getSurahPage(number) : undefined
    return page ? pageSeo(page, match.context.locale) : {}
  },
  component: SurahRoute,
  pendingComponent: SurahSkeleton,
})

const neighbourClass =
  "flex items-center gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 outline-none transition-colors hover:bg-accent/40 focus-visible:ring-3 focus-visible:ring-ring/50"

function SurahRoute() {
  const { number } = Route.useParams()
  const { text } = Route.useLoaderData()
  const { locale, t, n, surahName, surahMeaning, revelation, ayahs } = useI18n()
  const page = localizePage(surahPageFor(number), locale)
  const { surah } = page
  const name = surahName(surah)
  const { previous, next } = adjacentSurahs(surah.number)
  const headerEnd = useRef<HTMLDivElement>(null)
  const juz = surah.juz.length > 1 ? `${surah.juz[0]}–${surah.juz.at(-1)}` : surah.juz[0]
  const facts = [
    revelation(surah.revelation),
    ayahs(surah.ayahs),
    t(`Juz ${juz}`, n(`পারা ${juz}`)),
    t(
      `${ordinal(surah.revelationOrder)} revealed of 114`,
      `নাযিলের ক্রমে ${n(surah.revelationOrder)} নম্বর`
    ),
  ]

  return (
    <PageLayout
      trail={[{ label: t("Surahs", "সূরা"), link: pageByPath.surahs.link }]}
      crumb={name}
      // The name never breaks at its hyphen ("Surah Al-" / "Mutaffifin"); it wraps whole.
      title={
        <>
          {t("Surah", "সূরা")} <span className="whitespace-nowrap">{name}</span>
        </>
      }
      media={<SurahNumber n={surah.number} className="size-12 text-base" />}
      description={
        <>
          {surahMeaning(surah)}
          {locale === "en" ? (
            <>
              {" · "}
              <span lang="bn" className="leading-none">
                {surah.meaningBn}
              </span>
            </>
          ) : null}
        </>
      }
      meta={<HeaderFacts label={t("About this surah", "সূরাটি সম্পর্কে")} facts={facts} />}
      titleAside={<ArabicNameAside text={surah.arabic} />}
      actions={
        <ReadingActions arabic={surah.arabic}>
          <SurahPlayButton surah={surah.number} className="w-full md:w-auto" />
        </ReadingActions>
      }
      width="reading"
    >
      {/* Once this marker scrolls under the site header, the sticky surah bar slides in. */}
      <div ref={headerEnd} aria-hidden="true" />
      <SurahStickyBar surah={surah} after={headerEnd} />
      <SurahReader text={text} />

      <nav
        aria-label={t("Previous and next surah", "আগের ও পরের সূরা")}
        className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <Link
          to="/surah/$number"
          params={{ number: String(previous.number) }}
          className={neighbourClass}
        >
          <ChevronLeft className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span>
            <span className="block text-xs text-muted-foreground">
              {t("Previous surah", "আগের সূরা")}
            </span>
            <span className="font-medium">
              {n(previous.number)}. {surahName(previous)}
            </span>
          </span>
        </Link>
        <Link
          to="/surah/$number"
          params={{ number: String(next.number) }}
          className={`${neighbourClass} justify-end text-right`}
        >
          <span>
            <span className="block text-xs text-muted-foreground">
              {t("Next surah", "পরের সূরা")}
            </span>
            <span className="font-medium">
              {n(next.number)}. {surahName(next)}
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </nav>

      <PageGuide page={page} />
    </PageLayout>
  )
}
