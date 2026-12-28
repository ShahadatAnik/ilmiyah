import { useNavigate } from "@tanstack/react-router"
import {
  BookOpenText,
  CornerDownRight,
  HandHeart,
  History,
  House,
  Moon,
  Search,
  Sun,
} from "lucide-react"
import { useState } from "react"
import { useI18n } from "@/components/locale-provider"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { useModHotkey } from "@/hooks/use-hotkey"
import { commandFilter } from "@/lib/command-filter"
import { duaReference } from "@/lib/duas"
import { appPages, duaPages, postPages, surahPages } from "@/lib/pages"
import { localizePage } from "@/lib/pages-bn"
import { ayahId, getSurah, parseAyahReference } from "@/lib/surahs"

/** Global ⌘K / Ctrl+K palette: pages, all 114 surahs, articles, ayah references and theme. */
export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const navigate = useNavigate()
  const { locale, t, n, surahName, surahMeaning } = useI18n()
  const { setTheme } = useTheme()
  const reference = parseAyahReference(query)
  const referenceSurah = reference ? getSurah(reference.surah) : undefined

  useModHotkey("k", () => setOpen((value) => !value))

  const run = (action: () => void) => {
    setOpen(false)
    setQuery("")
    action()
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="h-9 w-9 justify-start px-0 text-muted-foreground max-sm:justify-center sm:w-52 sm:px-3 lg:w-36 xl:w-60"
        aria-label={t("Search surahs and pages", "সূরা ও পাতা খুঁজুন")}
      >
        <Search />
        <span className="hidden flex-1 text-left sm:inline">{t("Search…", "খুঁজুন…")}</span>
        <KbdGroup className="hidden sm:inline-flex">
          {/* Both are prerendered; the pre-paint script shows the one for this platform. */}
          <Kbd data-only-platform="mac">⌘</Kbd>
          <Kbd data-only-platform="other">Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setQuery("")
        }}
        title={t("Search ILMIYAH", "ইলমিয়াহতে খুঁজুন")}
        description={t(
          "Jump to a surah, an ayah reference such as 2:255, an article or a page",
          "সূরা, ২:২৫৫-এর মতো আয়াত নম্বর, প্রবন্ধ বা যেকোনো পাতায় যান"
        )}
      >
        <Command filter={commandFilter}>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder={t("Surah name, 2:255, article or page…", "সূরার নাম, ২:২৫৫, প্রবন্ধ বা পাতা…")}
          />
          <CommandList>
            <CommandEmpty>
              {t(
                "Nothing found. Try a surah name or a reference like 36:1.",
                "কিছু পাওয়া যায়নি। সূরার নাম বা ৩৬:১-এর মতো নম্বর লিখে দেখুন।"
              )}
            </CommandEmpty>
            {reference && referenceSurah ? (
              <CommandGroup heading={t("Ayah", "আয়াত")}>
                <CommandItem
                  forceMount
                  value={`Go to ayah ${reference.surah}:${reference.ayah}`}
                  onSelect={() =>
                    run(() =>
                      navigate({
                        to: "/surah/$number",
                        params: { number: String(reference.surah) },
                        hash: ayahId(reference.ayah),
                      })
                    )
                  }
                >
                  <CornerDownRight />
                  {t("Go to ", "")}
                  {surahName(referenceSurah)} {n(`${reference.surah}:${reference.ayah}`)}
                  {t("", "-এ যান")}
                </CommandItem>
              </CommandGroup>
            ) : null}
            <CommandGroup heading={t("Pages", "পাতা")}>
              <CommandItem
                value={t("Home", "হোম")}
                onSelect={() => run(() => navigate({ to: "/" }))}
              >
                <House />
                {t("Home", "হোম")}
              </CommandItem>
              {appPages.map((registered) => {
                const page = localizePage(registered, locale)
                return (
                  <CommandItem
                    key={page.path}
                    value={page.title}
                    keywords={[...page.keywords, registered.title]}
                    onSelect={() => run(() => navigate(page.link))}
                  >
                    <page.icon />
                    {page.title}
                  </CommandItem>
                )
              })}
              <CommandItem
                value={t("Reading history", "পড়ার হিসাব")}
                keywords={["history", "streak", "khatm", "progress", "log", "your reading", "খতম"]}
                onSelect={() => run(() => navigate({ to: "/history" }))}
              >
                <History />
                {t("Reading history", "পড়ার হিসাব")}
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading={t("Duas", "দোয়া")}>
              {duaPages.map((page) => (
                <CommandItem
                  key={page.path}
                  value={t(page.title, page.dua.titleBn)}
                  keywords={[...page.keywords, page.title]}
                  onSelect={() => run(() => navigate(page.link))}
                >
                  <HandHeart />
                  <span className="truncate">{t(page.title, page.dua.titleBn)}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
                    {n(duaReference(page.dua))}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading={t("Surahs", "সূরা")}>
              {surahPages.map((page) => (
                <CommandItem
                  key={page.path}
                  value={t(page.title, `সূরা ${surahName(page.surah)}`)}
                  keywords={[...page.keywords, page.title]}
                  onSelect={() => run(() => navigate(page.link))}
                >
                  <BookOpenText />
                  <span className="w-7 text-muted-foreground tabular-nums">
                    {n(page.surah.number)}
                  </span>
                  <span className="flex-1">{surahName(page.surah)}</span>
                  <span className="text-xs text-muted-foreground">{surahMeaning(page.surah)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading={t("Articles", "প্রবন্ধ")}>
              {postPages.map((page) => (
                <CommandItem
                  key={page.path}
                  value={page.post.shortTitle}
                  keywords={[...page.keywords]}
                  onSelect={() => run(() => navigate(page.link))}
                >
                  <page.icon />
                  <span lang="bn">{page.post.shortTitle}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            {query.trim().length >= 2 && !reference ? (
              <CommandGroup heading={t("Full-text search", "কুরআনের ভেতরে")} forceMount>
                <CommandItem
                  forceMount
                  // A constant value scores 0 in the filter, so this always ranks after
                  // matching surahs and pages instead of above them.
                  value="search-the-quran"
                  onSelect={() =>
                    run(() => navigate({ to: "/search", search: { q: query.trim() } }))
                  }
                >
                  <Search />
                  {t(`Search the Quran for “${query.trim()}”`, `কুরআনে “${query.trim()}” খুঁজুন`)}
                </CommandItem>
              </CommandGroup>
            ) : null}
            <CommandSeparator />
            <CommandGroup heading={t("Theme", "থিম")}>
              <CommandItem onSelect={() => run(() => setTheme("light"))}>
                <Sun />
                {t("Light theme", "হালকা থিম")}
              </CommandItem>
              <CommandItem onSelect={() => run(() => setTheme("dark"))}>
                <Moon />
                {t("Dark theme", "গাঢ় থিম")}
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
