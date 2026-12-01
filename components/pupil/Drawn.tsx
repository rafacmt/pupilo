'use client'

import { type CSSProperties, type Ref, useEffect, useImperativeHandle, useRef } from 'react'
import type { PupilEvent } from '../../lib/core/events'
import { reducedMotion } from '../../lib/preferences'
import { LIVE } from '../stationery/figures'
import stationery from '../stationery/Stationery.module.css'
import { afterFailures } from './3d/reactions'
import { BARE, calculatorMarkup, coverMarkup, type Seal, sealsMarkup, type Thought, tabsMarkup, thoughtMarkup, type Worn } from './drawing'
import styles from './Pupil.module.css'
import { ARRIVAL_SECONDS, chatter, EXPRESSIONS, type Expression, easeFace, NEUTRAL, REACTIONS, type Sections, WAKE_SECONDS } from './reactions'

export type { Seal, Thought, Worn } from './drawing'

const NONE: Seal[] = []
const BLINK_MS = 140

const MOTIONS = {
  hop: {
    frames: [
      { transform: 'none' },
      { transform: 'scale(1.04, 0.94)', offset: 0.18 },
      { transform: 'translateY(-9%) scale(0.97, 1.04)', offset: 0.5 },
      { transform: 'scale(1.03, 0.97)', offset: 0.82 },
      { transform: 'none' },
    ],
    duration: 520,
  },
  tilt: { frames: [{ transform: 'none' }, { transform: 'rotate(-4deg)', offset: 0.35 }, { transform: 'none' }], duration: 900 },
  lean: { frames: [{ transform: 'none' }, { transform: 'rotate(3deg)', offset: 0.4 }, { transform: 'none' }], duration: 1100 },
  arrive: {
    frames: [
      { transform: 'translateY(40%)', opacity: 0 },
      { transform: 'translateY(-4%)', opacity: 1, offset: 0.75 },
      { transform: 'none', opacity: 1 },
    ],
    duration: ARRIVAL_SECONDS * 1000,
  },
} satisfies Record<string, { frames: Keyframe[]; duration: number }>

const MOTION_OF: Partial<Record<Expression, keyof typeof MOTIONS>> = { confused: 'tilt', unsure: 'tilt', curious: 'lean' }

export type PupilHandle = {
  /** Shows events one after another, each after the previous one's hold. */
  play(events: PupilEvent[]): void
  /** Looks at a point on the page, in client coordinates; `null` looks straight ahead. */
  look(point: { x: number; y: number } | null): void
  /** Moves the mouth as if talking, while `on`. */
  talk(on: boolean): void
  /** Shows a thought bubble with this icon beside the pupil; `null` closes it. */
  think(thought: Thought | null): void
}

/** The parts of a face that keep moving while they show: the search, the shaped eyes, the note and the breath. */
const ALIVE = ['scan', 'heart', 'star', 'swirl', 'note', 'asleep'] as const

/**
 * The live pupil, drawn as the stationery notebook. It is decorative: the screen states the pupil's state in text
 * beside it. `asleep` starts it as a blank notebook with no face; playing `pupil.awoke` gives it one. With reduced
 * motion the face still changes, and nothing moves.
 */
export function DrawnPupil({
  color,
  sections,
  ref,
  className,
  asleep,
  seals = NONE,
  worn = BARE,
}: {
  color: string
  sections: Sections
  ref?: Ref<PupilHandle>
  className?: string
  asleep?: boolean
  seals?: Seal[]
  worn?: Worn
}) {
  const body = useRef<HTMLDivElement>(null)
  const face = useRef<SVGGElement>(null)
  const held = useRef<SVGGElement>(null)
  const wearing = useRef(worn)
  wearing.current = worn
  const queue = useRef<ReturnType<typeof setTimeout>[]>([])
  const failures = useRef(0)
  const state = useRef({
    shown: { ...NEUTRAL },
    expression: 'attentive' as Expression,
    awake: !asleep,
    wokeAt: 0,
    blinkUntil: 0,
    frame: 0,
    rest: 0,
    look: { x: 0, y: 0 },
    talking: false,
    thought: null as Thought | null,
  })

  const move = (name: keyof typeof MOTIONS) => {
    if (reducedMotion()) return
    body.current?.animate(MOTIONS[name].frames, { duration: MOTIONS[name].duration, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
  }

  const draw = () => {
    const s = state.current
    cancelAnimationFrame(s.frame)
    const tick = () => {
      const now = performance.now()
      const still = reducedMotion()
      easeFace(s.shown, s.expression, still ? 1 : 0.16)
      const waking = s.wokeAt ? Math.max(0, 1 - (now - s.wokeAt) / (WAKE_SECONDS * 1000)) : 0
      if (s.wokeAt && !waking) s.wokeAt = 0
      const blinking = !still && now < s.blinkUntil
      const lid = blinking ? 1 : waking
      const t = still ? 0 : now / 1000
      const motion = { look: s.look, talk: s.talking && !still ? chatter(t) : 0, t }
      if (face.current) face.current.innerHTML = coverMarkup(NONE, s.awake ? s.shown : null, lid, wearing.current, motion)
      if (held.current) held.current.innerHTML = s.awake ? calculatorMarkup(s.shown.calculator) + thoughtMarkup(s.thought, t) : ''
      const target = { ...NEUTRAL, ...EXPRESSIONS[s.expression] }
      const moving = (Object.keys(NEUTRAL) as (keyof typeof NEUTRAL)[]).some((k) => Math.abs(target[k] - s.shown[k]) > 0.01)
      const alive = !still && s.awake && (s.talking || ['sum', 'question', 'doubt'].includes(s.thought ?? '') || ALIVE.some((k) => s.shown[k] > 0.02))
      if (moving || alive || s.wokeAt || blinking) s.frame = requestAnimationFrame(tick)
    }
    tick()
  }

  const react = (event: PupilEvent) => {
    const s = state.current
    const reaction = REACTIONS[event]
    clearTimeout(s.rest)
    s.expression = reaction.expression
    s.thought = reaction.thought ?? null
    if (reaction.wake) {
      s.awake = true
      s.wokeAt = reducedMotion() ? 0 : performance.now()
      queue.current.push(setTimeout(() => move('hop'), WAKE_SECONDS * 1000))
    }
    if (reaction.entrance) move('arrive')
    else if (reaction.hop) move('hop')
    else if (MOTION_OF[reaction.expression]) move(MOTION_OF[reaction.expression] as keyof typeof MOTIONS)
    if (reaction.hold)
      s.rest = window.setTimeout(() => {
        s.expression = 'attentive'
        if (reaction.entrance) move('hop')
        draw()
      }, reaction.hold)
    draw()
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: draws the first face once and starts blinking; later changes go through `play`
  useEffect(() => {
    const s = state.current
    const pending = queue.current
    draw()
    const blink = window.setInterval(() => {
      if (!s.awake || document.hidden || reducedMotion()) return
      s.blinkUntil = performance.now() + BLINK_MS
      draw()
    }, 4200)
    return () => {
      clearInterval(blink)
      clearTimeout(s.rest)
      cancelAnimationFrame(s.frame)
      for (const timer of pending) clearTimeout(timer)
    }
  }, [])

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
            react(shown)
          }, at),
        )
        at += REACTIONS[event].hold ?? 0
      }
    },
    look(point) {
      const box = body.current?.getBoundingClientRect()
      state.current.look =
        point && box?.width
          ? { x: Math.tanh(((point.x - box.left) / box.width - 0.5) * 2), y: Math.tanh(((point.y - box.top) / box.height - 0.4) * 2) }
          : { x: 0, y: 0 }
      draw()
    },
    talk(on) {
      state.current.talking = on
      draw()
    },
    think(thought) {
      state.current.thought = thought
      draw()
    },
  }))

  // biome-ignore lint/correctness/useExhaustiveDependencies: redraws with what the pupil wears; `draw` reads it from a ref
  useEffect(() => draw(), [worn])

  return (
    <div className={className} aria-hidden="true">
      <div
        ref={body}
        className={`${stationery.figure} ${styles.pupil}`}
        style={{ '--pupil': color } as CSSProperties}
        data-asleep={!state.current.awake || undefined}
      >
        <svg viewBox="0 0 128 172" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          {/* biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text */}
          <g dangerouslySetInnerHTML={{ __html: LIVE.back + tabsMarkup(sections) + LIVE.front }} />
          <g transform={LIVE.plane}>
            {/* biome-ignore lint/security/noDangerouslySetInnerHtml: drawn from the achievement glyphs, no user text */}
            <g dangerouslySetInnerHTML={{ __html: sealsMarkup(seals) }} />
            <g ref={face} />
          </g>
          <g ref={held} />
        </svg>
      </div>
    </div>
  )
}
