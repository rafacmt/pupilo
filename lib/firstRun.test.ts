import { expect, it } from 'vitest'
import { firstLesson, notedLine } from './firstRun'
import { newPupil } from './pupils'

it('counts the noted facts in the singular and the plural', () => {
  expect(notedLine(1)).toBe('Anotei. Agora eu sei 1 coisa.')
  expect(notedLine(3)).toBe('Anotei. Agora eu sei 3 coisas.')
})

it('keeps the first message as a lesson turn with taught facts marked by origin', () => {
  const pupil = newPupil('p', 'Bia', 'Fases da Lua', 'blue')
  const facts = [
    { n: 1, text: 'A Lua não tem luz própria.', prior: true as const },
    { n: 2, text: 'Ela reflete a luz do Sol.', prior: true as const },
  ]
  const record = firstLesson(pupil, 'A Lua não tem luz própria, ela reflete a luz do Sol.', facts, 'spoken', '2026-11-29')
  expect(record.notebook).toEqual([
    { n: 1, text: 'A Lua não tem luz própria.', how: 'spoken' },
    { n: 2, text: 'Ela reflete a luz do Sol.', how: 'spoken' },
  ])
  expect(record.chat).toEqual([
    { from: 'me', text: 'A Lua não tem luz própria, ela reflete a luz do Sol.' },
    { from: 'noted', text: 'Anotado no caderno · fato 1, fato 2' },
    { from: 'pupil', text: 'Anotei. Agora eu sei 2 coisas.' },
  ])
  expect(record).toMatchObject({ turn: 1, taughtTurns: 1, days: ['2026-11-29'], name: 'Bia', topic: 'Fases da Lua' })
})
