import { expect, it } from 'vitest'
import { LEVELS, levelOf, missionLine, missionOf, titleFor } from './levels'
import { newPupil, type PupilRecord } from './pupils'

const pupil = (change: Partial<PupilRecord> = {}): PupilRecord => ({ ...newPupil('p', 'Nina', 'Fases da Lua', 'blue'), ...change })
const facts = (n: number) => Array.from({ length: n }, (_, i) => ({ n: i + 1, text: `Fato ${i + 1}.` }))

it('levels a pupil by its exams: created, tested, 4 of 6, 6 of 6', () => {
  expect(levelOf(pupil())).toBe(1)
  expect(levelOf(pupil({ scores: [3] }))).toBe(2)
  expect(levelOf(pupil({ scores: [3, 4] }))).toBe(3)
  expect(levelOf(pupil({ scores: [6, 2] }))).toBe(4)
})

it('gives the user a title from the levels of different topics, each topic at its best pupil', () => {
  const at = (topic: string, score: number) => pupil({ topic, attempts: [{ round: 1, score }] })
  expect(titleFor([])).toMatchObject({ title: { name: 'Monitor' }, next: { name: 'Professor' } })
  expect(titleFor([at('Lua', 3)]).title.name).toBe('Monitor')
  expect(titleFor([at('Lua', 4)]).title.name).toBe('Professor')
  expect(titleFor([at('Lua', 4), at('lua', 5)]).title.name).toBe('Professor')
  expect(titleFor([at('Lua', 4), at('Juros', 5)]).title.name).toBe('Mestre')
  expect(titleFor([at('Lua', 6)]).title.name).toBe('Mestre')
  expect(titleFor([at('Lua', 6), at('Juros', 6), at('Vargas', 6)])).toMatchObject({ title: { name: 'Catedrático' }, next: null })
  expect(
    titleFor([
      pupil({
        attempts: [
          { round: 1, score: 2 },
          { round: 1, score: 6, review: true },
        ],
      }),
    ]).title.name,
  ).toBe('Monitor')
})

it('suggests the next step in a fixed order', () => {
  expect(missionOf(pupil())).toBe('first-fact')
  expect(missionOf(pupil({ notebook: facts(4) }))).toBe('five-facts')
  const asking = {
    chat: [
      { from: 'noted' as const, text: 'Anotado' },
      { from: 'pupil' as const, text: 'Por que isso acontece?' },
    ],
  }
  expect(missionOf(pupil({ notebook: facts(5), ...asking }))).toBe('answer-why')
  const answered = { chat: [...asking.chat, { from: 'me' as const, text: 'Porque sim.' }, { from: 'noted' as const, text: 'Anotado' }] }
  expect(missionOf(pupil({ notebook: facts(5), ...answered }))).toBe('first-exam')
  expect(missionOf(pupil({ notebook: facts(5), scores: [3], doubts: ['Q'] }))).toBe('solve-doubt')
  expect(missionOf(pupil({ notebook: facts(5), scores: [5], invited: true }))).toBe('new-round')
  expect(missionOf(pupil({ notebook: facts(5), scores: [5] }))).toBe('none')
})

it('reads only the first attempt of a round: a review of the same questions earns no level', () => {
  const review = { round: 1, score: 6, review: true as const }
  expect(levelOf(pupil({ attempts: [{ round: 1, score: 2 }, review] }))).toBe(2)
  expect(levelOf(pupil({ attempts: [{ round: 1, score: 2 }, review, { round: 2, score: 6 }] }))).toBe(4)
  expect(levelOf(pupil({ attempts: [{ round: 1, score: 4 }] }))).toBe(3)
})

it('names levels, titles and missions in English', () => {
  expect(LEVELS.map((l) => l.en.name)).toEqual(['Freshman', 'Apprentice', 'Veteran', 'Expert'])
  expect(titleFor([pupil({ attempts: [{ round: 1, score: 6 }] })], 'en')).toMatchObject({ title: { name: 'Master' }, next: { name: 'Professor' } })
  expect(missionLine('first-fact', 'Nina', 'en')).toBe('Teach Nina its first fact.')
  expect(missionLine('first-fact', 'Nina')).toBe('Ensine o primeiro fato a Nina.')
})
