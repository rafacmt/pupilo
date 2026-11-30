'use client'

import { type CSSProperties, type Ref, useEffect, useImperativeHandle, useRef } from 'react'
import type { Worn } from '../../lib/badges'
import type { PupilEvent } from '../../lib/core/events'
import { reducedMotion } from '../../lib/preferences'
import { LIVE } from '../stationery/figures'
import stationery from '../stationery/Stationery.module.css'
import { faceMarkup, type Seal, sealsMarkup, tabsMarkup } from './drawing'
import styles from './Pupil.module.css'
import { ARRIVAL_SECONDS, EXPRESSIONS, type Expression, easeFace, NEUTRAL, REACTIONS, type Sections, WAKE_SECONDS } from './reactions'

export type { Seal } from './drawing'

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
}

/**
 * The live pupil, drawn as the stationery notebook. It is decorative: the screen states the pupil's state in text
 * beside it. `asleep` starts it as a blank notebook with no face; playing `pupil.awoke` gives it one. With reduced
 * motion the face still changes, and nothing moves.
 */
export function Pupil({
  color,
  sections,
  ref,
  className,
  asleep,
  seals = NONE,
  worn,
  talking,
}: {
  color: string
  sections: Sections
  ref?: Ref<PupilHandle>
  className?: string
  asleep?: boolean
  seals?: Seal[]
  /** The items the user's badges released and the user put on it, by name. */
  worn?: Worn
  /** While the voice reads a reply. */
  talking?: boolean
}) {
  const body = useRef<HTMLDivElement>(null)
  const face = useRef<SVGGElement>(null)
  const queue = useRef<ReturnType<typeof setTimeout>[]>([])
  const state = useRef({ shown: { ...NEUTRAL }, expression: 'attentive' as Expression, awake: !asleep, wokeAt: 0, blinkUntil: 0, frame: 0, rest: 0 })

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
      const lid = now < s.blinkUntil ? 1 : waking
      if (face.current) face.current.innerHTML = s.awake ? faceMarkup(s.shown, lid) : ''
      const target = { ...NEUTRAL, ...EXPRESSIONS[s.expression] }
      const moving = (Object.keys(NEUTRAL) as (keyof typeof NEUTRAL)[]).some((k) => Math.abs(target[k] - s.shown[k]) > 0.01)
      if (moving || s.wokeAt || now < s.blinkUntil) s.frame = requestAnimationFrame(tick)
    }
    tick()
  }

  const react = (event: PupilEvent) => {
    const s = state.current
    const reaction = REACTIONS[event]
    clearTimeout(s.rest)
    body.current?.setAttribute('data-event', event)
    s.expression = reaction.expression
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
        body.current?.setAttribute('data-event', 'rest')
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
      if (!s.awake || document.hidden) return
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
        queue.current.push(setTimeout(() => react(event), at))
        at += REACTIONS[event].hold ?? 0
      }
    },
  }))

  return (
    <div className={className} aria-hidden="true">
      <div
        ref={body}
        className={`${stationery.figure} ${styles.pupil}`}
        style={{ '--pupil': color } as CSSProperties}
        data-asleep={!state.current.awake || undefined}
        data-talking={talking || undefined}
        data-glasses={worn?.glasses ?? undefined}
        data-tabs={worn?.tabs}
        data-stickers={worn?.stickers.join(' ') || undefined}
        data-ribbon={worn?.ribbon || undefined}
        data-teeth={worn?.teeth || undefined}
        data-patch={worn?.patch || undefined}
        data-hat={worn?.hat || undefined}
        data-leather={worn?.leather || undefined}
      >
        <svg viewBox="0 0 128 172" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          {/* biome-ignore lint/security/noDangerouslySetInnerHtml: generated markup from components/stationery/figures.ts, no user text */}
          <g dangerouslySetInnerHTML={{ __html: LIVE.back + tabsMarkup(sections) + LIVE.front }} />
          <g transform={LIVE.plane}>
            {/* biome-ignore lint/security/noDangerouslySetInnerHtml: drawn from the achievement glyphs, no user text */}
            <g dangerouslySetInnerHTML={{ __html: sealsMarkup(seals) }} />
            <g ref={face} />
          </g>
        </svg>
      </div>
    </div>
  )
}
