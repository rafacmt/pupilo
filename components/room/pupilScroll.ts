/** Keep the greeting in view when space permits, even with the keyboard or a question open. */
export function pupilHeight(viewport: number, available: number) {
  const ideal = Math.min(380, Math.max(220, viewport * 0.44))
  return Math.round(Math.max(96, Math.min(ideal, available)))
}

/** Pin the top edge near the bar. Leave a 12px gap between docking and returning to avoid flicker. */
export function pupilPosition(scroll: number, inset: number, height: number, docked: boolean, still: boolean) {
  const past = scroll - (inset - 6)
  const range = still ? 0 : Math.max(0, height - 80)
  const dock = past > range - (docked ? 12 : 0)
  const shrink = still ? 0 : Math.max(0, Math.min(past, range))
  return { dock, lift: dock ? 0 : Math.min(scroll, inset - 6), scale: 1 - shrink / height }
}
