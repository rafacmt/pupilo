import type { Note } from './note'

export const TEMPLATES = ['kind', 'more', 'without', 'after', 'difference', 'before'] as const
export type Template = (typeof TEMPLATES)[number]
/**
 * What the pupil does after a message. `why` and `how` are follow-up questions about what the user just said;
 * `whatIf` imagines a change, `connect` asks how two facts link, `insist` asks why once more. Templates are a
 * fallback question built from a notebook phrase.
 */
export type Move =
  | 'repeat'
  | 'why'
  | 'how'
  | 'whatIf'
  | 'connect'
  | 'insist'
  | 'conclude'
  | 'contradiction'
  | 'unclear'
  | 'crossOut'
  | 'chat'
  | 'self'
  | Template
export type Temperament = 'curious' | 'wary' | 'hasty'

/** Follow-up questions come most often, as the research on teachable agents suggests; the other ways rotate in. */
const ASKING: Move[] = ['why', 'how', 'whatIf', 'why', 'connect', 'how']
const GUESS_EVERY: Record<Temperament, number> = { hasty: 2, wary: 3, curious: 4 }

/**
 * Picks the pupil's move. A contradiction comes first. A message that added nothing is chat, a crossed-out
 * fact, or, after a question of the pupil's that the answer did not settle, one insistence (`insist`).
 */
export function chooseMove(turn: number, note: Pick<Note, 'conflict' | 'added' | 'removed' | 'kind'>, temperament: Temperament, insist = false): Move {
  if (note.conflict) return 'contradiction'
  if (!note.added.length) return note.removed ? 'crossOut' : note.kind === 'chat' ? 'chat' : insist ? 'insist' : 'unclear'
  return turn % GUESS_EVERY[temperament] === 0 ? 'conclude' : ASKING[turn % ASKING.length]
}
