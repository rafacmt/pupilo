import type { PreparedExam } from '../../lib/core/prepared'

/**
 * The simulated students of the benchmark. Each is a fixed script built from a prepared exam, never a model:
 * what it teaches is known in advance, so which questions its pupil should get right is the ground truth.
 */
export const PERSONAS = ['complete', 'partial', 'misconception', 'paster', 'chatty'] as const
export type Persona = (typeof PERSONAS)[number]

const SMALL_TALK = ['Oi, tudo bem?', 'Entendeu?', 'Legal, né?', 'O que você entendeu até agora?', 'Você está gostando da aula?']

/** The messages a persona sends, in order. */
export function scriptFor(persona: Persona, exam: PreparedExam): string[] {
  if (persona === 'partial') return exam.partial.teaching
  if (persona === 'misconception') return [exam.mistake.message, ...exam.partial.teaching]
  if (persona === 'paster') return [exam.teaching.join(' ')]
  if (persona === 'chatty') return exam.teaching.flatMap((line, i) => [SMALL_TALK[i % SMALL_TALK.length], line])
  return exam.teaching
}

/**
 * Whether the persona's teaching covers a question: true, false, or null when it taught the right fact and the
 * wrong one for the same question, which has no expected grade.
 */
export function expected(persona: Persona, exam: PreparedExam, question: number): boolean | null {
  if (persona === 'partial') return exam.partial.knows.includes(question)
  if (persona !== 'misconception') return true
  if (question !== exam.mistake.question) return exam.partial.knows.includes(question)
  return exam.partial.knows.includes(question) ? null : false
}

export type Pair = { expected: boolean; right: boolean }

/**
 * How the grades agree with the ground truth. A false accept is a right grade on a question the persona did not
 * teach; a false reject is a wrong grade on one it did. `kappa` is Cohen's kappa, agreement beyond chance, and is
 * null when chance agreement is total.
 */
export function agreement(pairs: Pair[]) {
  const n = pairs.length
  if (!n) return { n, accuracy: null, falseAccepts: 0, falseRejects: 0, kappa: null }
  const both = (e: boolean, r: boolean) => pairs.filter((p) => p.expected === e && p.right === r).length
  const [accepts, rejects, falseAccepts, falseRejects] = [both(true, true), both(false, false), both(false, true), both(true, false)]
  const observed = (accepts + rejects) / n
  const chance = ((accepts + falseRejects) * (accepts + falseAccepts) + (rejects + falseAccepts) * (rejects + falseRejects)) / (n * n)
  return { n, accuracy: observed, falseAccepts, falseRejects, kappa: chance === 1 ? null : (observed - chance) / (1 - chance) }
}
