import { taught } from './core/notebook'
import type { PupilRecord } from './pupils'

/** An examiner visits the lesson after every fifth lesson turn that noted a new fact. */
export const VISIT_EVERY = 5

/**
 * The index of the exam question an examiner brings to the lesson after a turn, or null. `taughtTurns` already
 * counts this turn. A visit needs a sealed exam, three taught facts and a question of the current round that was
 * not right in the last exam, was not learned after it and was not asked in an earlier visit.
 */
export function visitQuestion(pupil: PupilRecord, taughtTurns: number): number | null {
  if (!pupil.sealed || taughtTurns === 0 || taughtTurns % VISIT_EVERY !== 0 || taught(pupil.notebook).length < 3) return null
  const open = (pupil.failed ?? []).find((q) => !q.learned && !(pupil.visited ?? []).includes(q.index))
  return open ? open.index : null
}
