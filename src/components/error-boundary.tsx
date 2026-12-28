import { type ErrorComponentProps, Link, useRouter } from "@tanstack/react-router"
import { RefreshCw, TriangleAlert } from "lucide-react"
import { useI18n } from "@/components/locale-provider"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function DefaultErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  const { t } = useI18n()

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon" className="bg-destructive/10 text-destructive">
            <TriangleAlert />
          </EmptyMedia>
          <EmptyTitle>{t("Something went wrong", "কোনো একটা সমস্যা হয়েছে")}</EmptyTitle>
          <EmptyDescription>
            {import.meta.env.DEV && error instanceof Error
              ? error.message
              : t(
                  "An unexpected error occurred. Please try again.",
                  "অপ্রত্যাশিত একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।"
                )}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row justify-center">
          <Button
            onClick={() => {
              reset()
              void router.invalidate()
            }}
          >
            <RefreshCw />
            {t("Try again", "আবার চেষ্টা করুন")}
          </Button>
          <Button variant="outline" asChild>
            <Link to="/">{t("Go home", "হোমে যান")}</Link>
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}
