import { createFileRoute } from "@tanstack/react-router"
import { History } from "lucide-react"
import { useI18n } from "@/components/locale-provider"
import { IconTile, PageLayout } from "@/components/page-layout"
import { ClearHistory, ReadingDashboard } from "@/components/reading-history"
import { HistorySkeleton } from "@/components/skeletons"
import { i18n } from "@/lib/locale"
import { ogImagePath } from "@/lib/pages"
import { READ_AFTER_MS } from "@/lib/reading-log"
import { seo } from "@/lib/seo"
import { site } from "@/lib/site"

const seconds = READ_AFTER_MS / 1000
const title = ["Your reading", "আপনার পাঠ"] as const
const description = [
  `Your Quran reading in this browser: streaks, Khatm progress, the surahs you read most and a day-by-day log. An ayah counts after ${seconds} seconds on screen.`,
  "এই ব্রাউজারে আপনার কুরআন পাঠ: টানা কত দিন পড়ছেন, খতমের অগ্রগতি, সবচেয়ে বেশি পড়া সূরা ও দিনভিত্তিক তালিকা।",
] as const

export const Route = createFileRoute("/history")({
  head: ({ match }) => {
    const { locale, t } = i18n(match.context.locale)
    const head = seo({
      title: `${t(...title)} | ${t(site.name, site.nameBn)}`,
      description: t(...description),
      lang: locale,
      path: "/history",
      image: ogImagePath("home"),
      imageAlt: site.homeTitle,
    })
    return {
      ...head,
      // Personal and empty for crawlers, so it stays out of search results and the sitemap.
      meta: [...head.meta, { name: "robots", content: "noindex, follow" }],
    }
  },
  component: HistoryRoute,
  pendingComponent: HistorySkeleton,
})

function HistoryRoute() {
  const { t, n } = useI18n()
  return (
    <PageLayout
      crumb={t("History", "ইতিহাস")}
      title={t(...title)}
      description={t(
        `Kept in this browser only, never sent anywhere. An ayah counts once it has been on screen for ${seconds} seconds.`,
        `শুধু এই ব্রাউজারেই রাখা হয়, কোথাও পাঠানো হয় না। কোনো আয়াত ${n(seconds)} সেকেন্ড স্ক্রিনে থাকলে তা পড়া হিসেবে গণ্য হয়।`
      )}
      media={<IconTile icon={History} />}
      actions={<ClearHistory />}
    >
      <ReadingDashboard />
    </PageLayout>
  )
}
