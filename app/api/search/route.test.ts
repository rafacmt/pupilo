import { afterEach, expect, it, vi } from 'vitest'
import { POST } from './route'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const post = () =>
  new Request('http://test/api/search', { method: 'POST', headers: { 'x-forwarded-for': '10.1.0.1' }, body: JSON.stringify({ query: 'fases da lua' }) })

it('is off without a Firecrawl key', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', '')
  expect((await POST(post())).status).toBe(404)
})

it('returns sources when the key is set', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(Response.json({ data: { web: [{ title: 'Lua', url: 'https://pt.wikipedia.org/wiki/Lua', description: 'Satélite.' }] } })),
  )
  expect(await (await POST(post())).json()).toEqual({ sources: [{ title: 'Lua', url: 'https://pt.wikipedia.org/wiki/Lua', snippet: 'Satélite.' }] })
})
