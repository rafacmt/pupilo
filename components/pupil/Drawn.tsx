'use client'

import { type CSSProperties, type Ref, useEffect, useImperativeHandle, useRef } from 'react'
import type { PupilEvent } from '../../lib/core/events'
import { reducedMotion } from '../../lib/preferences'
import { LIVE } from '../stationery/figures'
import stationery from '../stationery/Stationery.module.css'
import { afterFailures, POKE_WINDOW, pokedFace } from './3d/reactions'
import { BARE, calculatorMarkup, coverMarkup, EYE_Y, EYES, type Seal, sealsMarkup, type Thought, tabsMarkup, thoughtMarkup, type Worn } from './drawing'
import styles from './Pupil.module.css'
import { ARRIVAL_SECONDS, chatter, EXPRESSIONS, type Expression, easeFace, NEUTRAL, REACTIONS, type Sections, WAKE_SECONDS } from './reactions'

export type { Seal, Thought, Worn } from './drawing'

const NONE: Seal[] = []
const BLINK_MS = 140
/** A quick poke still shows a whole wink: the eye stays shut at least this long. */
const WINK_MS = 120
/** How long a poked face holds after the poke ends, before it calms down. */
const SETTLE_MS = { annoyed: 900, angry: 2500 }
/** The radius, in the cover's units, round each eye that takes a poke. */
const EYE_HIT = 5.5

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
  laugh: {
    frames: [
      { transform: 'none' },
      { transform: 'translateY(-3%) scale(1.01, 0.99)', offset: 0.15 },
      { transform: 'none', offset: 0.3 },
      { transform: 'translateY(-3%) scale(1.01, 0.99)', offset: 0.45 },
      { transform: 'none', offset: 0.6 },
      { transform: 'translateY(-2%)', offset: 0.75 },
      { transform: 'none' },
    ],
    duration: 1100,
  },
  arrive: {
    frames: [
      { transform: 'translateY(40%)', opacity: 0 },
      { transform: 'translateY(-4%)', opacity: 1, offset: 0.75 },
      { transform: 'none', opacity: 1 },
    ],
    duration: ARRIVAL_SECONDS * 1000,
  },
} satisfies Record<string, { frames: Keyframe[]; duration: number }>

/** How far the eyes follow the pointer, as a share of how far `look` can move them. */
const FOLLOW = 0.85
/** How long the eyes take to catch up with the pointer, in seconds: about two thirds of the way in this time. */
const LOOK_LAG = 0.18

const MOTION_OF: Partial<Record<Expression, keyof typeof MOTIONS>> = { confused: 'tilt', unsure: 'tilt', curious: 'lean', laughing: 'laugh' }

export type PupilHandle = {
  /** Shows events one after another, each after the previous one's hold. */
  play(events: PupilEvent[]): void
  /** Looks at a point on the page, in client coordinates; `null` goes back to following the pointer. */
  look(point: { x: number; y: number } | null): void
  /** Moves the mouth as if talking, while `on`. */
  talk(on: boolean): void
  /** Shows a thought bubble with this icon beside the pupil; `null` closes it. */
  think(thought: Thought | null): void
}

/** The parts of a face that keep moving while they show: the search, the shaped eyes, the note and the breath. */
const ALIVE = ['scan', 'heart', 'star', 'swirl', 'note', 'asleep', 'laugh'] as const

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
  pokable,
}: {
  color: string
  sections: Sections
  ref?: Ref<PupilHandle>
  className?: string
  asleep?: boolean
  seals?: Seal[]
  worn?: Worn
  /** The eyes take a poke: shut while pressed, an annoyed face, and an angry one after several pokes in a row. */
  pokable?: boolean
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
    /** Where the eyes are heading; `look` eases toward it, so they trail the pointer a little. */
    aim: { x: 0, y: 0 },
    ticked: 0,
    talking: false,
    thought: null as Thought | null,
    /** Set while the app points the eyes somewhere; until then they follow the pointer. */
    held: false,
    /** The eye poked, held shut while pressed and for at least WINK_MS; `winkShut` eases from 0 open to 1 closed. */
    wink: null as { side: -1 | 1; held: boolean; until: number } | null,
    winkShut: 0,
    pokes: [] as number[],
    /** The face to go back to once a poke has passed. */
    calm: 'attentive' as Expression,
  })

  /** Where a point on the page sits from the pupil's middle, in -1..1, scaled by `reach`. */
  const toward = (point: { x: number; y: number }, reach: number) => {
    const box = body.current?.getBoundingClientRect()
    if (!box?.width) return { x: 0, y: 0 }
    return { x: Math.tanh(((point.x - box.left) / box.width - 0.5) * 2) * reach, y: Math.tanh(((point.y - box.top) / box.height - 0.4) * 2) * reach }
  }

  const move = (name: keyof typeof MOTIONS) => {
    if (reducedMotion()) return
    body.current?.animate(MOTIONS[name].frames, { duration: MOTIONS[name].duration, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
  }

  const draw = () => {
    const s = state.current
    cancelAnimationFrame(s.frame)
    const tick = () => {
      const now = performance.now()
      // The eyes glide toward where they aim: each frame closes part of the gap, by the time since the last frame.
      const dt = s.ticked ? Math.min(0.05, (now - s.ticked) / 1000) : 1 / 60
      s.ticked = now
      const glide = reducedMotion() ? 1 : 1 - Math.exp(-dt / LOOK_LAG)
      s.look = { x: s.look.x + (s.aim.x - s.look.x) * glide, y: s.look.y + (s.aim.y - s.look.y) * glide }
      const gliding = Math.abs(s.aim.x - s.look.x) + Math.abs(s.aim.y - s.look.y) > 0.002
      const still = reducedMotion()
      easeFace(s.shown, s.expression, still ? 1 : 0.16)
      const waking = s.wokeAt ? Math.max(0, 1 - (now - s.wokeAt) / (WAKE_SECONDS * 1000)) : 0
      if (s.wokeAt && !waking) s.wokeAt = 0
      const blinking = !still && now < s.blinkUntil
      const lid = blinking ? 1 : waking
      const t = still ? 0 : now / 1000
      if (s.wink) {
        const shut = s.wink.held || now < s.wink.until ? 1 : 0
        s.winkShut += (shut - s.winkShut) * (still ? 1 : 0.45)
        if (!shut && s.winkShut < 0.02) [s.wink, s.winkShut] = [null, 0]
      }
      const wink = s.wink ? { side: s.wink.side, shut: s.winkShut } : undefined
      const motion = { look: s.look, talk: s.talking && !still ? chatter(t) : 0, t, wink }
      if (face.current) face.current.innerHTML = coverMarkup(NONE, s.awake ? s.shown : null, lid, wearing.current, motion)
      if (held.current) held.current.innerHTML = s.awake ? calculatorMarkup(s.shown.calculator) + thoughtMarkup(s.thought, t) : ''
      const target = { ...NEUTRAL, ...EXPRESSIONS[s.expression] }
      const moving = (Object.keys(NEUTRAL) as (keyof typeof NEUTRAL)[]).some((k) => Math.abs(target[k] - s.shown[k]) > 0.01)
      const alive = !still && s.awake && (s.talking || ['sum', 'question', 'doubt'].includes(s.thought ?? '') || ALIVE.some((k) => s.shown[k] > 0.02))
      if (gliding || moving || alive || s.wokeAt || blinking || s.wink) s.frame = requestAnimationFrame(tick)
    }
    tick()
  }

  /** A poke in one eye: it shuts that eye and looks annoyed, and several pokes in a row make it angry, with a hop. */
  const poke = (side: -1 | 1) => {
    const s = state.current
    if (!s.awake) return
    const now = performance.now()
    if (s.expression !== 'annoyed' && s.expression !== 'angry') s.calm = s.expression
    s.pokes = [...s.pokes.filter((at) => now - at < POKE_WINDOW), now]
    s.wink = { side, held: true, until: now + WINK_MS }
    clearTimeout(s.rest)
    s.expression = pokedFace(s.pokes, now)
    if (s.expression === 'angry') move('hop')
    draw()
  }

  const release = () => {
    const s = state.current
    if (!s.wink?.held) return
    s.wink.held = false
    clearTimeout(s.rest)
    s.rest = window.setTimeout(
      () => {
        s.expression = s.calm
        draw()
      },
      SETTLE_MS[s.expression === 'angry' ? 'angry' : 'annoyed'],
    )
    draw()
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
      state.current.held = Boolean(point)
      state.current.aim = point ? toward(point, 1) : { x: 0, y: 0 }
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: listens once; `draw` and `toward` read refs
  useEffect(() => {
    const follow = (e: PointerEvent) => {
      const s = state.current
      if (s.held || !s.awake || reducedMotion()) return
      s.aim = toward({ x: e.clientX, y: e.clientY }, FOLLOW)
      draw()
    }
    window.addEventListener('pointermove', follow, { passive: true })
    return () => window.removeEventListener('pointermove', follow)
  }, [])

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
            {pokable &&
              ([-1, 1] as const).map((side) => (
                <circle
                  key={side}
                  className={styles.eye}
                  data-poke=""
                  cx={EYES[side < 0 ? 0 : 1]}
                  cy={EYE_Y}
                  r={EYE_HIT}
                  onPointerDown={(e) => {
                    e.preventDefault()
                    e.currentTarget.setPointerCapture(e.pointerId)
                    poke(side)
                  }}
                  onPointerUp={release}
                  onPointerCancel={release}
                  onLostPointerCapture={release}
                />
              ))}
          </g>
          <g ref={held} />
        </svg>
      </div>
    </div>
  )
}
