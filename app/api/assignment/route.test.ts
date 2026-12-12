import type { LookupAddress } from 'node:dns'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { unseal } from '../../../lib/core/seal'

const generateAnswerKey = vi.fn()
vi.mock('../../../lib/core/exam', () => ({ generateAnswerKey }))
const lookup = vi.hoisted(() => vi.fn<(host: string, options: { all: true }) => Promise<LookupAddress[]>>())
vi.mock('node:dns/promises', () => ({ lookup }))

const { POST } = await import('./route')

const SECRET = 'ab'.repeat(32)

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.test')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'publishable-test')
  vi.stubEnv('ESCOLA_RECEIPT_SECRET', 'receipt-test')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  lookup.mockReset()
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
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(true))
    .mockResolvedValueOnce(Response.json({ success: true, data: { markdown: words, metadata: { statusCode: 200 } } }))
  vi.stubGlobal('fetch', fetch)
  const key = { topic: 'Fotossíntese', questions: [{ id: 1, examiner: 'Professora Exata', question: 'O que a planta produz?', criterion: 'Glicose.' }] }
  generateAnswerKey.mockResolvedValue(key)
  const answer = await (await POST(post({ url: 'https://8.8.8.8/aula', topic: 'Fotossíntese' }, '10.3.0.2'))).json()
  expect(fetch).toHaveBeenNthCalledWith(
    1,
    'https://example.test/rest/v1/rpc/take_spend',
    expect.objectContaining({ body: JSON.stringify({ p_name: 'assignment', p_limit: 10, p_secret: 'receipt-test' }) }),
  )
  expect(fetch).toHaveBeenNthCalledWith(2, 'https://api.firecrawl.dev/v2/scrape', expect.anything())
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
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(true))
      .mockImplementationOnce(async () => {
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
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(true))
      .mockResolvedValueOnce(Response.json({ success: true, data: { markdown: 'pouco', metadata: { statusCode: 200 } } })),
  )
  expect(await (await POST(post({ url: 'https://8.8.8.8/aula', topic: 'Fotossíntese' }, '10.3.0.3'))).json()).toEqual({ problem: 'short' })
  expect(generateAnswerKey).not.toHaveBeenCalled()
})

it('does not send material to the model when a successful scrape warns that it was not fully scanned', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(true))
      .mockResolvedValueOnce(Response.json({ success: true, data: { markdown: words, warning: 'Prompt injection scan incomplete' } })),
  )
  expect(await (await POST(post({ url: 'https://8.8.8.8/aula', topic: 'Fotossíntese' }, '10.3.0.4'))).json()).toEqual({ problem: 'refused' })
  expect(generateAnswerKey).not.toHaveBeenCalled()
})

it('refuses exam creation without scraping or generating when the RPC returns false', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  const fetch = vi.fn().mockResolvedValueOnce(Response.json(false))
  vi.stubGlobal('fetch', fetch)
  const response = await POST(post({ url: 'https://8.8.8.8/aula', topic: 'Fotossíntese', locale: 'en' }, '10.3.0.6'))
  expect(response.status).toBe(429)
  expect(await response.json()).toEqual({ error: 'Try again later.' })
  expect(fetch).toHaveBeenCalledOnce()
  expect(generateAnswerKey).not.toHaveBeenCalled()
})

it.each(['not a URL', 'https://school.example/aula'])('refuses an invalid link before reserving a slot (%s)', async (url) => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  lookup.mockResolvedValueOnce([{ address: '10.0.0.1', family: 4 }])
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const response = await POST(post({ url, topic: 'Fotossíntese' }, '10.3.0.7'))
  expect(await response.json()).toEqual({ problem: 'url' })
  expect(fetch).not.toHaveBeenCalled()
  expect(generateAnswerKey).not.toHaveBeenCalled()
})
