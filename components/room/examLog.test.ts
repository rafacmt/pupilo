import { expect, it } from 'vitest'
import type { ExamQuestion, Message } from '../../lib/pupils'
import { endsTurn, examLog, isExamNotice } from './examLog'

const q = (index: number, extra: Partial<ExamQuestion> = {}): Message => ({
  from: 'question',
  question: { index, examiner: 'Seu Porquê', question: `P${index}?`, alternatives: [], marked: [], answer: '', right: true, ...extra },
})
const result: Message = { from: 'result', results: [true, true], known: [], unknown: [] }
const line = (text: string): Message => ({ from: 'system', text })

it('turns the questions of an exam and its result into one item', () => {
  const items = examLog([line('A prova começou.'), q(0), q(1), result, line('depois')], false)
  expect(items.map((i) => i.kind)).toEqual(['message', 'exam', 'message'])
  const exam = items[1]
  expect(exam.kind === 'exam' && exam.questions.map((x) => x.question)).toEqual(['P0?', 'P1?'])
  expect(exam.kind === 'exam' && exam.result).toEqual(result)
})

it('keeps the running exam as one item, even before its first question', () => {
  expect(examLog([line('A prova começou.')], true).map((i) => i.kind)).toEqual(['message', 'exam'])
  const items = examLog([line('A prova começou.'), q(0)], true)
  expect(items.at(-1)).toMatchObject({ kind: 'exam', result: undefined })
})

it('leaves a visit and a doubt asked again as lines of their own', () => {
  const visit = q(3, { ungraded: true })
  const again = [line('Dúvida anterior · Seu Porquê perguntou de novo'), q(1, { right: false, learned: true })]
  const items = examLog([q(0), q(1), result, visit, ...again], false)
  expect(items.map((i) => (i.kind === 'exam' ? 'exam' : i.message.from))).toEqual(['exam', 'question', 'system', 'question'])
})

it('ends a turn at a different speaker, note, system message or exam', () => {
  const items = examLog([{ from: 'pupil', text: 'A' }, { from: 'me', text: 'B' }, { from: 'noted', text: 'C' }, line('D'), q(1), result], false)
  expect(items.map((next) => endsTurn('pupil', next, false))).toEqual([false, true, true, true, true])
  expect(items.map((next) => endsTurn('me', next, false))).toEqual([true, false, true, true, true])
  expect(endsTurn('system', undefined, false)).toBe(false)
})

it('moves the pupil tail to the pending reply until it finishes', () => {
  expect(endsTurn('pupil', undefined, true)).toBe(false)
  expect(endsTurn('me', undefined, true)).toBe(true)
  expect(endsTurn('pupil', undefined, false)).toBe(true)
})

it.each(['A prova começou.', 'The exam has started.', 'Repetição da rodada 2', 'Review of round 1', 'A prova parou no meio.', 'The exam stopped halfway.'])(
  'recognizes only system notices for %s',
  (text) => {
    expect(isExamNotice({ from: 'system', text })).toBe(true)
    expect(isExamNotice({ from: 'me', text })).toBe(false)
  },
)

it('leaves other system messages plain', () => {
  expect(isExamNotice({ from: 'system', text: 'Uma visita' })).toBe(false)
})
