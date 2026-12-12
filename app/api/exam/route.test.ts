import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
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
afterEach(() => vi.unstubAllEnvs())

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

it('binds the Escola receipt to the sealed exam and the question text', async () => {
  const receiptSecret = randomBytes(32)
  vi.stubEnv('ESCOLA_RECEIPT_SECRET', receiptSecret.toString('hex'))
  const pupil = randomUUID()
  const sealed = seal({ topic: 'Lua', questions: [question] }, secret)
  answered.mockResolvedValue({ question, answer: 'Não sei.', right: false, marked: [], candidates: [] })

  const response = await POST(post({ sealed, notebook, index: 0, escola: { pupil, round: 2 } }))
  const hash = createHash('sha256').update(sealed).digest('hex')
  const questionHash = createHash('sha256').update(question.question).digest('hex')
  expect((await done(response)).done).toMatchObject({
    exam: hash,
    question: question.question,
    receipt: createHmac('sha256', receiptSecret).update(`${pupil}|2|1|0|1|${hash}|${questionHash}`).digest('hex'),
  })
})

it('rejects a question index outside the exam', async () => {
  expect((await POST(post({ sealed: seal({ topic: 'Lua', questions: [question] }, secret), notebook, index: 6 }))).status).toBe(400)
})
