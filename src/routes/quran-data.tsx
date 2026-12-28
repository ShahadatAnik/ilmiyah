import { createFileRoute, Link } from "@tanstack/react-router"
import { useState } from "react"
import { useI18n, useLocalizedPage } from "@/components/locale-provider"
import { CornerLattice, factClass, panelClass } from "@/components/page-card"
import { PageGuide } from "@/components/page-guide"
import { IconTile, PageLayout } from "@/components/page-layout"
import {
  AyahLengthDots,
  ChartPanel,
  FigureTable,
  LabelledColumns,
  PlaceLegend,
  RankedBars,
  ShareBars,
  SurahColumns,
  SurahLink,
  type SurahOrder,
  SurahSumColumns,
  SurahSumTable,
  SurahTable,
} from "@/components/quran-charts"
import { QuranDataSkeleton } from "@/components/skeletons"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { FormChips, WordCounter } from "@/components/word-counter"
import {
  abjadPhrases,
  patternsTalk,
  prophetNames,
  quotedGroups,
  quotedWords,
  wordMeanings,
} from "@/content/quran-data"
import { pageByPath } from "@/lib/pages"
import { abjad, abjadParts, letterValues, type SumSplit, splitSums } from "@/lib/quran-patterns"
import { quranStats } from "@/lib/quran-stats"
import { pageSeo } from "@/lib/seo"
import { ayahId, getSurah, surahs } from "@/lib/surahs"
import { cn } from "@/lib/utils"

const registered = pageByPath.quranData

export const Route = createFileRoute("/quran-data")({
  head: ({ match }) => pageSeo(registered, match.context.locale),
  component: QuranDataRoute,
  pendingComponent: QuranDataSkeleton,
})

/** The Quran's text in figures. Everything but the word counter is in the prerendered page. */
function QuranDataRoute() {
  const page = useLocalizedPage(registered)
  return (
    <PageLayout
      crumb={page.title}
      title={page.title}
      description={page.description}
      media={<IconTile icon={page.icon} />}
    >
      <div className="space-y-4">
        <Totals />
        <SurahLengths />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Places />
          <AyahLengthOverTime />
        </div>
        <Prophets />
        <Letters />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AyahLengths />
          <CommonWords />
        </div>
        <QuotedCounts />
        <SurahSums />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <LetterValues />
          <MatchingNumbers />
        </div>
        <PatternsNote />
        <Counter />
        <Method />
      </div>
      <PageGuide page={registered} />
    </PageLayout>
  )
}

function Totals() {
  const { t, n } = useI18n()
  const { totals } = quranStats
  const tiles: [value: number, label: string, note: string][] = [
    [totals.ayahs, t("Ayahs", "আয়াত"), t("in 114 surahs", "১১৪টি সূরায়")],
    [totals.words, t("Words", "শব্দ"), t("as written, by spaces", "ফাঁকা জায়গা ধরে গোনা")],
    [totals.letters, t("Letters", "অক্ষর"), t("without vowel marks", "যের-যবর বাদে")],
    [totals.forms, t("Different forms", "ভিন্ন ভিন্ন রূপ"), t("of written words", "লেখা শব্দের")],
    [totals.allah, t("“Allah”", "“আল্লাহ”"), t("with joined letters", "যুক্ত অক্ষরসহ")],
    [totals.sajdas, t("Sajdah ayahs", "সিজদার আয়াত"), t("marked in this text", "এই পাঠে চিহ্নিত")],
  ]
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {tiles.map(([value, label, note]) => (
        <li key={label} className={cn(panelClass, "p-4")}>
          <CornerLattice className="size-32" />
          <p className={factClass}>{label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{n(value)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
        </li>
      ))}
    </ul>
  )
}

type Measure = "ayahs" | "words" | "letters"

function SurahLengths() {
  const { t, n, ayahs } = useI18n()
  const [measure, setMeasure] = useState<Measure>("ayahs")
  const [order, setOrder] = useState<SurahOrder>("mushaf")
  const units: Record<Measure, (value: number) => string> = {
    ayahs,
    words: (value) => t(`${n(value)} words`, `${n(value)} শব্দ`),
    letters: (value) => t(`${n(value)} letters`, `${n(value)} অক্ষর`),
  }
  const labels: Record<Measure, string> = {
    ayahs: t("Ayahs", "আয়াত"),
    words: t("Words", "শব্দ"),
    letters: t("Letters", "অক্ষর"),
  }
  return (
    <ChartPanel
      title={t("How long each surah is", "কোন সূরা কত বড়")}
      description={t(
        "After Al-Fatihah the surahs run roughly from the longest to the shortest. In the order of revelation, the longest ones come late. Select a column to open the surah.",
        "আল-ফাতিহার পর সূরাগুলো মোটামুটি বড় থেকে ছোট ক্রমে সাজানো। নাযিলের ক্রমে দেখলে সবচেয়ে বড় সূরাগুলো শেষের দিকে। কোনো কলাম বেছে নিলে সূরাটি খুলবে।"
      )}
      controls={
        <>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-label={t("What to show", "কী দেখানো হবে")}
            value={measure}
            onValueChange={(value) => value && setMeasure(value as Measure)}
          >
            {(["ayahs", "words", "letters"] as const).map((value) => (
              <ToggleGroupItem key={value} value={value}>
                {labels[value]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-label={t("Order of the surahs", "সূরার ক্রম")}
            value={order}
            onValueChange={(value) => value && setOrder(value as SurahOrder)}
          >
            <ToggleGroupItem value="mushaf">{t("In the Quran", "কুরআনের ক্রমে")}</ToggleGroupItem>
            <ToggleGroupItem value="revelation">{t("As revealed", "নাযিলের ক্রমে")}</ToggleGroupItem>
          </ToggleGroup>
          <PlaceLegend />
        </>
      }
      table={<SurahTable />}
    >
      <SurahColumns
        figureOf={(figures) => figures[measure]}
        order={order}
        label={t(
          `${labels[measure]} in each of the 114 surahs. The table below has every figure.`,
          `১১৪টি সূরার প্রতিটিতে ${labels[measure]}। সব সংখ্যা নিচের ছকে আছে।`
        )}
        unit={units[measure]}
      />
    </ChartPanel>
  )
}

function Places() {
  const { t } = useI18n()
  const { Meccan, Medinan } = quranStats.places
  return (
    <ChartPanel
      title={t("Meccan and Medinan", "মাক্কী ও মাদানী")}
      description={t(
        "Most surahs are Meccan, but Medinan surahs are longer, so their share of the words is larger than their share of the surahs.",
        "বেশির ভাগ সূরা মাক্কী। তবে মাদানী সূরাগুলো বড়, তাই সূরার তুলনায় শব্দে তাদের অংশ বেশি।"
      )}
      controls={<PlaceLegend />}
    >
      <ShareBars
        shares={[
          { label: t("Surahs", "সূরা"), Meccan: Meccan.surahs, Medinan: Medinan.surahs },
          { label: t("Ayahs", "আয়াত"), Meccan: Meccan.ayahs, Medinan: Medinan.ayahs },
          { label: t("Words", "শব্দ"), Meccan: Meccan.words, Medinan: Medinan.words },
        ]}
      />
    </ChartPanel>
  )
}

function AyahLengthOverTime() {
  const { t, n } = useI18n()
  const { Meccan, Medinan } = quranStats.places
  const average = ({ words, ayahs }: { words: number; ayahs: number }) =>
    n((words / ayahs).toFixed(1))
  return (
    <ChartPanel
      title={t("Ayahs grew longer", "আয়াত ক্রমে দীর্ঘ হয়েছে")}
      description={t(
        `Average words per ayah, one dot for each surah. A Meccan ayah has ${average(Meccan)} words on average, a Medinan one ${average(Medinan)}.`,
        `প্রতি আয়াতে গড় শব্দ, প্রতিটি সূরার জন্য একটি বিন্দু। মাক্কী আয়াতে গড়ে ${average(Meccan)}টি শব্দ, মাদানী আয়াতে ${average(Medinan)}টি।`
      )}
      controls={<PlaceLegend />}
    >
      <AyahLengthDots
        label={t(
          "Average words per ayah of each surah, in the order of revelation. The figures are in the table of surahs above.",
          "নাযিলের ক্রমে প্রতিটি সূরার আয়াতপ্রতি গড় শব্দ। সংখ্যাগুলো ওপরের সূরার ছকে আছে।"
        )}
      />
      <p className="mt-3 text-xs text-pretty text-muted-foreground">
        {t(
          "The order is the traditional one; scholars differ on the place of some surahs, and some surahs have ayahs from both periods.",
          "ক্রমটি প্রচলিত তালিকা অনুযায়ী; কিছু সূরার অবস্থান নিয়ে আলেমদের মতভেদ আছে, আর কিছু সূরায় দুই সময়েরই আয়াত আছে।"
        )}
      </p>
    </ChartPanel>
  )
}

function Prophets() {
  const { t } = useI18n()
  return (
    <ChartPanel
      title={t("The prophets by name", "নাম ধরে নবীদের উল্লেখ")}
      description={t(
        "How often each of the 25 prophets named in the Quran is mentioned by name, peace be upon them. It counts mentions of the name only and says nothing about rank.",
        "কুরআনে যে ২৫ জন নবীর নাম আছে, তাঁদের নাম কতবার এসেছে (আলাইহিমুস সালাম)। এখানে শুধু নামের উল্লেখ গোনা হয়েছে, মর্যাদার সঙ্গে এর কোনো সম্পর্ক নেই।"
      )}
    >
      <RankedBars
        className="gap-x-10 md:columns-2"
        items={quranStats.prophets.map(({ id, count }) => ({
          key: id,
          label: t(...(prophetNames[id] ?? [id, id])),
          value: count,
        }))}
      />
      <p className="mt-4 text-xs text-pretty text-muted-foreground">
        {t(
          "Titles are not in the count: the Prophet ﷺ is also called Ahmad (61:6), and Yunus is also called Dhun-Nun (21:87).",
          "উপাধি বা অন্য নাম গোনা হয়নি: নবী ﷺ-কে আহমাদ (৬১:৬) এবং ইউনুস (আ.)-কে যুন-নূন (২১:৮৭) নামেও উল্লেখ করা হয়েছে।"
        )}
      </p>
    </ChartPanel>
  )
}

const percentOf = (part: number, whole: number) => `${((part / whole) * 100).toFixed(1)}%`

function Letters() {
  const { t, n } = useI18n()
  const { letters, totals } = quranStats
  return (
    <ChartPanel
      title={t("Letters", "অক্ষর")}
      description={t(
        "How often each letter is written. Alef is first with nearly one letter in five; the hamza seats أ, إ and آ are counted with it.",
        "কোন অক্ষর কতবার লেখা হয়েছে। সবচেয়ে বেশি আলিফ, প্রায় প্রতি পাঁচটি অক্ষরে একটি; أ, إ ও آ আলিফের সঙ্গেই গোনা।"
      )}
      table={
        <FigureTable
          head={[t("Letter", "অক্ষর"), t("Times", "কতবার"), t("Share", "অংশ")]}
          rows={letters.map(([letter, count]) => ({
            key: letter,
            cells: [
              <span key="letter" lang="ar" className="text-lg">
                {letter}
              </span>,
              n(count),
              n(percentOf(count, totals.letters)),
            ],
          }))}
        />
      }
    >
      <LabelledColumns
        label={t(
          "How often each Arabic letter is written. The table below has every figure.",
          "কোন আরবি অক্ষর কতবার লেখা হয়েছে। সব সংখ্যা নিচের ছকে আছে।"
        )}
        items={letters.map(([letter, count]) => ({
          key: letter,
          label: (
            <span lang="ar" className="text-sm sm:text-lg">
              {letter}
            </span>
          ),
          value: count,
          tip: {
            value: t(`${n(count)} times`, `${n(count)} বার`),
            text: (
              <p>
                <span lang="ar" className="text-base">
                  {letter}
                </span>{" "}
                · {n(percentOf(count, totals.letters))}
              </p>
            ),
          },
        }))}
      />
    </ChartPanel>
  )
}

function AyahLengths() {
  const { t, n, ayahs, surahName } = useI18n()
  const { histogram, longest } = quranStats
  const surah = getSurah(longest.surah)
  const ranges = histogram.map((_, i) => (i < 10 ? `${i * 5 + 1}–${i * 5 + 5}` : "51+"))
  const words = (range: string) => t(`${range} words`, `${n(range)} শব্দ`)
  return (
    <ChartPanel
      title={t("Short and long ayahs", "ছোট ও বড় আয়াত")}
      description={
        <>
          {t(
            "Ayahs by their number of words. Most have 15 or fewer. The longest is",
            "শব্দসংখ্যা অনুযায়ী আয়াত। বেশির ভাগ আয়াতে ১৫টি বা তার কম শব্দ। সবচেয়ে বড় আয়াত"
          )}{" "}
          {surah ? (
            <Link
              to="/surah/$number"
              params={{ number: String(longest.surah) }}
              hash={ayahId(longest.ayah)}
              className="font-medium text-primary hover:underline"
            >
              {surahName(surah)} {n(`${longest.surah}:${longest.ayah}`)}
            </Link>
          ) : null}
          {t(`, with ${longest.words} words.`, `, এতে ${n(longest.words)}টি শব্দ।`)}
        </>
      }
      table={
        <FigureTable
          head={[t("Words in the ayah", "আয়াতে শব্দ"), t("Ayahs", "আয়াত")]}
          rows={histogram.map((count, i) => ({
            key: ranges[i] ?? i,
            cells: [n(ranges[i] ?? ""), n(count)],
          }))}
        />
      }
    >
      <LabelledColumns
        label={t(
          "How many ayahs have how many words. The table below has every figure.",
          "কত শব্দের আয়াত কতটি। সব সংখ্যা নিচের ছকে আছে।"
        )}
        caption={t("Words in the ayah", "আয়াতে শব্দের সংখ্যা")}
        items={histogram.map((count, i) => ({
          key: ranges[i] ?? String(i),
          label: (
            // Every other label on phones, where they would run into each other.
            <span
              className={cn(
                "text-2xs whitespace-nowrap tabular-nums",
                i % 2 === 1 && "invisible sm:visible lg:invisible xl:visible"
              )}
            >
              {n(ranges[i] ?? "")}
            </span>
          ),
          value: count,
          tip: { value: ayahs(count), text: <p>{words(ranges[i] ?? "")}</p> },
        }))}
      />
    </ChartPanel>
  )
}

function CommonWords() {
  const { t } = useI18n()
  return (
    <ChartPanel
      title={t("Most written words", "সবচেয়ে বেশি লেখা শব্দ")}
      description={t(
        "The ten spellings that occur most, without vowel marks. Two words with the same letters count as one here.",
        "যের-যবর ছাড়া যে দশটি বানান সবচেয়ে বেশি এসেছে। একই অক্ষরের দুটি আলাদা শব্দ এখানে একসঙ্গে গোনা।"
      )}
    >
      <RankedBars
        items={quranStats.common.map(([word, count]) => ({
          key: word,
          label: (
            <>
              <span lang="ar" dir="rtl" className="text-lg">
                {word}
              </span>{" "}
              <span className="text-xs text-muted-foreground">
                {t(...(wordMeanings[word] ?? ["", ""]))}
              </span>
            </>
          ),
          value: count,
        }))}
      />
    </ChartPanel>
  )
}

/** Figures people quote about the Quran, counted again with the rule spelled out. */
function QuotedCounts() {
  const { t, n } = useI18n()
  return (
    <ChartPanel
      title={t("Often-quoted counts, checked", "প্রচলিত কিছু গণনা, যাচাই করে")}
      description={t(
        "Word counts that are often shared in talks and posts, counted again in this text. Each one depends on which forms are included, so the rule and the forms are listed. Another rule gives another number.",
        "বক্তৃতা ও পোস্টে শব্দের যে সংখ্যাগুলো প্রায়ই বলা হয়, এই পাঠে আবার গুনে দেখা। প্রতিটি সংখ্যা নির্ভর করে কোন রূপগুলো ধরা হলো তার ওপর, তাই নিয়ম ও রূপগুলোও দেওয়া আছে। নিয়ম বদলালে সংখ্যাও বদলায়।"
      )}
    >
      <ul className="grid grid-cols-1 gap-x-10 divide-y divide-border/60 md:grid-cols-2 md:divide-y-0">
        {quotedGroups.map(({ ids, quoted, rule }) => {
          const same = ids.every((id, i) => quranStats.quoted[id].count === quoted[i])
          return (
            <li key={ids.join("-")} className="py-5 md:border-t md:border-border/60">
              <div className="flex flex-wrap gap-x-8 gap-y-2">
                {ids.map((id) => (
                  <div key={id}>
                    <h3 className="text-sm font-medium">{t(...quotedWords[id])}</h3>
                    <p className="text-3xl font-semibold tracking-tight tabular-nums">
                      {n(quranStats.quoted[id].count)}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-1 text-xs font-medium text-gold">
                {same
                  ? t("Same as the quoted figure", "প্রচলিত সংখ্যার সঙ্গে মিলেছে")
                  : t(
                      `Usually quoted as ${quoted.join(" and ")}`,
                      `প্রচলিত সংখ্যা ${n(quoted.join(" ও "))}`
                    )}
              </p>
              <p className="mt-2 text-sm text-pretty text-muted-foreground">{t(...rule)}</p>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm font-medium outline-none focus-visible:underline">
                  {t("Forms counted", "যে রূপগুলো গোনা হয়েছে")}
                </summary>
                <div className="mt-2 space-y-3">
                  {ids.map((id) => (
                    <FormChips key={id} forms={quranStats.quoted[id].forms} />
                  ))}
                </div>
              </details>
            </li>
          )
        })}
      </ul>
    </ChartPanel>
  )
}

/** Surah numbers added to ayah counts: even against odd, repeated against single. */
function SurahSums() {
  const { t, n } = useI18n()
  const [split, setSplit] = useState<SumSplit>("even")
  const repeated = splitSums("repeated")
  const ratio = (repeated.yes.sum / repeated.no.sum).toFixed(3)
  return (
    <ChartPanel
      title={t("Surah number plus ayahs", "সূরার নম্বর ও আয়াতের যোগফল")}
      description={t(
        "Add each surah's number to its number of ayahs: Al-Fatihah is 1 + 7 = 8, Al-Baqarah 2 + 286 = 288. Then split the 114 totals in two and add up each half.",
        "প্রতিটি সূরার নম্বরের সঙ্গে তার আয়াতসংখ্যা যোগ করুন: আল-ফাতিহা ১ + ৭ = ৮, আল-বাকারা ২ + ২৮৬ = ২৮৮। এরপর ১১৪টি যোগফল দুই ভাগ করে প্রতি ভাগ আবার যোগ করুন।"
      )}
      controls={
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          aria-label={t("How to split the totals", "যোগফলগুলো যেভাবে ভাগ হবে")}
          value={split}
          onValueChange={(value) => value && setSplit(value as SumSplit)}
        >
          <ToggleGroupItem value="even">{t("Even and odd", "জোড় ও বিজোড়")}</ToggleGroupItem>
          <ToggleGroupItem value="repeated">
            {t("Repeated and single", "একাধিকবার ও একবার")}
          </ToggleGroupItem>
        </ToggleGroup>
      }
      table={<SurahSumTable />}
    >
      {split === "even" ? (
        <SurahSumColumns
          split="even"
          names={{ yes: t("Even", "জোড়"), no: t("Odd", "বিজোড়") }}
          notes={{
            yes: t("The number of ayahs in the Quran.", "কুরআনের মোট আয়াতসংখ্যা।"),
            no: t(
              "The surah numbers added up: 1 + 2 + 3 … + 114.",
              "সূরার নম্বরগুলোর যোগফল: ১ + ২ + ৩ … + ১১৪।"
            ),
          }}
        />
      ) : (
        <SurahSumColumns
          split="repeated"
          names={{ yes: t("Repeated", "একাধিকবার"), no: t("Single", "একবার") }}
          notes={{
            yes: t("Totals that two or more surahs share.", "যে যোগফল দুই বা তার বেশি সূরায় আছে।"),
            no: t("Totals that only one surah has.", "যে যোগফল শুধু একটি সূরায় আছে।"),
          }}
        />
      )}
      <p className="mt-4 text-sm text-pretty">
        {split === "even"
          ? t(
              "Both halves have 57 totals. The two sums go together: all the totals are the ayahs plus the surah numbers, so when one half matches, the other does too.",
              "দুই ভাগেই ৫৭টি করে যোগফল। মিল দুটি একসঙ্গে আসে: সব যোগফল মিলে হয় মোট আয়াত ও সূরার নম্বরগুলোর যোগফল, তাই এক ভাগ মিললে অন্যটিও মেলে।"
            )
          : t(
              `${n(repeated.yes.sum)} ÷ ${n(repeated.no.sum)} = ${ratio}. To three decimals this is the golden ratio.`,
              `${n(repeated.yes.sum)} ÷ ${n(repeated.no.sum)} = ${n(ratio)}। দশমিকের পর তিন ঘর পর্যন্ত এটি সোনালি অনুপাতের (গোল্ডেন রেশিও) সমান।`
            )}
      </p>
    </ChartPanel>
  )
}

function LetterValues() {
  const { t, n } = useI18n()
  return (
    <ChartPanel
      title={t("Letter values (abjad)", "অক্ষরের মান (আবজাদ)")}
      description={t(
        "Abjad is an old Arabic system that gives each of the 28 letters a number. Add up the letters and a word gets a value.",
        "আবজাদ একটি পুরোনো আরবি পদ্ধতি, যাতে ২৮টি অক্ষরের প্রতিটির একটি মান আছে। অক্ষরগুলোর মান যোগ করলে শব্দের মান পাওয়া যায়।"
      )}
      table={
        <FigureTable
          head={[t("Letter", "অক্ষর"), t("Value", "মান")]}
          rows={letterValues.map(([letter, value]) => ({
            key: letter,
            cells: [
              <span key="letter" lang="ar" className="text-lg">
                {letter}
              </span>,
              n(value),
            ],
          }))}
        />
      }
    >
      <ul className="divide-y divide-border/60">
        {abjadPhrases.map(({ text, name, note }) => (
          <li key={text} className="py-4 first:pt-0 last:pb-0">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-sm font-medium">{t(...name)}</h3>
              <p className="text-3xl font-semibold tracking-tight tabular-nums">{n(abjad(text))}</p>
            </div>
            <ul dir="rtl" className="mt-2 flex flex-wrap gap-1.5">
              {abjadParts(text).map((part) => (
                <li
                  key={part.upTo}
                  className="inline-flex items-center gap-2 rounded-md bg-muted px-2 py-0.5 text-xs"
                >
                  <span lang="ar" className="text-base">
                    {part.text}
                  </span>
                  <span className="text-muted-foreground tabular-nums">{n(part.value)}</span>
                </li>
              ))}
            </ul>
            {note ? (
              <p className="mt-2 text-sm text-pretty text-muted-foreground">{t(...note)}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </ChartPanel>
  )
}

function MatchingNumbers() {
  const { t, n, surahName } = useI18n()
  const { above, ayahs } = quranStats.bismillah
  const maarij = getSurah(70)
  return (
    <ChartPanel
      title={t("Numbers that match", "যে সংখ্যাগুলো মিলে যায়")}
      description={t(
        "Two counts that come out the same as another number in the Quran.",
        "দুটি গণনা, যা কুরআনের আরেকটি সংখ্যার সঙ্গে মিলে যায়।"
      )}
    >
      <ul className="space-y-6">
        <li>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            {n(above + ayahs.length)}
          </p>
          <h3 className="mt-1 text-sm font-medium">
            {t("Bismillahs, as many as surahs", "বিসমিল্লাহ, যত সূরা ততবার")}
          </h3>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            {t(
              `${above} stand above surahs. At-Tawbah has none, but An-Naml has another inside ayah 27:30, and in Al-Fatihah it is the first ayah.`,
              `${n(above)}টি আছে সূরার শুরুতে। আত-তাওবার শুরুতে নেই, তবে আন-নামলের ২৭:৩০ আয়াতের ভেতরে আরেকটি আছে, আর আল-ফাতিহায় এটি প্রথম আয়াত।`
            )}
          </p>
        </li>
        {maarij ? (
          <li>
            <p className="text-3xl font-semibold tracking-tight tabular-nums">
              {n(maarij.ayahs)} · {n(surahs.length - maarij.number)}
            </p>
            <h3 className="mt-1 text-sm font-medium">
              <SurahLink surah={maarij}>
                {n(maarij.number)}. {surahName(maarij)}
              </SurahLink>
            </h3>
            <p className="mt-1 text-sm text-pretty text-muted-foreground">
              {t(
                `The surah has ${maarij.ayahs} ayahs, and ${surahs.length - maarij.number} surahs come after it.`,
                `সূরাটিতে ${n(maarij.ayahs)}টি আয়াত, আর এর পরে আছে ${n(surahs.length - maarij.number)}টি সূরা।`
              )}
            </p>
          </li>
        ) : null}
      </ul>
    </ChartPanel>
  )
}

/** Where the patterns come from and how far they go. */
function PatternsNote() {
  const { t } = useI18n()
  return (
    <aside className="rounded-2xl bg-muted/50 p-5 text-sm text-pretty text-muted-foreground sm:p-6">
      <p>
        {t(
          "The three sections above follow a talk by Gazi Rakayet on Perspective Podcast with Yahia Amin.",
          "ওপরের তিনটি অংশ পার্সপেক্টিভ পডকাস্টে ইয়াহিয়া আমিনের সঙ্গে গাজী রাকায়েতের আলোচনা থেকে নেওয়া।"
        )}{" "}
        <a
          href={patternsTalk}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary hover:underline"
        >
          {t("Watch it on YouTube", "ইউটিউবে দেখুন")}
        </a>
      </p>
      <p className="mt-2">
        {t(
          "We worked out each number again and show only the ones that came out the same; other figures in the talk are not included. The sums use the common numbering of 6,236 ayahs, and other traditional numberings would change them. What the patterns mean is for readers and scholars to judge.",
          "প্রতিটি সংখ্যা আমরা আবার হিসাব করেছি এবং শুধু যেগুলো মিলেছে সেগুলোই দেখিয়েছি; আলোচনার অন্য সংখ্যাগুলো এখানে নেই। হিসাবে প্রচলিত ৬,২৩৬ আয়াতের গণনা ধরা হয়েছে; আয়াত গোনার অন্য রীতিতে ফল বদলে যাবে। এসব মিলের অর্থ কী, তা পাঠক ও আলেমরা বিচার করবেন।"
        )}
      </p>
    </aside>
  )
}

function Counter() {
  const { t } = useI18n()
  return (
    <ChartPanel
      title={t("Count a word yourself", "নিজেই একটি শব্দ গুনুন")}
      description={t(
        "Type any Arabic word to see how often it is written in the Quran, and where.",
        "যেকোনো আরবি শব্দ লিখুন; কুরআনে সেটি কতবার ও কোথায় আছে দেখা যাবে।"
      )}
    >
      <WordCounter />
    </ChartPanel>
  )
}

function Method() {
  const { t } = useI18n()
  const points = [
    t(
      "The text is the Arabic shown on the surah pages (AlQuran Cloud's Simple edition, in modern spelling). An Uthmani-script edition spells some words differently.",
      "পাঠটি সূরার পাতায় দেখানো আরবি পাঠ (AlQuran Cloud-এর Simple সংস্করণ, আধুনিক বানানে)। উসমানি লিপির সংস্করণে কিছু শব্দের বানান আলাদা।"
    ),
    t(
      "The Bismillah above a surah is not counted, except in Al-Fatihah, where it is the first ayah.",
      "সূরার শুরুর বিসমিল্লাহ গোনা হয়নি; শুধু আল-ফাতিহায় গোনা হয়েছে, কারণ সেখানে এটি প্রথম আয়াত।"
    ),
    t(
      "A word is what stands between two spaces, so “and the day” is one word. Vowel marks and pause marks are not letters.",
      "দুই ফাঁকা জায়গার মাঝে যা আছে তা-ই একটি শব্দ, তাই “ওয়াল-ইয়াওম” একটি শব্দ। যের-যবর ও ওয়াকফের চিহ্ন অক্ষর নয়।"
    ),
    t(
      "The figures are counts and nothing more. If you find a mistake, please tell us.",
      "এগুলো শুধুই গণনা, এর বেশি কিছু নয়। কোনো ভুল চোখে পড়লে আমাদের জানান।"
    ),
  ]
  return (
    <section
      aria-labelledby="method-heading"
      className="rounded-2xl bg-muted/50 p-5 text-sm text-muted-foreground sm:p-6"
    >
      <h2 id="method-heading" className="font-semibold text-foreground">
        {t("How this was counted", "যেভাবে গোনা হয়েছে")}
      </h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-pretty">
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </section>
  )
}
