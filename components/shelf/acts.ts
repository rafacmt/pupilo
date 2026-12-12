/** What a pupil on the shelf does on its own once the page has been still for a while. */
export type Act = 'whistle' | 'sleep' | 'blink'
export const ACTS: Act[] = ['whistle', 'sleep', 'blink']

/** One more pupil, among those doing nothing, and an act no pupil is doing; `null` when there is none. */
export function nextAct(current: Record<string, Act>, ids: string[], random = Math.random): { id: string; act: Act } | null {
  const free = ids.filter((id) => !current[id])
  const open = ACTS.filter((a) => !Object.values(current).includes(a))
  if (!free.length || !open.length) return null
  return { id: free[Math.floor(random() * free.length)], act: open[Math.floor(random() * open.length)] }
}
