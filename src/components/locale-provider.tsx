import { createContext, type ReactNode, useContext } from "react"
import { DEFAULT_LOCALE, type I18n, i18n, type Locale } from "@/lib/locale"
import type { Page } from "@/lib/pages"
import { localizePage } from "@/lib/pages-bn"

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

/** Gives the page's language, taken from its URL by the root route, to every component. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

/** Text, digits and surah names in the page's language. */
export const useI18n = (): I18n => i18n(useContext(LocaleContext))

/** A registry page with its texts in the page's language. */
export function useLocalizedPage<P extends Page>(page: P): P {
  return localizePage(page, useContext(LocaleContext))
}
