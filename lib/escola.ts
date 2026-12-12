import type { Fact } from './core/notebook'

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

export type ClassGap = {
  assignment_id: string
  question_no: number
  question: string | null
  missed: number
  answered: number
  /** Answers where the pupil said it was never taught this. */
  untaught: number
}

export type ClassOverview = {
  class: { id: string; name: string; subject: string; grade: string; join_code: string; is_demo: boolean; school_id: string | null }
  weeks: Week[]
  how: How
  outcomes: Outcomes
  assignments: { id: string; topic: string; kind: 'teach' | 'project'; due_at: string | null; questions: string[]; sealed: boolean }[]
  totals: { students: number; active: number; facts: number; doubts: number; exams: number }
  /** Empty unless the caller is the class's own teacher: the coordinator sees the totals only. */
  students: ClassStudent[]
  gaps: ClassGap[]
}

/** A class code as typed: spaces dropped, upper case, and the `PUP-` prefix added when it was left out. */
export function normalizeCode(typed: string): string {
  const entered = typed.toUpperCase().replace(/\s/g, '')
  const bare = entered.replace(/[^A-Z0-9]/g, '')
  const body = /^PUP-/.test(entered) || bare.length > 6 ? bare.replace(/^PUP/, '') : bare
  return `PUP-${body}`
}

/** Whether a typed code has the shape `PUP-` and 6 characters. The server is the one that says whether a class has it. */
export function isCode(code: string): boolean {
  return /^PUP-[A-Z0-9]{6}$/.test(code)
}

/** A student's personal code as typed (`ALU-` and 8 characters, from the teacher's list), or null when it is not one. */
export function studentCode(typed: string): string | null {
  const bare = typed.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return /^ALU[A-Z0-9]{8}$/.test(bare) ? `ALU-${bare.slice(3)}` : null
}

/**
 * A class pupil's taught facts as the class keeps them, back as notebook facts, for a student on a new device.
 * Anything that is not a numbered fact with text is dropped; at most 40 facts, as in the notebook.
 */
export function restoredFacts(saved: unknown): Fact[] {
  if (!Array.isArray(saved)) return []
  const hows = ['typed', 'spoken', 'pasted'] as const
  return saved
    .filter((f): f is { n: number; text: string; how?: unknown } => Number.isInteger(f?.n) && f.n > 0 && typeof f?.text === 'string' && f.text.trim() !== '')
    .slice(0, 40)
    .map((f) => ({ n: f.n, text: f.text, how: hows.find((h) => h === f.how) ?? 'typed' }))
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

export type Outcomes = { knows: number; wrong: number; untaught: number }
export type Week = { week: string; facts: number }
export type How = { typed: number; spoken: number; pasted: number; drawn: number }

export type SchoolClass = {
  id: string
  name: string
  subject: string
  join_code: string
  topic: string | null
  students: number
  active: number
  outcomes: Outcomes
  weeks: Week[]
  /** Share of all exam answers in the class that were not accepted, 0 to 1. */
  stuck: number
}

export type SchoolOverview = {
  school: { id: string; name: string; is_demo: boolean; staff_code: string | null }
  me: { name: string; role: 'coordinator' | 'teacher' }
  totals: { students: number; active: number; facts: number; doubts: number; exams: number }
  weeks: Week[]
  how: How
  classes: SchoolClass[]
}

/** Each outcome as a share of all answers, 0 to 1; all zero when nothing was answered. */
export function shares(o: Outcomes): Outcomes {
  const total = o.knows + o.wrong + o.untaught
  return total ? { knows: o.knows / total, wrong: o.wrong / total, untaught: o.untaught / total } : { knows: 0, wrong: 0, untaught: 0 }
}

/** Facts taught up to the end of each week: the running total of `weeks`. */
export function cumulative(weeks: Week[]): number[] {
  let sum = 0
  return weeks.map((w) => {
    sum += w.facts
    return sum
  })
}

/** The gaps with the most missed first, ties by question number. */
export function worstFirst(gaps: ClassGap[]): ClassGap[] {
  return [...gaps].sort((a, b) => missRate(b) - missRate(a) || a.question_no - b.question_no)
}

/** The share of a teaching style in all taught facts, 0 to 1. */
export function howShares(how: How): How {
  const total = how.typed + how.spoken + how.pasted + how.drawn
  if (!total) return { typed: 0, spoken: 0, pasted: 0, drawn: 0 }
  return { typed: how.typed / total, spoken: how.spoken / total, pasted: how.pasted / total, drawn: how.drawn / total }
}
