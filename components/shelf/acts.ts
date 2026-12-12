/** What a pupil on the shelf does on its own once the page has been still for a while, or, with open doubts, in turns. */
export type Act = 'whistle' | 'sleep' | 'doubt'
export const ACTS: Act[] = ['whistle', 'sleep']

/** One more pupil, among those doing nothing, and an act no pupil is doing; `null` when there is none. */
export function nextAct(current: Record<string, Act>, ids: string[], random = Math.random): { id: string; act: Act } | null {
  const free = ids.filter((id) => !current[id])
  const open = ACTS.filter((a) => !Object.values(current).includes(a))
  if (!free.length || !open.length) return null
  return { id: free[Math.floor(random() * free.length)], act: open[Math.floor(random() * open.length)] }
}

/** The doubter whose turn comes after `last`, in shelf order, skipping busy ones; `null` while one is doubting or none is free. */
export function nextDoubter(current: Record<string, Act>, doubters: string[], last?: string): string | null {
  if (Object.values(current).includes('doubt')) return null
  const from = last ? doubters.indexOf(last) + 1 : 0
  const order = [...doubters.slice(from), ...doubters.slice(0, from)]
  return order.find((id) => !current[id]) ?? null
}
