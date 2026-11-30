import { expect, it } from 'vitest'
import { stepEvent, turnEvents } from './events'
import type { Turn } from './turn'

const turn = (over: Partial<Turn>): Turn => ({ notebook: [], added: [], removed: false, conflict: null, move: 'repeat', verdict: null, lines: [], ...over })

it('reports the notebook change first, then the question', () => {
  expect(turnEvents(turn({ added: [1], move: 'why', lines: [{ text: 'Por quê?', fact: null }] }))).toEqual(['fact.added', 'question.asked'])
})
it('reports a conflict over a new fact', () => expect(turnEvents(turn({ added: [2], conflict: [1, 2], move: 'contradiction' }))).toEqual(['fact.conflict']))
it('reports an answer from the notebook', () => expect(turnEvents(turn({ move: null, lines: [{ text: 'A.', fact: 1 }] }))).toEqual(['question.answered']))
it('reports an unknown question', () => expect(turnEvents(turn({ move: null, lines: [{ text: 'Não sei.', fact: null }] }))).toEqual(['question.unknown']))
it('reports a proposed guess', () => {
  expect(turnEvents(turn({ added: [3], move: 'conclude', lines: [{ text: 'Tô certo?', fact: null, guess: { text: 'g', from: [1] } }] }))).toEqual([
    'fact.added',
    'guess.proposed',
  ])
})
it('reports the yes and the no to a guess', () => {
  expect(turnEvents(turn({ verdict: 'yes', added: [3] }))).toEqual(['guess.confirmed'])
  expect(turnEvents(turn({ verdict: 'no', move: 'unclear' }))).toEqual(['guess.rejected'])
})
it('reports a message it did not understand, without a question', () => {
  expect(turnEvents(turn({ move: 'unclear', lines: [{ text: 'Me explica de outro jeito?', fact: null }] }))).toEqual(['message.unclear'])
})

it('shows reasoning when facts are joined and calculating when a sum was done', () => {
  expect(stepEvent({ kind: 'premises', facts: [1, 2] })).toBe('turn.reasoning')
  expect(stepEvent({ kind: 'premises', facts: [] })).toBeNull()
  expect(stepEvent({ kind: 'calculated' })).toBe('turn.calculating')
  expect(stepEvent({ kind: 'checked' })).toBeNull()
})
