import { expect, it } from 'vitest'
import type { ExamQuestion, Message } from '../../lib/pupils'
import { examLine, examLog } from './examLog'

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

it('knows the lines that open and stop an exam, in either language, and no other', () => {
  expect(examLine(line('A prova começou. Os especialistas perguntam e Lua responde só com o que está no caderno.'))).toBe('started')
  expect(examLine(line('Review of round 2 · the same 6 questions'))).toBe('started')
  expect(examLine(line('A prova parou no meio. As respostas que já saíram continuam salvas.'))).toBe('stopped')
  expect(examLine(line('Dúvida anterior · Seu Porquê perguntou de novo'))).toBeUndefined()
  expect(examLine({ from: 'pupil', text: 'A prova começou.' })).toBeUndefined()
})
