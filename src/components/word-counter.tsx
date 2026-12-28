import { Link } from "@tanstack/react-router"
import { RotateCcw } from "lucide-react"
import { useEffect, useId, useMemo, useState } from "react"
import { useI18n } from "@/components/locale-provider"
import { PlaceLegend, SurahColumns, SurahLink } from "@/components/quran-charts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { sampleWords } from "@/content/quran-data"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { loadQuranPlain } from "@/lib/quran-plain"
import { countWord, type MatchMode, parseWord, type WordCount } from "@/lib/quran-words"
import { ayahId, getSurah } from "@/lib/surahs"

/** Written forms and surahs listed under a result. */
const FORMS_SHOWN = 24
const SURAHS_SHOWN = 8

type Text = { status: "idle" | "loading" | "error" } | { status: "ready"; ayahs: string[][] }

/** Written forms with how often each occurs. */
export function FormChips({ forms }: { forms: readonly (readonly [string, number])[] }) {
  const { n } = useI18n()
  return (
    <ul className="flex flex-wrap gap-1.5">
      {forms.map(([form, count]) => (
        <li
          key={form}
          className="inline-flex items-center gap-2 rounded-md bg-muted px-2 py-0.5 text-xs"
        >
          <span lang="ar" dir="rtl" className="text-base">
            {form}
          </span>
          <span className="text-muted-foreground tabular-nums">{n(count)}</span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Counts any Arabic word in the Quran, in the browser. The text (about 200 KB) is only loaded
 * once something is typed or picked.
 */
export function WordCounter() {
  const { t, n } = useI18n()
  const ids = { input: useId(), hint: useId() }
  const [query, setQuery] = useState("")
  const [mode, setMode] = useState<MatchMode>("word")
  const [text, setText] = useState<Text>({ status: "idle" })
  const typed = query.trim()
  const word = useDebouncedValue(typed ? parseWord(typed) : null, 200)
  const invalid = typed !== "" && parseWord(typed) === null

  const wanted = typed !== ""
  useEffect(() => {
    if (!wanted || text.status !== "idle") return
    setText({ status: "loading" })
    loadQuranPlain().then(
      (ayahs) => setText({ status: "ready", ayahs }),
      () => setText({ status: "error" })
    )
  }, [wanted, text.status])

  const result = useMemo(
    () => (word && text.status === "ready" ? countWord(text.ayahs, word, mode) : null),
    [word, text, mode]
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full space-y-1.5 sm:max-w-xs">
          <label htmlFor={ids.input} className="text-sm font-medium">
            {t("Arabic word", "আরবি শব্দ")}
          </label>
          <Input
            id={ids.input}
            type="search"
            lang="ar"
            dir="rtl"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="رحمة"
            maxLength={40}
            autoComplete="off"
            aria-invalid={invalid}
            aria-describedby={ids.hint}
            className="h-10 text-xl md:text-xl"
          />
        </div>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label={t("What to match", "কী মেলানো হবে")}
          value={mode}
          onValueChange={(value) => value && setMode(value as MatchMode)}
        >
          <ToggleGroupItem value="word">{t("Whole word", "পুরো শব্দ")}</ToggleGroupItem>
          <ToggleGroupItem value="part">{t("Part of a word", "শব্দের অংশ")}</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">{t("Try:", "দেখুন:")}</span>
        {sampleWords.map((sample) => (
          <Button
            key={sample.word}
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => setQuery(sample.word)}
          >
            <span lang="ar" dir="rtl" className="text-base">
              {sample.word}
            </span>
            <span className="text-muted-foreground">{t(...sample.meaning)}</span>
          </Button>
        ))}
      </div>

      <p id={ids.hint} className="text-xs text-pretty text-muted-foreground">
        {invalid
          ? t(
              "Type one word in Arabic letters, without spaces.",
              "আরবি অক্ষরে একটি শব্দ লিখুন, মাঝে ফাঁকা রাখবেন না।"
            )
          : mode === "word"
            ? t(
                "Vowel marks don't matter. “Whole word” finds the word exactly as spelled; letters joined to it, such as “and” or “the”, make another word.",
                "যের-যবর না দিলেও চলবে। “পুরো শব্দ” ঠিক ওই বানানটিই খোঁজে; “ওয়া” বা আলিফ-লামের মতো অক্ষর যুক্ত থাকলে সেটি আলাদা শব্দ।"
              )
            : t(
                "Vowel marks don't matter. “Part of a word” finds the letters anywhere, so it also catches other words that happen to contain them.",
                "যের-যবর না দিলেও চলবে। “শব্দের অংশ” অক্ষরগুলো যেকোনো জায়গায় খোঁজে, তাই একই অক্ষর আছে এমন অন্য শব্দও আসতে পারে।"
              )}
      </p>

      {typed && !invalid ? (
        text.status === "error" ? (
          <div role="alert" className="space-y-3 text-sm">
            <p>
              {t(
                "The Quran's text couldn't be loaded. Check your connection and try again.",
                "কুরআনের পাঠ আনা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"
              )}
            </p>
            <Button variant="outline" size="sm" onClick={() => setText({ status: "idle" })}>
              <RotateCcw />
              {t("Try again", "আবার চেষ্টা করুন")}
            </Button>
          </div>
        ) : result && word ? (
          <Result word={word} result={result} />
        ) : (
          <div aria-busy="true" className="space-y-3">
            <span className="sr-only">{t("Counting…", "গোনা হচ্ছে…")}</span>
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
        )
      ) : null}
      <span className="sr-only" aria-live="polite">
        {result && word
          ? t(`${word}: ${n(result.total)} times`, `${word}: ${n(result.total)} বার`)
          : ""}
      </span>
    </div>
  )
}

function Result({ word, result }: { word: string; result: WordCount }) {
  const { t, n, surahName, ayahs } = useI18n()
  const { total, first, surahs, forms } = result
  if (total === 0 || !first) {
    return (
      <p className="text-sm">
        {t(
          "This spelling isn't in the text. Check the spelling, or look for a part of the word.",
          "এই বানানে শব্দটি পাঠে নেই। বানান দেখে নিন, অথবা শব্দের অংশ দিয়ে খুঁজুন।"
        )}
      </p>
    )
  }
  const counts = new Map(surahs.map(({ surah, count }) => [surah, count]))
  const top = [...surahs].sort((a, b) => b.count - a.count).slice(0, SURAHS_SHOWN)
  const firstSurah = getSurah(first.surah)
  const times = (count: number) =>
    t(`${n(count)} ${count === 1 ? "time" : "times"}`, `${n(count)} বার`)

  return (
    <div className="space-y-6 border-t border-border/60 pt-5">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="text-4xl font-semibold tracking-tight tabular-nums">{n(total)}</p>
        <p lang="ar" dir="rtl" className="text-3xl text-gold">
          {word}
        </p>
        <p className="text-sm text-muted-foreground">
          {t(
            `in ${ayahs(result.ayahs)} of ${n(surahs.length)} ${surahs.length === 1 ? "surah" : "surahs"}`,
            `${n(surahs.length)}টি সূরার ${n(result.ayahs)}টি আয়াতে`
          )}
          {firstSurah ? (
            <>
              {" · "}
              <Link
                to="/surah/$number"
                params={{ number: String(first.surah) }}
                hash={ayahId(first.ayah)}
                className="font-medium text-primary hover:underline"
              >
                {t("first in", "প্রথম")} {surahName(firstSurah)} {n(`${first.surah}:${first.ayah}`)}
              </Link>
            </>
          ) : null}
        </p>
      </div>

      <div>
        <PlaceLegend />
        <SurahColumns
          figureOf={({ surah }) => counts.get(surah.number) ?? 0}
          label={t(`How often ${word} is in each surah`, `কোন সূরায় ${word} কতবার`)}
          unit={times}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold">
            {t("Surahs with the most", "সবচেয়ে বেশি যে সূরাগুলোতে")}
          </h3>
          <ol className="space-y-1 text-sm">
            {top.map(({ surah: number, count }) => {
              const surah = getSurah(number)
              return surah ? (
                <li key={number} className="flex justify-between gap-3">
                  <SurahLink surah={surah}>
                    {n(number)}. {surahName(surah)}
                  </SurahLink>
                  <span className="text-muted-foreground tabular-nums">{times(count)}</span>
                </li>
              ) : null
            })}
          </ol>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold">
            {t("Written forms counted", "যে রূপগুলো গোনা হয়েছে")}
          </h3>
          <FormChips forms={forms.slice(0, FORMS_SHOWN).map((f) => [f.form, f.count] as const)} />
          {forms.length > FORMS_SHOWN ? (
            <p className="mt-2 text-xs text-muted-foreground">
              {t(
                `and ${n(forms.length - FORMS_SHOWN)} more forms`,
                `আরও ${n(forms.length - FORMS_SHOWN)}টি রূপ`
              )}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
