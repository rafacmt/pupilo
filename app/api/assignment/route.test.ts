import { afterEach, expect, it, vi } from 'vitest'
import { unseal } from '../../../lib/core/seal'

const generateAnswerKey = vi.fn()
vi.mock('../../../lib/core/exam', () => ({ generateAnswerKey }))

const { POST } = await import('./route')

const SECRET = 'ab'.repeat(32)

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  generateAnswerKey.mockReset()
})

const post = (body: object, ip: string) =>
  new Request('http://test/api/assignment', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify(body) })

const words = Array.from({ length: 150 }, (_, i) => `palavra${i}`).join(' ')

it('is off without a Firecrawl key', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', '')
  expect((await POST(post({ url: 'https://8.8.8.8/a', topic: 'Fotossíntese' }, '10.3.0.1'))).status).toBe(404)
})

it('writes the exam from the material and returns the questions without their criteria', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  vi.stubEnv('ANSWER_KEY_SECRET', SECRET)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: true, data: { markdown: words, metadata: { statusCode: 200 } } })))
  const key = { topic: 'Fotossíntese', questions: [{ id: 1, examiner: 'Professora Exata', question: 'O que a planta produz?', criterion: 'Glicose.' }] }
  generateAnswerKey.mockResolvedValue(key)
  const answer = await (await POST(post({ url: 'https://8.8.8.8/aula', topic: 'Fotossíntese' }, '10.3.0.2'))).json()
  expect(generateAnswerKey).toHaveBeenCalledWith('Fotossíntese', [], 'pt', words, expect.any(Number))
  expect(answer.questions).toEqual(['O que a planta produz?'])
  expect(JSON.stringify(answer)).not.toContain('Glicose')
  expect(unseal(answer.sealed, SECRET)).toEqual(key)
})

it('includes the scrape time in the generation deadline', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  vi.stubEnv('ANSWER_KEY_SECRET', SECRET)
  vi.useFakeTimers({ toFake: ['Date'] })
  const started = Date.now()
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async () => {
      vi.setSystemTime(started + 20_000)
      return Response.json({ success: true, data: { markdown: words } })
    }),
  )
  generateAnswerKey.mockResolvedValue({ topic: 'Fotossíntese', questions: [] })
  try {
    const response = await POST(post({ url: 'https://8.8.8.8/aula', topic: 'Fotossíntese' }, '10.3.0.5'))
    expect(response.status).toBe(200)
    expect(generateAnswerKey).toHaveBeenCalledWith('Fotossíntese', [], 'pt', words, started + 55_000)
  } finally {
    vi.useRealTimers()
  }
})

it('names the problem and writes nothing when the material is too short', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: true, data: { markdown: 'pouco', metadata: { statusCode: 200 } } })))
  expect(await (await POST(post({ url: 'https://8.8.8.8/aula', topic: 'Fotossíntese' }, '10.3.0.3'))).json()).toEqual({ problem: 'short' })
  expect(generateAnswerKey).not.toHaveBeenCalled()
})

it('does not send material to the model when a successful scrape warns that it was not fully scanned', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: true, data: { markdown: words, warning: 'Prompt injection scan incomplete' } })))
  expect(await (await POST(post({ url: 'https://8.8.8.8/aula', topic: 'Fotossíntese' }, '10.3.0.4'))).json()).toEqual({ problem: 'refused' })
  expect(generateAnswerKey).not.toHaveBeenCalled()
})
