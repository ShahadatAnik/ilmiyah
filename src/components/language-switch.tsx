import { useId } from "react"
import { useI18n } from "@/components/locale-provider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { LOCALES, type Locale, switchLocale } from "@/lib/locale"

const names: Record<Locale, string> = { bn: "বাংলা", en: "English" }

/** The site's language, in the settings panel. Picking the other one reloads this page in it. */
export function LanguageField() {
  const { locale } = useI18n()
  const id = useId()
  return (
    <div className="space-y-1.5">
      {/* In both languages, for a reader who can't read the current one. */}
      <p id={id} className="text-sm font-medium">
        <span lang="bn">ভাষা</span> · <span lang="en">Language</span>
      </p>
      <ToggleGroup
        type="single"
        variant="outline"
        aria-labelledby={id}
        value={locale}
        onValueChange={(value) => value && switchLocale(value as Locale)}
        className="w-full"
      >
        {LOCALES.map((option) => (
          <ToggleGroupItem key={option} value={option} lang={option} className="h-10 flex-1">
            {names[option]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
