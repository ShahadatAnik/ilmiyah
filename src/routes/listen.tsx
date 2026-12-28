import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"
import { useLocalizedPage } from "@/components/locale-provider"
import { IconTile, PageLayout } from "@/components/page-layout"
import { useAudio } from "@/components/reader-provider"
import { ListenSkeleton } from "@/components/skeletons"
import { VideoCard } from "@/components/video-card"
import { videos } from "@/content/videos"
import { usePersistedState } from "@/hooks/use-persisted-state"
import { pageByPath } from "@/lib/pages"
import { indexSeo } from "@/lib/seo"

const registered = pageByPath.listen

export const Route = createFileRoute("/listen")({
  head: ({ match }) => indexSeo(registered, [], match.context.locale),
  component: Listen,
  pendingComponent: ListenSkeleton,
})

function Listen() {
  const page = useLocalizedPage(registered)
  const { stop } = useAudio()
  /** The video whose player is open: starting another one puts this one's picture back. */
  const [openId, setOpenId] = useState<string | null>(null)
  const [volume, setVolume] = usePersistedState("video-volume", 100, (stored) =>
    typeof stored === "number" && stored >= 0 && stored <= 100 ? stored : undefined
  )
  return (
    <PageLayout
      crumb={page.title}
      title={page.title}
      description={page.description}
      media={<IconTile icon={page.icon} />}
    >
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {videos.map((video) => (
          <li key={video.id}>
            <VideoCard
              video={video}
              open={openId === video.id}
              volume={volume}
              onVolume={setVolume}
              onOpen={() => {
                // An ayah may still be playing from another page.
                stop()
                setOpenId(video.id)
              }}
              onClose={() => setOpenId((id) => (id === video.id ? null : id))}
            />
          </li>
        ))}
      </ul>
    </PageLayout>
  )
}
