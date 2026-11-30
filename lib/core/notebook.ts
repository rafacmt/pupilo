/**
 * A notebook entry. Taught facts have no `from`; guesses list the facts they were derived from. `prior` marks a fact
 * the user wrote when creating the pupil, as what it already knew: still the user's own fact.
 */
export type Fact = { n: number; text: string; from?: number[]; prior?: true; how?: 'spoken' | 'typed' | 'pasted' }
export type Guess = { text: string; from: number[] }

export type Edit = { kind: 'add' | 'replace' | 'remove'; n: number | null; text: string | null }
export type Change = { notebook: Fact[]; added: number[]; removed: boolean }

export const clean = (s: string) => s.replace(/\s+/g, ' ').trim()
export const taught = (notebook: Fact[]) => notebook.filter((f) => !f.from)
export const derived = (notebook: Fact[]) => notebook.filter((f) => f.from)
export const nextNumber = (notebook: Fact[]) => Math.max(0, ...notebook.map((f) => f.n)) + 1
export const numbered = (facts: Fact[]) => facts.map((f) => `${f.n}. ${clean(f.text)}`).join('\n') || '(vazio)'

/** Drops every guess that rests on a fact that was removed or reworded. */
export const prune = (before: Fact[], after: Fact[]) =>
  after.filter((g) => !g.from || g.from.every((n) => after.some((f) => f.n === n && !f.from && f.text === before.find((b) => b.n === n)?.text)))

/**
 * Applies the note step's edits. Edits that point at a missing fact are ignored, and so is a fact already written.
 * A new fact that seems to disagree with an older one is stored like any other, and both stay as taught: the note
 * model flagged such clashes from what it knows of the topic, so a flag would tell a wrong fact from a right one.
 */
export function applyEdits(notebook: Fact[], edits: Edit[]): Change {
  let next = [...notebook]
  let added: number[] = []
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
    }
  }
  next = prune(notebook, next)
  const kept = (n: number) => next.some((f) => f.n === n)
  added = added.filter(kept)
  return { notebook: next, added, removed: notebook.some((f) => !kept(f.n)) }
}
