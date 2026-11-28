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

it('pairs each exam with its round, and leaves the round out for older records', () => {
  const nina = { ...pupil('Nina', {}), scores: [3, 5, 6], examRounds: [1, 1, 2] }
  expect(summarise([nina]).pupils[0].history).toEqual([
    { round: 1, score: 3 },
    { round: 1, score: 5 },
    { round: 2, score: 6 },
  ])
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
