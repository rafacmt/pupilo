import { describe, expect, it } from 'vitest'
import { findPhrase, templateQuestion } from './templates'

const facts = [
  { n: 1, text: 'Na fotossíntese a planta fabrica açúcar e solta oxigênio.' },
  { n: 2, text: 'A planta puxa a água da terra pela raiz.' },
]

describe('findPhrase', () => {
  it('copies the phrase from the notebook with its article', () => {
    expect(findPhrase(facts, 'a água')).toEqual({ x: 'água', article: 'a', subject: false })
    expect(findPhrase(facts, 'raiz')).toEqual({ x: 'raiz', article: 'a', subject: false })
  })
  it('marks a phrase that opens a fact as its subject', () => expect(findPhrase(facts, 'planta')?.subject).toBe(true))
  it('matches whole words only', () => expect(findPhrase(facts, 'ai')).toBeNull())
  it('returns null for a phrase the notebook does not have', () => expect(findPhrase(facts, 'clorofila')).toBeNull())
})

describe('templateQuestion', () => {
  const water = findPhrase(facts, 'água')
  const plant = { x: 'planta', article: 'a' as const, subject: true }
  it('asks what kind', () => expect(templateQuestion('kind', water, null)).toBe('E que tipo de água é essa água?'))
  it('asks what happens after', () => expect(templateQuestion('after', water, null)).toBe('E depois da água, o que acontece?'))
  it('asks what happens without, naming the subject', () =>
    expect(templateQuestion('without', water, plant)).toBe('E sem a água? O que acontece com a planta?'))
  it('does not ask "without" the subject itself', () => expect(templateQuestion('without', plant, null)).toBe('Tem mais alguma coisa sobre a planta?'))
  it('asks the difference between two things', () => expect(templateQuestion('difference', water, plant)).toBe('Qual a diferença entre a água e a planta?'))
  it('falls back when nothing was found', () => expect(templateQuestion('kind', null, null)).toBe('Tem mais alguma coisa sobre isso?'))
  it('refuses a phrase that cannot stand alone', () => {
    expect(templateQuestion('without', { x: 'próprio eixo', article: 'o', subject: false }, { x: 'Terra', article: 'a', subject: true })).toBeNull()
  })
})
