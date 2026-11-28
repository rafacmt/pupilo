import { beforeEach, describe, expect, it, vi } from 'vitest'
import { doubt, findHints, isMalformed, type Question, takeExam } from './exam'
import { DONT_KNOW } from './lines'
import { ask } from './model'

vi.mock('./model', () => ({ ask: vi.fn() }))
const model = vi.mocked(ask)
beforeEach(() => model.mockReset())

const question: Question = { id: 1, examiner: 'Seu Porquê', question: 'Por que a Lua brilha?', criterion: 'Porque reflete a luz do Sol.' }

describe('isMalformed', () => {
  it.each([
    ['Por que a Lua brilha?', false],
    ['A Lua (satélite) brilha?', true],
    ['Por que a Lua brilha? Explique.', true],
    ['Explique a Lua.', true],
  ])('%s -> %s', (q, expected) => expect(isMalformed(q)).toBe(expected))
})

describe('takeExam', () => {
  it('grades an answer against the criterion', async () => {
    model.mockResolvedValueOnce({ nota: 'certo' })
    const [result] = await takeExam({ topic: 'Lua', questions: [question] }, [], async () => 'Ela reflete a luz do Sol.')
    expect(result.right).toBe(true)
    expect(model.mock.calls[0][2]).toContain(question.criterion)
  })
  it('marks "I don\'t know" wrong without calling the grader', async () => {
    const [result] = await takeExam({ topic: 'Lua', questions: [question] }, [], async () => DONT_KNOW)
    expect(result.right).toBe(false)
    expect(model).not.toHaveBeenCalled()
  })
  it('counts a partial answer as wrong', async () => {
    model.mockResolvedValueOnce({ nota: 'parcial' })
    const [result] = await takeExam({ topic: 'Lua', questions: [question] }, [], async () => 'Por causa do Sol.')
    expect(result.right).toBe(false)
  })
})

describe('findHints', () => {
  it('flags a malformed question without calling the model', async () => {
    const bad = { ...question, question: 'A Lua (satélite) brilha?' }
    expect((await findHints([bad])).map((r) => r.question.id)).toEqual([1])
    expect(model).not.toHaveBeenCalled()
  })
  it('flags a question answered by reading the others', async () => {
    model.mockResolvedValueOnce({ resposta: 'a Lua brilha' }).mockResolvedValueOnce({ nota: 'certo' })
    expect(await findHints([question])).toHaveLength(1)
  })
})

describe('doubt', () => {
  it('repeats the question and what the pupil said, never the criterion', () => {
    const text = doubt({ question, answer: 'Por causa do Sol.', right: false })
    expect(text).toContain(question.question)
    expect(text).toContain('Por causa do Sol.')
    expect(text).not.toContain(question.criterion)
  })
})
