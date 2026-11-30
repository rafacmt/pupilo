import type { Note } from './note'

/**
 * What the pupil does after a message. `why` and `how` are follow-up questions about what the user just said;
 * `whatIf` imagines a change, `connect` asks how two facts link, `insist` asks why once more.
 */
export type Move = 'repeat' | 'why' | 'how' | 'whatIf' | 'connect' | 'insist' | 'conclude' | 'unclear' | 'crossOut' | 'chat' | 'self'
export type Temperament = 'curious' | 'wary' | 'hasty'

/** Follow-up questions come most often, as the research on teachable agents suggests; the other ways rotate in. */
const ASKING: Move[] = ['why', 'how', 'whatIf', 'why', 'connect', 'how']
const GUESS_EVERY: Record<Temperament, number> = { hasty: 2, wary: 3, curious: 4 }

/**
 * Picks the pupil's move. A message that added nothing is chat, a crossed-out
 * fact, or, after a question of the pupil's that the answer did not settle, one insistence (`insist`).
 */
export function chooseMove(turn: number, note: Pick<Note, 'added' | 'removed' | 'kind'>, temperament: Temperament, afterQuestion = false): Move {
  if (note.added.length) return !afterQuestion && turn % GUESS_EVERY[temperament] === 0 ? 'conclude' : ASKING[turn % ASKING.length]
  if (note.removed) return 'crossOut'
  if (note.kind === 'known') return 'repeat'
  if (note.kind === 'chat') return 'chat'
  return afterQuestion ? 'insist' : 'unclear'
}
