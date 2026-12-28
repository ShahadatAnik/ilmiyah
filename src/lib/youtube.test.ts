import { expect, test } from "bun:test"
import { embedUrl, jumpTo } from "@/lib/youtube"

test("the player is embedded without its own controls", () => {
  const url = new URL(embedUrl("FsP3rGx1pEE", "https://x.test"))
  expect(url.origin + url.pathname).toBe("https://www.youtube-nocookie.com/embed/FsP3rGx1pEE")
  expect(url.searchParams.get("controls")).toBe("0")
  expect(url.searchParams.get("enablejsapi")).toBe("1")
  expect(url.searchParams.get("origin")).toBe("https://x.test")
})

test("jumps stay inside the video", () => {
  expect(jumpTo(30, 10, 454)).toBe(40)
  expect(jumpTo(4, -10, 454)).toBe(0)
  expect(jumpTo(450, 10, 454)).toBe(454)
  // The length isn't known yet.
  expect(jumpTo(5, 10, 0)).toBe(15)
})
