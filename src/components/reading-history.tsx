import { Link } from "@tanstack/react-router"
import { ArrowRight, Flame, History, Trash2 } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { useI18n } from "@/components/locale-provider"
import { CornerLattice, factClass, panelClass } from "@/components/page-card"
import { ReadingDashboardSkeleton } from "@/components/skeletons"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { clearReadingLog, useReadingLog } from "@/hooks/use-reading-log"
import type { I18n, Locale } from "@/lib/locale"
import {
  addDays,
  type DaySummary,
  dayKey,
  displayRanges,
  type HeatmapCell,
  heatmap,
  khatmShare,
  parseRanges,
  READ_AFTER_MS,
  type ReadingStats,
  readingStats,
} from "@/lib/reading-log"
import { AYAH_COUNT, ayahId, getSurah, surahs } from "@/lib/surahs"
import { cn } from "@/lib/utils"

/** Weeks in the reading calendar: a year. */
const WEEKS = 52
const DAYS_SHOWN = 7

/** "1 day", "3 days"; "৩ দিন". */
const daysText = (count: number, { t, n }: I18n) =>
  t(`${n(count)} ${count === 1 ? "day" : "days"}`, `${n(count)} দিন`)
/** "0.1%", "6.6%", "42%". */
const percent = (share: number, { n }: I18n) =>
  n(`${(share * 100).toFixed(share > 0 && share < 0.1 ? 1 : 0).replace(/\.0$/, "")}%`)

/** "12 min", "1 h 5 min", or "under a minute". */
function duration(seconds: number, { t, n }: I18n): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 1) return t("under a minute", "এক মিনিটের কম")
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return n(
    [h ? `${h} ${t("h", "ঘণ্টা")}` : "", m ? `${m} ${t("min", "মিনিট")}` : ""]
      .filter(Boolean)
      .join(" ")
  )
}

const parseKey = (key: string) => {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(y as number, (m as number) - 1, d)
}
const longDate = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short" })
const longDateBn = new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "long" })
const formatDate = (key: string, { locale }: I18n) =>
  (locale === "bn" ? longDateBn : longDate).format(parseKey(key))
const shortMonth: Record<Locale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en", { month: "short" }),
  bn: new Intl.DateTimeFormat("bn-BD", { month: "short" }),
}

/** "Today", "Yesterday", or "Mon, 18 Nov". */
function dayLabel(key: string, today: Date, i: I18n): string {
  if (key === dayKey(today)) return i.t("Today", "আজ")
  if (key === dayKey(addDays(today, 1))) return i.t("Yesterday", "গতকাল")
  return formatDate(key, i)
}

/** The reader's statistics, or null while prerendering and hydrating. */
function useReadingStats(): { stats: ReadingStats; today: Date } | null {
  const log = useReadingLog()
  const today = useMemo(() => new Date(), [])
  return useMemo(() => (log ? { stats: readingStats(log, today), today } : null), [log, today])
}

/**
 * The reader's most-read surahs (by days with any reading), most first; null while
 * prerendering and hydrating, and empty for a reader with no history yet.
 */
export function useFrequentSurahs(limit: number): ReadingStats["frequency"] | null {
  const data = useReadingStats()
  return useMemo(() => (data ? data.stats.frequency.slice(0, limit) : null), [data, limit])
}

// ---------- the line on the Continue reading card ----------

/**
 * One line under "Continue reading" on the home page: streak, ayahs read and Khatm share,
 * with a link to the full history. The prerendered line is the plain link, so the card keeps
 * its height when the numbers arrive.
 */
export function ReadingStrip() {
  const i = useI18n()
  const { t, n } = i
  const data = useReadingStats()
  const stats = data?.stats
  const summary = !stats
    ? null
    : stats.daysActive === 0
      ? t(
          `No reading yet. An ayah counts after ${READ_AFTER_MS / 1000} seconds on screen.`,
          `এখনো পড়া শুরু হয়নি। কোনো আয়াত ${n(READ_AFTER_MS / 1000)} সেকেন্ড স্ক্রিনে থাকলে পড়া হিসেবে গণ্য হয়।`
        )
      : [
          stats.currentStreak > 0
            ? t(
                `${daysText(stats.currentStreak, i)} streak`,
                `টানা ${daysText(stats.currentStreak, i)}`
              )
            : null,
          t(`${i.ayahs(stats.covered)} read`, `${i.ayahs(stats.covered)} পড়া হয়েছে`),
          t(
            `${percent(khatmShare(stats.covered), i)} of the Quran`,
            `কুরআনের ${percent(khatmShare(stats.covered), i)}`
          ),
        ]
          .filter(Boolean)
          .join(" · ")

  return (
    <div className="flex items-center gap-3 border-t border-border/60 px-4 py-2.5 text-xs">
      {stats && stats.currentStreak > 0 ? (
        <Flame className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
      ) : (
        <History className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      )}
      {summary ? (
        <span className="min-w-0 flex-1 truncate text-muted-foreground">{summary}</span>
      ) : (
        <span className="flex min-w-0 flex-1 items-center" aria-busy="true">
          <Skeleton className="h-3 w-44 max-w-full" />
        </span>
      )}
      <Link
        to="/history"
        className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
      >
        {t("History", "ইতিহাস")}
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  )
}

// ---------- the history page ----------

/** A headline number with its label and a line of context. */
function StatTile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className={cn(panelClass, "p-4 sm:p-5")}>
      <CornerLattice className="size-32" />
      <p className={factClass}>{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
    </div>
  )
}

/** Sequential steps of the brand emerald, from no reading to the most. */
const LEVEL_CLASS = [
  "bg-muted",
  "bg-primary/25",
  "bg-primary/45",
  "bg-primary/70",
  "bg-primary",
] as const

/** Columns a month name needs so the next one doesn't run into it. */
const LABEL_COLUMNS = 3

/**
 * A month name over each week that starts a new month, or "". A name is left out when it
 * would sit within LABEL_COLUMNS of the next one (say, the first column is the last week of a
 * month), so names never overlap.
 */
function monthLabels(columns: HeatmapCell[][], locale: Locale): string[] {
  const months = columns.map((column) => parseKey(column[0]?.date ?? "").getMonth())
  const starts = months.flatMap((month, i) => (i === 0 || month !== months[i - 1] ? [i] : []))
  const labels = columns.map(() => "")
  starts.forEach((start, i) => {
    const next = starts[i + 1] ?? Number.POSITIVE_INFINITY
    if (next - start >= LABEL_COLUMNS) {
      labels[start] = shortMonth[locale].format(parseKey(columns[start]?.[0]?.date ?? ""))
    }
  })
  return labels
}

/**
 * The last weeks as a calendar grid (Saturday at the top), shaded by ayahs read per day. On
 * narrow screens it scrolls sideways and starts at the most recent week.
 */
function ReadingCalendar({ columns, today }: { columns: HeatmapCell[][]; today: Date }) {
  const i = useI18n()
  const { t, ayahs } = i
  const [hovered, setHovered] = useState<HeatmapCell | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = scroller.current
    if (element) element.scrollLeft = element.scrollWidth
  }, [])
  const active = columns.flat().filter((c) => !c.future && c.ayahs > 0).length

  return (
    <div className={panelClass}>
      <CornerLattice />
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className={factClass}>{t("Past year", "গত এক বছর")}</h2>
        {/* Readout for the day under the pointer: the chart's tooltip, without covering it. */}
        <p className="text-xs text-muted-foreground tabular-nums">
          {hovered
            ? `${dayLabel(hovered.date, today, i)}: ${hovered.ayahs ? ayahs(hovered.ayahs) : t("no reading", "পড়া হয়নি")}`
            : t(`${daysText(active, i)} with reading`, `${daysText(active, i)} পড়া হয়েছে`)}
        </p>
      </div>
      <div ref={scroller} className="mt-4 overflow-x-auto pb-1">
        <div
          role="img"
          aria-label={t(
            `Reading calendar: ${daysText(active, i)} with reading in the past year. The day-by-day list below has the details.`,
            `পাঠের ক্যালেন্ডার: গত এক বছরে ${daysText(active, i)} পড়া হয়েছে। বিস্তারিত নিচের দিনভিত্তিক তালিকায়।`
          )}
          className="inline-flex flex-col gap-1"
        >
          {/* Month names over the first week of each month. */}
          <div className="flex gap-1" aria-hidden="true">
            {monthLabels(columns, i.locale).map((label, index) => (
              <span
                key={columns[index]?.[0]?.date}
                className="w-3.5 text-3xs whitespace-nowrap text-muted-foreground"
              >
                {label}
              </span>
            ))}
          </div>
          <div className="flex gap-1" onPointerLeave={() => setHovered(null)}>
            {columns.map((column) => (
              <div key={column[0]?.date} className="flex flex-col gap-1">
                {column.map((cell) => (
                  <span
                    key={cell.date}
                    onPointerEnter={() => setHovered(cell.future ? null : cell)}
                    className={cn(
                      "size-3.5 rounded-xs transition-shadow hover:ring-2 hover:ring-foreground/40",
                      cell.future ? "invisible" : LEVEL_CLASS[cell.level]
                    )}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div
        className="mt-3 flex items-center gap-1.5 text-2xs text-muted-foreground"
        aria-hidden="true"
      >
        {t("Less", "কম")}
        {LEVEL_CLASS.map((level) => (
          <span key={level} className={cn("size-3 rounded-xs", level)} />
        ))}
        {t("More", "বেশি")}
      </div>
    </div>
  )
}

/** Surahs read on the most days, as ranked bars in one hue. */
function MostRead({ frequency }: { frequency: ReadingStats["frequency"] }) {
  const i = useI18n()
  const { t, n, surahName, ayahs } = i
  const top = frequency.slice(0, 6)
  const most = top[0]?.days ?? 1
  return (
    <div className={panelClass}>
      <CornerLattice />
      <h2 className={factClass}>{t("Most-read surahs", "সবচেয়ে বেশি পড়া সূরা")}</h2>
      <p className="text-xs text-muted-foreground">
        {t("Days with any reading of the surah", "যত দিন সূরাটির কিছু অংশ পড়া হয়েছে")}
      </p>
      <ol className="mt-4 space-y-3.5">
        {top.map(({ surah: number, days, covered }) => {
          const surah = getSurah(number)
          if (!surah) return null
          return (
            <li key={number}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <Link
                  to="/surah/$number"
                  params={{ number: String(number) }}
                  className="min-w-0 truncate font-medium hover:underline"
                >
                  {n(number)}. {surahName(surah)}
                </Link>
                <span className="ml-auto shrink-0 text-muted-foreground tabular-nums">
                  {daysText(days, i)}
                </span>
                <span lang="ar" dir="rtl" className="w-20 shrink-0 text-right text-lg text-gold">
                  {surah.arabic}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-primary/15" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(days / most) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {covered === surah.ayahs
                  ? t("Every ayah read", "সব আয়াত পড়া হয়েছে")
                  : t(
                      `${ayahs(covered)} of ${surah.ayahs} read`,
                      `${ayahs(surah.ayahs)}ের মধ্যে ${n(covered)}টি পড়া হয়েছে`
                    )}
              </p>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** Each day newest first: the surahs and ayah ranges read, and roughly how long. */
function DayLog({ days, today }: { days: DaySummary[]; today: Date }) {
  const i = useI18n()
  const { t, n, surahName, ayahs } = i
  const [shown, setShown] = useState(DAYS_SHOWN)
  return (
    <div className={panelClass}>
      <CornerLattice />
      <h2 className={factClass}>{t("Day by day", "দিনে দিনে")}</h2>
      <ol className="mt-2 divide-y divide-border/60">
        {days.slice(0, shown).map((day) => (
          <li key={day.date} className="py-3">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span className="font-medium">{dayLabel(day.date, today, i)}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {ayahs(day.ayahs)} · {duration(day.seconds, i)}
              </span>
            </p>
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm">
              {day.entries.map(({ surah: number, ranges }) => {
                const surah = getSurah(number)
                return (
                  <li key={number}>
                    <Link
                      to="/surah/$number"
                      params={{ number: String(number) }}
                      hash={ayahId(parseRanges(ranges)[0] ?? 1)}
                      className="hover:underline"
                    >
                      {surah ? surahName(surah) : ""}{" "}
                      <span className="text-muted-foreground tabular-nums">
                        {n(displayRanges(ranges))}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
      </ol>
      {days.length > shown ? (
        <Button variant="ghost" size="sm" onClick={() => setShown((count) => count + 14)}>
          {t(
            `Show earlier days (${days.length - shown} more)`,
            `আগের দিনগুলো দেখুন (আরও ${n(days.length - shown)})`
          )}
        </Button>
      ) : null}
    </div>
  )
}

/** "Clear history", with a confirmation. Hidden while there's nothing to clear. */
export function ClearHistory() {
  const i = useI18n()
  const { t } = i
  const data = useReadingStats()
  // Hidden before the first paint for a reader with no history (src/lib/prepaint.ts).
  if (!data) return <Skeleton data-needs-history="" className="h-8 w-32 rounded-lg" />
  const days = data.stats.daysActive
  if (!days) return null
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Trash2 />
          {t("Clear history", "ইতিহাস মুছুন")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Clear your reading history?", "পাঠের ইতিহাস মুছে ফেলবেন?")}</DialogTitle>
          <DialogDescription>
            {t(
              `This removes ${daysText(days, i)} of reading from this browser, including your streak and Khatm progress. It can't be undone. Your place in the current surah (Continue reading) is kept.`,
              `এই ব্রাউজার থেকে ${daysText(days, i)}ের পাঠ মুছে যাবে, টানা পড়ার হিসাব ও খতমের অগ্রগতিসহ। এটি আর ফেরানো যাবে না। যে সূরাটি পড়ছেন সেখানে আপনার জায়গা থেকে যাবে।`
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t("Keep it", "রেখে দিন")}</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="destructive" onClick={clearReadingLog}>
              {t("Clear history", "ইতিহাস মুছুন")}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The history page for a reader who hasn't read anything yet. */
function EmptyHistory() {
  const { t } = useI18n()
  return (
    <div className={cn(panelClass, "flex items-start gap-3 text-sm text-muted-foreground")}>
      <CornerLattice />
      <History className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
      <p>
        {t(
          "Nothing here yet. Read any surah and your history builds up on this page: your streak, how much of the Quran you've covered, the surahs you return to most, and a day-by-day log.",
          "এখানে এখনো কিছু নেই। যেকোনো সূরা পড়ুন, এই পাতায় আপনার ইতিহাস জমতে থাকবে: টানা কত দিন পড়ছেন, কুরআনের কতটা পড়া হলো, কোন সূরায় বেশি ফেরেন, আর দিনভিত্তিক তালিকা।"
        )}{" "}
        <Link to="/surah" className="font-medium text-primary hover:underline">
          {t("Browse surahs", "সূরাগুলো দেখুন")}
        </Link>
      </p>
    </div>
  )
}

/**
 * The full history: totals and streaks, Khatm progress, a calendar of the last weeks, the
 * most-read surahs and a day-by-day log. It renders once this browser's log has been read
 * (never in prerendered HTML), so it never shows numbers that aren't the reader's.
 */
export function ReadingDashboard() {
  const i = useI18n()
  const { t, n } = i
  const data = useReadingStats()
  const columns = useMemo(() => (data ? heatmap(data.stats, data.today, WEEKS) : []), [data])
  if (!data) {
    // Before the log is read (and in the prerendered page): the empty state and the dashboard's
    // skeleton, and the pre-paint script shows the one that applies (src/lib/prepaint.ts).
    return (
      <>
        <div data-no-history="">
          <EmptyHistory />
        </div>
        <div data-needs-history="">
          <ReadingDashboardSkeleton />
        </div>
      </>
    )
  }

  const { stats, today } = data

  if (stats.daysActive === 0) {
    return (
      <>
        <div>
          <EmptyHistory />
        </div>
        {null}
      </>
    )
  }

  const share = khatmShare(stats.covered)
  const firstDay = stats.days.at(-1)?.date ?? dayKey(today)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          label={t("Ayahs read", "পড়া আয়াত")}
          value={n(stats.covered)}
          note={t(`${percent(share, i)} of the Quran`, `কুরআনের ${percent(share, i)}`)}
        />
        <StatTile
          label={t("Days active", "পড়ার দিন")}
          value={n(stats.daysActive)}
          note={t(`since ${formatDate(firstDay, i)}`, `${formatDate(firstDay, i)} থেকে`)}
        />
        <StatTile
          label={t("Current streak", "টানা পড়া")}
          value={daysText(stats.currentStreak, i)}
          note={t(
            `Longest: ${daysText(stats.longestStreak, i)}`,
            `সর্বোচ্চ: ${daysText(stats.longestStreak, i)}`
          )}
        />
        <StatTile
          label={t("Surahs completed", "সম্পূর্ণ পড়া সূরা")}
          value={n(stats.surahsComplete)}
          note={t(`of ${surahs.length}, every ayah read`, `${n(surahs.length)}টির মধ্যে, সব আয়াতসহ`)}
        />
      </div>

      <div className={panelClass}>
        <CornerLattice className="size-64" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className={factClass}>{t("Khatm progress", "খতমের অগ্রগতি")}</h2>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
              {t(
                `${n(stats.covered)} of ${n(AYAH_COUNT)} ayahs`,
                `${n(AYAH_COUNT)} আয়াতের মধ্যে ${n(stats.covered)}`
              )}{" "}
              · {percent(share, i)}
            </p>
          </div>
          {/* Amiri sits low in its line box; .arabic-glyph-centred lifts it onto the line. */}
          <span
            aria-hidden="true"
            lang="ar"
            dir="rtl"
            className="flex h-12 items-center text-4xl text-gold"
          >
            <span className="arabic-glyph-centred">خَتْم</span>
          </span>
        </div>
        {/* The figures above say the same in text; the bar is their picture. */}
        <div aria-hidden="true" className="mt-3 h-2 rounded-full bg-primary/15">
          <div
            className="h-full rounded-full bg-linear-to-r from-primary to-gold"
            style={{ width: `${share > 0 ? Math.max(share * 100, 0.5) : 0}%` }}
          />
        </div>
      </div>

      <ReadingCalendar columns={columns} today={today} />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
        <MostRead frequency={stats.frequency} />
        <DayLog days={stats.days} today={today} />
      </div>
    </div>
  )
}
