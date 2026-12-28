import { Link } from "@tanstack/react-router"
import { Info, Loader2, Pause, Play, Volume1, Volume2, VolumeX } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { useI18n } from "@/components/locale-provider"
import { panelClass } from "@/components/page-card"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Slider } from "@/components/ui/slider"
import type { Video } from "@/content/videos"
import { formatTime } from "@/lib/audio"
import { ayahId, getSurah } from "@/lib/surahs"
import { cn } from "@/lib/utils"
import { embedUrl, jumpTo, loadYouTube, PLAYER_STATE, type YouTubePlayer } from "@/lib/youtube"

/** Seconds the two buttons beside play jump. */
const JUMP = 10

type Status = "loading" | "playing" | "paused"

interface VideoCardProps {
  video: Video
  /** Its player is open; otherwise the card shows the video's picture. */
  open: boolean
  onOpen: () => void
  onClose: () => void
  /** 0–100, the same for every video. */
  volume: number
  onVolume: (volume: number) => void
}

function applyVolume(player: YouTubePlayer | null, volume: number) {
  if (volume === 0) {
    player?.mute()
  } else {
    player?.unMute()
    player?.setVolume(volume)
  }
}

/**
 * A video with a few controls of our own (back, play or pause, forward, volume), its title and an info
 * button. The controls are under the picture because YouTube doesn't allow anything on top of
 * its player. When the video ends the picture comes back instead of YouTube's suggestions.
 */
export function VideoCard({ video, open, onOpen, onClose, volume, onVolume }: VideoCardProps) {
  const { t, n } = useI18n()
  const title = t(...video.title)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const playerRef = useRef<YouTubePlayer | null>(null)
  const [status, setStatus] = useState<Status>("loading")

  /** What unmuting goes back to. */
  const audibleRef = useRef(100)
  if (volume > 0) audibleRef.current = volume
  const volumeRef = useRef(volume)
  volumeRef.current = volume
  useEffect(() => applyVolume(playerRef.current, volume), [volume])

  /** Refreshed every render, so the player's events always reach the latest callbacks. */
  const events = useRef({ close: onClose, fail: () => {} })
  events.current = {
    close: onClose,
    fail: () => {
      onClose()
      toast.error(t("Couldn't play the video", "ভিডিওটি চালানো যায়নি"), {
        description: t(
          "Check your connection, or a blocker that stops YouTube, and try again.",
          "ইন্টারনেট সংযোগ অথবা ইউটিউব আটকে দেওয়া কোনো ব্লকার দেখে আবার চেষ্টা করুন।"
        ),
      })
    },
  }

  // The player starts by itself (autoplay); the API then attaches to it for the buttons.
  useEffect(() => {
    if (!open) return
    let current = true
    setStatus("loading")
    const show = (state: number) => {
      if (state === PLAYER_STATE.playing) setStatus("playing")
      else if (state === PLAYER_STATE.buffering) setStatus("loading")
      else if (state === PLAYER_STATE.ended) events.current.close()
      else setStatus("paused")
    }
    loadYouTube()
      .then((youtube) => {
        if (!current || !iframeRef.current) return
        new youtube.Player(iframeRef.current, {
          events: {
            onReady: ({ target }) => {
              if (!current) return
              playerRef.current = target
              applyVolume(target, volumeRef.current)
              // Not started yet: either about to, or the browser wants another press on play.
              show(target.getPlayerState())
            },
            onStateChange: ({ data }) => current && show(data),
            onError: () => current && events.current.fail(),
          },
        })
      })
      .catch(() => current && events.current.fail())
    return () => {
      current = false
      playerRef.current = null
    }
  }, [open])

  const toggle = () => {
    if (!open) return onOpen()
    if (status === "playing") playerRef.current?.pauseVideo()
    else playerRef.current?.playVideo()
  }
  const jump = (by: number) => {
    const player = playerRef.current
    player?.seekTo(jumpTo(player.getCurrentTime(), by, player.getDuration()), true)
  }

  return (
    <article className={cn(panelClass, "flex h-full flex-col p-0")}>
      <div className="relative aspect-video bg-muted">
        {open ? (
          <iframe
            ref={iframeRef}
            src={embedUrl(video.id, window.location.origin)}
            title={title}
            allow="autoplay; encrypted-media"
            // YouTube refuses to play without knowing which site the player is on.
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full"
          />
        ) : (
          // For the pointer only: the play button below is the one for keyboards and screen readers.
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={onOpen}
            className="absolute inset-0 cursor-pointer"
          >
            <img
              src={`https://i.ytimg.com/vi/${video.id}/hq720.jpg`}
              alt=""
              width={1280}
              height={720}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          </button>
        )}
      </div>
      <div className="flex items-center gap-2 px-4 pt-3">
        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-full tabular-nums"
          aria-label={t(`Back ${JUMP} seconds`, `${n(JUMP)} সেকেন্ড পেছনে`)}
          disabled={!open}
          onClick={() => jump(-JUMP)}
        >
          {n(`−${JUMP}`)}
        </Button>
        <Button
          size="icon-lg"
          className="size-11 rounded-full"
          aria-label={
            open && status === "playing"
              ? t(`Pause: ${title}`, `থামান: ${title}`)
              : t(`Play: ${title}`, `চালান: ${title}`)
          }
          onClick={toggle}
        >
          {!open || status === "paused" ? (
            <Play className="fill-current" />
          ) : status === "playing" ? (
            <Pause className="fill-current" />
          ) : (
            <Loader2 className="animate-spin motion-reduce:animate-none" />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-full tabular-nums"
          aria-label={t(`Forward ${JUMP} seconds`, `${n(JUMP)} সেকেন্ড সামনে`)}
          disabled={!open}
          onClick={() => jump(JUMP)}
        >
          {n(`+${JUMP}`)}
        </Button>
        <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label={volume === 0 ? t("Unmute", "শব্দ চালু করুন") : t("Mute", "শব্দ বন্ধ করুন")}
            onClick={() => onVolume(volume === 0 ? audibleRef.current : 0)}
          >
            {volume === 0 ? <VolumeX /> : volume < 50 ? <Volume1 /> : <Volume2 />}
          </Button>
          <Slider
            aria-label={t("Volume", "শব্দের মাত্রা")}
            className="max-w-24"
            min={0}
            max={100}
            step={5}
            value={[volume]}
            onValueChange={([value]) => onVolume(value ?? 0)}
          />
        </div>
      </div>
      <div className="flex flex-1 items-start gap-2 p-4">
        <h2 className="min-w-0 flex-1 font-semibold tracking-tight text-pretty">{title}</h2>
        <VideoInfo video={video} />
      </div>
    </article>
  )
}

/** Everything else about a video, in a dialog; the video keeps playing behind it. */
function VideoInfo({ video }: { video: Video }) {
  const { t, n } = useI18n()
  const title = t(...video.title)
  const facts: [label: string, value: string][] = [
    [t("Reciter", "ক্বারী"), t(...video.reciter)],
    [t("Length", "সময়"), n(formatTime(video.seconds))],
  ]
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="-mt-1.5 -mr-1.5"
          aria-label={t(`About: ${title}`, `বিস্তারিত: ${title}`)}
        >
          <Info />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">{title}</DialogTitle>
          <DialogDescription>
            {t(
              "About this video, and what is recited in it.",
              "ভিডিওটির তথ্য ও এতে যা তিলাওয়াত করা হয়েছে।"
            )}
          </DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
          <dt className="text-muted-foreground">{t("Channel", "চ্যানেল")}</dt>
          <dd>
            <a
              href={video.channel.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline"
            >
              {video.channel.name}
            </a>
          </dd>
        </dl>
        <div>
          <h3 className="text-sm font-medium">{t("Read along", "সঙ্গে পড়ুন")}</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {video.reads.map((read) => (
              <li key={`${read.surah}:${read.ayah ?? ""}`}>
                <ReadLink {...read} />
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ReadLink({ surah: number, ayah, to }: Video["reads"][number]) {
  const { n, surahName } = useI18n()
  const surah = getSurah(number)
  if (!surah) return null
  const reference = ayah ? ` ${n(`${number}:${ayah}${to ? `–${to}` : ""}`)}` : ""
  return (
    <Link
      to="/surah/$number"
      params={{ number: String(number) }}
      hash={ayah ? ayahId(ayah) : undefined}
      className="inline-flex rounded-full px-3 py-1 text-sm ring-1 ring-foreground/15 transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {surahName(surah)}
      {reference}
    </Link>
  )
}
