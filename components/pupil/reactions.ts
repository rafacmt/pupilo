import type { PupilEvent } from '../../lib/core/events'

/** The numbers that draw the face. An expression overrides some of them; changing expression eases each one toward the new value. */
export const NEUTRAL = {
  width: 46,
  height: 60,
  lid: 0,
  rightLid: 0,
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
}
export type Face = typeof NEUTRAL

// Both eyes share the same lid, except in `confused`, `curious` and `pondering`: one narrowed eye reads as a facial droop.
// Lids never tilt inward (that reads as angry) and `unsure` never droops (not knowing is a pupil's normal state).
export const EXPRESSIONS = {
  attentive: {},
  understood: { cheek: 0.62, glint: 0, smile: 1, mouthWidth: 28 },
  curious: { rightScale: 1.28, glintY: -6, smile: 0, mouthOpen: 1, mouthWidth: 10 },
  confused: { rightLid: 0.5, lidTilt: -0.18, smile: -0.35, mouthWidth: 22, mouthX: 8 },
  unsure: { width: 44, height: 56, lid: 0.1, lidTilt: -0.12, glintX: -12, glintY: 4, smile: -0.18, mouthWidth: 13, mouthX: -8 },
  thinking: { glintX: 14, glintY: -8, smile: 0.25, mouthWidth: 12, mouthX: 14 },
  // Main's 3D pupil arched one brow at the exam; the drawn face has no brows, so one eye narrows while both look up to the side.
  pondering: { rightLid: 0.32, glintX: 12, glintY: -10, smile: 0.05, mouthWidth: 12, mouthX: 10 },
  proud: { cheek: 0.5, glint: 0, smile: 1, mouthOpen: 1, mouthWidth: 34 },
} satisfies Record<string, Partial<Face>>
export type Expression = keyof typeof EXPRESSIONS

/** What the pupil does when the app reports an event. `hold` is how long the expression stays before it rests. */
/** `entrance` plays the arrival: the notebook rises into place and settles, then hops when the hold ends. */
/** `wake` gives a blank notebook its face: the eyes open over `WAKE_SECONDS`, then it hops. */
export const REACTIONS: Record<PupilEvent, { expression: Expression; hop?: boolean; hold?: number; entrance?: boolean; wake?: boolean }> = {
  'pupil.arrived': { expression: 'curious', entrance: true, hold: 1800 },
  'pupil.awoke': { expression: 'curious', wake: true, hold: 1800 },
  'turn.waiting': { expression: 'thinking' },
  'fact.added': { expression: 'understood', hop: true, hold: 1600 },
  'fact.removed': { expression: 'attentive', hop: true, hold: 800 },
  'message.unclear': { expression: 'confused', hold: 2600 },
  'question.asked': { expression: 'curious', hold: 4000 },
  'question.answered': { expression: 'understood', hold: 1600 },
  'question.unknown': { expression: 'unsure', hold: 3000 },
  'guess.proposed': { expression: 'curious', hop: true, hold: 5000 },
  'guess.confirmed': { expression: 'proud', hop: true, hold: 2000 },
  'guess.rejected': { expression: 'unsure', hold: 1800 },
  'turn.calculating': { expression: 'thinking', hold: 1600 },
  'exam.started': { expression: 'pondering', hold: 5000 },
  'exam.answer.right': { expression: 'proud', hop: true },
  'exam.answer.wrong': { expression: 'unsure' },
  'exam.passed': { expression: 'proud', hop: true, hold: 4000 },
  'exam.failed': { expression: 'unsure', hold: 4000 },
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
