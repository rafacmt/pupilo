'use client'

import { type RefObject, useEffect } from 'react'
import type { PupilHandle } from '../pupil/Pupil'

const DISTRACTED_MS = 45_000
const SLEEPY_MS = 180_000
const INPUT = ['pointerdown', 'keydown', 'wheel'] as const

/**
 * With no input for a while the pupil gets distracted and whistles, and later grows sleepy. Any input brings it
 * back, except a poke on the pupil itself. `paused` while a request is in flight, the exam runs or an error waits for the user.
 */
export function useIdle(character: RefObject<PupilHandle | null>, paused: boolean) {
  useEffect(() => {
    if (paused) return
    let idle = false
    let timers: ReturnType<typeof setTimeout>[] = []
    const arm = (e?: Event) => {
      // A poke on the pupil while it is idle is answered by the scene; any other input wakes it.
      if (idle && e?.target instanceof HTMLCanvasElement) return
      for (const timer of timers) clearTimeout(timer)
      if (idle) character.current?.play(['rest'])
      idle = false
      timers = [
        setTimeout(() => {
          idle = true
          character.current?.play(['pupil.idle'])
        }, DISTRACTED_MS),
        setTimeout(() => character.current?.play(['pupil.sleepy']), SLEEPY_MS),
      ]
    }
    arm()
    for (const name of INPUT) addEventListener(name, arm, { passive: true })
    return () => {
      for (const timer of timers) clearTimeout(timer)
      for (const name of INPUT) removeEventListener(name, arm)
    }
  }, [character, paused])
}
