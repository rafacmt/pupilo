import { expect, it } from 'vitest'
import { NOTEBOOK_LIMIT } from './core/notebook'
import { contextOf, firstLesson, notedLine, notedTag, reteachFirstLesson, withContext } from './firstRun'
import { newPupil } from './pupils'

it('counts the noted facts in the singular and the plural', () => {
  expect(notedLine(1)).toBe('Anotei. Agora eu sei 1 coisa.')
  expect(notedLine(3)).toBe('Anotei. Agora eu sei 3 coisas.')
})

it('names the noted facts the way the conversation does', () => expect(notedTag([{ n: 1 }, { n: 2 }])).toBe('Anotado no caderno · fato 1, fato 2'))

it('says the same lines in English', () => {
  expect(notedLine(1, 'en')).toBe('Noted. Now I know 1 thing.')
  expect(notedLine(3, 'en')).toBe('Noted. Now I know 3 things.')
  expect(notedTag([{ n: 1 }, { n: 2 }], 'en')).toBe('Noted in the notebook · fact 1, fact 2')
})

it('keeps an English first lesson and reads its facts back as the context', () => {
  const pupil = newPupil('p', 'Bia', 'Phases of the Moon', 'blue')
  const facts = [{ n: 1, text: 'The Moon has no light of its own.' }]
  const record = firstLesson(pupil, 'The Moon has no light of its own.', facts, 'typed', '2026-11-29', 'en')
  expect(record.chat.slice(1)).toEqual([
    { from: 'noted', text: 'Noted in the notebook · fact 1' },
    { from: 'pupil', text: 'Noted. Now I know 1 thing.' },
  ])
  expect(contextOf({ ...record, context: undefined }).facts).toEqual([1])
})

it('keeps the first message as a lesson turn with taught facts marked by origin', () => {
  const pupil = newPupil('p', 'Bia', 'Fases da Lua', 'blue')
  const facts = [
    { n: 1, text: 'A Lua não tem luz própria.' },
    { n: 2, text: 'Ela reflete a luz do Sol.' },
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
  expect(record.context).toEqual({ text: 'A Lua não tem luz própria, ela reflete a luz do Sol.', facts: [1, 2] })
})

it('reads the context of a pupil made before the field existed from its first lesson', () => {
  const pupil = {
    ...newPupil('p', 'Bia', 'Fases da Lua', 'blue'),
    chat: [
      { from: 'me' as const, text: 'a' },
      { from: 'noted' as const, text: 'Anotado no caderno · fato 1, palpite 3, fato 2' },
    ],
  }
  expect(contextOf(pupil)).toEqual({ text: 'a', facts: [1, 2] })
  expect(contextOf(newPupil('p', 'Bia', 'Fases da Lua', 'blue'))).toEqual({ text: '', facts: [] })
})

it('swaps the facts of the old context for those of the new one and drops the guesses that rested on them', () => {
  const pupil = {
    ...newPupil('p', 'Bia', 'Fases da Lua', 'blue'),
    notebook: [
      { n: 1, text: 'A', how: 'typed' as const },
      { n: 2, text: 'B', how: 'spoken' as const },
      { n: 3, text: 'C', how: 'spoken' as const },
      { n: 4, text: 'D', from: [1, 3] },
    ],
    pending: { text: 'E', from: [1] },
    context: { text: 'A', facts: [1] },
  }
  const record = withContext(pupil, 'X e Y', [
    { n: 1, text: 'X' },
    { n: 2, text: 'Y' },
  ])
  expect(record.notebook).toEqual([
    { n: 2, text: 'B', how: 'spoken' },
    { n: 3, text: 'C', how: 'spoken' },
    { n: 5, text: 'X', how: 'typed' },
    { n: 6, text: 'Y', how: 'typed' },
  ])
  expect(record.pending).toBeNull()
  expect(record.context).toEqual({ text: 'X e Y', facts: [5, 6] })
})

it('keeps the existing notebook when a context rewrite would exceed its capacity', () => {
  const notebook = Array.from({ length: NOTEBOOK_LIMIT }, (_, i) => ({ n: i + 1, text: String(i + 1) }))
  const pupil = { ...newPupil('p', 'Bia', 'Numbers', 'blue'), notebook, context: { text: '1', facts: [1] } }
  const one = { n: 1, text: 'One' }
  expect(withContext(pupil, 'One', [one]).notebook).toHaveLength(NOTEBOOK_LIMIT)
  expect(() => withContext(pupil, 'One and two', [one, { n: 2, text: 'Two' }])).toThrow(RangeError)
  expect(pupil.notebook[0]).toEqual({ n: 1, text: '1' })
  expect(pupil.notebook).toHaveLength(NOTEBOOK_LIMIT)
})

it('retains later facts, the conversation, the new name and exam progress when re-teaching the first fact', () => {
  const pupil = newPupil('p', 'Lua', 'Fases da Lua', 'blue')
  const first = firstLesson(pupil, 'A', [{ n: 1, text: 'A' }], 'typed')
  const chat = [...first.chat, { from: 'me' as const, text: 'B' }]
  const current = { ...first, name: 'Luar', notebook: [...first.notebook, { n: 2, text: 'B' }], chat, turn: 2, score: 3 }
  const revised = firstLesson(pupil, 'C', [{ n: 1, text: 'C' }], 'spoken')
  const result = reteachFirstLesson(current, first, revised)
  expect(result).toMatchObject({
    id: first.id,
    name: 'Luar',
    chat: [{ from: 'me', text: 'C' }, { from: 'noted', text: notedTag([{ n: 3 }]) }, { from: 'pupil', text: notedLine(1) }, chat[3]],
    turn: 2,
    score: 3,
    notebook: [
      { n: 2, text: 'B' },
      { n: 3, text: 'C', how: 'spoken' },
    ],
    context: { text: 'C', facts: [3] },
  })
})

it('keeps the revised first lesson on the same pupil and starts at fact one when the record has not changed', () => {
  const pupil = newPupil('p', 'Lua', 'Fases da Lua', 'blue')
  const first = firstLesson(pupil, 'A', [{ n: 1, text: 'A' }], 'typed')
  const revised = firstLesson(pupil, 'B', [{ n: 1, text: 'B' }], 'typed')
  const result = reteachFirstLesson(JSON.parse(JSON.stringify(first)), first, revised)
  expect(result).toEqual(revised)
})
