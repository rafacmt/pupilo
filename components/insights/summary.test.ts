import { expect, it } from 'vitest'
import { type ExamQuestion, newPupil, type PupilRecord } from '../../lib/pupils'
import { summarise } from './summary'

const asked = (question: string, right: boolean, marked: number[] = []): { from: 'question'; question: ExamQuestion } => ({
  from: 'question',
  question: { index: 0, examiner: 'Seu Porquê', question, alternatives: [], marked, answer: '', right },
})
const round = (...results: boolean[]) => ({ from: 'result' as const, results, known: [], unknown: [] })
const pupil = (id: string, change: Partial<PupilRecord>): PupilRecord => ({ ...newPupil(id, id, 'Juros compostos', 'blue'), ...change })

it('is empty when there are no pupils', () => {
  const insights = summarise([])
  expect(insights.review).toBeNull()
  expect(insights.totals).toEqual({ topics: 0, facts: 0, exams: 0, doubts: 0 })
  expect(insights.teaching).toEqual({ facts: 0, corrected: 0, asked: 0, answered: 0, how: { spoken: 0, typed: 0, pasted: 0 } })
})

it('sorts each question by what happened to it across exams', () => {
  const [nina] = summarise([
    pupil('Nina', {
      chat: [
        asked('A', true),
        asked('B', false),
        asked('C', false),
        round(true, false, false),
        asked('A', true),
        asked('B', true),
        asked('C', false),
        round(true, true, false),
      ],
    }),
  ]).pupils
  expect(nina.questions).toEqual({ known: ['A'], learned: ['B'], rejected: [], open: ['C'] })
  expect(nina.scores).toEqual([1, 2])
})

it('counts a doubt the pupil answered on a second try as learned', () => {
  const failed = [{ ...asked('B', false).question, learned: true }]
  const [nina] = summarise([pupil('Nina', { chat: [asked('B', false), round(false)], failed })]).pupils
  expect(nina.questions).toEqual({ known: [], learned: ['B'], rejected: [], open: [] })
})

it('tells an answer that was not accepted from a question the pupil had nothing to answer with', () => {
  const [nina] = summarise([pupil('Nina', { chat: [asked('A', false, [2]), asked('B', false), round(false, false)] })]).pupils
  expect(nina.questions).toEqual({ known: [], learned: [], rejected: ['A'], open: ['B'] })
})

it('counts only taught facts, and each topic once', () => {
  const notebook = [
    { n: 1, text: 'a' },
    { n: 2, text: 'b' },
    { n: 3, text: 'c', from: [1, 2] },
  ]
  const { totals } = summarise([pupil('Nina', { notebook, doubts: ['q'] }), pupil('Tito', { notebook, chat: [round(true)] })])
  expect(totals).toEqual({ topics: 1, facts: 4, exams: 1, doubts: 1 })
})

it('suggests reviewing the pupil with the most open doubts', () => {
  const insights = summarise([pupil('Nina', { doubts: ['a'] }), pupil('Tito', { doubts: ['a', 'b'] }), pupil('Gema', {})])
  expect(insights.review?.name).toBe('Tito')
})

it('counts a why or how question as answered when a fact was noted before the pupil spoke again', () => {
  const chat: PupilRecord['chat'] = [
    { from: 'pupil', text: 'Ah, entendi! Por que isso acontece?' },
    { from: 'me', text: 'Porque os juros entram na conta.' },
    { from: 'noted', text: 'Anotado no caderno · fato 2' },
    { from: 'pupil', text: 'Como o total cresce?' },
    { from: 'me', text: 'Não sei.' },
    { from: 'pupil', text: 'Tá bom.' },
  ]
  expect(summarise([pupil('Nina', { chat })]).teaching).toMatchObject({ asked: 2, answered: 1 })
})

it('takes the scores from the record history when it has one', () => {
  expect(summarise([{ ...pupil('Nina', {}), scores: [4, 6] }]).pupils[0].scores).toEqual([4, 6])
})

it('pairs each exam with its round, reads a repeated round of an older record as a review, and leaves the round out when unknown', () => {
  const nina = { ...pupil('Nina', {}), scores: [3, 5, 6], examRounds: [1, 1, 2] }
  expect(summarise([nina]).pupils[0].history).toEqual([
    { round: 1, score: 3 },
    { round: 1, score: 5, review: true },
    { round: 2, score: 6 },
  ])
  expect(summarise([nina]).pupils[0].scores).toEqual([3, 6])
  expect(summarise([{ ...pupil('Gema', {}), scores: [4] }]).pupils[0].history).toEqual([{ round: null, score: 4 }])
})

it('reads corrected facts when the record has them', () => {
  expect(summarise([{ ...pupil('Nina', {}), corrected: 3 }]).teaching.corrected).toBe(3)
})

it('counts taught facts by how they were taught, leaving out guesses and unmarked facts', () => {
  const notebook = [
    { n: 1, text: 'a', how: 'spoken' as const },
    { n: 2, text: 'b', how: 'pasted' as const },
    { n: 3, text: 'c' },
    { n: 4, text: 'd', from: [1], how: 'typed' as const },
  ]
  expect(summarise([pupil('Nina', { notebook })]).teaching.how).toEqual({ spoken: 1, typed: 0, pasted: 1 })
})

it('counts the questions learned after a doubt, across pupils', () => {
  const first = pupil('Nina', { chat: [asked('A', false), round(false), asked('A', true), round(true)] })
  const second = pupil('Bia', { chat: [asked('B', false), round(false)], failed: [{ ...asked('B', false).question, learned: true }] })
  const third = pupil('Leo', { chat: [asked('C', true), round(true)] })
  expect(summarise([first, second, third]).learned).toBe(2)
})

it('groups facts and exams by the area of a suggested topic, and free topics under none', () => {
  const facts = [
    { n: 1, text: 'A' },
    { n: 2, text: 'B' },
  ]
  const insights = summarise(
    [
      pupil('Nina', { topic: 'Juros compostos', notebook: facts, chat: [round(true)] }),
      pupil('Bia', { topic: 'Fotossíntese', notebook: facts.slice(0, 1) }),
      pupil('Leo', { topic: 'Minha horta', notebook: facts }),
    ],
    ['math', 'languages'],
  )
  expect(insights.areas).toEqual([
    { area: 'languages', facts: 0, exams: 0 },
    { area: 'math', facts: 2, exams: 1 },
    { area: 'nature', facts: 1, exams: 0 },
    { area: null, facts: 2, exams: 0 },
  ])
  expect(summarise([pupil('Nina', { notebook: facts })]).areas).toBeNull()
})

it('counts the days with a noted fact once, across pupils, in a four-week strip from Monday', () => {
  const nina = pupil('Nina', { days: ['2026-10-30', '2026-11-27'] })
  const bia = pupil('Bia', { days: ['2026-11-27', '2026-11-25'] })
  const { days } = summarise([nina, bia], [], '2026-11-27')
  expect(days.taught).toBe(3)
  expect(days.weeks).toHaveLength(4)
  expect(days.weeks[0][0].day).toBe('2026-11-02')
  expect(days.weeks[3][6]).toEqual({ day: '2026-11-29', taught: false, later: true })
  const inStrip = days.weeks.flat().filter((d) => d.taught)
  expect(inStrip.map((d) => d.day)).toEqual(['2026-11-25', '2026-11-27'])
  expect(days.undated).toBe(false)
})

it('leaves records without days out of the count and says so', () => {
  const old = pupil('Nina', { notebook: [{ n: 1, text: 'A' }] })
  expect(summarise([old]).days).toMatchObject({ taught: 0, undated: true })
  expect(summarise([pupil('Leo', {})]).days).toMatchObject({ taught: 0, undated: false })
})

it('counts only the first attempt of each round, and every attempt as an exam taken', () => {
  const attempts = [
    { round: 1, score: 2, day: '2026-11-12', author: 'team' as const },
    { round: 1, score: 6, review: true as const, day: '2026-11-13', author: 'team' as const },
    { round: 2, score: 4, day: '2026-11-14', author: 'model' as const, predicted: 5 },
  ]
  const insight = summarise([pupil('Nina', { attempts })])
  expect(insight.pupils[0].scores).toEqual([2, 4])
  expect(insight.pupils[0].history).toEqual(attempts)
  expect(insight.totals.exams).toBe(3)
})

it('counts an English "why" or "how" question from the pupil, and the fact that answered it', () => {
  const chat = [
    { from: 'pupil' as const, text: 'Why does the Moon change shape?' },
    { from: 'me' as const, text: 'Because of the light.' },
    { from: 'noted' as const, text: 'Noted' },
  ]
  expect(summarise([pupil('a', { chat })]).teaching).toMatchObject({ asked: 1, answered: 1 })
})
