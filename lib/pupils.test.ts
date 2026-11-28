import { expect, it } from 'vitest'
import { PREPARED } from './core/prepared'
import { newPupil, sectionsOf, TOPICS } from './pupils'

it('offers exactly the topics that have a hand-written exam', () => expect([...TOPICS].sort()).toEqual(PREPARED.map((p) => p.topic).sort()))

it('derives the character counts from the record', () => {
  const pupil = {
    ...newPupil('1', 'Nina', 'Fases da Lua', 'purple'),
    notebook: [
      { n: 1, text: 'A' },
      { n: 2, text: 'g', from: [1] },
    ],
    doubts: ['q'],
    score: 0,
  }
  expect(sectionsOf(pupil)).toEqual({ facts: 1, guesses: 1, doubts: 1, exam: 0 })
})

it('starts with a blank notebook and no exam', () =>
  expect(sectionsOf(newPupil('1', 'Nina', 'Lua', 'blue'))).toEqual({ facts: 0, guesses: 0, doubts: 0, exam: null }))
