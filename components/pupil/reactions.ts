import type { PupilEvent } from '../../lib/core/events'
import type { Thought } from './drawing'

/** The numbers that draw the face. An expression overrides some of them; changing expression eases each one toward the new value. */
export const NEUTRAL = {
  width: 46,
  height: 60,
  /** How far both eyes sit from their place, in px of the 3D pupil's 512 px face: where the pupil looks. */
  eyeX: 0,
  eyeY: 0,
  lid: 0,
  /** One eye's top lid lowered further than `lid` lowers both, from 0 to 1 of the eye's height. */
  lidL: 0,
  lidR: 0,
  /** Each eye's bottom lid raised, from 0 to 1 of the eye's height. */
  lowL: 0,
  lowR: 0,
  lidTilt: 0,
  cheek: 0,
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
  /** How much the brows show, from 0 (no brows) to 1. */
  brow: 0,
  /** How far each eye moves out from its place (in), in px of the 512 px face: the space between the eyes. */
  eyeGap: 0,
  /** How high each brow sits over its eye, -1 lowered to 1 raised. */
  browL: 0,
  browR: 0,
  /** How much each brow bows up in the middle: 0 straight, negative bows it down. A brow at rest bows a little. */
  browArchL: 0.2,
  browArchR: 0.2,
  /** Each brow's tilt: positive brings its inner end down (cross), negative lifts it (worried). */
  browTiltL: 0,
  browTiltR: 0,
  /** Each brow's length, as a share of its usual one. */
  browWidthL: 1,
  browWidthR: 1,
  /** Asleep: the eyes become closed arcs bowing down and the mouth a round one. */
  asleep: 0,
  /** Shut in joy: the eyes become closed arcs bowing up. */
  happy: 0,
  /** Eyes shut as a single line each, 0 open or 1 shut, bowed by `closedCurve`. */
  closed: 0,
  /** How a shut eye's line bows: positive up (content), negative down (asleep), 0 straight. */
  closedCurve: 0.6,
  /** The mouth as an O, from 0 (the usual curve) to 1. */
  round: 0,
  /** Both eyes looking from one side to the other, as if searching. */
  scan: 0,
  /** Shaped eyes, from 0 (plain eyes) to 1: hearts and stars in colour, a swirl in ink. */
  heart: 0,
  star: 0,
  swirl: 0,
  /** The top of the cover flushed, a shade of the cover colour toward red. */
  flush: 0,
  /** A calculator held up in front of the notebook. */
  calculator: 0,
  /** One note floating beside the mouth. */
  note: 0,
  /** A wide open smile showing a white row of teeth, from 0 (the usual mouth) to 1. */
  grin: 0,
  /** Laughing: the open smile opens and closes quickly, as in a laugh. */
  laugh: 0,
  /** The tip of the tongue poking up from the mouth's outer corner, as when concentrating. */
  tongue: 0,
}
export type Face = typeof NEUTRAL

// Both eyes share the same lid. Lids tilt inward (that reads as angry) only in `annoyed` and `angry`, which come from the
// user poking an eye, never from what was taught; `reasoning` and `calculating` draw the brows in a little, as effort,
// with the lids level. `veryHappy`, `laughing` and `concentrating` are drawn but no event shows them yet.
// `unsure` never droops (not knowing is a pupil's normal state). Heights are the 3D pupil's, scaled to the drawn oval eye.
export const EXPRESSIONS = {
  attentive: { mouthWidth: 16, smile: 0.29 },
  understood: { cheek: 0.62, lid: 1, glint: 0, happy: 1, smile: 1, mouthWidth: 28 },
  curious: { smile: 0, mouthOpen: 1, mouthWidth: 10, mouthX: 49.5, round: 1, scan: 1 },
  confused: { brow: 1, browR: 0.9, browArchR: 1.0, browL: -0.45, smile: -0.35, mouthWidth: 22, mouthX: 8 },
  unsure: { width: 44, height: 56, eyeX: -8, eyeY: 8, lid: 0.1, lidTilt: -0.12, smile: -0.18, mouthWidth: 13, mouthX: -8 },
  thinking: { eyeX: -6, eyeY: -20, brow: 0.9, browL: 1, smile: 0.25, mouthWidth: 12, mouthX: 14, browR: 0.08, browTiltL: 0.03, browTiltR: 0.03 },
  pondering: { brow: 1, browR: 1, browArchR: 1.2, rightScale: 1.12, glintX: 12, glintY: -10, smile: 0, mouthWidth: 12, mouthX: -41 },
  proud: { cheek: 0.5, lid: 1, glint: 0, happy: 1, eyeX: 10, eyeY: -40, smile: -0.15, mouthOpen: 0.78, mouthWidth: 20, mouthX: 10, mouthY: -63 },
  annoyed: { lid: 0.2, lidTilt: 0.1, brow: 0.85, browL: -0.2, browR: -0.2, browTiltL: 0.7, browTiltR: 0.7, smile: -0.2, mouthWidth: 16, mouthX: 6 },
  angry: { lid: 0.32, lidTilt: 0.34, browL: -0.49, browR: -0.45, browTiltL: 1.5, browTiltR: 1.5, glint: 0.5, smile: -0.28, mouthWidth: 22, flush: 1, brow: 1 },
  reasoning: { eyeX: 8, eyeY: -8, lid: 0.22, brow: 0.9, browL: -0.1, browR: 0.1, browTiltL: 0.35, browTiltR: 0.35, smile: 0, mouthWidth: 14, mouthX: 10 },
  // Eyes down on the calculator it holds low and right, the mouth pulled to one side in effort, both brows drawn in.
  calculating: {
    eyeX: 38,
    eyeY: 82,
    brow: 1,
    browL: 1,
    browTiltL: 0.55,
    browTiltR: 0.55,
    smile: 0.13,
    mouthWidth: 16,
    mouthX: -22,
    calculator: 1,
    browR: -0.14,
  },
  upset: { lid: 0.32, smile: -0.3, mouthWidth: 20, mouthX: 6 },
  frustrated: { height: 54, eyeY: 4, lid: 0.36, smile: -0.01, mouthWidth: 27 },
  sad: { height: 56, eyeY: 8, lid: 0.14, lidTilt: -0.3, brow: 0.9, browL: 0.15, browR: 0.15, browTiltL: -1, browTiltR: -1, smile: -0.2, mouthWidth: 16 },
  verySad: {
    height: 53,
    eyeY: 10,
    lid: 0.2,
    lidTilt: -0.36,
    brow: 1,
    browL: -0.8,
    browR: -0.77,
    browTiltL: -1.3,
    browTiltR: -1.3,
    smile: -0.55,
    mouthWidth: 18,
    tear: 1,
  },
  tired: { eyeY: 6, lid: 0.46, smile: -0.05, mouthWidth: 14 },
  sleepy: { lid: 1, glint: 0, smile: 0, mouthOpen: 0.5, mouthWidth: 9, asleep: 1 },
  whistling: { eyeX: -6, eyeY: -20, smile: 0, mouthOpen: 1, mouthWidth: 4, mouthX: 62, round: 1, note: 1 },
  smitten: { eyeY: -28, mouthY: -28, heart: 1, eyeX: -10, width: 32, height: 47, eyeGap: 42 },
  starry: { eyeY: -24, smile: -0.15, mouthOpen: 0.72, mouthWidth: 32, mouthY: -26, star: 1, eyeGap: 14 },
  dizzy: { smile: -0.15, mouthOpen: 0.4, mouthWidth: 18, mouthX: 6, swirl: 1 },
  veryHappy: { eyeY: -12, mouthY: -4, mouthWidth: 36, grin: 1 },
  laughing: { cheek: 0.1, lid: 1, glint: 0, happy: 1, eyeY: -12, mouthY: -46, mouthWidth: 30, grin: 1, laugh: 1 },
  // Thinking hard: eyes up and aside, brows raised, the mouth pulled to one side with the tongue tip poking up.
  concentrating: { eyeX: -6, eyeY: -20, browL: -0.58, browArchR: 0.5, smile: -0.32, mouthWidth: 12, mouthX: 100, tongue: 1, brow: 1, browR: 1, mouthY: 4 },
} satisfies Record<string, Partial<Face>>
export type Expression = keyof typeof EXPRESSIONS

/** What the pupil does when the app reports an event. `hold` is how long the expression stays before it rests. */
/** `entrance` plays the arrival: the notebook rises into place and settles, then hops when the hold ends. */
/** `wake` gives a blank notebook its face: the eyes open over `WAKE_SECONDS`, then it hops. */
export const REACTIONS: Record<PupilEvent, { expression: Expression; hop?: boolean; hold?: number; entrance?: boolean; wake?: boolean; thought?: Thought }> = {
  'pupil.arrived': { expression: 'curious', entrance: true, hold: 1800 },
  'pupil.awoke': { expression: 'curious', wake: true, hold: 1800 },
  'turn.waiting': { expression: 'thinking', thought: 'dots' },
  'turn.reasoning': { expression: 'reasoning', thought: 'link' },
  'fact.added': { expression: 'understood', hop: true, hold: 1600 },
  'fact.removed': { expression: 'attentive', hop: true, hold: 800 },
  'message.unclear': { expression: 'confused', hold: 2600 },
  'question.asked': { expression: 'curious', hold: 4000, thought: 'question' },
  'question.answered': { expression: 'understood', hold: 1600 },
  'question.unknown': { expression: 'unsure', hold: 3000, thought: 'doubt' },
  'guess.proposed': { expression: 'curious', hop: true, hold: 5000 },
  'guess.confirmed': { expression: 'proud', hop: true, hold: 2000 },
  'guess.rejected': { expression: 'unsure', hold: 1800 },
  'turn.calculating': { expression: 'calculating', thought: 'sum' },
  'exam.started': { expression: 'pondering', hold: 5000 },
  'exam.answer.right': { expression: 'proud', hop: true },
  'exam.answer.wrong': { expression: 'sad' },
  'exam.passed': { expression: 'starry', hop: true, hold: 4000 },
  'exam.failed': { expression: 'verySad', hold: 4000 },
  'request.failed': { expression: 'upset', hold: 6000 },
  'request.failed.again': { expression: 'frustrated', hold: 6000, thought: 'scribble' },
  'pupil.idle': { expression: 'whistling', hold: 5000 },
  'pupil.sleepy': { expression: 'sleepy' },
  'pupil.tired': { expression: 'tired', hold: 4000 },
  'pupil.named': { expression: 'smitten', hold: 1800 },
  rest: { expression: 'attentive' },
}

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

export const ARRIVAL_SECONDS = 1.2
export const WAKE_SECONDS = 0.7

/** Moves the shown face a step toward an expression. `rate` 1 jumps straight to it. */
export function easeFace(shown: Face, expression: Expression, rate: number) {
  const target: Face = { ...NEUTRAL, ...EXPRESSIONS[expression] }
  for (const name of Object.keys(NEUTRAL) as (keyof Face)[]) shown[name] += (target[name] - shown[name]) * rate
}

/** How open the mouth is at `t` seconds of talking, from 0 to 1: quick flaps of uneven height, like syllables. They do not follow the words. */
export const chatter = (t: number) => (0.5 + 0.5 * Math.sin(t * 17)) * (0.6 + 0.4 * Math.sin(t * 4.7 + 1))
