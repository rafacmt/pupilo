'use client'

import { type Ref, useEffect, useImperativeHandle, useRef } from 'react'
import type { PupilEvent } from '../../lib/core/events'
import { REACTIONS, type Sections } from './reactions'
import { createPupilScene, type PupilScene, type Seal } from './scene'

const NONE: Seal[] = []

export type PupilHandle = {
  /** Shows events one after another, each after the previous one's hold. */
  play(events: PupilEvent[]): void
}

/**
 * The live 3D pupil. The canvas is decorative: the screen states the pupil's state in text beside it.
 * `asleep` starts it as a blank notebook with no face; playing `pupil.awoke` gives it one.
 */
export function Pupil({
  color,
  sections,
  ref,
  className,
  asleep,
  seals = NONE,
}: {
  color: string
  sections: Sections
  ref?: Ref<PupilHandle>
  className?: string
  asleep?: boolean
  seals?: Seal[]
}) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<PupilScene | null>(null)
  const queue = useRef<ReturnType<typeof setTimeout>[]>([])
  const first = useRef({ color, sections, asleep, seals })

  useEffect(() => {
    if (!host.current) return
    const created = createPupilScene(host.current, first.current)
    scene.current = created
    const pending = queue.current
    return () => {
      for (const timer of pending) clearTimeout(timer)
      created.dispose()
      scene.current = null
    }
  }, [])

  useEffect(() => scene.current?.setColor(color), [color])
  useEffect(() => scene.current?.setSections(sections), [sections])
  const sealKey = JSON.stringify(seals)
  // biome-ignore lint/correctness/useExhaustiveDependencies: redraws the cover only when the earned seals change, not on every new array
  useEffect(() => scene.current?.setSeals(seals), [sealKey])

  useImperativeHandle(ref, () => ({
    play(events) {
      for (const timer of queue.current) clearTimeout(timer)
      queue.current = []
      let at = 0
      for (const event of events) {
        queue.current.push(setTimeout(() => scene.current?.react(event), at))
        at += REACTIONS[event].hold ?? 0
      }
    },
  }))

  return <div ref={host} className={className} aria-hidden="true" />
}
