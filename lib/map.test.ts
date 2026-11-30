import { describe, expect, it, vi } from 'vitest'
import { alone, knowledgeMap } from './map'

const notebook = [
  { n: 1, text: 'A Lua não tem luz própria.' },
  { n: 2, text: 'A Lua reflete a luz do Sol.' },
  { n: 3, text: 'Uma rotação dura um dia.' },
  { n: 4, text: 'A Terra rotaciona sobre o próprio eixo.' },
  { n: 5, text: 'O eclipse é raro.' },
  { n: 6, text: 'A Lua brilha com a luz do Sol.', from: [1, 2] },
]

describe('knowledgeMap', () => {
  const map = knowledgeMap(notebook, ['Por que a Lua muda de forma?'])

  it('joins taught facts that share a term', () => {
    expect(map.edges).toContainEqual({ from: 1, to: 2, kind: 'term', terms: ['lua', 'luz'] })
  })

  it('matches words by the same root the word check uses', () => {
    expect(map.edges.find((e) => e.from === 3 && e.to === 4)?.terms).toEqual(['rotação'])
  })

  it('joins a guess to the facts it came from and to nothing else', () => {
    expect(map.edges.filter((e) => e.from === 6 || e.to === 6)).toEqual([
      { from: 6, to: 1, kind: 'guess', terms: [] },
      { from: 6, to: 2, kind: 'guess', terms: [] },
    ])
  })

  it('does not join facts by function words', () => {
    expect(map.edges.some((e) => e.terms.some((t) => ['a', 'do', 'com'].includes(t)))).toBe(false)
  })

  it('uses the page language for the notebook map and matches English plurals', () => {
    const facts = ['The planets orbit.', 'The ocean freezes.', 'Each planet tilts.'].map((text, i) => ({ n: i + 1, text }))
    vi.stubGlobal('document', { documentElement: { lang: 'en' } })
    try {
      expect(knowledgeMap(facts, []).edges).toEqual([{ from: 1, to: 3, kind: 'term', terms: ['planets'] }])
      expect(knowledgeMap(notebook, [], 'pt').edges).toEqual(map.edges)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('keeps the open questions as text only', () => {
    expect(map.open).toEqual(['Por que a Lua muda de forma?'])
  })

  it('finds the taught facts with no line', () => {
    expect(alone(map).map((f) => f.n)).toEqual([5])
  })

  it('ignores a term most facts share once there are six, and keeps it below six', () => {
    const moon = ['A Lua gira.', 'A Lua brilha.', 'A Lua some.', 'A Lua cresce.', 'O Sol brilha.', 'O eclipse é raro.'].map((text, i) => ({ n: i + 1, text }))
    const big = knowledgeMap(moon, [])
    expect(big.edges.some((e) => e.terms.includes('lua'))).toBe(false)
    expect(big.edges).toEqual([{ from: 2, to: 5, kind: 'term', terms: ['brilha'] }])
    expect(alone(big).map((f) => f.n)).toEqual([1, 3, 4, 6])
    expect(knowledgeMap(moon.slice(0, 5), []).edges.filter((e) => e.terms.includes('lua'))).toHaveLength(6)
  })

  it('draws no line to a source fact that was removed', () => {
    expect(knowledgeMap([{ n: 7, text: 'x', from: [9] }], []).edges).toEqual([])
  })
})
