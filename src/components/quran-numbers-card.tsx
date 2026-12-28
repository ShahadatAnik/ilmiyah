import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { useI18n, useLocalizedPage } from "@/components/locale-provider"
import { CornerLattice, factClass, panelClass } from "@/components/page-card"
import { pageByPath } from "@/lib/pages"
import { quranStats, surahFigures } from "@/lib/quran-stats"
import { cn } from "@/lib/utils"

const longest = Math.max(...surahFigures.map((figures) => figures.words))

/** Home page strip for /quran-data: three figures over the lengths of the 114 surahs. */
export function QuranNumbersCard({ className }: { className?: string }) {
  const { t, n } = useI18n()
  const page = useLocalizedPage(pageByPath.quranData)
  const { totals } = quranStats
  const figures: [value: number, label: string][] = [
    [totals.ayahs, t("ayahs", "আয়াত")],
    [totals.words, t("words", "শব্দ")],
    [totals.letters, t("letters", "অক্ষর")],
  ]
  return (
    <Link
      {...page.link}
      className={cn(
        panelClass,
        "group flex flex-col gap-5 transition-shadow outline-none hover:ring-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50 md:flex-row md:items-center md:justify-between md:gap-10 md:p-6",
        className
      )}
    >
      <CornerLattice />
      <div className="space-y-1.5 md:max-w-sm">
        <p className={factClass}>{t("Charts & word counter", "চার্ট ও শব্দ গণনা")}</p>
        <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          {page.title}
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          />
        </h3>
        <p className="text-sm text-pretty text-muted-foreground">{page.summary}</p>
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <div aria-hidden="true" className="flex h-14 items-end gap-px">
          {surahFigures.map(({ surah, words }) => (
            <span
              key={surah.number}
              className="flex-1 rounded-t-xs bg-primary/70"
              style={{ height: `${Math.max(3, (words / longest) * 100)}%` }}
            />
          ))}
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-1">
          {figures.map(([value, label]) => (
            <div key={label} className="flex items-baseline gap-1.5">
              <dt className="order-2 text-sm text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{n(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Link>
  )
}
