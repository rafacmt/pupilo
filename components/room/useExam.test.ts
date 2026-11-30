import { expect, it } from 'vitest'
import { authorOf, newPupil } from '../../lib/pupils'
import { isReview } from './useExam'

const pupil = newPupil('p', 'Nina', 'Fases da Lua', 'blue')

it('asks the same questions again only when the sealed exam of this round was already taken', () => {
  expect(isReview(pupil)).toBe(false)
  expect(isReview({ ...pupil, sealed: 'k' })).toBe(false)
  expect(isReview({ ...pupil, sealed: 'k', attempts: [{ round: 1, score: 3 }] })).toBe(true)
  expect(isReview({ ...pupil, sealed: 'k', round: 2, attempts: [{ round: 1, score: 3 }] })).toBe(false)
  expect(isReview({ ...pupil, sealed: 'k', scores: [3], examRounds: [1] })).toBe(true)
})

it('credits the team only for the hand-written first round of a prepared topic', () => {
  expect(authorOf('Fases da Lua', 1)).toBe('team')
  expect(authorOf('fases da lua.', 1)).toBe('team')
  expect(authorOf('Fases da Lua', 2)).toBe('model')
  expect(authorOf('Era Vargas', 1)).toBe('model')
})
