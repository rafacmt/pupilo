import type { Note } from './note'

export const TEMPLATES = ['kind', 'more', 'without', 'after', 'difference', 'before'] as const
export type Template = (typeof TEMPLATES)[number]
/** What the pupil does after a message. Templates are questions built from a notebook phrase. */
export type Move = 'repeat' | 'why' | 'how' | 'conclude' | 'contradiction' | 'unclear' | 'crossOut' | 'chat' | Template
export type Temperament = 'curious' | 'wary' | 'hasty'

const ASKING: Move[] = ['kind', 'why', 'more', 'without', 'how', 'after', 'difference', 'before']

/** Picks the pupil's move. A contradiction comes first; a message that added nothing gets no question. */
export function chooseMove(turn: number, note: Pick<Note, 'conflict' | 'added' | 'removed' | 'kind'>, temperament: Temperament): Move {
  if (note.conflict) return 'contradiction'
  if (!note.added.length) return note.removed ? 'crossOut' : note.kind === 'chat' ? 'chat' : 'unclear'
  const asking = ASKING[(turn >> 1) % ASKING.length]
  if (temperament === 'hasty') return turn % 2 === 0 ? 'conclude' : asking
  if (turn % 2 === 0) return asking
  return temperament === 'wary' && turn % 3 === 0 ? 'conclude' : 'repeat'
}
