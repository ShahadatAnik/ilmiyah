import { createContext, type ReactNode, use, useEffect, useMemo, useState } from "react"
import { STORAGE_PREFIX, site } from "@/lib/site"

export type Theme = "light" | "dark"

const STORAGE_KEY = `${STORAGE_PREFIX}theme`
const DARK_QUERY = "(prefers-color-scheme: dark)"

/**
 * Inline script run before first paint (via `ScriptOnce`) so the correct theme class
 * is on <html> before any content renders — no flash of the wrong theme. Until the reader
 * picks a theme, it is the one their device uses. `data-theme-mode` records that it ran.
 *
 * It then keeps the theme there. When hydration fails (a browser extension such as an ad
 * blocker adding scripts to <head> can cause it), React renders the page again and clears
 * every attribute of <html>, dark class included; the theme would come back only after a
 * light frame, with outline buttons fading from light to dark. `data-theme-mode` is never
 * removed otherwise, so its absence means the attributes were cleared: the observer puts
 * the theme back in the same task, before the browser paints.
 */
export const themeScript = `(function(){var r=document.documentElement;function a(){try{var t=localStorage.getItem(${JSON.stringify(
  STORAGE_KEY
)});var d=t==='"dark"'||(t!=='"light"'&&matchMedia(${JSON.stringify(
  DARK_QUERY
)}).matches);r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';r.dataset.themeMode=d?'dark':'light'}catch(e){}}a();try{new MutationObserver(function(){if(!r.hasAttribute('data-theme-mode'))a()}).observe(r,{attributes:true})}catch(e){}})()`

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

/** The theme the reader picked, or null when they never did. */
function readStoredTheme(): Theme | null {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")
    return stored === "light" || stored === "dark" ? stored : null
  } catch {
    return null
  }
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle("dark", theme === "dark")
  root.style.colorScheme = theme
  root.dataset.themeMode = theme
  // Match the browser UI to the chosen theme, even when it differs from the OS preference.
  for (const meta of document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]")) {
    meta.content = site.themeColor[theme]
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [picked, setPicked] = useState<Theme | null>(null)
  const [deviceTheme, setDeviceTheme] = useState<Theme>("light")
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setPicked(readStoredTheme())
    const media = window.matchMedia(DARK_QUERY)
    const sync = () => setDeviceTheme(media.matches ? "dark" : "light")
    sync()
    setReady(true)
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [])

  const theme = picked ?? deviceTheme

  useEffect(() => {
    // Until the stored preference is read, the inline script owns the <html> class.
    if (ready) applyTheme(theme)
  }, [ready, theme])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: (next) => {
        setPicked(next)
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        } catch {
          // Ignore storage errors; the theme still applies for this session.
        }
      },
    }),
    [theme]
  )

  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function useTheme() {
  const context = use(ThemeContext)
  if (!context) throw new Error("useTheme must be used inside <ThemeProvider>")
  return context
}
