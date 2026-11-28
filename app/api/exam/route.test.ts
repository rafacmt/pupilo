import { randomBytes } from 'node:crypto'
import { beforeEach, expect, it, vi } from 'vitest'
import { answerOne } from '../../../lib/core/exam'
import { seal } from '../../../lib/core/seal'
import { POST } from './route'

vi.mock('../../../lib/core/exam', async (original) => ({ ...(await original<typeof import('../../../lib/core/exam')>()), answerOne: vi.fn() }))
const answered = vi.mocked(answerOne)

const secret = randomBytes(32).toString('hex')
beforeEach(() => {
  vi.stubEnv('ANSWER_KEY_SECRET', secret)
  answered.mockReset()
})

const question = { id: 1, examiner: 'Seu Porquê', question: 'Por que a Lua brilha?', criterion: 'Porque reflete a luz do Sol.' }
const notebook = [{ n: 2, text: 'A Lua tem crateras.' }]
const post = (body: unknown) => new Request('http://test/api/exam', { method: 'POST', headers: { 'x-forwarded-for': '10.3.0.1' }, body: JSON.stringify(body) })
const done = async (response: Response) => JSON.parse((await response.text()).trim().split('\n').at(-1) ?? '{}')

it('grades one question and returns the facts considered, never the criterion', async () => {
  answered.mockResolvedValue({ question, answer: 'Não sei.', right: false, marked: [], candidates: [2] })
  const response = await POST(post({ sealed: seal({ topic: 'Lua', questions: [question] }, secret), notebook, index: 0 }))
  const text = await response.clone().text()
  expect((await done(response)).done).toEqual({
    examiner: 'Seu Porquê',
    question: question.question,
    answer: 'Não sei.',
    right: false,
    marked: [],
    alternatives: [{ fact: 2, text: 'A Lua tem crateras.' }],
  })
  expect(text).not.toContain('reflete')
})

it('rejects a seal made with another secret', async () => {
  const response = await POST(post({ sealed: seal({ topic: 'Lua', questions: [question] }, randomBytes(32).toString('hex')), notebook, index: 0 }))
  expect(response.status).toBe(400)
  expect(answered).not.toHaveBeenCalled()
})

it('rejects a question index outside the exam', async () => {
  expect((await POST(post({ sealed: seal({ topic: 'Lua', questions: [question] }, secret), notebook, index: 6 }))).status).toBe(400)
})
