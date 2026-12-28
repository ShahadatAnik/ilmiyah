import { expect, test } from "bun:test"
import { videos } from "@/content/videos"
import { getSurah } from "@/lib/surahs"

test("videos have a YouTube id, a length and ayahs that exist", () => {
  expect(new Set(videos.map((v) => v.id)).size).toBe(videos.length)
  for (const { id, seconds, channel, reads } of videos) {
    expect(id).toMatch(/^[\w-]{11}$/)
    expect(seconds).toBeGreaterThan(0)
    expect(channel.href).toStartWith("https://www.youtube.com/")
    for (const { surah, ayah = 1, to = ayah } of reads) {
      expect(getSurah(surah)?.ayahs ?? 0).toBeGreaterThanOrEqual(to)
      expect(to).toBeGreaterThanOrEqual(ayah)
    }
  }
})
