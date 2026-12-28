import { createFileRoute, Link } from "@tanstack/react-router"
import { ArrowRight, BookOpen, Search } from "lucide-react"
import { ContinueReading } from "@/components/continue-reading"
import { DuaOfTheDay } from "@/components/dua-of-the-day"
import { useI18n } from "@/components/locale-provider"
import { PageCard, PostCard, SurahCard } from "@/components/page-card"
import { NextPrayerCard } from "@/components/prayer-times"
import { QuranNumbersCard } from "@/components/quran-numbers-card"
import { useFrequentSurahs } from "@/components/reading-history"
import { HomeSkeleton, SurahCardSkeleton } from "@/components/skeletons"
import { Button } from "@/components/ui/button"
import {
  appPages,
  getSurahPage,
  POPULAR_SURAHS,
  pageByPath,
  postPages,
  surahPages,
} from "@/lib/pages"
import { prepaintConfig } from "@/lib/prepaint"
import { homeSeo } from "@/lib/seo"
import { site } from "@/lib/site"

export const Route = createFileRoute("/")({
  head: ({ match }) => homeSeo(match.context.locale),
  component: Home,
  pendingComponent: HomeSkeleton,
})

/** Most surahs "Your most-read surahs" shows (the pre-paint script counts up to the same). */
const FREQUENT_LIMIT = prepaintConfig.frequentLimit

/** Pages with a card of their own elsewhere on the home page, or only in the menu or footer. */
const notInExplore = new Set<string>(["/writers", "/prayer-times", "/quran-data", "/listen"])

function SectionHeading({
  id,
  title,
  description,
  more,
}: {
  id: string
  title: string
  description: string
  more?: { label: string; link: (typeof appPages)[number]["link"] | { to: "/history" } }
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1">
        <h2 id={id} className="font-heading text-2xl font-semibold tracking-tight">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {more ? (
        <Button variant="ghost" size="sm" asChild>
          <Link {...more.link}>
            {more.label}
            <ArrowRight />
          </Link>
        </Button>
      ) : null}
    </div>
  )
}

/**
 * The surahs this reader comes back to most, from the reading history in this browser;
 * nothing for a reader without one. Until the history has been read, skeleton cards: as many
 * as there will be cards (counted before the first paint, see src/lib/prepaint.ts), or none.
 */
function FrequentSurahs() {
  const { t } = useI18n()
  const frequent = useFrequentSurahs(FREQUENT_LIMIT)
  if (frequent?.length === 0) return null
  return (
    <section
      aria-labelledby="frequent-heading"
      aria-busy={!frequent}
      data-needs-history={frequent ? undefined : ""}
    >
      <SectionHeading
        id="frequent-heading"
        title={t("Your most-read surahs", "আপনার সবচেয়ে বেশি পড়া সূরা")}
        description={t(
          "The surahs you read on the most days, from your history in this browser.",
          "যে সূরাগুলো আপনি সবচেয়ে বেশি দিন পড়েছেন, এই ব্রাউজারে রাখা ইতিহাস থেকে।"
        )}
        more={{ label: t("Your history", "আপনার ইতিহাস"), link: { to: "/history" } }}
      />
      <ul
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        data-frequent-skeleton={frequent ? undefined : ""}
      >
        {frequent
          ? frequent.map(({ surah }) => {
              const page = getSurahPage(surah)
              return page ? (
                <li key={surah}>
                  <SurahCard page={page} />
                </li>
              ) : null
            })
          : Array.from({ length: FREQUENT_LIMIT }, (_, i) => i + 1).map((n) => (
              <li key={n}>
                <SurahCardSkeleton />
              </li>
            ))}
      </ul>
    </section>
  )
}

function Home() {
  const { t } = useI18n()
  return (
    <>
      <section className="relative overflow-hidden border-b border-border/60">
        <div aria-hidden="true" className="khatam-pattern absolute inset-0" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-center px-4 pt-16 pb-14 text-center sm:px-6 md:pt-24 md:pb-20">
          <p lang="bn" className="font-display text-5xl leading-tight text-gold md:text-7xl">
            {site.nameBn}
          </p>
          <h1 className="mt-4 max-w-3xl font-heading text-3xl font-semibold tracking-tight text-balance md:text-5xl">
            {t(
              "Read the Quran in Arabic and Bangla, with recitation",
              "আরবি ও বাংলায় কুরআন পড়ুন, তিলাওয়াতসহ"
            )}
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-muted-foreground md:text-lg">
            {t(
              "All 114 surahs with Bangla translation and verse-by-verse audio, a search across 40+ languages, and Bangla articles grounded in the Quran and hadith.",
              "বাংলা অনুবাদ ও প্রতিটি আয়াতের অডিওসহ ১১৪টি সূরা, ৪০টির বেশি ভাষায় খোঁজার সুবিধা, আর কুরআন ও হাদিসের আলোকে বাংলা প্রবন্ধ।"
            )}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild>
              <Link to="/surah">
                <BookOpen />
                {t("Browse surahs", "সূরাগুলো দেখুন")}
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/search">
                <Search />
                {t("Search the Quran", "কুরআনে খুঁজুন")}
              </Link>
            </Button>
          </div>
          <div className="mt-8 flex w-full justify-center">
            <ContinueReading />
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl space-y-16 px-4 py-14 sm:px-6">
        {/* The next prayer beside the dua of the day; stacked on phones, prayer first. */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <NextPrayerCard />
          <DuaOfTheDay />
        </div>

        <section aria-labelledby="explore-heading">
          <SectionHeading
            id="explore-heading"
            title={t("Explore", "ঘুরে দেখুন")}
            description={t(
              "Everything on ILMIYAH, one click away. Press Ctrl+K anywhere to jump.",
              "ইলমিয়াহর সবকিছু এক ক্লিকে। যেকোনো জায়গা থেকে Ctrl+K চেপেও যেতে পারেন।"
            )}
          />
          {/* Bento: Surahs as the large tile, the other four as a 2×2 block beside it. Prayer
              times has its own card above, Quran in numbers its own strip below. */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {appPages
              .filter((page) => !notInExplore.has(page.path))
              .map((page, index) =>
                index === 0 ? (
                  <PageCard
                    key={page.path}
                    page={page}
                    featured
                    className="sm:col-span-2 lg:row-span-2"
                  />
                ) : (
                  <PageCard key={page.path} page={page} />
                )
              )}
          </div>
          <QuranNumbersCard className="mt-4" />
        </section>

        <FrequentSurahs />

        <section aria-labelledby="popular-heading">
          <SectionHeading
            id="popular-heading"
            title={t("Popular surahs", "জনপ্রিয় সূরা")}
            description={t(
              "Surahs many people read every day and every Friday.",
              "যে সূরাগুলো অনেকে প্রতিদিন ও প্রতি শুক্রবার পড়েন।"
            )}
            more={{ label: t("All 114 surahs", "১১৪টি সূরা"), link: pageByPath.surahs.link }}
          />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {POPULAR_SURAHS.slice(1).map((n) => {
              const page = surahPages[n - 1]
              return page ? (
                <li key={n}>
                  <SurahCard page={page} />
                </li>
              ) : null
            })}
          </ul>
        </section>

        <section aria-labelledby="articles-heading">
          <SectionHeading
            id="articles-heading"
            title={t("Latest articles", "সাম্প্রতিক প্রবন্ধ")}
            description={t(
              "Bangla articles from Nusus, Monthly At-Tahreek and more.",
              "নুসুস, মাসিক আত-তাহরীক ও অন্যান্য উৎস থেকে বাংলা প্রবন্ধ।"
            )}
            more={{ label: t("All articles", "সব প্রবন্ধ"), link: pageByPath.blog.link }}
          />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {postPages.slice(0, 3).map((page) => (
              <li key={page.path}>
                <PostCard page={page} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
