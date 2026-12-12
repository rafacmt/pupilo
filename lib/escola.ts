/** Pupilo Escola: the class, its students and their results, as the teacher's panel reads them. Pure code. */

export type ClassStudent = {
  member_id: string
  name: string
  joined_at: string
  /** A fictional student of the demo class, not a person who joined. */
  demo: boolean
  facts: number
  pasted: number
  doubts: number
  level: number
  last_active: string
  /** Questions accepted in the latest round, out of `answered`. */
  score: number
  answered: number
  predicted: number | null
}

export type ClassGap = { assignment_id: string; question_no: number; question: string | null; missed: number; answered: number }

export type ClassOverview = {
  class: { id: string; name: string; subject: string; grade: string; join_code: string; is_demo: boolean }
  assignments: { id: string; topic: string; kind: 'teach' | 'project'; due_at: string | null; questions: string[]; sealed: boolean }[]
  students: ClassStudent[]
  gaps: ClassGap[]
}

/** A class code as typed: spaces dropped, upper case, and the `PUP-` prefix added when it was left out. */
export function normalizeCode(typed: string): string {
  const bare = typed.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const body = bare.startsWith('PUP') ? bare.slice(3) : bare
  return `PUP-${body}`
}

/** Whether a typed code has the shape `PUP-` and 6 characters. The server is the one that says whether a class has it. */
export function isCode(code: string): boolean {
  return /^PUP-[A-Z0-9]{6}$/.test(code)
}

/** The student's first name as sent to `join_class`: trimmed, 1 to 40 characters. */
export function firstName(typed: string): string | null {
  const name = typed.trim().replace(/\s+/g, ' ')
  return name.length >= 1 && name.length <= 40 ? name : null
}

export type Attention = 'pasted' | 'idle' | 'overconfident'

const DAY = 24 * 60 * 60 * 1000

/**
 * Why a student may need the teacher, from their own record only: more than half their facts pasted, no lesson in
 * 7 days, or a predicted score at least 3 above the result. Never from whether a fact is true.
 */
export function attention(student: ClassStudent, now: number): Attention[] {
  const reasons: Attention[] = []
  if (student.facts > 0 && student.pasted / student.facts > 0.5) reasons.push('pasted')
  if (now - Date.parse(student.last_active) >= 7 * DAY) reasons.push('idle')
  if (student.answered > 0 && student.predicted !== null && student.predicted - student.score >= 3) reasons.push('overconfident')
  return reasons
}

/** The share of the latest round's answers that were not accepted, 0 to 1. */
export function missRate(gap: ClassGap): number {
  return gap.answered ? gap.missed / gap.answered : 0
}
