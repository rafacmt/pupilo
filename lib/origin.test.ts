import { describe, expect, it } from 'vitest'
import { asksOwnWords, copiesSource, marked, originLabel, originOf } from './origin'

const long = 'A fotossíntese acontece nos cloroplastos das folhas, onde a clorofila absorve a luz do Sol para produzir glicose.'

describe('originOf', () => {
  it('marks any paste as pasted, even a short one', () => {
    expect(originOf(5, true)).toBe('pasted')
  })

  it('tells spoken from typed', () => {
    expect(originOf(0, true)).toBe('spoken')
    expect(originOf(0, false)).toBe('typed')
  })
})

describe('asksOwnWords', () => {
  it('asks when a long paste is most of the message', () => {
    expect(asksOwnWords(long, long.length, null)).toBe(true)
  })

  it('lets a short paste through', () => {
    expect(asksOwnWords('A clorofila é verde.', 20, null)).toBe(false)
  })

  it('lets a long paste through when the user wrote most of the message', () => {
    expect(asksOwnWords(`${long} ${long}`, long.length, null)).toBe(false)
  })

  it('asks only once for the same text', () => {
    expect(asksOwnWords(long, long.length, long)).toBe(false)
  })
})

describe('marked', () => {
  const before = [{ n: 1, text: 'A Lua gira.', how: 'spoken' as const }]

  it('marks the added facts and keeps the old marks', () => {
    const after = [
      { n: 1, text: 'A Lua gira.' },
      { n: 2, text: 'A Terra gira.' },
    ]
    expect(marked(before, after, [2], 'pasted')).toEqual([
      { n: 1, text: 'A Lua gira.', how: 'spoken' },
      { n: 2, text: 'A Terra gira.', how: 'pasted' },
    ])
  })

  it('gives a replaced fact the mark of the message that replaced it', () => {
    expect(marked(before, [{ n: 1, text: 'A Lua gira devagar.' }], [1], 'typed')[0].how).toBe('typed')
  })

  it('leaves guesses unmarked', () => {
    expect(marked([], [{ n: 3, text: 'x', from: [1] }], [3], 'typed')[0]).toEqual({ n: 3, text: 'x', from: [1] })
  })
})

describe('copiesSource', () => {
  const source = { title: 'Fotossíntese', snippet: long }
  it('asks when most of a message is the words of a saved source, typed out', () => {
    expect(copiesSource('A clorofila absorve a luz do Sol para produzir glicose.', [source], null)).toBe(true)
  })
  it('lets the user explain in their own words, and a short message, through', () => {
    expect(copiesSource('A planta usa a luz para fazer o próprio alimento dela.', [source], null)).toBe(false)
    expect(copiesSource('Produz glicose.', [source], null)).toBe(false)
  })
  it('asks only once for the same text, and never without a saved source', () => {
    const copied = 'A clorofila absorve a luz do Sol para produzir glicose.'
    expect(copiesSource(copied, [source], copied)).toBe(false)
    expect(copiesSource(copied, [], null)).toBe(false)
  })
})

it('names how a fact was taught in either language', () => {
  expect(originLabel('spoken')).toBe('falado')
  expect(originLabel('pasted', 'en')).toBe('pasted')
})
