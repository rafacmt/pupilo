'use client'

import { type Ref, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { BARE, type Worn } from '../../../lib/badges'
import type { PupilEvent } from '../../../lib/core/events'
import styles from './Pupil.module.css'
import { afterFailures, type Expression, REACTIONS, type Sections, type Thought } from './reactions'
import { createPupilScene, type PupilScene } from './scene'
import { flatStill } from './stills'

export type PupilHandle = {
  /** Shows events one after another, each after the previous one's hold. */
  play(events: PupilEvent[]): void
  /** Looks at a point on the page, in client coordinates; `null` goes back to following the mouse. */
  look(point: { x: number; y: number } | null): void
  /** Moves the mouth as if talking, while `on`. */
  talk(on: boolean): void
}

const glyph = (text: string, size = 22) => (
  <text x="12" y="20" fontSize={size} textAnchor="middle">
    {text}
  </text>
)

/** The signs of arithmetic, which take turns in the bubble while the pupil does a sum. */
const SIGNS = ['+', '−', '×', '÷', '=']

/** Solid icons in the notebook's section colours, so the bubble reads as part of the pupil. */
const ICONS: Record<Thought, { color: string; icon: React.ReactNode }> = {
  dots: {
    color: 'var(--section-facts)',
    icon: (
      <>
        <circle cx="5" cy="13" r="2.4" />
        <circle cx="12" cy="13" r="2.4" />
        <circle cx="19" cy="13" r="2.4" />
      </>
    ),
  },
  link: {
    color: 'var(--section-guesses)',
    icon: (
      <>
        <circle cx="5" cy="12" r="3.4" />
        <circle cx="19" cy="12" r="3.4" />
        <rect x="6" y="10.6" width="12" height="2.8" rx="1.4" />
      </>
    ),
  },
  sum: {
    color: 'var(--section-facts)',
    icon: SIGNS.map((sign, i) => (
      <g key={sign} className={styles.sign} style={{ '--i': i } as React.CSSProperties}>
        {glyph(sign, 24)}
      </g>
    )),
  },
  question: { color: 'var(--section-doubts)', icon: <g className={styles.float}>{glyph('?')}</g> },
  doubt: {
    color: 'var(--section-doubts)',
    icon: (
      <g transform="rotate(-18 12 12)">
        <g className={styles.float}>{glyph('?', 20)}</g>
      </g>
    ),
  },
  scribble: {
    color: 'var(--danger)',
    icon: (
      <path d="M3 11c2-5 3 5 5 0s3 5 5 0 3 5 5 0 2 3 3 1M5 17c3-2 6 2 9 0s4 1 5 0" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    ),
  },
  gear: {
    color: 'var(--section-facts)',
    icon: (
      <path
        fillRule="evenodd"
        d="M18.3 9.9L20.9 10.5L20.9 13.5L18.3 14.1L17.9 14.9L19.4 17.2L17.2 19.4L14.9 17.9L14.1 18.3L13.5 20.9L10.5 20.9L9.9 18.3L9.1 17.9L6.8 19.4L4.6 17.2L6.1 14.9L5.7 14.1L3.1 13.5L3.1 10.5L5.7 9.9L6.1 9.1L4.6 6.8L6.8 4.6L9.1 6.1L9.9 5.7L10.5 3.1L13.5 3.1L14.1 5.7L14.9 6.1L17.2 4.6L19.4 6.8L17.9 9.1ZM12 9.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6Z"
      />
    ),
  },
  lock: {
    color: 'var(--section-doubts)',
    icon: (
      <>
        <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.6" />
        <rect x="4.5" y="10.5" width="15" height="11" rx="2.5" />
      </>
    ),
  },
}

// A round body beside the cover with a short tail that only points at the pupil. The bottom left corner of the view box sits on the corner of the mouth.
const SPEECH = 'M104 8H128A28 28 0 0 1 128 64H104A28 28 0 0 1 90 60.2L73 67L79.8 50A28 28 0 0 1 104 8Z'

const CLOUD =
  'M72 10A16.5 16.5 0 0 1 97.7 17A13.9 13.9 0 0 1 111.4 34.8A12.9 12.9 0 0 1 106.6 55A15.4 15.4 0 0 1 85.7 68.2A17 17 0 0 1 58.3 68.2A15.4 15.4 0 0 1 37.4 55A12.9 12.9 0 0 1 32.6 34.8A13.9 13.9 0 0 1 46.3 17A16.5 16.5 0 0 1 72 10Z'

/** The thought bubble beside the pupil's head, closed unless `open`. Its parent must be a size container. */
export function ThoughtBubble({ open, icon }: { open: boolean; icon: Thought | null }) {
  return (
    <svg className={styles.thought} data-open={open || undefined} viewBox="0 0 120 100" aria-hidden="true">
      <circle className={styles.puff} style={{ '--i': 0 } as React.CSSProperties} cx="13" cy="92" r="5" />
      <circle className={styles.puff} style={{ '--i': 1 } as React.CSSProperties} cx="27" cy="77" r="8" />
      <g className={styles.cloud} style={{ '--i': 2 } as React.CSSProperties}>
        <path className={styles.puff} d={CLOUD} />
        {(Object.keys(ICONS) as Thought[]).map((name) => (
          <g
            key={name}
            className={styles.icon}
            data-on={name === icon || undefined}
            style={{ color: ICONS[name].color }}
            transform="translate(44.4 12.4) scale(2.3)"
          >
            {ICONS[name].icon}
          </g>
        ))}
      </g>
    </svg>
  )
}

/** The whistle's speech bubble, closed unless `open`. Its parent must be a size container that holds `--speech-x` and `--mouth-y`. */
export function Whistle({ open }: { open: boolean }) {
  return (
    <svg className={styles.speech} data-open={open || undefined} viewBox="0 0 160 100" aria-hidden="true">
      <path className={styles.bubble} d={SPEECH} />
      <g className={styles.note}>
        <svg x="96" y="16" width="40" height="40" viewBox="0 -960 960 960" aria-hidden="true">
          <path
            d="M286.5-163.5Q243-207 243-270t43.5-106.5Q330-420 393-420q28 0 50.5 8t39.5 22v-420q0-13 8.5-21.5T513-840h174q13 0 21.5 8.5T717-810v75q0 13-8.5 21.5T687-705H543v435q0 63-43.5 106.5T393-120q-63 0-106.5-43.5Z"
            fill="currentColor"
          />
        </svg>
      </g>
    </svg>
  )
}

/** The Z's of a sleeping pupil, hidden unless `open`. Its parent must be a size container that holds `--mouth-x` and `--mouth-y`. */
export function Snore({ open }: { open: boolean }) {
  return (
    <svg className={styles.sleep} data-open={open || undefined} viewBox="0 0 60 60" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <text key={i} className={styles.z} style={{ '--i': i } as React.CSSProperties} x="6" y="54">
          Z
        </text>
      ))}
    </svg>
  )
}

const KEYS = [0, 1, 2].flatMap((row) => [0, 1, 2].map((column) => ({ x: 7 + column * 13, y: 26 + row * 11 })))

/** A calculator held up in front of the pupil while it does a sum, hidden unless `open`. Its parent must be a size container. */
function Calculator({ open }: { open: boolean }) {
  return (
    <svg className={styles.calculator} data-open={open || undefined} viewBox="0 0 48 62" aria-hidden="true">
      <rect className={styles.bubble} x="1" y="1" width="46" height="60" rx="8" />
      <rect className={styles.screen} x="7" y="7" width="34" height="13" rx="3" />
      {KEYS.map((key, i) => (
        <rect key={`${key.x}-${key.y}`} className={styles.key} data-equals={i === 8 || undefined} x={key.x} y={key.y} width="8" height="7" rx="2" />
      ))}
    </svg>
  )
}

/** The live 3D pupil. The canvas and its thought bubble are decorative: the screen states the pupil's state in text beside it. */
export function Pupil3D({
  color,
  sections,
  accessories = BARE,
  ref,
  className,
}: {
  color: string
  sections: Sections
  accessories?: Worn
  ref?: Ref<PupilHandle>
  className?: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<PupilScene | null>(null)
  const queue = useRef<ReturnType<typeof setTimeout>[]>([])
  const first = useRef({ color, sections, accessories })
  // The bubble is always drawn, closed, so opening it is a transition. The last icon stays while it closes; a new one fades in over it.
  const [bubble, setBubble] = useState<{ open: boolean; icon: Thought | null }>({ open: false, icon: null })
  const [mouth, setMouth] = useState<Expression | null>(null)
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
  const { facts, guesses, doubts, exam } = sections
  useEffect(() => scene.current?.setSections({ facts, guesses, doubts, exam }), [facts, guesses, doubts, exam])
  useEffect(() => scene.current?.setAccessories(accessories), [accessories])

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
            const next = REACTIONS[shown].thought
            setBubble((b) => ({ open: Boolean(next), icon: next ?? b.icon }))
            setMouth(REACTIONS[shown].expression)
          }, at),
        )
        at += REACTIONS[event].hold ?? 0
      }
    },
    look(point) {
      scene.current?.look(point)
    },
    talk(on) {
      scene.current?.talk(on)
    },
  }))

  return (
    <div ref={host} className={`${styles.host} ${className ?? ''}`} aria-hidden="true">
      <ThoughtBubble open={bubble.open} icon={bubble.icon} />
      <Whistle open={mouth === 'whistling'} />
      <Snore open={mouth === 'sleepy'} />
      <Calculator open={mouth === 'calculating'} />
    </div>
  )
}
