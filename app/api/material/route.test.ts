import type { LookupAddress } from 'node:dns'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { topicOf } from '../../../lib/core/exam'

vi.mock('../../../lib/core/exam', () => ({ topicOf: vi.fn().mockResolvedValue('Fotossíntese') }))
const lookup = vi.hoisted(() => vi.fn<(host: string, options: { all: true }) => Promise<LookupAddress[]>>())
vi.mock('node:dns/promises', () => ({ lookup }))

const { POST } = await import('./route')

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.test')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'publishable-test')
  vi.stubEnv('ESCOLA_RECEIPT_SECRET', 'receipt-test')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  lookup.mockReset()
  vi.mocked(topicOf).mockClear()
})

const post = (url: string, ip: string) =>
  new Request('http://test/api/material', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify({ url }) })

const words = Array.from({ length: 150 }, (_, i) => `palavra${i}`).join(' ')

it('is off without a Firecrawl key', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', '')
  expect((await POST(post('https://8.8.8.8/a', '10.2.0.1'))).status).toBe(404)
})

it('answers the title, length, kind and topic, never the text', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  lookup.mockResolvedValueOnce([{ address: '8.8.8.8', family: 4 }])
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(true))
    .mockResolvedValueOnce(Response.json({ success: true, data: { markdown: words, metadata: { title: 'Aula 3', statusCode: 200 } } }))
  vi.stubGlobal('fetch', fetch)
  expect(await (await POST(post('https://school.example/aula', '10.2.0.2'))).json()).toEqual({
    title: 'Aula 3',
    words: 150,
    pdf: false,
    topic: 'Fotossíntese',
  })
  expect(lookup).toHaveBeenCalledExactlyOnceWith('school.example', { all: true })
  expect(lookup).toHaveBeenCalledBefore(fetch)
  expect(fetch).toHaveBeenNthCalledWith(1, 'https://example.test/rest/v1/rpc/take_spend', {
    method: 'POST',
    headers: { apikey: 'publishable-test', 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_name: 'material', p_limit: 50, p_secret: 'receipt-test' }),
    cache: 'no-store',
    redirect: 'error',
    signal: expect.any(AbortSignal),
  })
  expect(fetch).toHaveBeenNthCalledWith(2, 'https://api.firecrawl.dev/v2/scrape', expect.anything())
})

it.each(['http://169.254.169.254/latest', 'http://127.0.0.1/admin', 'not a URL', 'https://school.example/aula'])(
  'names the problem of a refused link without calling Supabase, Firecrawl or the model (%s)',
  async (url) => {
    vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
    lookup.mockResolvedValueOnce([
      { address: '8.8.8.8', family: 4 },
      { address: '10.0.0.1', family: 4 },
    ])
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect(await (await POST(post(url, '10.2.0.3'))).json()).toEqual({ problem: 'url' })
    expect(fetch).not.toHaveBeenCalled()
    expect(topicOf).not.toHaveBeenCalled()
  },
)

it('does not reserve a slot when the hostname fails to resolve', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  lookup.mockRejectedValueOnce(new Error('not found'))
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  expect(await (await POST(post('https://school.example/aula', '10.2.0.6'))).json()).toEqual({ problem: 'unreachable' })
  expect(fetch).not.toHaveBeenCalled()
})

it.each([
  ['network error', () => Promise.reject(new Error('network failure'))],
  ['timeout', () => Promise.reject(new DOMException('timed out', 'TimeoutError'))],
  ['HTTP error', () => Promise.resolve(Response.json(true, { status: 503 }))],
  ['invalid JSON', () => Promise.resolve(new Response('not JSON'))],
  ['non-boolean response', () => Promise.resolve(Response.json('true'))],
] as const)('refuses material reads on a spend RPC %s', async (_reason, take) => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  const fetch = vi.fn(take)
  vi.stubGlobal('fetch', fetch)
  const response = await POST(post('https://8.8.8.8/aula', '10.2.0.4'))
  expect(response.status).toBe(429)
  expect(await response.json()).toEqual({ error: 'Tente de novo mais tarde.' })
  expect(fetch).toHaveBeenCalledOnce()
  expect(topicOf).not.toHaveBeenCalled()
})

it.each(['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'ESCOLA_RECEIPT_SECRET'])(
  'refuses material reads without %s',
  async (variable) => {
    vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
    vi.stubEnv(variable, undefined)
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect((await POST(post('https://8.8.8.8/aula', '10.2.0.5'))).status).toBe(429)
    expect(fetch).not.toHaveBeenCalled()
    expect(topicOf).not.toHaveBeenCalled()
  },
)
