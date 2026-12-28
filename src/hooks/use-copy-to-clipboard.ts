import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { useI18n } from "@/components/locale-provider"

/** Copies text to the clipboard with toast feedback and a transient `copied` flag. */
export function useCopyToClipboard(resetAfterMs = 2000) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = useCallback(
    async (text: string, successMessage = t("Copied to clipboard", "কপি হয়েছে")) => {
      if (!text) {
        toast.info(t("Nothing to copy yet", "কপি করার মতো কিছু নেই"))
        return false
      }
      try {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        toast.success(successMessage)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied(false), resetAfterMs)
        return true
      } catch {
        toast.error(t("Couldn't access the clipboard", "কপি করা যায়নি"), {
          description: t(
            "Your browser blocked clipboard access. Select the text and copy it manually.",
            "ব্রাউজার কপি করতে দেয়নি। লেখাটি বেছে নিয়ে নিজে কপি করুন।"
          ),
        })
        return false
      }
    },
    [resetAfterMs, t]
  )

  return { copied, copy }
}
