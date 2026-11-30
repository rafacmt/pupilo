import { expect, it } from 'vitest'
import { PREPARED } from './core/prepared'
import { type Message, newPupil, sectionsOf, TOPICS, taughtAt } from './pupils'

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

it('finds the message that last taught a fact', () => {
  const chat: Message[] = [
    { from: 'me', text: 'a' },
    { from: 'noted', text: 'Anotado no caderno · Fato 1 e Fato 12' },
    { from: 'pupil', text: 'ok' },
    { from: 'me', text: 'b' },
    { from: 'noted', text: 'Anotado no caderno · Palpite 2 e Fato 12' },
  ]
  expect(taughtAt(chat, 1)).toBe(0)
  expect(taughtAt(chat, 12)).toBe(3)
  expect(taughtAt(chat, 2)).toBe(-1)
  expect(taughtAt([{ from: 'noted', text: 'anotado no caderno · fato 3' }], 3)).toBe(0)
})
