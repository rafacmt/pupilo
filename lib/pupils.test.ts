import { describe, expect, it } from 'vitest'
import { PREPARED } from './core/prepared'
import {
  AREAS,
  areaOf,
  headOnlyOf,
  lastPupilTurn,
  localDay,
  type Message,
  newPupil,
  sectionsOf,
  suggestedTopics,
  TOPICS,
  taughtAt,
  teachAgain,
  withDay,
} from './pupils'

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

it('suggests the prepared topics when no area is chosen', () => expect(suggestedTopics([])).toEqual(TOPICS))

it('suggests the topics of the chosen areas, the prepared ones first', () => {
  expect(suggestedTopics(['nature'])).toEqual(['Fases da Lua', 'Fotossíntese', 'Leis de Newton'])
  expect(suggestedTopics(['humanities', 'math'])).toEqual([
    'Juros compostos',
    'Função afim',
    'Probabilidade',
    'Revolução Industrial',
    'Era Vargas',
    'Globalização',
  ])
  expect(suggestedTopics(['languages']).some((t) => TOPICS.includes(t))).toBe(false)
})

it('suggests every prepared topic, each exactly once, when all areas are chosen', () => {
  const all = suggestedTopics(AREAS.map((a) => a.value))
  expect(all.slice(0, 3).sort()).toEqual([...TOPICS].sort())
  expect(new Set(all).size).toBe(all.length)
})

it('suggests the English counterparts in English, keeping the Portuguese prepared topics as they are', () => {
  expect(suggestedTopics([], 'en')).toEqual(['Compound interest', 'Phases of the Moon', 'Photosynthesis'])
  expect(suggestedTopics(['nature'], 'en')).toEqual(['Phases of the Moon', 'Photosynthesis', "Newton's laws"])
  expect(suggestedTopics([], 'en').some((t) => TOPICS.includes(t))).toBe(false)
})

it('finds the area of an English suggested topic', () => expect(areaOf('Vargas Era')).toBe('humanities'))

it('finds the area of a suggested topic only, never of a free one', () => {
  expect(areaOf('Fotossíntese')).toBe('nature')
  expect(areaOf('Era Vargas')).toBe('humanities')
  expect(areaOf('fotossíntese')).toBeNull()
  expect(areaOf('Minha horta')).toBeNull()
})

it('writes a local day with no time, and adds each day once', () => {
  expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  expect(withDay(undefined, '2026-01-05')).toEqual(['2026-01-05'])
  expect(withDay(['2026-01-05'], '2026-01-05')).toEqual(['2026-01-05'])
  expect(withDay(['2026-01-05'], '2026-01-06')).toEqual(['2026-01-05', '2026-01-06'])
})

describe('teachAgain', () => {
  const nina = { ...newPupil('a', 'Nina', 'Fases da Lua', 'blue' as const), notebook: [{ n: 1, text: 'A Lua gira.' }], sealed: 'r1', round: 1 }
  it('starts a blank notebook on the same topic with the round-1 exam', () => {
    expect(teachAgain(nina, 'b')).toMatchObject({ id: 'b', name: 'Nina 2', topic: 'Fases da Lua', notebook: [], sealed: 'r1', round: 1, from: 'a' })
  })
  it('finds the round-1 exam among the earlier ones after a new round, and keeps the first pupil as the origin', () => {
    expect(teachAgain({ ...nina, sealed: 'r2', round: 2, previous: ['r1'] }, 'b')?.sealed).toBe('r1')
    expect(teachAgain({ ...nina, from: 'z' }, 'b')?.from).toBe('z')
  })
  it('has nothing to offer before the first exam was sealed', () => expect(teachAgain({ ...nina, sealed: null }, 'b')).toBeNull())
})

describe('headOnlyOf', () => {
  const nina = newPupil('a', 'Nina', 'Fases da Lua', 'blue')
  it('is off before the first exam and on after it, unless the user set it', () => {
    expect(headOnlyOf(nina)).toBe(false)
    expect(headOnlyOf({ ...nina, attempts: [{ round: 1, score: 3 }] })).toBe(true)
    expect(headOnlyOf({ ...nina, scores: [3] })).toBe(true)
    expect(headOnlyOf({ ...nina, attempts: [{ round: 1, score: 3 }], headOnly: false })).toBe(false)
    expect(headOnlyOf({ ...nina, headOnly: true })).toBe(true)
  })
})

it('finds the message that last taught a fact', () => {
  const chat: Message[] = [
    { from: 'me', text: 'a' },
    { from: 'noted', text: 'Anotado no caderno · fato 1, fato 12' },
    { from: 'pupil', text: 'ok' },
    { from: 'me', text: 'b' },
    { from: 'noted', text: 'Anotado no caderno · palpite 2, fato 12' },
  ]
  expect(taughtAt(chat, 1)).toBe(0)
  expect(taughtAt(chat, 12)).toBe(3)
  expect(taughtAt(chat, 2)).toBe(-1)
  expect(taughtAt([{ from: 'noted', text: 'Anotado no caderno · fato 3' }], 3)).toBe(0)
})

it('finds the message that last taught a fact in an English conversation', () => {
  const chat: Message[] = [
    { from: 'me', text: 'a' },
    { from: 'noted', text: 'Noted in the notebook · fact 4, guess 5' },
  ]
  expect(taughtAt(chat, 4)).toBe(0)
  expect(taughtAt(chat, 5)).toBe(-1)
})

it('keeps the whole last pupil reply across a badge and stops at other turns', () => {
  const chat: Message[] = [
    { from: 'pupil', text: 'An older question?' },
    { from: 'me', text: 'A fact.' },
    { from: 'noted', text: 'Fact 3' },
    { from: 'pupil', text: 'Noted.' },
    { from: 'pupil', text: 'What changes?' },
    { from: 'system', text: 'Badge · A badge' },
  ]
  expect(lastPupilTurn(chat)).toBe('Noted. What changes?')
  expect(lastPupilTurn([...chat, { from: 'system', text: 'The exam has started.' }])).toBe('')
  expect(lastPupilTurn([...chat, { from: 'me', text: 'A new turn.' }])).toBe('')
  const text = `${'a'.repeat(2003)}?`
  expect(lastPupilTurn([{ from: 'pupil', text }])).toBe(text.slice(-2000))
})
