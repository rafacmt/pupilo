import type { PupilEvent } from '../../lib/core/events'

/** The numbers that draw the face. An expression overrides some of them; changing expression eases each one toward the new value. */
export const NEUTRAL = {
  width: 46,
  height: 46,
  /** How far both eyes sit from their place, in px of the face: where the pupil looks. */
  eyeX: 0,
  eyeY: 0,
  lid: 0,
  rightLid: 0,
  lidTilt: 0,
  glint: 1,
  glintX: 0,
  glintY: 0,
  rightScale: 1,
  smile: 0.5,
  mouthOpen: 0,
  mouthWidth: 24,
  mouthX: 0,
  mouthY: 0,
  tear: 0,
  /** One brow raised over the right eye and the other level over the left, from 0 (no brows) to 1. */
  brow: 0,
  /** Asleep: the eyes become closed arcs and the mouth a round one that breathes. */
  asleep: 0,
  /** Shut in joy: the eyes become closed arcs bowing up. */
  happy: 0,
  /** The mouth as an O, from 0 (the usual curve) to 1. */
  round: 0,
}
export type Face = typeof NEUTRAL

// Both eyes share the same lid, except in `confused`: one narrowed eye reads as a facial droop.
// Lids tilt inward (that reads as angry) only in `annoyed` and `angry`, which come from the user poking an eye, never from
// what was taught. `unsure` never droops (not knowing is a pupil's normal state).
export const EXPRESSIONS = {
  attentive: {},
  understood: { lid: 1, glint: 0, happy: 1, smile: 1, mouthWidth: 28 },
  curious: { smile: 0, mouthOpen: 1, mouthWidth: 10, mouthX: 49.5, round: 1 },
  confused: { rightLid: 0.5, lidTilt: -0.18, smile: -0.35, mouthWidth: 22, mouthX: 8 },
  unsure: { width: 44, height: 43, eyeX: -8, eyeY: 8, lid: 0.1, lidTilt: -0.12, smile: -0.18, mouthWidth: 13, mouthX: -8 },
  thinking: { eyeX: -6, eyeY: -20, smile: 0.25, mouthWidth: 12, mouthX: 14 },
  pondering: { brow: 1, rightScale: 1.12, glintX: 12, glintY: -10, smile: 0, mouthWidth: 12, mouthX: 12 },
  proud: { lid: 1, glint: 0, happy: 1, eyeX: 10, eyeY: -40, smile: -0.15, mouthOpen: 0.4, mouthWidth: 18, mouthX: 10, mouthY: -63 },
  annoyed: { lid: 0.2, lidTilt: 0.1, smile: -0.35, mouthWidth: 16, mouthX: 6 },
  angry: { lid: 0.32, lidTilt: 0.34, glint: 0.5, smile: -0.9, mouthWidth: 22 },
  reasoning: { eyeX: 8, eyeY: -8, lid: 0.22, smile: 0, mouthWidth: 14, mouthX: 10 },
  calculating: { eyeX: 8, eyeY: -20, smile: 0.1, mouthWidth: 9, mouthX: -10 },
  upset: { lid: 0.32, smile: -0.3, mouthWidth: 20, mouthX: 6 },
  frustrated: { height: 38, eyeY: 4, lid: 0.36, smile: -0.12, mouthWidth: 27 },
  sad: { height: 43, eyeY: 8, lid: 0.14, lidTilt: -0.3, smile: -0.6, mouthWidth: 16 },
  verySad: { height: 41, eyeY: 10, lid: 0.2, lidTilt: -0.36, smile: -1, mouthWidth: 18, tear: 1 },
  tired: { eyeY: 6, lid: 0.46, smile: -0.1, mouthWidth: 14 },
  sleepy: { lid: 1, glint: 0, smile: 0, mouthOpen: 0.5, mouthWidth: 9, asleep: 1 },
  whistling: { eyeX: -6, eyeY: -20, smile: 0, mouthOpen: 1, mouthWidth: 7, mouthX: 40, round: 1 },
  smitten: { eyeY: -28, mouthY: -28 },
  starry: { eyeY: -24, smile: -0.15, mouthOpen: 0.72, mouthWidth: 32, mouthY: -26 },
  dizzy: { smile: -0.15, mouthOpen: 0.4, mouthWidth: 18, mouthX: 6 },
} satisfies Record<string, Partial<Face>>
export type Expression = keyof typeof EXPRESSIONS

export type EyeShape = 'heart' | 'star' | 'swirl'
/** Expressions that draw both eyes as a shape. The shape grows in, moves while it shows, and shrinks out. */
export const EYES: Partial<Record<Expression, EyeShape>> = { smitten: 'heart', starry: 'star', dizzy: 'swirl' }

export const EYE_BOUNCE_SECONDS = 0.9

/** Size of a shaped eye as it bounces in, from 0 at the start to 1 at the end: it overshoots and settles in springs. */
export const bounce = (progress: number) => {
  const p = Math.min(1, Math.max(0, progress))
  return p === 1 ? 1 : 1 - 2 ** (-8 * p) * Math.cos(p * Math.PI * 4.5)
}

/** Spin in radians, summed over frames and decaying, above which the pupil gets dizzy: about two quick full turns. */
export const DIZZY_WHIRL = 7

/** The icon a thought bubble beside the pupil's head shows. */
export type Thought = 'dots' | 'link' | 'sum' | 'question' | 'doubt' | 'scribble' | 'gear' | 'lock'

/** What the pupil does when the app reports an event. `hold` is how long the expression stays before it rests. */
/** `entrance` plays the arrival: the notebook rises, turns to the front and settles, then hops when the hold ends. */
/** `thought` shows a bubble until the next event. `ongoing` events neither end a request nor reset the failures in a row. */
type Reaction = { expression: Expression; hop?: boolean; hold?: number; entrance?: boolean; thought?: Thought; ongoing?: boolean }
export const REACTIONS: Record<PupilEvent, Reaction> = {
  'pupil.arrived': { expression: 'curious', entrance: true, hold: 1800 },
  'turn.waiting': { expression: 'thinking', thought: 'dots', ongoing: true },
  'turn.reasoning': { expression: 'reasoning', thought: 'link', ongoing: true },
  'turn.calculating': { expression: 'calculating', thought: 'sum', ongoing: true },
  'fact.added': { expression: 'understood', hop: true, hold: 1600 },
  'fact.removed': { expression: 'attentive', hop: true, hold: 800 },
  'fact.conflict': { expression: 'confused', hold: 4000 },
  'message.unclear': { expression: 'confused', hold: 2600 },
  'question.asked': { expression: 'curious', hold: 4000, thought: 'question' },
  'question.answered': { expression: 'understood', hold: 1600 },
  'question.unknown': { expression: 'unsure', hold: 3000, thought: 'doubt' },
  'guess.proposed': { expression: 'curious', hop: true, hold: 5000 },
  'guess.confirmed': { expression: 'proud', hop: true, hold: 2000 },
  'guess.rejected': { expression: 'unsure', hold: 1800 },
  'exam.started': { expression: 'pondering', hold: 5000 },
  'exam.answer.right': { expression: 'proud', hop: true },
  'exam.answer.wrong': { expression: 'sad' },
  'exam.passed': { expression: 'starry', hop: true, hold: 4000 },
  'exam.failed': { expression: 'verySad', hold: 4000 },
  'request.failed': { expression: 'upset', hold: 6000 },
  'request.failed.again': { expression: 'frustrated', thought: 'scribble', hold: 6000 },
  'pupil.idle': { expression: 'whistling', hold: 5000, ongoing: true },
  'pupil.sleepy': { expression: 'sleepy', ongoing: true },
  'pupil.tired': { expression: 'tired', hold: 4000 },
  'hover.start': { expression: 'understood', ongoing: true },
  'hover.about': { expression: 'thinking', thought: 'question', ongoing: true },
  'hover.preferences': { expression: 'thinking', thought: 'gear', ongoing: true },
  'hover.privacy': { expression: 'thinking', thought: 'lock', ongoing: true },
  'pupil.named': { expression: 'smitten', hold: 1800 },
  rest: { expression: 'attentive', ongoing: true },
}

/** The event to show for a reported one, and the failures in a row after it: a second failure in a row shows frustration. */
export function afterFailures(event: PupilEvent, failures: number): [PupilEvent, number] {
  if (event === 'request.failed') return [failures ? 'request.failed.again' : event, failures + 1]
  return [event, REACTIONS[event].ongoing ? failures : 0]
}

export const POKE_WINDOW = 2000
const POKES_TO_ANGER = 4

/** The face for being poked in the eye: annoyed, or angry after several pokes within `POKE_WINDOW` ms. */
export const pokedFace = (pokes: number[], now: number): Expression =>
  pokes.filter((at) => now - at < POKE_WINDOW).length >= POKES_TO_ANGER ? 'angry' : 'annoyed'

/** How much each part of the notebook holds. `exam: null` means no exam yet; `exam: 0` is an exam scored zero. */
export type Sections = { facts: number; guesses: number; doubts: number; exam: number | null }

/** The four tabs, top to bottom, and the count at which each reaches full length. Their colours are the `--section-*` tokens. */
export const SECTIONS = [
  { key: 'facts', full: 40 },
  { key: 'guesses', full: 10 },
  { key: 'doubts', full: 6 },
  { key: 'exam', full: 6 },
] as const

const HIDDEN = 0.001

/** Length of a side tab, from hidden to 1. A tab shows only when its section has content; the exam tab shows once an exam was taken. */
export function tabLength(key: keyof Sections, counts: Sections): number {
  const value = counts[key]
  const full = SECTIONS.find((s) => s.key === key)?.full ?? 1
  if (value == null || (key !== 'exam' && !value)) return HIDDEN
  return 0.42 + 0.58 * Math.min(1, value / full)
}

/** Thickness of the page block: thin when empty, thickest at 50 facts and guesses. */
export const pageThickness = (counts: Sections) => 0.12 + (Math.min(50, counts.facts + counts.guesses) / 50) * 0.36

export const ARRIVAL_SECONDS = 1.2

/** Where the notebook is during its arrival, from 0 (below the floor, turned away) to 1 (in place, with a small overshoot on the way). */
export function arrival(progress: number) {
  const p = Math.min(1, Math.max(0, progress))
  const settle = 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2
  return { rise: (1 - settle) * -1.8, turn: (1 - p) ** 3 * -2 * Math.PI }
}

/**
 * Where a point of the page is around a pupil drawn in `box`, in -1..1 and flattened toward the edges; `null` for a box with no size.
 * `reach` sharpens the vertical: a screen that points the gaze at things beside the pupil needs the top and the bottom one to read apart.
 */
export function towards(box: { left: number; top: number; width: number; height: number }, x: number, y: number, reach = 1) {
  if (!box.width || !box.height) return null
  return { x: Math.tanh(((x - box.left) / box.width - 0.5) * 2), y: Math.tanh(((y - box.top) / box.height - 0.4) * 2 * reach) }
}

/**
 * How open the mouth is at `t` seconds of talking, from 0 to 1: quick flaps of uneven height, like syllables.
 * ponytail: it does not follow the words; the voice's word boundaries could drive it if the flaps read as out of step.
 */
export const chatter = (t: number) => (0.5 + 0.5 * Math.sin(t * 17)) * (0.6 + 0.4 * Math.sin(t * 4.7 + 1))

export const BLINK_SECONDS = 0.2

/** How open the eyelid is during a blink, from 1 to 0 and back: it shuts in the first third, gathering speed, and opens over the rest, slowing down. */
export function blink(progress: number) {
  const p = Math.min(1, Math.max(0, progress))
  return p < 1 / 3 ? 1 - (p * 3) ** 2 : 1 - (1.5 - p * 1.5) ** 2
}

export const HOP_SECONDS = 0.7
const TAKE_OFF = 0.18
const LANDING = 0.7

/**
 * The notebook during a hop, from 0 to 1: it crouches, leaves the floor, follows a parabola, lands and settles.
 * `lift` is its height, from 0 on the floor to 1 at the top. `stretch` is how much taller than at rest it is, from -1 to 1:
 * squashed in the crouch and deeper on landing, stretched while it moves fast through the air, at rest at the top and at the end.
 */
export function hop(progress: number) {
  const p = Math.min(1, Math.max(0, progress))
  if (p < TAKE_OFF) return { lift: 0, stretch: -0.6 * Math.sin((p / TAKE_OFF) * Math.PI) }
  if (p < LANDING) {
    const air = (p - TAKE_OFF) / (LANDING - TAKE_OFF)
    return { lift: 4 * air * (1 - air), stretch: Math.sin(air * 2 * Math.PI) ** 2 }
  }
  const settle = (p - LANDING) / (1 - LANDING)
  return { lift: 0, stretch: -1.7 * Math.sin(settle * Math.PI) * (1 - settle) }
}

/** The share of the way covered in `frames` frames of 1/60 s by an ease that covers `rate` of it in one, so motion lasts the same at any refresh rate. */
export const eased = (rate: number, frames: number) => 1 - (1 - rate) ** frames

/** Moves the shown face a step toward an expression. `rate` 1 jumps straight to it. */
export function easeFace(shown: Face, expression: Expression, rate: number) {
  const target: Face = { ...NEUTRAL, ...EXPRESSIONS[expression] }
  for (const name of Object.keys(NEUTRAL) as (keyof Face)[]) shown[name] += (target[name] - shown[name]) * rate
}
