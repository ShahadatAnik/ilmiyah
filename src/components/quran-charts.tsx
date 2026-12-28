import { Link } from "@tanstack/react-router"
import { ChevronDown } from "lucide-react"
import { type PointerEvent, type ReactNode, useId, useState } from "react"
import { useI18n } from "@/components/locale-provider"
import { CornerLattice, panelClass } from "@/components/page-card"
import { niceScale } from "@/lib/chart-scale"
import { type SumSplit, splitSums, surahSums } from "@/lib/quran-patterns"
import { type SurahFigures, surahFigures, surahFiguresByRevelation } from "@/lib/quran-stats"
import type { Revelation, Surah } from "@/lib/surahs"
import { cn } from "@/lib/utils"

/**
 * The charts of /quran-data, in plain HTML: thin columns, bars and dots placed in percent, so
 * they are in the prerendered page and fit any width. Pointing at a mark (or tapping it) shows
 * its figures; the same figures are in a table under the chart, which is what screen readers
 * get (the drawings are role="img").
 */

/** One colour per place of revelation, in every chart. */
const placeColour: Record<Revelation, string> = { Meccan: "bg-chart-1", Medinan: "bg-chart-2" }

// ---------- frame ----------

interface ChartPanelProps {
  title: string
  description: ReactNode
  /** Switches above the chart. */
  controls?: ReactNode
  /** The figures as a table, folded away. */
  table?: ReactNode
  className?: string
  children: ReactNode
}

export function ChartPanel({
  title,
  description,
  controls,
  table,
  className,
  children,
}: ChartPanelProps) {
  const { t } = useI18n()
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn(panelClass, "sm:p-6", className)}>
      <CornerLattice />
      <h2 id={id} className="font-heading text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <p className="mt-1 max-w-prose text-sm text-pretty text-muted-foreground">{description}</p>
      {controls ? <div className="mt-4 flex flex-wrap items-center gap-3">{controls}</div> : null}
      <div className="mt-5">{children}</div>
      {table ? (
        <details className="group mt-4 border-t border-border/60 pt-3">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium outline-none select-none focus-visible:underline [&::-webkit-details-marker]:hidden">
            <ChevronDown
              aria-hidden="true"
              className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
            {t("Show as a table", "ছক আকারে দেখুন")}
          </summary>
          <div className="mt-3 max-h-96 overflow-auto">{table}</div>
        </details>
      ) : null}
    </section>
  )
}

/** A plain table of figures: the first column is the row's name, the rest are right-aligned. */
export function FigureTable({
  head,
  rows,
}: {
  head: readonly string[]
  rows: readonly { key: string | number; cells: readonly ReactNode[] }[]
}) {
  return (
    <table className="w-full text-sm tabular-nums">
      <thead className="sticky top-0 bg-card">
        <tr className="text-xs text-muted-foreground">
          {head.map((label, i) => (
            <th
              key={label}
              scope="col"
              className={cn("px-2 py-2 font-medium", i === 0 ? "text-left" : "text-right")}
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className="border-t border-border/50">
            {row.cells.map((cell, i) =>
              i === 0 ? (
                <th key={head[i]} scope="row" className="px-2 py-1.5 text-left font-medium">
                  {cell}
                </th>
              ) : (
                <td key={head[i]} className="px-2 py-1.5 text-right">
                  {cell}
                </td>
              )
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function PlaceLegend() {
  const { revelation } = useI18n()
  return (
    <Legend
      items={(["Meccan", "Medinan"] as const).map((place) => ({
        label: revelation(place),
        colour: placeColour[place],
      }))}
    />
  )
}

function Legend({ items }: { items: readonly { label: string; colour: string }[] }) {
  return (
    <ul className="flex gap-4 text-xs text-muted-foreground">
      {items.map(({ label, colour }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("size-2.5 rounded-xs", colour)} />
          {label}
        </li>
      ))}
    </ul>
  )
}

// ---------- shared pieces of a plot ----------

/** The plotting area: grid lines with their values, and whatever is drawn on them. */
function Plot({
  top,
  step,
  label,
  className,
  children,
  ...handlers
}: {
  top: number
  step: number
  /** What the chart shows, for screen readers. */
  label: string
  className?: string
  children: ReactNode
  onPointerMove?: (event: PointerEvent<HTMLDivElement>) => void
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void
  onPointerLeave?: (event: PointerEvent<HTMLDivElement>) => void
}) {
  const { n } = useI18n()
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("relative ml-12 h-56", className)}
      {...handlers}
    >
      {ticks.map((tick) => (
        <div
          key={tick}
          className={cn(
            "pointer-events-none absolute inset-x-0 border-t",
            tick === 0 ? "border-foreground/25" : "border-foreground/10"
          )}
          style={{ bottom: `${(tick / top) * 100}%` }}
        >
          <span className="absolute right-full mr-2 -translate-y-1/2 text-2xs text-muted-foreground tabular-nums">
            {n(tick)}
          </span>
        </div>
      ))}
      {children}
    </div>
  )
}

/** The figures of the mark at `x`, `y` (percent of the plot); it never leaves the plot. */
function Tip({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute z-10 w-max max-w-56 rounded-lg bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md ring-1 ring-foreground/10"
      style={{
        left: `${x}%`,
        transform: `translateX(-${x}%)`,
        bottom: `calc(${Math.min(y, 78)}% + 0.5rem)`,
      }}
    >
      {children}
    </div>
  )
}

/** A tooltip's text: the value first, then what it is of. */
function TipText({ value, children }: { value: string; children: ReactNode }) {
  return (
    <>
      <p className="text-sm font-semibold tabular-nums">{value}</p>
      <div className="text-muted-foreground">{children}</div>
    </>
  )
}

/** Marks other than the one pointed at step back. */
const dimmed = (active: number | null, index: number) =>
  active !== null && active !== index && "opacity-40"

/** Positions along the 114 surahs that get a label. */
const SURAH_TICKS = [1, 20, 40, 60, 80, 100, 114]
const COUNT = surahFigures.length
/** The middle of the nth of 114 slots, in percent. */
const slot = (position: number) => ((position - 0.5) / COUNT) * 100

function SurahAxis({ caption }: { caption: string }) {
  const { n } = useI18n()
  return (
    <div aria-hidden="true" className="ml-12 text-2xs text-muted-foreground tabular-nums">
      <div className="relative mt-1.5 h-4">
        {SURAH_TICKS.map((position) => (
          <span
            key={position}
            className="absolute -translate-x-1/2"
            style={{ left: `${slot(position)}%` }}
          >
            {n(position)}
          </span>
        ))}
      </div>
      <p className="mt-0.5 text-center">{caption}</p>
    </div>
  )
}

/** Wide charts scroll sideways on phones, with room above for the tooltip. */
function Scroller({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <div className="min-w-160 pt-8 pr-2">{children}</div>
    </div>
  )
}

// ---------- one column per surah ----------

export type SurahOrder = "mushaf" | "revelation"

/**
 * A column for each of the 114 surahs, coloured by place of revelation unless told otherwise. Selecting one opens the
 * surah; on a touch screen the first tap shows its figures and the second opens it.
 */
export function SurahColumns({
  figureOf,
  order = "mushaf",
  label,
  unit,
  colourOf = ({ surah }) => placeColour[surah.revelation],
  detail,
}: {
  figureOf: (figures: SurahFigures) => number
  order?: SurahOrder
  label: string
  /** "286 ayahs" */
  unit: (value: number) => string
  colourOf?: (figures: SurahFigures) => string
  /** The tooltip's last lines, instead of the place and order of revelation. */
  detail?: (figures: SurahFigures) => ReactNode
}) {
  const { t, n, surahName, revelation } = useI18n()
  const [active, setActive] = useState<number | null>(null)
  const items = order === "mushaf" ? surahFigures : surahFiguresByRevelation
  const { top, step } = niceScale(Math.max(...items.map(figureOf)))
  const current = active === null ? undefined : items[active]

  return (
    <Scroller>
      <Plot
        top={top}
        step={step}
        label={label}
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
      >
        <div className="absolute inset-0 flex">
          {items.map((figures, index) => (
            <Link
              key={figures.surah.number}
              to="/surah/$number"
              params={{ number: String(figures.surah.number) }}
              preload={false}
              // The table under the chart has the same links for keyboards and screen readers.
              tabIndex={-1}
              className="flex h-full flex-1 items-end px-px"
              onPointerEnter={(event) => event.pointerType === "mouse" && setActive(index)}
              onClick={(event) => {
                if (active === index) return
                event.preventDefault()
                setActive(index)
              }}
            >
              <span
                className={cn(
                  "block w-full rounded-t-sm",
                  colourOf(figures),
                  dimmed(active, index)
                )}
                style={{ height: `${(figureOf(figures) / top) * 100}%` }}
              />
            </Link>
          ))}
        </div>
        {current && active !== null ? (
          <Tip x={slot(active + 1)} y={(figureOf(current) / top) * 100}>
            <TipText value={unit(figureOf(current))}>
              <p>
                {n(current.surah.number)}. {surahName(current.surah)}
              </p>
              {detail ? (
                detail(current)
              ) : (
                <p>
                  {revelation(current.surah.revelation)} ·{" "}
                  {t(
                    `revealed ${current.surah.revelationOrder} of 114`,
                    `নাযিলের ক্রমে ${n(current.surah.revelationOrder)}`
                  )}
                </p>
              )}
            </TipText>
          </Tip>
        ) : null}
      </Plot>
      <SurahAxis
        caption={
          order === "mushaf" ? t("Surah number", "সূরা নম্বর") : t("Order of revelation", "নাযিলের ক্রম")
        }
      />
    </Scroller>
  )
}

/** Every surah's figures as a table, with links to the surahs. */
export function SurahTable() {
  const { t, n, surahName, revelation } = useI18n()
  return (
    <FigureTable
      head={[
        t("Surah", "সূরা"),
        t("Place", "স্থান"),
        t("Revealed", "নাযিলের ক্রম"),
        t("Ayahs", "আয়াত"),
        t("Words", "শব্দ"),
        t("Letters", "অক্ষর"),
        t("Words per ayah", "আয়াতপ্রতি শব্দ"),
      ]}
      rows={surahFigures.map(({ surah, ayahs, words, letters, wordsPerAyah }) => ({
        key: surah.number,
        cells: [
          <SurahLink key="surah" surah={surah}>
            {n(surah.number)}. {surahName(surah)}
          </SurahLink>,
          revelation(surah.revelation),
          n(surah.revelationOrder),
          n(ayahs),
          n(words),
          n(letters),
          n(wordsPerAyah.toFixed(1)),
        ],
      }))}
    />
  )
}

export function SurahLink({ surah, children }: { surah: Surah; children: ReactNode }) {
  return (
    <Link
      to="/surah/$number"
      params={{ number: String(surah.number) }}
      preload={false}
      className="whitespace-nowrap hover:underline"
    >
      {children}
    </Link>
  )
}

// ---------- surah number + ayahs ----------

const splitColour = { yes: "bg-chart-4", no: "bg-chart-5" }

/**
 * Each surah's number added to its ayahs, the 114 totals split in two by colour. The tooltip
 * adds both halves up as far as the surah pointed at; under the chart are the full sums.
 */
export function SurahSumColumns({
  split,
  names,
  notes,
}: {
  split: SumSplit
  /** What the halves are called: the ones that are even (or repeated), then the others. */
  names: { yes: string; no: string }
  /** What each full sum is equal to. */
  notes: { yes: string; no: string }
}) {
  const { t, n } = useI18n()
  const halves = ["yes", "no"] as const
  const sums = splitSums(split)
  const halfOf = ({ surah }: SurahFigures) => (surahSums[surah.number - 1]?.[split] ? "yes" : "no")
  return (
    <>
      <Legend items={halves.map((half) => ({ label: names[half], colour: splitColour[half] }))} />
      <SurahColumns
        figureOf={({ surah, ayahs }) => surah.number + ayahs}
        colourOf={(figures) => splitColour[halfOf(figures)]}
        label={t(
          "Surah number plus number of ayahs, for each of the 114 surahs. The table below has every total.",
          "১১৪টি সূরার প্রতিটির নম্বর ও আয়াতসংখ্যার যোগফল। সব যোগফল নিচের ছকে আছে।"
        )}
        unit={(value) => n(value)}
        detail={({ surah, ayahs }) => {
          const soFar = splitSums(split, surah.number)
          return (
            <>
              <p>
                {n(surah.number)} + {n(ayahs)} = {n(surah.number + ayahs)}
              </p>
              {halves.map((half) => (
                <p key={half} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className={cn("size-2 rounded-xs", splitColour[half])} />
                  {t(`${names[half]} so far:`, `এ পর্যন্ত ${names[half]}:`)} {n(soFar[half].sum)}
                </p>
              ))}
            </>
          )
        }}
      />
      <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {halves.map((half) => (
          <div key={half} className="rounded-xl bg-muted/50 p-4">
            <dt className="flex items-center gap-1.5 text-sm font-medium">
              <span aria-hidden="true" className={cn("size-2.5 rounded-xs", splitColour[half])} />
              {t(
                `${names[half]}: ${sums[half].count} totals`,
                `${names[half]}: ${n(sums[half].count)}টি যোগফল`
              )}
            </dt>
            <dd className="mt-1">
              <p className="text-3xl font-semibold tracking-tight tabular-nums">
                {n(sums[half].sum)}
              </p>
              <p className="mt-1 text-sm text-pretty text-muted-foreground">{notes[half]}</p>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}

/** Every total and which halves it is in. */
export function SurahSumTable() {
  const { t, n, surahName } = useI18n()
  return (
    <FigureTable
      head={[
        t("Surah", "সূরা"),
        t("Ayahs", "আয়াত"),
        t("Number + ayahs", "নম্বর + আয়াত"),
        t("Even or odd", "জোড় না বিজোড়"),
        t("Repeated", "একাধিকবার আছে"),
      ]}
      rows={surahSums.map(({ surah, total, even, repeated }) => ({
        key: surah.number,
        cells: [
          <SurahLink key="surah" surah={surah}>
            {n(surah.number)}. {surahName(surah)}
          </SurahLink>,
          n(surah.ayahs),
          n(total),
          even ? t("Even", "জোড়") : t("Odd", "বিজোড়"),
          repeated ? t("Yes", "হ্যাঁ") : t("No", "না"),
        ],
      }))}
    />
  )
}

// ---------- average ayah length over time ----------

/**
 * A dot per surah in order of revelation, as high as its average ayah is long. The pointer
 * picks the nearest surah by its place in that order, so dots needn't be hit exactly.
 */
export function AyahLengthDots({ label }: { label: string }) {
  const { t, n, surahName, revelation } = useI18n()
  const [active, setActive] = useState<number | null>(null)
  const items = surahFiguresByRevelation
  const { top, step } = niceScale(Math.max(...items.map((f) => f.wordsPerAyah)))
  const current = active === null ? undefined : items[active]

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const index = Math.floor(((event.clientX - box.left) / box.width) * COUNT)
    setActive(Math.min(COUNT - 1, Math.max(0, index)))
  }

  return (
    <div className="pt-8 pr-2">
      <Plot
        top={top}
        step={step}
        label={label}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
      >
        {active !== null ? (
          <div
            className="pointer-events-none absolute inset-y-0 border-l border-foreground/25"
            style={{ left: `${slot(active + 1)}%` }}
          />
        ) : null}
        {items.map((figures, index) => (
          <span
            key={figures.surah.number}
            className={cn(
              "pointer-events-none absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-card",
              placeColour[figures.surah.revelation],
              dimmed(active, index)
            )}
            style={{
              left: `${slot(index + 1)}%`,
              bottom: `${(figures.wordsPerAyah / top) * 100}%`,
            }}
          />
        ))}
        {current && active !== null ? (
          <Tip x={slot(active + 1)} y={(current.wordsPerAyah / top) * 100}>
            <TipText
              value={t(
                `${current.wordsPerAyah.toFixed(1)} words per ayah`,
                `আয়াতপ্রতি ${n(current.wordsPerAyah.toFixed(1))} শব্দ`
              )}
            >
              <p>
                {n(current.surah.number)}. {surahName(current.surah)}
              </p>
              <p>
                {revelation(current.surah.revelation)} ·{" "}
                {t(`revealed ${active + 1} of 114`, `নাযিলের ক্রমে ${n(active + 1)}`)}
              </p>
            </TipText>
          </Tip>
        ) : null}
      </Plot>
      <SurahAxis caption={t("Order of revelation", "নাযিলের ক্রম")} />
    </div>
  )
}

// ---------- shares ----------

export interface Share {
  label: string
  Meccan: number
  Medinan: number
}

/** Whole bars split between Meccan and Medinan, both parts labelled. */
export function ShareBars({ shares }: { shares: readonly Share[] }) {
  const { n } = useI18n()
  return (
    <ul className="space-y-5">
      {shares.map(({ label, Meccan, Medinan }) => {
        const part = (value: number) => (value / (Meccan + Medinan)) * 100
        return (
          <li key={label}>
            <p className="text-sm font-medium">{label}</p>
            <div aria-hidden="true" className="mt-1.5 flex h-4 gap-0.5">
              <span
                className={cn("rounded-l-sm", placeColour.Meccan)}
                style={{ width: `${part(Meccan)}%` }}
              />
              <span className={cn("flex-1 rounded-r-sm", placeColour.Medinan)} />
            </div>
            <p className="mt-1 flex justify-between text-xs text-muted-foreground tabular-nums">
              {[Meccan, Medinan].map((value) => (
                <span key={value}>
                  <span className="font-medium text-foreground">{n(value)}</span> ·{" "}
                  {n(`${Math.round(part(value))}%`)}
                </span>
              ))}
            </p>
          </li>
        )
      })}
    </ul>
  )
}

// ---------- ranked bars ----------

export interface RankedBar {
  key: string
  label: ReactNode
  value: number
}

/** Horizontal bars in one colour with their values at the end; `max` is the full width. */
export function RankedBars({
  items,
  max = Math.max(...items.map((item) => item.value)),
  className,
}: {
  items: readonly RankedBar[]
  max?: number
  className?: string
}) {
  const { n } = useI18n()
  return (
    <ol className={cn("space-y-2", className)}>
      {items.map(({ key, label, value }) => (
        <li
          key={key}
          className="grid break-inside-avoid grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-3 text-sm"
        >
          <span className="truncate">{label}</span>
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-3 rounded-r-sm bg-primary"
              // Room is kept at the end for the longest bar's value.
              style={{ width: `calc((100% - 3.5rem) * ${value / max})` }}
            />
            <span className="font-medium tabular-nums">{n(value)}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

// ---------- a few labelled columns ----------

export interface Column {
  key: string
  /** Under the column. */
  label: ReactNode
  value: number
  /** The tooltip's text for the value, and the line under it. */
  tip: { value: string; text: ReactNode }
}

/** Columns in one colour, labelled underneath. */
export function LabelledColumns({
  items,
  label,
  caption,
}: {
  items: readonly Column[]
  label: string
  caption?: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const { top, step } = niceScale(Math.max(...items.map((item) => item.value)))
  const current = active === null ? undefined : items[active]
  return (
    <div className="pt-8 pr-2">
      <Plot
        top={top}
        step={step}
        label={label}
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
      >
        <div className="absolute inset-0 flex">
          {items.map((item, index) => (
            <span
              key={item.key}
              className="flex h-full flex-1 items-end justify-center px-px"
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
            >
              <span
                className={cn(
                  "block w-full max-w-6 rounded-t-sm bg-primary",
                  dimmed(active, index)
                )}
                style={{ height: `${(item.value / top) * 100}%` }}
              />
            </span>
          ))}
        </div>
        {current && active !== null ? (
          <Tip x={((active + 0.5) / items.length) * 100} y={(current.value / top) * 100}>
            <TipText value={current.tip.value}>{current.tip.text}</TipText>
          </Tip>
        ) : null}
      </Plot>
      <div aria-hidden="true" className="ml-12 text-muted-foreground">
        <div className="mt-1.5 flex">
          {items.map((item) => (
            <span key={item.key} className="flex-1 text-center">
              {item.label}
            </span>
          ))}
        </div>
        {caption ? <p className="mt-1 text-center text-2xs">{caption}</p> : null}
      </div>
    </div>
  )
}
