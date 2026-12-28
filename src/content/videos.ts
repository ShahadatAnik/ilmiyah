/**
 * The YouTube recitations on /listen, in the order they are shown. To add one, copy an entry:
 * `id` is the part of the video's address after "watch?v=".
 */
type Text = readonly [en: string, bn: string]

export interface Video {
  id: string
  title: Text
  reciter: Text
  channel: { name: string; href: string }
  /** Length in seconds. */
  seconds: number
  /** What is recited, linked so it can be read along: a whole surah, or ayahs of one. */
  reads: readonly { surah: number; ayah?: number; to?: number }[]
}

export const videos: readonly Video[] = [
  {
    id: "FsP3rGx1pEE",
    title: [
      "The 3 Quls, Ayat al-Kursi, Al-Fatihah and the last two ayahs of Al-Baqarah",
      "৩ কুল, আয়াতুল কুরসী, সূরা ফাতিহা ও সূরা বাকারার শেষ দুই আয়াত",
    ],
    reciter: ["Ayub Musab", "আইয়ুব মুসাব"],
    channel: { name: "An Nafee", href: "https://www.youtube.com/@AnNafee_Official" },
    seconds: 454,
    reads: [
      { surah: 112 },
      { surah: 113 },
      { surah: 114 },
      { surah: 2, ayah: 255 },
      { surah: 1 },
      { surah: 2, ayah: 285, to: 286 },
    ],
  },
]
