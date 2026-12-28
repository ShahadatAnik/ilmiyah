/** The value axis of a chart that starts at zero: about three or four round steps. */
export function niceScale(max: number): { top: number; step: number } {
  if (max <= 0) return { top: 1, step: 1 }
  const raw = max / 4
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const nice = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw
  // Counts are whole numbers, so steps are too.
  const step = Math.max(1, Math.round(nice))
  return { step, top: Math.ceil(max / step) * step }
}
