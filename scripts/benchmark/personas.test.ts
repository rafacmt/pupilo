import { describe, expect, it } from 'vitest'
import { PREPARED } from '../../lib/core/prepared'
import { agreement, expected, PERSONAS, scriptFor } from './personas'

const moon = PREPARED.find((e) => e.topic === 'Fases da Lua')
const photosynthesis = PREPARED.find((e) => e.topic === 'Fotossíntese')
if (!moon || !photosynthesis) throw new Error('prepared exams missing')

describe('scriptFor', () => {
  it('gives every persona a script for every prepared exam', () => {
    for (const exam of PREPARED) for (const persona of PERSONAS) expect(scriptFor(persona, exam).length).toBeGreaterThan(0)
  })

  it('pastes the whole teaching as one message', () => {
    const [message, ...rest] = scriptFor('paster', moon)
    expect(rest).toEqual([])
    for (const line of moon.teaching) expect(message).toContain(line)
  })

  it('puts the wrong fact first and keeps every teaching line of the chatty persona', () => {
    expect(scriptFor('misconception', moon)[0]).toBe(moon.mistake.message)
    expect(scriptFor('chatty', moon).filter((m) => moon.teaching.includes(m))).toEqual(moon.teaching)
  })
})

describe('expected', () => {
  it('expects every question from the personas that teach everything', () => {
    for (const persona of ['complete', 'paster', 'chatty'] as const) for (const q of moon.questions) expect(expected(persona, moon, q.id)).toBe(true)
  })

  it('expects only the covered questions from the partial persona', () => {
    expect(moon.questions.filter((q) => expected('partial', moon, q.id)).map((q) => q.id)).toEqual(moon.partial.knows)
  })

  it('expects the misconception question wrong, and nothing when the right fact was taught too', () => {
    expect(expected('misconception', moon, moon.mistake.question)).toBe(false)
    expect(expected('misconception', photosynthesis, photosynthesis.mistake.question)).toBeNull()
  })
})

describe('agreement', () => {
  it('is perfect when every grade matches', () => {
    expect(
      agreement([
        { expected: true, right: true },
        { expected: false, right: false },
      ]),
    ).toEqual({ n: 2, accuracy: 1, falseAccepts: 0, falseRejects: 0, kappa: 1 })
  })

  it('counts false accepts and false rejects and corrects for chance', () => {
    const result = agreement([
      { expected: true, right: true },
      { expected: true, right: false },
      { expected: false, right: true },
      { expected: false, right: false },
    ])
    expect(result).toEqual({ n: 4, accuracy: 0.5, falseAccepts: 1, falseRejects: 1, kappa: 0 })
  })

  it('has no kappa when every pair is the same', () => {
    expect(agreement([{ expected: true, right: true }]).kappa).toBeNull()
  })
})
