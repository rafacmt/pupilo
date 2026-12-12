import { linesFor } from '@pupilo/lib/core/lines'
import { type ExamQuestion, newPupil } from '@pupilo/lib/pupils'
import { describe, expect, it } from 'vitest'
import { asQuestion, finishedExam, type Graded, newRound, openingMessage, retriedRecord, visitedRecord } from './exam'

const pupil = { ...newPupil('p1', 'Lia', 'Fases da Lua', 'blue'), sealed: 'key' }
const graded = (right: boolean, marked: number[] = []): Graded => ({
  examiner: 'Seu Porquê',
  question: right ? 'Por que a Lua muda?' : 'O que é lua nova?',
  alternatives: [],
  marked,
  answer: 'Resposta',
  right,
})
const asked: ExamQuestion[] = [true, true, true, true, false, false].map((right, i) => ({ ...graded(right, i === 4 ? [1] : []), index: i, question: `q${i}` }))

describe('the exam records', () => {
  it('closes an exam with the score, the attempt and the doubts, and never a criterion', () => {
    const done = finishedExam(pupil, pupil, asked, 'pt', 3, '2026-12-10')
    expect(done.score).toBe(4)
    expect(done.attempts).toEqual([{ round: 1, score: 4, day: '2026-12-10', author: 'team', predicted: 3 }])
    expect(done.doubts).toEqual(['q4', 'q5'])
    expect(done.invited).toBe(true)
    const result = done.chat.at(-1)
    expect(result).toMatchObject({ from: 'result', rejected: ['q4'], unknown: ['q5'], said: 'Terminei. Voltei com 2 dúvidas. Me explica?' })
  })

  it('marks a repeated round as a review', () => {
    const taken = finishedExam(pupil, pupil, asked, 'pt')
    expect(openingMessage(taken, 'en').from).toBe('system')
    expect(finishedExam(taken, taken, asked, 'pt').attempts?.at(-1)?.review).toBe(true)
  })

  it('counts the first exam of a pupil with no sealed exam, as an example or an imported pupil has', () => {
    const unsealed = { ...pupil, sealed: null, attempts: [{ round: 1, score: 3 }] }
    expect(finishedExam(unsealed, unsealed, asked, 'pt').attempts?.at(-1)?.review).toBeUndefined()
  })

  it('starts a new round with the old exam kept out', () => {
    expect(newRound({ ...pupil, round: 1 })).toEqual({ invited: false, sealed: null, previous: ['key'], visited: [], round: 2 })
  })

  it('makes "não sei" final in an exam answer', () => {
    expect(asQuestion({ ...graded(false), answer: linesFor('pt').DONT_KNOW }, 2, 'pt').answer).toBe('Isso eu ainda não sei.')
  })

  it('closes a doubt only when the pupil now answers it', () => {
    const open = { ...asked[4] }
    const withDoubt = { ...pupil, failed: [open], doubts: [open.question] }
    const learned = retriedRecord(withDoubt, open, { ...graded(true), question: open.question }, 'pt')
    expect(learned.doubts).toEqual([])
    expect(learned.failed?.[0].learned).toBe(true)
    expect(retriedRecord(withDoubt, open, { ...graded(false), question: open.question }, 'pt').doubts).toEqual([open.question])
  })

  it('records a visit with no grade', () => {
    const visited = visitedRecord(pupil, 4, graded(false), 'en')
    expect(visited.visited).toEqual([4])
    expect(visited.chat.at(-1)).toMatchObject({ from: 'question', question: { ungraded: true, index: 4 } })
  })
})
