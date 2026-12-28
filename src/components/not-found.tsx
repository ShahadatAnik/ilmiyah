import { Link } from "@tanstack/react-router"
import { ArrowLeft, Compass } from "lucide-react"
import { useI18n } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from "@/components/ui/empty"
import { appPages } from "@/lib/pages"
import { localizePage } from "@/lib/pages-bn"

export function NotFound() {
  const { locale, t, n } = useI18n()
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Compass />
          </EmptyMedia>
          <p className="text-6xl leading-none font-semibold tracking-tight text-gold">{n("404")}</p>
          <h1 data-slot="empty-title" className="font-heading text-lg font-medium tracking-tight">
            {t("This page doesn't exist", "এই পাতাটি নেই")}
          </h1>
          <EmptyDescription>
            {t(
              "The page you're looking for doesn't exist or has moved. Surahs live at addresses like /en/surah/36. Try one of these instead.",
              "আপনি যে পাতাটি খুঁজছেন তা নেই, অথবা সরিয়ে নেওয়া হয়েছে। সূরার ঠিকানা হয় /surah/36-এর মতো। নিচের কোনো একটি দেখতে পারেন।"
            )}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="flex flex-wrap justify-center gap-2">
            {appPages.slice(0, 4).map((page) => (
              <Button key={page.path} variant="outline" size="sm" asChild>
                <Link {...page.link}>
                  <page.icon />
                  {localizePage(page, locale).title}
                </Link>
              </Button>
            ))}
          </div>
          <Button asChild>
            <Link to="/">
              <ArrowLeft />
              {t("Back to home", "হোমে ফিরুন")}
            </Link>
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}
