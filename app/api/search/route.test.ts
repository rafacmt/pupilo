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

it('searches the sites of the language with the topic', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  const fetch = vi.fn().mockResolvedValue(Response.json({ data: { web: [] } }))
  vi.stubGlobal('fetch', fetch)
  const request = new Request('http://test/api/search', {
    method: 'POST',
    headers: { 'x-forwarded-for': '10.1.0.2' },
    body: JSON.stringify({ query: 'Where does the mass of a plant come from?', topic: 'Photosynthesis', locale: 'en' }),
  })
  expect(await (await POST(request)).json()).toEqual({ sources: [] })
  const body = JSON.parse(fetch.mock.calls[0][1].body)
  expect(body.query).toBe('Where does the mass of a plant come from? Photosynthesis')
  expect(body.includeDomains).toContain('en.wikipedia.org')
})

it('returns sources when the key is set', async () => {
  vi.stubEnv('FIRECRAWL_API_KEY', 'fc-test')
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(Response.json({ data: { web: [{ title: 'Fases da Lua', url: 'https://pt.wikipedia.org/wiki/Lua', description: 'Satélite.' }] } })),
  )
  expect(await (await POST(post())).json()).toEqual({ sources: [{ title: 'Fases da Lua', url: 'https://pt.wikipedia.org/wiki/Lua', snippet: 'Satélite.' }] })
})
