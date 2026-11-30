import { useEffect, useState } from 'react'
import { reducedMotion } from '../../lib/preferences'
import type { PupilRecord } from '../../lib/pupils'
import type { Expression } from '../pupil/reactions'

/** What a pupil on the shelf does now and then, besides blinking and looking at the mouse. */
export type Act = 'whistling' | 'sleepy' | 'wondering'

/** The face of each act, and how long it lasts in ms. A pupil that wonders shows the `doubt` thought bubble. */
export const ACTS: Record<Act, { expression: Expression; lasts: number }> = {
  whistling: { expression: 'whistling', lasts: 5000 },
  sleepy: { expression: 'sleepy', lasts: 12000 },
  wondering: { expression: 'unsure', lasts: 2600 },
}

/** The expression of each pupil that is doing an act, by id. */
export const facesOf = (acts: Record<string, Act>) => Object.fromEntries(Object.entries(acts).map(([id, act]) => [id, ACTS[act].expression]))

/**
 * Who starts an act, and which: a pupil that is doing none, and an act that no pupil is doing, so no two pupils ever do
 * the same thing at once. Only a pupil with an open doubt wonders. `null` when there is nobody or nothing left to pick.
 * `random` returns a number from 0 up to 1.
 */
export function pickAct(pupils: { id: string; doubts: number }[], busy: Record<string, Act>, random: () => number): { id: string; act: Act } | null {
  const idle = pupils.filter((p) => !busy[p.id])
  const taken = new Set(Object.values(busy))
  const choices = (Object.keys(ACTS) as Act[])
    .filter((act) => !taken.has(act))
    .flatMap((act) => idle.filter((p) => act !== 'wondering' || p.doubts > 0).map((p) => ({ id: p.id, act })))
  return choices[Math.floor(random() * choices.length)] ?? null
}

/** How long a pupil rests after an act before it can start another, in ms, so its acts never follow one another. */
const REST = 30000

/**
 * The act of each pupil on the shelf that is doing one, by id. After 3 to 8 s one pupil starts an act, then every
 * 10 to 20 s another, by a pupil that has rested `REST` since its last act. With reduced motion nobody does.
 */
export function useActs(pupils: PupilRecord[]): Record<string, Act> {
  const [acts, setActs] = useState<Record<string, Act>>({})
  const key = pupils.map((p) => `${p.id}:${p.doubts.length}`).join()
  useEffect(() => {
    if (!key || reducedMotion()) return
    const list = key.split(',').map((entry) => ({ id: entry.slice(0, entry.lastIndexOf(':')), doubts: Number(entry.slice(entry.lastIndexOf(':') + 1)) }))
    let busy: Record<string, Act> = {}
    const restsUntil: Record<string, number> = {}
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const later = (run: () => void, ms: number) => {
      const timer = setTimeout(() => {
        timers.delete(timer)
        run()
      }, ms)
      timers.add(timer)
    }
    const start = () => {
      const now = Date.now()
      const pick = pickAct(
        list.filter((p) => !(restsUntil[p.id] > now)),
        busy,
        Math.random,
      )
      if (pick) {
        busy = { ...busy, [pick.id]: pick.act }
        setActs(busy)
        restsUntil[pick.id] = now + ACTS[pick.act].lasts + REST
        later(() => {
          busy = Object.fromEntries(Object.entries(busy).filter(([id]) => id !== pick.id))
          setActs(busy)
        }, ACTS[pick.act].lasts)
      }
      later(start, 10000 + Math.random() * 10000)
    }
    later(start, 3000 + Math.random() * 5000)
    return () => {
      for (const timer of timers) clearTimeout(timer)
      setActs({})
    }
  }, [key])
  return acts
}
