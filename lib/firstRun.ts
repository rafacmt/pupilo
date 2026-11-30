import type { Locale } from './core/locale'
import { type Fact, NOTEBOOK_LIMIT, nextNumber, prune } from './core/notebook'
import { marked, type Origin } from './origin'
import { localDay, type PupilRecord } from './pupils'

/** What the pupil says once its first facts are noted. The same whatever the facts say. */
export const notedLine = (n: number, locale: Locale = 'pt') =>
  locale === 'pt' ? `Anotei. Agora eu sei ${n} ${n === 1 ? 'coisa' : 'coisas'}.` : `Noted. Now I know ${n} ${n === 1 ? 'thing' : 'things'}.`

/** The line that names the facts just noted, as the conversation shows it. */
export const notedTag = (facts: { n: number }[], locale: Locale = 'pt') =>
  locale === 'pt'
    ? `Anotado no caderno · ${facts.map((f) => `fato ${f.n}`).join(', ')}`
    : `Noted in the notebook · ${facts.map((f) => `fact ${f.n}`).join(', ')}`

/**
 * The pupil the first run creates: the first message kept as a lesson turn that noted `facts`, each marked with
 * how it was taught. The note step marks its facts as already known; these were taught, so the mark is dropped.
 */
export function firstLesson(pupil: PupilRecord, message: string, facts: Fact[], how: Origin, day = localDay(), locale: Locale = 'pt'): PupilRecord {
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
    context: { text: message, facts: notebook.map((f) => f.n) },
    chat: [
      { from: 'me', text: message },
      { from: 'noted', text: notedTag(notebook, locale) },
      { from: 'pupil', text: notedLine(notebook.length, locale) },
    ],
  }
}

/**
 * The context of a pupil: its own field, or for a pupil made before the field existed, the first message of the
 * conversation and the facts its "Anotado no caderno" line names. Empty when the conversation starts otherwise.
 */
export function contextOf(p: PupilRecord): NonNullable<PupilRecord['context']> {
  if (p.context) return p.context
  const [first, note] = p.chat
  if (first?.from !== 'me' || note?.from !== 'noted') return { text: '', facts: [] }
  return { text: first.text, facts: [...note.text.matchAll(/\b(?:fato|fact) (\d+)/gi)].map((m) => Number(m[1])) }
}

/**
 * The pupil with its context rewritten: the facts noted from the old text leave the notebook, with every guess
 * that rested on them, and the facts `noted` from the new text come in under new numbers, marked as typed.
 */
export function withContext(p: PupilRecord, text: string, noted: Fact[]): PupilRecord {
  // A context fact the user later reworded in a lesson keeps its number, so it leaves too.
  const old = contextOf(p).facts
  const first = nextNumber(p.notebook)
  const fresh = noted.filter((f) => !f.from).map((f, i) => ({ n: first + i, text: f.text }))
  const after = prune(p.notebook, [...p.notebook.filter((f) => f.from || !old.includes(f.n)), ...fresh])
  if (after.length > NOTEBOOK_LIMIT) throw new RangeError('Notebook is full')
  const added = fresh.map((f) => f.n)
  const kept = (n: number) => after.some((f) => f.n === n)
  return {
    ...p,
    notebook: marked(p.notebook, after, added, 'typed'),
    pending: p.pending?.from.every(kept) ? p.pending : null,
    context: { text, facts: added },
  }
}
