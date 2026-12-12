import { afterEach, expect, it, vi } from 'vitest'

vi.mock('../../../lib/core/exam', () => ({ topicOf: vi.fn().mockResolvedValue('Fotossíntese') }))

const { POST } = await import('./route')

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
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
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ success: true, data: { markdown: words, metadata: { title: 'Aula 3', statusCode: 200 } } })))
  expect(await (await POST(post('https://8.8.8.8/aula', '10.2.0.2'))).json()).toEqual({ title: 'Aula 3', words: 150, pdf: false, topic: 'Fotossíntese' })
})

it('names the problem of a link it cannot read', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  vi.stubGlobal('fetch', vi.fn())
  expect(await (await POST(post('http://169.254.169.254/latest', '10.2.0.3'))).json()).toEqual({ problem: 'url' })
})
