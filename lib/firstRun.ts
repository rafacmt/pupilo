import type { Fact } from './core/notebook'
import { marked, type Origin } from './origin'
import { localDay, type PupilRecord } from './pupils'

/** What the pupil says once its first facts are noted. The same whatever the facts say. */
export const notedLine = (n: number) => `Anotei. Agora eu sei ${n} ${n === 1 ? 'coisa' : 'coisas'}.`

/**
 * The pupil the first run creates: the first message kept as a lesson turn that noted `facts`, each marked with
 * how it was taught. The note step marks its facts as already known; these were taught, so the mark is dropped.
 */
export function firstLesson(pupil: PupilRecord, message: string, facts: Fact[], how: Origin, day = localDay()): PupilRecord {
  const taught = facts.map((f) => ({ n: f.n, text: f.text }))
  const notebook = marked(
    [],
    taught,
    taught.map((f) => f.n),
    how,
  )
  return {
    ...pupil,
    notebook,
    turn: 1,
    taughtTurns: 1,
    days: [day],
    chat: [
      { from: 'me', text: message },
      { from: 'noted', text: `Anotado no caderno · ${notebook.map((f) => `fato ${f.n}`).join(', ')}` },
      { from: 'pupil', text: notedLine(notebook.length) },
    ],
  }
}
