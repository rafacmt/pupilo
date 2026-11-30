'use client'

import { type Ref, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import type { PupilEvent } from '../../lib/core/events'
import { REACTIONS, type Sections } from './reactions'
import { createPupilScene, type PupilScene } from './scene'
import { flatStill } from './stills'

export type PupilHandle = {
  /** Shows events one after another, each after the previous one's hold. */
  play(events: PupilEvent[]): void
}

/** The live 3D pupil. The canvas is decorative: the screen states the pupil's state in text beside it. */
export function Pupil({ color, sections, ref, className }: { color: string; sections: Sections; ref?: Ref<PupilHandle>; className?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<PupilScene | null>(null)
  const queue = useRef<ReturnType<typeof setTimeout>[]>([])
  const first = useRef({ color, sections })

  // A layout effect, so the pupil is already drawn when a page transition takes its picture of the new screen.
  useLayoutEffect(() => {
    if (!host.current) return
    let created: PupilScene
    try {
      created = createPupilScene(host.current, first.current)
    } catch {
      host.current.style.background = `url("${flatStill(first.current.color)}") center / contain no-repeat`
      return
    }
    scene.current = created
    const pending = queue.current
    return () => {
      for (const timer of pending) clearTimeout(timer)
      created.dispose()
      scene.current = null
    }
  }, [])

  useEffect(() => {
    if (scene.current) scene.current.setColor(color)
    else if (host.current?.style.background) host.current.style.background = `url("${flatStill(color)}") center / contain no-repeat`
  }, [color])
  useEffect(() => scene.current?.setSections(sections), [sections])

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
