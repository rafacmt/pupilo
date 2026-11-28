import { describe, expect, it } from 'vitest'
import { applyEdits, derived, type Edit, type Fact, nextNumber, numbered, prune, taught } from './notebook'

const facts = (...texts: string[]): Fact[] => texts.map((text, i) => ({ n: i + 1, text }))
const add = (text: string, contradicts: number | null = null): Edit => ({ kind: 'add', n: null, text, contradicts })

describe('applyEdits', () => {
  it('numbers new facts after the highest number in use', () => {
    const notebook = [
      { n: 1, text: 'A' },
      { n: 4, text: 'B' },
    ]
    const change = applyEdits(notebook, [add('C')])
    expect(change.notebook.at(-1)).toEqual({ n: 5, text: 'C' })
    expect(change.added).toEqual([5])
  })

  it('does not write a fact twice, ignoring spacing', () => {
    const change = applyEdits(facts('A Lua reflete luz.'), [add('A  Lua reflete luz. ')])
    expect(change.notebook).toHaveLength(1)
    expect(change.added).toEqual([])
  })

  it('replaces and removes only facts that exist', () => {
    const change = applyEdits(facts('A', 'B'), [
      { kind: 'replace', n: 1, text: 'A2', contradicts: null },
      { kind: 'remove', n: 2, text: null, contradicts: null },
      { kind: 'remove', n: 9, text: null, contradicts: null },
    ])
    expect(change.notebook).toEqual([{ n: 1, text: 'A2' }])
    expect(change.added).toEqual([1])
    expect(change.removed).toBe(true)
  })

  it('never edits a guess as if it were a fact', () => {
    const notebook: Fact[] = [...facts('A'), { n: 2, text: 'palpite', from: [1] }]
    const change = applyEdits(notebook, [{ kind: 'remove', n: 2, text: null, contradicts: null }])
    expect(change.notebook).toEqual(notebook)
  })

  it('marks a conflict between the new fact and the one it contradicts', () => {
    expect(applyEdits(facts('A'), [add('não A', 1)]).conflict).toEqual([1, 2])
    expect(applyEdits(facts('A'), [add('não A', 7)]).conflict).toBeNull()
  })

  it('drops the guesses that rested on a removed fact', () => {
    const notebook: Fact[] = [...facts('A', 'B'), { n: 3, text: 'A e B', from: [1, 2] }]
    const change = applyEdits(notebook, [{ kind: 'remove', n: 1, text: null, contradicts: null }])
    expect(change.notebook).toEqual([{ n: 2, text: 'B' }])
  })
})

describe('prune', () => {
  const before: Fact[] = [...facts('Os juros são de 10% ao mês.', 'O valor inicial é 100 reais.'), { n: 3, text: 'os juros do mês são 10 reais', from: [1, 2] }]

  it('keeps a guess while its facts are unchanged', () => {
    expect(prune(before, before)).toEqual(before)
  })

  it('drops a guess when one of its facts is reworded', () => {
    const after = before.map((f) => (f.n === 1 ? { ...f, text: 'Os juros são de 5% ao mês.' } : f))
    expect(prune(before, after).map((f) => f.n)).toEqual([1, 2])
  })
})

describe('helpers', () => {
  it('starts numbering at 1', () => expect(nextNumber([])).toBe(1))
  it('separates taught facts from guesses', () => {
    const notebook: Fact[] = [...facts('A'), { n: 2, text: 'g', from: [1] }]
    expect(taught(notebook).map((f) => f.n)).toEqual([1])
    expect(derived(notebook).map((f) => f.n)).toEqual([2])
  })
  it('lists facts for a prompt, or says it is empty', () => {
    expect(numbered(facts('A', 'B'))).toBe('1. A\n2. B')
    expect(numbered([])).toBe('(vazio)')
  })
})
