import { randomBytes } from 'node:crypto'
import { beforeEach, expect, it, vi } from 'vitest'
import { takeExam } from '../../../lib/core/exam'
import { seal } from '../../../lib/core/seal'
import { POST } from './route'

vi.mock('../../../lib/core/exam', async (original) => ({ ...(await original<typeof import('../../../lib/core/exam')>()), takeExam: vi.fn() }))
const exam = vi.mocked(takeExam)

const secret = randomBytes(32).toString('hex')
beforeEach(() => {
  vi.stubEnv('ANSWER_KEY_SECRET', secret)
  exam.mockReset()
})

const question = { id: 1, examiner: 'Seu Porquê', question: 'Por que a Lua brilha?', criterion: 'Porque reflete a luz do Sol.' }
const post = (body: unknown) => new Request('http://test/api/exam', { method: 'POST', body: JSON.stringify(body) })

it('returns right or wrong and the doubts, never the criterion', async () => {
  exam.mockResolvedValue([{ question, answer: 'Não sei.', right: false }])
  const response = await POST(post({ sealed: seal({ topic: 'Lua', questions: [question] }, secret), notebook: [] }))
  const text = await response.text()
  expect(JSON.parse(text).results).toEqual([{ examiner: 'Seu Porquê', question: question.question, answer: 'Não sei.', right: false }])
  expect(text).not.toContain('reflete')
})

it('rejects a seal made with another secret', async () => {
  const response = await POST(post({ sealed: seal({ topic: 'Lua', questions: [question] }, randomBytes(32).toString('hex')), notebook: [] }))
  expect(response.status).toBe(400)
  expect(exam).not.toHaveBeenCalled()
})
