import { describe, expect, it } from 'vitest'
import { isMalformed } from './exam'
import { EXAMINERS } from './examiners'
import { PREPARED, preparedAnswerKey } from './prepared'

describe.each(PREPARED)('the prepared exam on $topic', (exam) => {
  it('has six well-formed questions, two per examiner', () => {
    expect(exam.questions.map((q) => q.id)).toEqual([1, 2, 3, 4, 5, 6])
    expect(exam.questions.filter((q) => isMalformed(q.question))).toEqual([])
    for (const examiner of EXAMINERS) expect(exam.questions.filter((q) => q.examiner === examiner)).toHaveLength(2)
  })
  it('points the eval at questions that exist', () => {
    const ids = exam.questions.map((q) => q.id)
    expect(exam.partial.knows.every((id) => ids.includes(id))).toBe(true)
    expect(ids).toContain(exam.mistake.question)
    expect(exam.teaching).not.toContain(exam.mistake.message)
  })
})

describe('preparedAnswerKey', () => {
  it('matches a topic ignoring case and final punctuation, and leaves out the teaching', () => {
    expect(preparedAnswerKey('fases da lua?')).toEqual({ topic: 'Fases da Lua', questions: PREPARED[2].questions })
  })
  it('returns null for a free topic', () => expect(preparedAnswerKey('Vulcões')).toBeNull())
})
