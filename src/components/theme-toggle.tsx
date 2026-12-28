import { Moon, Sun } from "lucide-react"
import { useState } from "react"
import { useI18n } from "@/components/locale-provider"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"

/**
 * One button that switches between the light and dark theme. The icon is the current theme's,
 * shown by CSS from the class the theme script puts on <html> before the first paint, so the
 * right one is there at once.
 */
export function ThemeToggle() {
  const { t } = useI18n()
  const { theme, setTheme } = useTheme()
  /** Animate icon changes only after a click, not when the page loads. */
  const [clicked, setClicked] = useState(false)
  const label =
    theme === "dark"
      ? t("Switch to light theme", "হালকা থিমে যান")
      : t("Switch to dark theme", "গাঢ় থিমে যান")

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      // Showing an icon restarts its animation, so each change plays a short turn-in.
      className={
        clicked
          ? "[&_svg]:animate-in [&_svg]:duration-300 [&_svg]:fade-in-0 [&_svg]:spin-in-45 motion-reduce:[&_svg]:animate-none"
          : undefined
      }
      onClick={() => {
        setClicked(true)
        setTheme(theme === "dark" ? "light" : "dark")
      }}
    >
      <Sun aria-hidden="true" className="dark:hidden" />
      <Moon aria-hidden="true" className="hidden dark:block" />
    </Button>
  )
}
