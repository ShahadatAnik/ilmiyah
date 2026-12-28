/** The part of YouTube's IFrame Player API that the video cards use. */
export interface YouTubePlayer {
  playVideo: () => void
  pauseVideo: () => void
  mute: () => void
  unMute: () => void
  /** 0–100. iPhones ignore it (the volume keys are the only way there), but not mute. */
  setVolume: (volume: number) => void
  seekTo: (seconds: number, allowSeekAhead: boolean) => void
  getCurrentTime: () => number
  getDuration: () => number
  getPlayerState: () => number
}

interface YouTubeApi {
  Player: new (
    iframe: HTMLIFrameElement,
    options: {
      events: {
        onReady: (event: { target: YouTubePlayer }) => void
        onStateChange: (event: { data: number }) => void
        onError: () => void
      }
    }
  ) => YouTubePlayer
}

declare global {
  interface Window {
    YT?: Partial<YouTubeApi>
    onYouTubeIframeAPIReady?: () => void
  }
}

export const PLAYER_STATE = { ended: 0, playing: 1, paused: 2, buffering: 3 } as const

/** YouTube's player without its own control bar, ready to be controlled from the page. */
export function embedUrl(id: string, origin: string): string {
  const options = new URLSearchParams({
    autoplay: "1",
    controls: "0",
    disablekb: "1",
    enablejsapi: "1",
    fs: "0",
    iv_load_policy: "3",
    origin,
    playsinline: "1",
    rel: "0",
  })
  return `https://www.youtube-nocookie.com/embed/${id}?${options}`
}

/** Where a jump of `by` seconds lands, kept inside the video. */
export const jumpTo = (current: number, by: number, duration: number) =>
  Math.max(0, duration > 0 ? Math.min(duration, current + by) : current + by)

let api: Promise<YouTubeApi> | null = null

/** Loads YouTube's script once, the first time a video is played. */
export function loadYouTube(): Promise<YouTubeApi> {
  api ??= new Promise<YouTubeApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YouTubeApi)
    const script = document.createElement("script")
    script.src = "https://www.youtube.com/iframe_api"
    script.onerror = () => {
      // Forgotten, so that the next press tries again.
      api = null
      script.remove()
      reject(new Error("YouTube's player script didn't load"))
    }
    document.head.append(script)
  })
  return api
}
