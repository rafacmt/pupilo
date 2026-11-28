import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answerOne, candidatesFor, doubt, findHints, isMalformed, type Question, takeExam } from './exam'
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

describe('candidatesFor', () => {
  const facts = [
    { n: 1, text: 'A Lua não tem luz própria.' },
    { n: 2, text: 'A Lua reflete a luz do Sol.' },
    { n: 3, text: 'A Terra gira em volta do Sol.' },
    { n: 4, text: 'O ano tem doze meses.' },
  ]
  it('puts the marked facts first, then those that share words with the question, in notebook order', () => {
    expect(candidatesFor('Por que a Lua brilha?', facts, [2])).toEqual([1, 2])
  })
  it('shows no fact that has nothing to do with the question', () => expect(candidatesFor('O que é inflação?', facts, [])).toEqual([]))
  it('shows at most four', () => expect(candidatesFor('Lua Sol Terra ano luz', [...facts, { n: 5, text: 'O Sol é uma estrela.' }], [])).toHaveLength(4))
})

describe('answerOne', () => {
  it('marks the facts the graded answer cites', async () => {
    model
      .mockResolvedValueOnce({ frases: [{ texto: 'A Lua reflete a luz do Sol.', fato: 2 }] })
      .mockResolvedValueOnce({ apoiadas: [true] })
      .mockResolvedValueOnce({ nota: 'certo' })
    const notebook = [
      { n: 1, text: 'A Lua não tem luz própria.' },
      { n: 2, text: 'A Lua reflete a luz do Sol.' },
    ]
    const result = await answerOne({ topic: 'Lua', questions: [question] }, notebook, 0)
    expect(result).toMatchObject({ answer: 'A Lua reflete a luz do Sol.', right: true, marked: [2], candidates: [1, 2] })
  })
  it('marks nothing when the pupil does not know', async () => {
    model.mockResolvedValueOnce({ frases: [] }).mockResolvedValueOnce({ fatos: [], palpite: null })
    const result = await answerOne({ topic: 'Lua', questions: [question] }, [{ n: 1, text: 'O ano tem doze meses.' }], 0)
    expect(result).toMatchObject({ answer: DONT_KNOW, right: false, marked: [], candidates: [] })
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
