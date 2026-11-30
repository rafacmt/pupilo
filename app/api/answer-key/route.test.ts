import { randomBytes } from 'node:crypto'
import { beforeEach, expect, it, vi } from 'vitest'
import { type AnswerKey, generateAnswerKey } from '../../../lib/core/exam'
import { unseal } from '../../../lib/core/seal'
import { POST } from './route'

vi.mock('../../../lib/core/exam', async (original) => ({ ...(await original<typeof import('../../../lib/core/exam')>()), generateAnswerKey: vi.fn() }))
const generated = vi.mocked(generateAnswerKey)

const secret = randomBytes(32).toString('hex')
beforeEach(() => {
  vi.stubEnv('ANSWER_KEY_SECRET', secret)
  generated.mockReset()
  generated.mockResolvedValue({ topic: 'Fases da Lua', questions: [] })
})

const post = (body: unknown) =>
  new Request('http://test/api/answer-key', { method: 'POST', headers: { 'x-forwarded-for': '10.4.0.1' }, body: JSON.stringify(body) })
const key = async (response: Response) => unseal<AnswerKey>((await response.json()).sealed, secret)

it('uses the hand-written exam in the first round', async () => {
  expect((await key(await POST(post({ topic: 'Fases da Lua' })))).questions).toHaveLength(6)
  expect(generated).not.toHaveBeenCalled()
})

it('writes a new exam from the second round on', async () => {
  await POST(post({ topic: 'Fases da Lua', round: 2 }))
  expect(generated).toHaveBeenCalledWith('Fases da Lua', [], 'pt')
})

it('keeps the questions of earlier rounds out of a new exam and sends nothing of them back', async () => {
  const first = (await (await POST(post({ topic: 'Fases da Lua' }))).json()).sealed
  const asked = unseal<AnswerKey>(first, secret).questions.map((q) => q.question)
  const response = await POST(post({ topic: 'Fases da Lua', round: 2, previous: [first] }))
  expect(generated).toHaveBeenCalledWith('Fases da Lua', asked, 'pt')
  expect(Object.keys(await response.clone().json())).toEqual(['sealed'])
  expect(first.length).toBeLessThan(20_000)
})

it('refuses an earlier exam that was not sealed here, without saying why', async () => {
  const response = await POST(post({ topic: 'Fases da Lua', round: 2, previous: ['forged'] }))
  expect(response.status).toBe(500)
  expect(generated).not.toHaveBeenCalled()
})
