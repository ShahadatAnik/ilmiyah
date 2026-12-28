import { createFileRoute, Link, notFound } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { DuaPlayButton, DuaReader } from "@/components/dua-reader"
import { useI18n } from "@/components/locale-provider"
import { SurahNumber } from "@/components/page-card"
import { PageGuide } from "@/components/page-guide"
import { PageLayout } from "@/components/page-layout"
import { ArabicNameAside, HeaderFacts, ReadingActions } from "@/components/reading-header"
import { DuaSkeleton } from "@/components/skeletons"
import { duaCategory } from "@/content/duas"
import { duaReference } from "@/lib/duas"
import { type DuaPage, getDuaPage, pageByPath } from "@/lib/pages"
import { localizePage, speakerBn } from "@/lib/pages-bn"
import { pageSeo } from "@/lib/seo"
import { ayahId } from "@/lib/surahs"

/** Registry entry for the URL segment, or a 404. */
function duaPageFor(slug: string): DuaPage {
  const page = getDuaPage(slug)
  if (!page) throw notFound()
  return page
}

export const Route = createFileRoute("/duas/$slug")({
  loader: ({ params }) => {
    duaPageFor(params.slug)
  },
  head: ({ params, match }) => {
    const page = getDuaPage(params.slug)
    return page ? pageSeo(page, match.context.locale) : {}
  },
  component: DuaRoute,
  pendingComponent: DuaSkeleton,
})

/** Laid out like a surah page: same header, same ayah list, with a link to the full surah. */
function DuaRoute() {
  const { slug } = Route.useParams()
  const { locale, t, n, surahName, ayahs } = useI18n()
  const page = localizePage(duaPageFor(slug), locale)
  const { dua, surah } = page
  const category = duaCategory(dua.category)
  const facts = [
    `${surahName(surah)} ${n(duaReference(dua))}`,
    t(category.title, category.titleBn),
    ayahs(dua.to - dua.from + 1),
    ...(dua.saidBy ? [t(`The dua of ${dua.saidBy}`, `দোয়া করেছেন ${speakerBn(dua.saidBy)}`)] : []),
  ]

  return (
    <PageLayout
      trail={[{ label: t("Duas", "দোয়া"), link: pageByPath.duas.link }]}
      crumb={page.title}
      title={page.title}
      media={<SurahNumber n={surah.number} className="size-12 text-base" />}
      description={
        locale === "en" ? <span lang="bn">{dua.titleBn}</span> : t(category.title, category.titleBn)
      }
      meta={<HeaderFacts label={t("About this dua", "দোয়াটি সম্পর্কে")} facts={facts} />}
      titleAside={<ArabicNameAside text={surah.arabic} />}
      actions={
        <ReadingActions arabic={surah.arabic}>
          <DuaPlayButton dua={dua} className="w-full md:w-auto" />
        </ReadingActions>
      }
      width="reading"
    >
      <DuaReader dua={dua} />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4 text-sm">
        {dua.startsAtWord ? (
          <p className="text-muted-foreground">
            {t(
              "The dua is part of a longer ayah: its words are in full colour.",
              "দোয়াটি একটি বড় আয়াতের অংশ: দোয়ার শব্দগুলো গাঢ় রঙে দেখানো।"
            )}
          </p>
        ) : (
          <span />
        )}
        <Link
          to="/surah/$number"
          params={{ number: String(surah.number) }}
          hash={ayahId(dua.from)}
          className="group inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
        >
          {t(
            `Read in context in Surah ${surah.name}`,
            `আগে-পরের আয়াতসহ পড়ুন: সূরা ${surahName(surah)}`
          )}
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </div>
      <PageGuide page={page} />
    </PageLayout>
  )
}
