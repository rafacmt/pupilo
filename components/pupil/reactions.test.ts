import { describe, expect, it } from 'vitest'
import { EXPRESSIONS, easeFace, NEUTRAL, pageThickness, REACTIONS, tabLength } from './reactions'

const empty = { facts: 0, guesses: 0, doubts: 0, exam: null }

describe('tabLength', () => {
  it('hides a tab with no content', () => expect(tabLength('facts', empty)).toBeLessThan(0.01))
  it('shows the exam tab once an exam was taken, even at zero', () => {
    expect(tabLength('exam', empty)).toBeLessThan(0.01)
    expect(tabLength('exam', { ...empty, exam: 0 })).toBeCloseTo(0.42)
  })
  it('reaches full length at the section limit and stops there', () => {
    expect(tabLength('facts', { ...empty, facts: 40 })).toBe(1)
    expect(tabLength('facts', { ...empty, facts: 80 })).toBe(1)
  })
})

it('grows the page block with facts and guesses, up to 50', () => {
  expect(pageThickness(empty)).toBeCloseTo(0.12)
  expect(pageThickness({ ...empty, facts: 40, guesses: 10 })).toBeCloseTo(0.48)
  expect(pageThickness({ ...empty, facts: 90 })).toBeCloseTo(0.48)
})

it('every event reacts with a known expression', () => {
  for (const reaction of Object.values(REACTIONS)) expect(EXPRESSIONS).toHaveProperty(reaction.expression)
})

it('eases the face toward an expression, or jumps at rate 1', () => {
  const shown = { ...NEUTRAL }
  easeFace(shown, 'proud', 0.5)
  expect(shown.mouthWidth).toBe(29)
  easeFace(shown, 'proud', 1)
  expect(shown.mouthWidth).toBe(34)
})
