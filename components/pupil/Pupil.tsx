'use client'

import { type Ref, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { PupilEvent } from '../../lib/core/events'
import styles from './Pupil.module.css'
import { afterFailures, REACTIONS, type Sections, type Thought } from './reactions'
import { createPupilScene, type PupilScene } from './scene'
import { flatStill } from './stills'

export type PupilHandle = {
  /** Shows events one after another, each after the previous one's hold. */
  play(events: PupilEvent[]): void
}

const QUESTION = (
  <>
    <path d="M8.5 8.5a3.5 3.5 0 1 1 5 3.2c-.9.4-1.5 1.3-1.5 2.3v.5" />
    <circle cx="12" cy="18.5" r=".6" />
  </>
)

const ICONS: Record<Thought, React.ReactNode> = {
  dots: (
    <>
      <circle cx="6" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="18" cy="12" r="1" />
    </>
  ),
  link: (
    <>
      <circle cx="5.5" cy="12" r="2.5" />
      <circle cx="18.5" cy="12" r="2.5" />
      <path d="M8.5 12h7M13.5 10l2 2-2 2" />
    </>
  ),
  sum: <path d="M4 8h6M7 5v6M14 8h6M9 15.5h6M9 19h6" />,
  question: QUESTION,
  doubt: <g transform="rotate(-20 12 12) translate(2.4 2.4) scale(.8)">{QUESTION}</g>,
  scribble: <path d="M3 11c2-5 3 5 5 0s3 5 5 0 3 5 5 0 2 3 3 1M5 17c3-2 6 2 9 0s4 1 5 0" />,
  zz: <path d="M4 10h6l-6 7h6M14 4h5l-5 6h5" />,
  note: (
    <>
      <path d="M9 18V6l10-2v12" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17" cy="16" r="2" />
    </>
  ),
  gear: (
    <>
      <path d="M18.3 9.9L20.9 10.5L20.9 13.5L18.3 14.1L17.9 14.9L19.4 17.2L17.2 19.4L14.9 17.9L14.1 18.3L13.5 20.9L10.5 20.9L9.9 18.3L9.1 17.9L6.8 19.4L4.6 17.2L6.1 14.9L5.7 14.1L3.1 13.5L3.1 10.5L5.7 9.9L6.1 9.1L4.6 6.8L6.8 4.6L9.1 6.1L9.9 5.7L10.5 3.1L13.5 3.1L14.1 5.7L14.9 6.1L17.2 4.6L19.4 6.8L17.9 9.1Z" />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
}

/** The live 3D pupil. The canvas and its thought bubble are decorative: the screen states the pupil's state in text beside it. */
export function Pupil({ color, sections, ref, className }: { color: string; sections: Sections; ref?: Ref<PupilHandle>; className?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<PupilScene | null>(null)
  const queue = useRef<ReturnType<typeof setTimeout>[]>([])
  const first = useRef({ color, sections })
  const [thought, setThought] = useState<Thought | null>(null)
  const failures = useRef(0)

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
        queue.current.push(
          setTimeout(() => {
            const [shown, inRow] = afterFailures(event, failures.current)
            failures.current = inRow
            scene.current?.react(shown)
            setThought(REACTIONS[shown].thought ?? null)
          }, at),
        )
        at += REACTIONS[event].hold ?? 0
      }
    },
  }))

  return (
    <div ref={host} className={`${styles.host} ${className ?? ''}`} aria-hidden="true">
      {thought && (
        <svg className={styles.thought} viewBox="0 0 120 100" aria-hidden="true">
          <circle cx="12" cy="92" r="5" />
          <circle cx="26" cy="78" r="8" />
          <ellipse cx="72" cy="40" rx="44" ry="36" />
          <g transform="translate(48 16) scale(2)" className={styles.icon}>
            {ICONS[thought]}
          </g>
        </svg>
      )}
    </div>
  )
}
