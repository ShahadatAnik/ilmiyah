import { createFileRoute } from "@tanstack/react-router"
import { SearchX, X } from "lucide-react"
import { useEffect, useId } from "react"
import { useI18n, useLocalizedPage } from "@/components/locale-provider"
import { SurahCard } from "@/components/page-card"
import { IconTile, PageLayout } from "@/components/page-layout"
import { SurahListSkeleton } from "@/components/skeletons"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { usePersistedState } from "@/hooks/use-persisted-state"
import { pageByPath, surahPages } from "@/lib/pages"
import { prepaintConfig } from "@/lib/prepaint"
import { filterSurahs } from "@/lib/search"
import { indexSeo } from "@/lib/seo"

const registered = pageByPath.surahs
type Revelation = "all" | "Meccan" | "Medinan"

export const Route = createFileRoute("/surah/")({
  head: ({ match }) => indexSeo(registered, surahPages, match.context.locale),
  component: SurahIndex,
  pendingComponent: SurahListSkeleton,
})

function SurahIndex() {
  const { t, n } = useI18n()
  const page = useLocalizedPage(registered)
  const [query, setQuery, queryRestored] = usePersistedState("surah-filter", "", (v) =>
    typeof v === "string" ? v : undefined
  )
  const [revelation, setRevelation, revelationRestored] = usePersistedState<Revelation>(
    "surah-revelation",
    "all",
    (v) => (v === "all" || v === "Meccan" || v === "Medinan" ? v : undefined)
  )
  const inputId = useId()
  const matches = filterSurahs(query).filter(
    (s) => revelation === "all" || s.revelation === revelation
  )
  const restored = queryRestored && revelationRestored
  const filtered = query.trim() !== "" || revelation !== "all"
  const matchKey = matches.map((s) => s.number).join(",")

  // Remember which surahs the filter shows, so on the next visit the pre-paint script can show
  // just those from the first paint (src/lib/prepaint.ts).
  useEffect(() => {
    if (!restored) return
    try {
      const key = prepaintConfig.surahMatches
      if (filtered) localStorage.setItem(key, JSON.stringify(matchKey.split(",").map(Number)))
      else localStorage.removeItem(key)
    } catch {
      // Storage blocked: the list is hidden until the filter applies instead.
    }
  }, [restored, filtered, matchKey])

  return (
    <PageLayout
      crumb={page.title}
      title={t("The 114 surahs of the Quran", "কুরআনের ১১৪টি সূরা")}
      description={page.description}
      media={<IconTile icon={page.icon} />}
    >
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label htmlFor={inputId} className="sr-only">
          {t("Filter surahs", "সূরা বাছাই করুন")}
        </label>
        <div className="relative w-full sm:max-w-sm">
          <Input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t(
              "Name, meaning or number (e.g. fatiha, cow, 36)",
              "নাম, অর্থ বা নম্বর (যেমন ফাতিহা, গাভী, ৩৬)"
            )}
            className="h-10 pr-9"
            autoComplete="off"
          />
          {query ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("Clear filter", "লেখা মুছুন")}
              className="absolute top-1/2 right-1.5 -translate-y-1/2"
              onClick={() => setQuery("")}
            >
              <X />
            </Button>
          ) : null}
        </div>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label={t("Revelation place", "নাযিলের স্থান")}
          value={revelation}
          onValueChange={(value) => value && setRevelation(value as Revelation)}
        >
          <ToggleGroupItem value="all">{t("All", "সব")}</ToggleGroupItem>
          <ToggleGroupItem value="Meccan">{t("Meccan", "মাক্কী")}</ToggleGroupItem>
          <ToggleGroupItem value="Medinan">{t("Medinan", "মাদানী")}</ToggleGroupItem>
        </ToggleGroup>
        <p
          aria-live="polite"
          className="text-sm text-muted-foreground sm:ml-auto sm:w-36 sm:text-right"
        >
          {matches.length === 114
            ? t("114 surahs", "১১৪টি সূরা")
            : t(`${matches.length} of 114 surahs`, `১১৪টির মধ্যে ${n(matches.length)}টি সূরা`)}
        </p>
      </div>

      {matches.length > 0 ? (
        // A saved filter will shorten the list: until it applies, the list is hidden before the
        // first paint (styles.css, pre-paint layout) instead of showing all 114 and then jumping.
        <ol
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          data-surah-list={restored ? undefined : ""}
        >
          {matches.map((surah) => {
            const surahPage = surahPages[surah.number - 1]
            return surahPage ? (
              <li key={surah.number} data-surah={surah.number}>
                <SurahCard page={surahPage} />
              </li>
            ) : null
          })}
        </ol>
      ) : (
        <Empty className="rounded-xl ring-1 ring-foreground/10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX />
            </EmptyMedia>
            <EmptyTitle>
              {t(`No surah matches “${query}”`, `“${query}” দিয়ে কোনো সূরা মেলেনি`)}
            </EmptyTitle>
            <EmptyDescription>
              {t(
                "Try another spelling, an English meaning such as “cave”, or a number from 1 to 114.",
                "অন্য বানান, “গুহা”-র মতো কোনো অর্থ, অথবা ১ থেকে ১১৪-এর একটি নম্বর লিখে দেখুন।"
              )}
            </EmptyDescription>
          </EmptyHeader>
          <Button
            variant="outline"
            onClick={() => {
              setQuery("")
              setRevelation("all")
            }}
          >
            {t("Show all surahs", "সব সূরা দেখান")}
          </Button>
        </Empty>
      )}
    </PageLayout>
  )
}
