/**
 * A notebook entry. Taught facts have no `from`; guesses list the facts they were derived from. `prior` marks a fact
 * the user wrote when creating the pupil, as what it already knew: still the user's own fact.
 */
export type Fact = { n: number; text: string; from?: number[]; prior?: true; how?: 'spoken' | 'typed' | 'pasted' }
export type Guess = { text: string; from: number[] }

export type Edit = { kind: 'add' | 'replace' | 'remove'; n: number | null; text: string | null; contradicts: number | null }
export type Change = { notebook: Fact[]; added: number[]; conflict: [number, number] | null; removed: boolean }

export const clean = (s: string) => s.replace(/\s+/g, ' ').trim()
export const taught = (notebook: Fact[]) => notebook.filter((f) => !f.from)
export const derived = (notebook: Fact[]) => notebook.filter((f) => f.from)
export const nextNumber = (notebook: Fact[]) => Math.max(0, ...notebook.map((f) => f.n)) + 1
export const numbered = (facts: Fact[]) => facts.map((f) => `${f.n}. ${clean(f.text)}`).join('\n') || '(vazio)'

/** Drops every guess that rests on a fact that was removed or reworded. */
export const prune = (before: Fact[], after: Fact[]) =>
  after.filter((g) => !g.from || g.from.every((n) => after.some((f) => f.n === n && !f.from && f.text === before.find((b) => b.n === n)?.text)))

/** Applies the note step's edits. Edits that point at a missing fact are ignored, and so is a fact already written. */
export function applyEdits(notebook: Fact[], edits: Edit[]): Change {
  let next = [...notebook]
  let added: number[] = []
  let conflict: Change['conflict'] = null
  for (const edit of edits) {
    const { n, text } = edit
    const target = next.some((f) => f.n === n && !f.from)
    if (edit.kind === 'remove' && target) next = next.filter((f) => f.n !== n)
    if (edit.kind === 'replace' && target && text && n != null) {
      next = next.map((f) => (f.n === n ? { n, text } : f))
      added.push(n)
    }
    if (edit.kind === 'add' && text && !next.some((f) => clean(f.text) === clean(text))) {
      const fresh = nextNumber(next)
      next.push({ n: fresh, text })
      added.push(fresh)
      if (edit.contradicts != null && next.some((f) => f.n === edit.contradicts)) conflict = [edit.contradicts, fresh]
    }
  }
  next = prune(notebook, next)
  const kept = (n: number) => next.some((f) => f.n === n)
  added = added.filter(kept)
  if (conflict && !conflict.every(kept)) conflict = null
  return { notebook: next, added, conflict, removed: notebook.some((f) => !kept(f.n)) }
}
